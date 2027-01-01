from __future__ import annotations

import struct
import threading
import time
from typing import Any, Callable

import dave
import nacl.bindings as sealed

from discordApi.opusDecoder import OpusDecoder
from platformKit import voiceRoom as shared

XCHACHA = "aead_xchacha20_poly1305_rtpsize"
CIPHERS: dict[str, tuple[int, Any, Any]] = {
    XCHACHA: (24, sealed.crypto_aead_xchacha20poly1305_ietf_encrypt, sealed.crypto_aead_xchacha20poly1305_ietf_decrypt),
    "aead_aes256_gcm_rtpsize": (12, sealed.crypto_aead_aes256gcm_encrypt, sealed.crypto_aead_aes256gcm_decrypt),
}
OPUS_PAYLOAD = 0x78
FRAME = 960
WAITING_FRAMES = 20
REPORT_SECONDS = 5.0
COLLECT_SECONDS = 0.1
KEY_OVERLAP_SECONDS = 10.0
EPOCH_1900 = 2208988800
DAVE_MARK = b"\xfa\xfa"


class VoiceListener:
    def __init__(self, udp: Any, ssrc: int, key: bytes, mode: str, session: Any, protected: Callable[[], bool], on_heard: Any, warn: Callable[[str, str], None], ended: Callable[[], None]) -> None:
        self.udp = udp
        self.ssrc = ssrc
        self.key = key
        self.nonce_size, self.seal, self.unseal = CIPHERS[mode]
        self.mode = mode
        self.session = session
        self.protected = protected
        self.on_heard = on_heard
        self.warn = warn
        self.ended = ended
        self.running = False
        self.sent = 0
        self.packets = 0
        self.packet_bytes = 0
        self.last_at = 0.0
        self.frames = 0
        self.speakers: dict[int, int] = {}
        self.unlockers: dict[int, Any] = {}
        self.decoders: dict[int, OpusDecoder] = {}
        self.waiting: dict[int, list[Any]] = {}
        self.lock = threading.Lock()

    def start(self) -> None:
        self.running = True
        self.udp.settimeout(None)
        for work in (self.receive, self.report, self.collect):
            threading.Thread(target=work, daemon=True).start()

    def stop(self) -> None:
        self.running = False
        self.udp.close()

    def add_speaker(self, ssrc: int, user: int) -> None:
        self.speakers[ssrc] = user
        self.take_key(ssrc, user)

    def take_keys(self) -> None:
        for ssrc, user in list(self.speakers.items()):
            self.take_key(ssrc, user)

    def take_key(self, ssrc: int, user: int) -> None:
        key = self.session.get_key_ratchet(str(user))
        if key is not None:
            self.unlockers.setdefault(ssrc, dave.Decryptor()).transition_to_key_ratchet(key, transition_expiry=KEY_OVERLAP_SECONDS)

    def receive(self) -> None:
        while self.running:
            try:
                packet = self.udp.recv(4096)
            except OSError as error:
                if self.running:
                    self.warn("error", f"UDP socket closed or error: {error}")
                break
            self.packets += 1
            self.packet_bytes += len(packet)
            self.last_at = time.time()
            if len(packet) > 16 and packet[0] >> 6 == 2 and packet[1] & 0x7F == OPUS_PAYLOAD:
                self.take_sound(packet)
        self.ended()

    def opened(self, packet: bytes) -> bytes | None:
        size = 12 + (packet[0] & 0x0F) * 4 + (4 if packet[0] & 0x10 else 0)
        try:
            sound = self.unseal(packet[size:-4], packet[:size], packet[-4:].ljust(self.nonce_size, b"\x00"), self.key)
        except Exception as error:
            self.warn("error", f"Decryption failed; mode: {self.mode}; error: {error}")
            return None
        if packet[0] & 0x20 and sound and 0 < sound[-1] < len(sound):
            sound = sound[: -sound[-1]]
        return sound[int.from_bytes(packet[size - 2 : size], "big") * 4 :] if packet[0] & 0x10 else sound

    def unlocked(self, ssrc: int, sound: bytes) -> bytes | None:
        if not self.protected():
            return sound
        unlocker = self.unlockers.get(ssrc)
        if not self.session.has_established_group() or unlocker is None or len(sound) < 12 or not sound.endswith(DAVE_MARK):
            return None
        return unlocker.decrypt(dave.MediaType.audio, sound)

    def take_sound(self, packet: bytes) -> None:
        ssrc = struct.unpack_from(">I", packet, 8)[0]
        sound = self.opened(packet)
        sound = self.unlocked(ssrc, sound) if sound is not None else None
        if sound is None:
            return
        try:
            if ssrc not in self.decoders:
                self.decoders[ssrc] = OpusDecoder()
            heard = self.decoders[ssrc].decode(sound)
        except Exception as error:
            self.warn("error", f"Opus decoding failed. Error: {error}")
            return
        pieces = [heard[i : i + FRAME] for i in range(0, len(heard) - FRAME + 1, FRAME)]
        with self.lock:
            self.waiting[ssrc] = [*self.waiting.get(ssrc, []), *pieces][-WAITING_FRAMES:]

    def sender_report(self, now: float) -> bytes:
        header = struct.pack(">BBHI", 0x80, 200, 6, self.ssrc)
        body = struct.pack(">IIIII", int(now) + EPOCH_1900, int((now % 1) * (1 << 32)), 0, 0, 0)
        self.sent += 1
        counter = struct.pack(">I", self.sent)
        return header + self.seal(body, header, counter.ljust(self.nonce_size, b"\x00"), self.key) + counter

    def report(self) -> None:
        while self.running:
            try:
                self.udp.send(self.sender_report(time.time()))
            except OSError:
                return
            time.sleep(REPORT_SECONDS)

    def collect(self) -> None:
        cutter = shared.SpeechCutter()
        while self.running:
            now = time.time()
            with self.lock:
                ready, self.waiting = self.waiting, {}
            for ssrc, frames in ready.items():
                self.frames += cutter.feed(ssrc, frames, now)
            for ssrc, frames, started in cutter.finished(now):
                self.on_heard(self.speakers.get(ssrc), frames, started)
            time.sleep(COLLECT_SECONDS)
