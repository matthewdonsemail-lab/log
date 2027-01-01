from __future__ import annotations

import asyncio
import json
import random
import struct
import threading
import time
from collections import deque
from typing import Any

import dave
from curl_cffi.requests.websockets import WebSocketTimeout

from discordApi import browserGateway
from discordApi.voiceListener import CIPHERS, XCHACHA, VoiceListener
from identity import udpRoute
from platformKit.voiceRoom import stamp

CLOSED, OPENING, READY = 0, 1, 2
TEXT_FRAME = 1
KEPT_LINES = 20
SAME_LINES = 3
ANSWER_SECONDS = 10.0
ROOM_ENDED = (4014, 4022)
CODECS = [
    {"name": "opus", "type": "audio", "priority": 1000, "payload_type": 120},
    {"name": "H264", "type": "video", "priority": 2000, "payload_type": 103, "rtx_payload_type": 104, "encode": True, "decode": True},
]


class VoiceGateway:
    def __init__(self, room: dict[str, Any], my_id: str, identity: dict[str, Any], on_heard: Any, session_factory: Any = None) -> None:
        self.room = room
        self.my_id = my_id
        self.identity = identity
        self.on_heard = on_heard
        self.session_factory = session_factory
        self.state = OPENING
        self.stopping = False
        self.refused: str | None = None
        self.warnings: deque[str] = deque(maxlen=KEPT_LINES)
        self.warned: dict[str, int] = {}
        self.events: deque[dict[str, Any]] = deque()
        self.people = {str(my_id)}
        self.early_speakers: dict[int, int] = {}
        self.sequence = 1
        self.acked = True
        self.ssrc = 0
        self.udp: Any = None
        self.mode: str | None = None
        self.listener: VoiceListener | None = None
        self.dave_version = 0
        self.dave = dave.Session()
        self.start_group(dave.get_max_supported_protocol_version())
        self.ready = asyncio.Event()
        threading.Thread(target=self.connect, daemon=True).start()

    def get_state(self) -> int:
        return self.state

    def get_call_events(self) -> dict[str, Any] | None:
        return self.events.popleft() if self.events else None

    def disconnect(self) -> None:
        self.stopping = True
        self.state = CLOSED
        if self.listener:
            self.listener.stop()
        elif self.udp:
            self.udp.close()

    def warn(self, level: str, text: str) -> None:
        kind = text[:40]
        self.warned[kind] = self.warned.get(kind, 0) + 1
        if self.warned[kind] <= SAME_LINES:
            self.warnings.append(f"{stamp()} {level}: {text[:200]}")

    def refuse(self, why: str) -> None:
        self.refused = why
        self.disconnect()

    def connect(self) -> None:
        try:
            asyncio.run(self.run())
        except Exception as error:
            self.refused = self.refused or f"the voice connection didn't open: {str(error)[:200]}"
        finally:
            self.disconnect()

    async def run(self) -> None:
        async with (self.session_factory or browserGateway.open_session)(self.identity) as session:
            ws = await session.ws_connect(f"wss://{self.room['endpoint']}/?v=8", headers=browserGateway.socket_headers(self.identity))
            beat: asyncio.Task[None] | None = None
            try:
                while not self.stopping:
                    try:
                        frame, flags = await ws.recv(timeout=0.5)
                    except WebSocketTimeout:
                        continue
                    except Exception as error:
                        self.socket_closed(ws, error)
                        return
                    if flags & TEXT_FRAME:
                        told = json.loads(frame)
                        self.sequence = max(int(told.get("seq") or 0), self.sequence)
                        if told.get("op") == 8 and not beat:
                            beat = asyncio.create_task(self.heartbeats(ws, float(told["d"]["heartbeat_interval"]) / 1000))
                            await self.say(ws, 0, self.identify())
                        else:
                            await self.on_text(ws, told.get("op"), told.get("d") or {})
                    elif len(frame) >= 3:
                        sequence, op = struct.unpack_from(">HB", frame)
                        self.sequence = max(sequence, self.sequence)
                        await self.on_group(ws, op, frame[3:])
            finally:
                if beat:
                    beat.cancel()
                try:
                    await ws.close()
                except Exception:
                    pass

    def socket_closed(self, ws: Any, error: Exception) -> None:
        code = getattr(ws, "close_code", None)
        if not self.stopping and code not in ROOM_ENDED:
            self.warn("warning", f"Gateway error code: {code}, reason: {getattr(ws, 'close_reason', None) or error}")

    async def say(self, ws: Any, op: int, d: dict[str, Any]) -> None:
        await ws.send_str(json.dumps({"op": op, "d": d}))

    async def say_group(self, ws: Any, op: int, payload: bytes) -> None:
        await ws.send_bytes(bytes([op]) + payload)

    def identify(self) -> dict[str, Any]:
        return {
            "server_id": self.room["guild_id"],
            "channel_id": self.room["channel_id"],
            "user_id": self.my_id,
            "session_id": self.room["session_id"],
            "token": self.room["token"],
            "max_dave_protocol_version": dave.get_max_supported_protocol_version(),
            "video": True,
            "streams": [{"type": "video", "rid": "100", "quality": 100}],
        }

    async def heartbeats(self, ws: Any, interval: float) -> None:
        await self.ready.wait()
        while not self.stopping:
            await asyncio.sleep(interval * (0.2 + 0.6 * random.random()))
            if not self.acked:
                self.warn("warning", "Heartbeat reply not received")
                self.disconnect()
                return
            self.acked = False
            await self.beat(ws)

    async def beat(self, ws: Any) -> None:
        await self.say(ws, 3, {"t": int(time.time()) * 1000, "seq_ack": self.sequence})

    async def on_text(self, ws: Any, op: int | None, d: dict[str, Any]) -> None:
        if op == 2:
            await self.open_sound(ws, d)
        elif op == 3:
            await self.beat(ws)
        elif op == 4:
            await self.start_listening(ws, d)
        elif op == 5:
            self.events.append({"op": "USER_SPEAKING", "user_id": d["user_id"], "speaking": True})
            if "ssrc" in d:
                self.speaker(int(d["ssrc"]), int(d["user_id"]))
        elif op == 6:
            self.acked = True
        elif op == 11:
            for user in d["user_ids"]:
                self.people.add(str(user))
                self.events.append({"op": "USER_JOIN", "user_id": user})
        elif op == 13:
            self.people.discard(str(d["user_id"]))
            self.events.append({"op": "USER_LEAVE", "user_id": d["user_id"]})
        elif op == 21:
            await self.say(ws, 23, {"transition_id": d["transition_id"]})
        elif op == 22:
            self.take_keys()
        elif op == 24 and d["epoch"] == 1:
            self.dave.reset()
            self.start_group(d.get("dave_protocol_version", 1))
            await self.say_group(ws, 26, self.dave.get_marshalled_key_package())

    def start_group(self, version: int) -> None:
        self.dave.init(version=version, group_id=int(self.room["channel_id"]), self_user_id=str(self.my_id))

    def speaker(self, ssrc: int, user: int) -> None:
        if self.listener:
            self.listener.add_speaker(ssrc, user)
        else:
            self.early_speakers[ssrc] = user

    def take_keys(self) -> None:
        if self.listener:
            self.listener.take_keys()

    def found_address(self, address: tuple[str, int]) -> tuple[str, int]:
        self.udp = udpRoute.open_udp(address)
        self.udp.settimeout(ANSWER_SECONDS)
        self.udp.send(struct.pack(">HHI", 1, 70, self.ssrc).ljust(74, b"\x00"))
        answer = self.udp.recv(74)
        if len(answer) < 74 or struct.unpack_from(">HH", answer) != (2, 70):
            raise OSError("Discord's voice server answered with something else")
        return answer[8:72].split(b"\x00", 1)[0].decode("ascii"), struct.unpack_from(">H", answer, 72)[0]

    async def open_sound(self, ws: Any, d: dict[str, Any]) -> None:
        self.ssrc = int(d["ssrc"])
        try:
            host, port = await asyncio.to_thread(self.found_address, (str(d["ip"]), int(d["port"])))
        except Exception as error:
            self.refuse(f"the room's sound connection didn't open: {getattr(error, 'detail', None) or error}")
            return
        await self.say(ws, 1, {"protocol": "udp", "data": {"address": host, "port": port, "mode": XCHACHA}, "codecs": CODECS})

    async def start_listening(self, ws: Any, d: dict[str, Any]) -> None:
        self.mode = d["mode"]
        if self.mode not in CIPHERS:
            self.refuse(f"Discord chose an encryption this build can't read: {self.mode}")
            return
        self.dave_version = int(d.get("dave_protocol_version") or 0)
        await self.say(ws, 5, {"speaking": 0, "delay": 0, "ssrc": self.ssrc})
        self.listener = VoiceListener(self.udp, self.ssrc, bytes(d["secret_key"]), self.mode, self.dave, lambda: self.dave_version > 0, self.on_heard, self.warn, self.disconnect)
        for ssrc, user in self.early_speakers.items():
            self.listener.add_speaker(ssrc, user)
        self.listener.start()
        self.state = READY
        self.ready.set()

    async def on_group(self, ws: Any, op: int, payload: bytes) -> None:
        if op == 25:
            self.dave.set_external_sender(payload)
            await self.say_group(ws, 26, self.dave.get_marshalled_key_package())
        elif op == 27:
            commit = self.dave.process_proposals(payload, self.people)
            if commit is not None:
                await self.say_group(ws, 28, commit)
        elif op in (29, 30):
            transition = struct.unpack_from(">H", payload)[0]
            taken = self.dave.process_commit(payload[2:]) if op == 29 else self.dave.process_welcome(payload[2:], self.people)
            if taken is None or isinstance(taken, dave.RejectType):
                self.warn("warning", f"Invalid commit: {taken}" if op == 29 else "Invalid welcome")
                await self.say(ws, 31, {"transition_id": transition})
                await self.say_group(ws, 26, self.dave.get_marshalled_key_package())
                return
            self.take_keys()
            if op == 30 or transition != 0:
                await self.say(ws, 23, {"transition_id": transition})

    def grouped(self) -> bool:
        try:
            return bool(self.dave.has_established_group())
        except Exception:
            return False

    def wire(self) -> dict[str, Any]:
        heard = self.listener
        return {
            "voiceState": self.state,
            "encryption": self.mode,
            "daveVersion": self.dave_version,
            "daveGroupReady": self.grouped(),
            "packets": heard.packets if heard else 0,
            "packetBytes": heard.packet_bytes if heard else 0,
            "lastPacketAt": stamp(heard.last_at) if heard and heard.last_at else None,
            "speakersMapped": len(heard.speakers) if heard else 0,
            "speakersWithKey": len(heard.unlockers) if heard else 0,
            "speakersDecoded": len(heard.decoders) if heard else 0,
            "framesDecoded": heard.frames if heard else 0,
            "peopleKnown": len(self.people),
            "warnings": list(self.warnings),
        }
