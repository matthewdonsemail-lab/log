from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "vendor" / "twikit"))

from twitterApi import engine, host


class Writer:
    def __init__(self) -> None:
        self.lines: list[dict] = []

    def write(self, data: bytes) -> None:
        self.lines.append(json.loads(data.decode("utf-8")))


@pytest.fixture
def one(tmp_path, monkeypatch):
    monkeypatch.setenv("LOG_TWITTER_STATE", str(tmp_path))
    return host.Host("one")


def test_a_call_that_has_to_wait_says_what_it_waits_behind(one, monkeypatch):
    async def go():
        running = asyncio.Event()
        finish = asyncio.Event()

        async def run(spec):
            if spec["action"] == "webClient":
                running.set()
                await finish.wait()
            return {"ok": True, "action": spec["action"]}

        monkeypatch.setattr(engine, "run", run)
        first, second = Writer(), Writer()
        a = asyncio.ensure_future(one.answer({"account": "one", "action": "webClient"}, first))
        await running.wait()
        b = asyncio.ensure_future(one.answer({"account": "one", "action": "userPosts"}, second))
        while not second.lines and not b.done():
            await asyncio.sleep(0)
        waited = b.done()
        finish.set()
        return first.lines, second.lines, waited, await a, await b

    first, second, done_early, a, b = asyncio.run(asyncio.wait_for(go(), 10))
    assert first == []
    assert done_early is False
    assert len(second) == 1
    event = second[0]["liveEvent"]
    assert event["type"] == "waiting"
    assert event["behind"] == "webClient"
    assert event["runningSeconds"] >= 0
    assert (a["action"], b["action"]) == ("webClient", "userPosts")


def test_web_client_lets_other_calls_through_once_the_signed_in_page_is_in(one, monkeypatch):
    asked: list[str] = []
    order: list[str] = []

    async def go():
        downloading = asyncio.Event()
        finish = asyncio.Event()

        async def request(method, url, headers=None):
            asked.append(url)
            if url == "https://x.com/home":
                assert one.serial.locked()
                order.append("page")
                text = '<script src="https://abs.twimg.com/responsive-web/client-web/vendor.1a.js"></script>'
                return SimpleNamespace(status_code=200, text=text, content=text.encode())
            downloading.set()
            await finish.wait()
            order.append("script")
            return SimpleNamespace(status_code=200, text="", content=b"")

        client = SimpleNamespace(http=SimpleNamespace(request=request), language="en-US", _user_agent="agent")

        async def run_locked(spec, cookies, action, account):
            if action == "webClient":
                return await engine.web_client(client, spec)
            order.append(action)
            return {"ok": True}

        async def no_xchat(*_):
            return {"ok": True, "saved": []}

        monkeypatch.setattr(engine, "run_locked", run_locked)
        monkeypatch.setattr(engine, "save_xchat_build", no_xchat)
        monkeypatch.setattr(engine, "READ_SPACING_SECONDS", (0.0, 0.0))
        monkeypatch.setattr(engine, "spacing_wait", lambda *_, **__: 0.0)
        monkeypatch.setattr(engine, "mark_call", lambda account: order.append("marked"))
        monkeypatch.setattr(engine._route, "arm", lambda *_: None)
        monkeypatch.setattr(engine.secretStore, "load_session", lambda spec: ({"auth_token": "a", "ct0": "c"}, None))
        monkeypatch.setattr(engine, "refusal_of", lambda spec: None)
        page = asyncio.ensure_future(one.answer({"account": "one", "action": "webClient"}, Writer()))
        await downloading.wait()
        assert one.active == 1
        posts = await one.answer({"account": "one", "action": "userPosts"}, Writer())
        finish.set()
        return posts, await page

    posts, page = asyncio.run(asyncio.wait_for(go(), 10))
    assert posts["ok"] is True
    assert page["ok"] is True
    assert order == ["page", "marked", "userPosts", "marked", "script"]
    assert not one.serial.locked()


def test_a_call_that_fails_lets_the_next_one_through(one, monkeypatch):
    async def go():
        async def run(spec):
            if spec["action"] == "followers":
                raise RuntimeError("broke")
            return {"ok": True}

        monkeypatch.setattr(engine, "run", run)
        with pytest.raises(RuntimeError):
            await one.answer({"account": "one", "action": "followers"}, Writer())
        return await one.answer({"account": "one", "action": "userPosts"}, Writer())

    assert asyncio.run(asyncio.wait_for(go(), 10))["ok"] is True
