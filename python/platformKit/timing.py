from __future__ import annotations

import contextvars
import json
import os
import re
import secrets
import time
from contextlib import contextmanager
from types import SimpleNamespace
from typing import Any, Iterator
from urllib.parse import parse_qsl, urlparse

BOOT = time.time()
MAX_SPANS = 500
SHOWN_REPLY_KEYS = {"code", "message", "error", "errors", "_errors", "error_code", "error_type", "status", "global", "retry_after", "captcha_key", "captcha_service", "should_serve_invisible"}
SHOWN_REPLY_HEADERS = ("content-type", "retry-after", "x-ratelimit-scope", "x-ratelimit-remaining", "x-ratelimit-reset-after", "cf-mitigated")
SHOWN_TEXT = re.compile(r"[\w .,:;'!?()/-]{0,160}")
OPAQUE_TEXT = re.compile(r"[A-Za-z0-9_+/=.-]{25,}|\d{7,}")
ERROR_NAME = re.compile(r"\b(?:[A-Z]{1,15}(?:_(?:[A-Z]{1,15}|\d{1,5}))+|[a-z]{1,15}(?:_[a-z]{1,15})+)\b")
FORM_BODY = re.compile(r"[A-Za-z_][\w.%\[\]-]{0,60}=[^\s]*")
MAX_REPLY = 1200
MAX_ITEMS = 12

_STATE: contextvars.ContextVar[dict[str, Any] | None] = contextvars.ContextVar("timingState", default=None)
_PARENT: contextvars.ContextVar[str | None] = contextvars.ContextVar("timingParent", default=None)
_PATCHED: dict[str, bool] = {}


def begin(trace: Any) -> bool:
    if not isinstance(trace, dict) or not trace.get("parentId"):
        return False
    instrument_curl()
    _PARENT.set(str(trace["parentId"]))
    _STATE.set({"spans": []})
    return True


def active() -> bool:
    return _STATE.get() is not None


def current_span() -> str | None:
    return _PARENT.get() if active() else None


def child_trace(trace: Any) -> Any:
    parent = current_span()
    if not isinstance(trace, dict) or parent is None:
        return trace
    return {**trace, "parentId": parent}


def _keep(state: dict[str, Any], row: dict[str, Any]) -> None:
    if len(state["spans"]) < MAX_SPANS:
        state["spans"].append(row)


def _clean(attrs: dict[str, Any]) -> dict[str, Any]:
    return {k: v if isinstance(v, (int, float, bool)) else str(v) for k, v in attrs.items() if v is not None}


@contextmanager
def span(name: str, **attrs: Any) -> Iterator[dict[str, Any]]:
    state = _STATE.get()
    if state is None:
        yield {}
        return
    span_id = secrets.token_hex(8)
    row: dict[str, Any] = {"spanId": span_id, "parentId": _PARENT.get(), "name": name, "startedAt": time.time() * 1000, "pid": os.getpid(), "ok": True, "attrs": _clean(attrs)}
    token = _PARENT.set(span_id)
    started = time.perf_counter()
    try:
        yield row
    except BaseException:
        row["ok"] = False
        raise
    finally:
        _PARENT.reset(token)
        row["ms"] = (time.perf_counter() - started) * 1000
        row["attrs"] = _clean(row["attrs"])
        _keep(state, row)


def record_since(name: str, started_epoch: float, **attrs: Any) -> None:
    state = _STATE.get()
    if state is None:
        return
    now = time.time()
    _keep(state, {"spanId": secrets.token_hex(8), "parentId": _PARENT.get(), "name": name, "startedAt": started_epoch * 1000, "ms": max(0.0, (now - started_epoch) * 1000), "pid": os.getpid(), "ok": True, "attrs": _clean(attrs)})


def attach(out: Any, boot: bool = False) -> Any:
    state = _STATE.get()
    if state is None or not isinstance(out, dict):
        return out
    out["spans"] = [*(out.get("spans") or []), *state["spans"]]
    if boot:
        out["bootAt"] = BOOT * 1000
    return out


def name_of_url(url: str) -> str:
    try:
        parsed = urlparse(str(url))
    except ValueError:
        return "url"
    path = parsed.path or "/"
    graphql = re.search(r"/graphql/[^/]+/([A-Za-z0-9_]+)", path)
    if graphql:
        return f"{parsed.hostname} graphql {graphql.group(1)}"
    parts = []
    for part in path.split("/"):
        if len(part) > 24 and re.fullmatch(r"[A-Za-z0-9_\-=.]+", part):
            parts.append(":key")
        else:
            parts.append(re.sub(r"\d{4,}", ":id", part))
    return f"{parsed.hostname}{'/'.join(parts)}"


def _hidden(value: Any) -> str:
    return f"(hidden, {len(value)} characters)" if isinstance(value, str) else f"(hidden {type(value).__name__})"


def _shown(value: Any, allowed: bool = False, depth: int = 0) -> Any:
    if depth > 6:
        return _hidden(value)
    if isinstance(value, dict):
        return {_field(k): _shown(v, str(k) in SHOWN_REPLY_KEYS, depth + 1) for k, v in list(value.items())[:MAX_ITEMS]}
    if isinstance(value, list):
        return [_shown(v, allowed, depth + 1) for v in value[:MAX_ITEMS]]
    if value is None or isinstance(value, bool):
        return value
    if not allowed:
        return _hidden(value)
    if isinstance(value, str):
        return value if SHOWN_TEXT.fullmatch(value) and not OPAQUE_TEXT.search(ERROR_NAME.sub(" ", value)) else _hidden(value)
    return value


def _field(name: Any) -> str:
    text = str(name)
    return text if re.fullmatch(r"[A-Za-z_][\w.\[\]-]{0,39}", text) and not OPAQUE_TEXT.search(text.replace("_", " ")) else ":key"


def _names(names: Any) -> str:
    return ",".join(_field(n) for n in list(names)[:40])


def sent_of(kwargs: dict[str, Any]) -> dict[str, Any]:
    told: dict[str, Any] = {}
    try:
        if kwargs.get("headers"):
            told["sentHeaders"] = _names(dict(kwargs["headers"]))
        body = kwargs.get("json") if kwargs.get("json") is not None else kwargs.get("data")
        if body is None:
            return told
        if isinstance(body, (str, bytes)):
            told["sentBytes"] = len(body.encode("utf-8") if isinstance(body, str) else body)
            try:
                body = json.loads(body)
            except ValueError:
                text = body if isinstance(body, str) else body[:20000].decode("utf-8", "replace")
                if not FORM_BODY.fullmatch(text):
                    return told
                body = dict(parse_qsl(text, keep_blank_values=True))
        told["sentFields"] = _names(body) if isinstance(body, dict) else type(body).__name__
        if isinstance(body, dict) and not body:
            told["sentFields"] = "(none)"
    except Exception:
        pass
    return told


def reply_of(response: Any, stream: bool = False) -> dict[str, Any]:
    told: dict[str, Any] = {}
    try:
        status = getattr(response, "status_code", None)
        told["status"] = status
        headers = getattr(response, "headers", None) or {}
        for name in SHOWN_REPLY_HEADERS:
            if headers.get(name) is not None:
                told[name] = str(headers.get(name))[:80]
        if stream:
            return told
        content = getattr(response, "content", None) or b""
        told["replyBytes"] = len(content)
        if isinstance(status, int) and status >= 400 and content:
            try:
                told["reply"] = json.dumps(_shown(json.loads(content)), ensure_ascii=False)[:MAX_REPLY]
            except ValueError:
                told["reply"] = f"(not JSON, {len(content)} bytes)"
    except Exception:
        pass
    return told


def answered(row: dict[str, Any], response: Any, kwargs: dict[str, Any]) -> None:
    told = reply_of(response, bool(kwargs.get("stream")))
    row.setdefault("attrs", {}).update(told)
    if isinstance(told.get("status"), int) and told["status"] >= 400:
        row["ok"] = False


@contextmanager
def api_method(name: str, method: Any) -> Iterator[dict[str, Any]]:
    fields = [k for k in method if k != "_"] if isinstance(method, dict) else []
    with span(name, sentFields=_names(fields) or "(none)") as row:
        try:
            yield row
        except Exception as error:
            code, message = getattr(error, "code", None), getattr(error, "message", None)
            told = {"status": code, "reply": json.dumps(_shown({"code": code, "message": message}))} if isinstance(code, int) else {"error": type(error).__name__}
            row.setdefault("attrs", {}).update(told)
            raise


def record_calls(calls: Any) -> None:
    state = _STATE.get()
    if state is None or not isinstance(calls, list):
        return
    for call in calls:
        if not isinstance(call, dict) or not call.get("url"):
            continue
        body = call.get("body")
        row: dict[str, Any] = {"spanId": secrets.token_hex(8), "parentId": _PARENT.get(), "name": f"http {str(call.get('method') or 'GET').upper()} {name_of_url(call['url'])}", "startedAt": float(call.get("startedAt") or 0), "ms": float(call.get("ms") or 0), "pid": os.getpid(), "ok": True, "attrs": {}}
        row["attrs"].update(sent_of({"headers": dict.fromkeys(call.get("sentHeaders") or [], ""), "data": call.get("sent")}))
        if call.get("error"):
            row["ok"] = False
            row["attrs"]["error"] = _field(call["error"])
        else:
            answered(row, SimpleNamespace(status_code=call.get("status"), headers=call.get("headers") or {}, content=body.encode("utf-8") if isinstance(body, str) else b""), {"stream": not isinstance(body, str)})
        row["attrs"] = _clean(row["attrs"])
        _keep(state, row)


def instrument_curl() -> None:
    if _PATCHED.get("curl"):
        return
    _PATCHED["curl"] = True
    try:
        from curl_cffi.requests import AsyncSession, Session
    except ImportError:
        return
    sync_request = Session.request
    async_request = AsyncSession.request

    def timed_request(self: Any, method: Any, url: Any, *args: Any, **kwargs: Any) -> Any:
        if not active():
            return sync_request(self, method, url, *args, **kwargs)
        with span(f"http {str(method).upper()} {name_of_url(url)}", **sent_of(kwargs)) as row:
            try:
                response = sync_request(self, method, url, *args, **kwargs)
            except Exception as error:
                row.setdefault("attrs", {})["error"] = type(error).__name__
                raise
            answered(row, response, kwargs)
            return response

    async def timed_async_request(self: Any, method: Any, url: Any, *args: Any, **kwargs: Any) -> Any:
        if not active():
            return await async_request(self, method, url, *args, **kwargs)
        with span(f"http {str(method).upper()} {name_of_url(url)}", **sent_of(kwargs)) as row:
            try:
                response = await async_request(self, method, url, *args, **kwargs)
            except Exception as error:
                row.setdefault("attrs", {})["error"] = type(error).__name__
                raise
            answered(row, response, kwargs)
            return response

    Session.request = timed_request
    AsyncSession.request = timed_async_request
