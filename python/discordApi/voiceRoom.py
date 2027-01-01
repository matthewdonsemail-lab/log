from __future__ import annotations

import re
import threading
import time
from pathlib import Path
from typing import Any

from identity import udpRoute
from logDb import engineStore
from platformKit import voiceRoom as shared
from platformKit.voiceRoom import KEPT_HEARD, stamp

JOIN_ANSWER_SECONDS = 15.0
READY_SECONDS = 20.0
BEAT_SECONDS = 5.0
ASK_READ_SECONDS = 1.0
ASK_FILE = "voiceRoomAsk.json"
STATE_FILE = "voiceRoom.json"
STATE_STORE = "discordVoiceRoom"
ASK_STORE = "discordVoiceRoomAsk"
KEPT_KEYS = ("askId", "kind", "serverId", "channelId", "server", "room", "since")
NO_ROOM = {"op": 4, "d": {"guild_id": None, "channel_id": None, "self_mute": True, "self_deaf": False, "self_video": False, "flags": 2}}


def account_dir(home: Path, account: str) -> Path:
    return home / "discord" / re.sub(r"[^0-9A-Za-z_-]", "_", account or "account")


def ask_path(home: Path, account: str) -> Path:
    return account_dir(home, account) / ASK_FILE


def state_path(home: Path, account: str) -> Path:
    return account_dir(home, account) / STATE_FILE


class Room:
    def __init__(self, socket: Any, home: Path, account: str, identity: dict[str, Any], live: Any, name_of: Any, opened: Any = None) -> None:
        self.socket = socket
        self.home = home
        self.account = account
        self.identity = identity
        self.live = live
        self.name_of = name_of
        self.opened = opened
        self.state: dict[str, Any] = {"state": "idle", "at": stamp()}
        self.answer: dict[str, Any] = {}
        self.asked_at = 0.0
        self.voice: Any = None
        self.people: dict[str, str] = {}
        self.heard: list[dict[str, Any]] = []
        self.calls: dict[str, dict[str, Any]] = {}
        self.in_call: dict[str, str] = {}
        self.count = 0
        self.lock = threading.Lock()
        self.last_ask = ""
        self.asked_read_at = 0.0
        self.dirty = False
        self.beat_at = 0.0
        self.save()

    def save(self) -> None:
        self.beat_at = time.time()
        wire = self.voice.wire() if self.voice and hasattr(self.voice, "wire") else None
        body = {**self.state, "beatAt": self.beat_at, **({"wire": wire} if wire else {}), "people": [{"id": i, "name": n} for i, n in self.people.items()], "heardCount": self.count, "heard": self.heard[-KEPT_HEARD:], "calls": [{"chatId": chat, **call, "people": self.call_people(chat)} for chat, call in self.calls.items()]}
        engineStore.save(STATE_STORE, state_path(self.home, self.account), body)

    def moved(self, state: str, detail: str = "", **more: Any) -> None:
        self.state = {**{k: v for k, v in self.state.items() if k in KEPT_KEYS}, "state": state, "at": stamp(), **({"detail": detail} if detail else {}), **more}
        self.save()
        self.live({"kind": "voiceRoom", "at": self.state["at"], "state": state, "room": self.state.get("room"), "server": self.state.get("server"), "detail": detail})

    def asked(self) -> dict[str, Any] | None:
        if time.time() - self.asked_read_at < ASK_READ_SECONDS:
            return None
        self.asked_read_at = time.time()
        ask = engineStore.load(ASK_STORE, ask_path(self.home, self.account))
        if not ask or ask.get("id") == self.last_ask:
            return None
        self.last_ask = str(ask.get("id"))
        return ask

    def on_event(self, event: dict[str, Any]) -> None:
        d = event.get("d") or {}
        if str(event.get("op") or "").startswith("CALL_"):
            self.on_call(str(event.get("op")), d)
            return
        if event.get("op") == "VOICE_STATE_UPDATE" and not d.get("guild_id") and d.get("user_id"):
            self.on_call_person(str(d.get("user_id")), str(d.get("channel_id") or ""))
        if self.state.get("state") != "joining":
            return
        if event.get("op") == "VOICE_STATE_UPDATE" and str(d.get("user_id")) == str(self.socket.get_my_id()) and d.get("channel_id"):
            self.answer["session_id"] = d.get("session_id")
        if event.get("op") == "VOICE_SERVER_UPDATE" and d.get("endpoint"):
            self.answer["token"] = d.get("token")
            self.answer["endpoint"] = d.get("endpoint")

    def on_call(self, op: str, d: dict[str, Any]) -> None:
        chat = str(d.get("channel_id") or "")
        if not chat:
            return
        me = str(self.socket.get_my_id())
        before = self.calls.get(chat)
        if op == "CALL_DELETE":
            self.calls.pop(chat, None)
            self.in_call = {user: at for user, at in self.in_call.items() if at != chat}
            if before:
                self.live({"kind": "voiceCall", "at": stamp(), "state": "ended", "chatId": chat})
            if self.state.get("kind") == "call" and self.state.get("channelId") == chat and self.state.get("state") in ("joining", "connecting", "listening"):
                self.leave("the call ended")
        else:
            for v in d.get("voice_states") or []:
                if isinstance(v, dict) and v.get("user_id"):
                    self.in_call[str(v.get("user_id"))] = chat
            now = {"ringing": me in [str(r) for r in d.get("ringing") or []], "since": (before or {}).get("since") or stamp()}
            self.calls[chat] = now
            if not before or before.get("ringing") != now["ringing"]:
                self.live({"kind": "voiceCall", "at": stamp(), "state": "ringing" if now["ringing"] else "running", "chatId": chat, "people": len(self.call_people(chat))})
        self.dirty = True

    def call_people(self, chat: str) -> list[str]:
        return [user for user, at in self.in_call.items() if at == chat]

    def on_call_person(self, user: str, chat: str) -> None:
        before = self.in_call.get(user)
        if chat:
            self.in_call[user] = chat
        else:
            self.in_call.pop(user, None)
        if before != (chat or None) and (chat in self.calls or before in self.calls):
            self.dirty = True

    def join(self, ask: dict[str, Any]) -> None:
        if self.voice:
            self.leave("left to join another room")
        if ask.get("kind") == "call" and str(ask.get("channelId")) not in self.calls:
            self.state = {"askId": ask.get("id"), "kind": "call", "serverId": str(ask.get("channelId")), "channelId": str(ask.get("channelId")), "server": None, "room": ask.get("room")}
            self.moved("refused", "no call is running in that chat that this watch has seen; log joins a call someone else started and never starts or rings one")
            return
        self.answer = {}
        self.people = {}
        self.heard = []
        self.count = 0
        self.asked_at = time.time()
        call = ask.get("kind") == "call"
        self.state = {"askId": ask.get("id"), "kind": "call" if call else "room", "serverId": str(ask.get("channelId") if call else ask.get("serverId")), "channelId": str(ask.get("channelId")), "server": None if call else ask.get("server"), "room": ask.get("room")}
        blocked = udpRoute.udp_problem()
        if blocked:
            self.moved("refused", blocked)
            return
        self.socket.send({"op": 4, "d": {"guild_id": None if call else str(ask.get("serverId")), "channel_id": str(ask.get("channelId")), "self_mute": True, "self_deaf": False, "self_video": False, "flags": 2}})
        self.moved("joining", "asked Discord for the room (microphone off)")

    def leave(self, detail: str = "left") -> None:
        self.socket.send(NO_ROOM)
        voice, self.voice = self.voice, None
        if voice:
            threading.Thread(target=voice.disconnect, daemon=True).start()
        self.moved("left", detail)

    def kept(self, user_id: Any, frames: list[Any], started: float) -> None:
        who = str(user_id) if user_id else "unknown"
        path = shared.clip_path(account_dir(self.home, self.account), str(self.state.get("channelId")), who, started)
        seconds = shared.saved_speech(frames, path)
        with self.lock:
            row = shared.heard_row(who, self.named(who), seconds, path, started)
            self.heard.append(row)
            self.heard = self.heard[-KEPT_HEARD:]
            self.count += 1
            self.dirty = True
        self.live({"kind": "voiceHeard", "room": self.state.get("room"), "server": self.state.get("server"), **row})

    def named(self, user_id: str) -> str:
        if user_id not in self.people:
            self.people[user_id] = (self.name_of(user_id) if user_id.isdigit() else "") or user_id
        return self.people[user_id]

    def connect(self) -> None:
        make = self.opened
        if not make:
            from discordApi.voiceGateway import VoiceGateway as make
        data = {**self.answer, "guild_id": self.state["serverId"], "channel_id": self.state["channelId"]}
        try:
            self.voice = make(data, str(self.socket.get_my_id()), self.identity, self.kept)
        except Exception as error:
            self.voice = None
            self.socket.send(NO_ROOM)
            self.moved("refused", f"the voice connection didn't open: {str(error)[:200]}")
            return
        self.asked_at = time.time()
        self.moved("connecting", "Discord gave the room's voice server; opening it")

    def tick(self) -> None:
        ask = self.asked()
        if ask and ask.get("id") != self.state.get("askId"):
            if ask.get("action") == "join" and (ask.get("kind") == "call" or str(ask.get("serverId") or "").isdigit()) and str(ask.get("channelId") or "").isdigit():
                self.join(ask)
            elif ask.get("action") == "leave" and self.state.get("state") in ("joining", "connecting", "listening"):
                self.state["askId"] = ask.get("id")
                self.leave("left when asked")
            else:
                self.state["askId"] = ask.get("id")
                self.save()
        state = self.state.get("state")
        if state == "joining":
            if all(self.answer.get(k) for k in ("session_id", "token", "endpoint")):
                self.connect()
            elif time.time() - self.asked_at > JOIN_ANSWER_SECONDS:
                self.socket.send(NO_ROOM)
                self.moved("refused", f"Discord sent no voice server for the room within {int(JOIN_ANSWER_SECONDS)} s")
        elif state == "connecting" and self.voice:
            if self.voice.get_state() == 2:
                self.state["since"] = stamp()
                self.moved("listening", "in the room with the microphone off; each stretch of speech is saved")
            elif self.voice.get_state() == 0 or time.time() - self.asked_at > READY_SECONDS:
                said = getattr(self.voice, "refused", None) or "the voice connection closed before it was ready"
                self.leave(said)
                self.moved("refused", said)
        elif state == "listening" and self.voice:
            changed = False
            while True:
                event = self.voice.get_call_events()
                if not event:
                    break
                who = str(event.get("user_id"))
                if event.get("op") == "USER_LEAVE":
                    changed = self.people.pop(who, None) is not None or changed
                elif who not in self.people and who != str(self.socket.get_my_id()):
                    with self.lock:
                        self.named(who)
                    changed = True
            if self.voice.get_state() == 0:
                self.voice = None
                self.moved("left", "the voice connection closed")
            elif changed:
                self.save()
        if self.dirty or time.time() - self.beat_at > BEAT_SECONDS:
            self.dirty = False
            self.save()

    def close(self) -> None:
        if self.voice or self.state.get("state") in ("joining", "connecting"):
            self.leave("left because the watch stopped")


def room_state(home: Path, account: str) -> dict[str, Any] | None:
    return shared.room_state(STATE_STORE, state_path(home, account))


def status_of(home: Path, account: str) -> dict[str, Any]:
    return shared.status_of(STATE_STORE, state_path(home, account), "Discord")


def asked_of(home: Path, account: str, ask: dict[str, Any], sleep: Any = time.sleep) -> dict[str, Any]:
    return shared.asked_of(STATE_STORE, state_path(home, account), ASK_STORE, ask_path(home, account), "Discord", ask, sleep)
