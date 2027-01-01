from __future__ import annotations

import ipaddress
import socket
import struct
from typing import Any
from urllib.parse import unquote, urlsplit

from identity import accountRoute

ANSWER_SECONDS = 10.0
IPV4, NAMED, IPV6 = 1, 3, 4
NO_SIGN_IN, WITH_PASSWORD = 0, 2
UDP_ASSOCIATE = 3


def refused(detail: str) -> accountRoute.RouteError:
    return accountRoute.RouteError("proxyNoUdp", f"{detail}, so the sound can't follow the account's route and nothing was sent without it")


def packed(host: str, port: int) -> bytes:
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        name = host.encode("idna")
        return bytes([NAMED, len(name)]) + name + struct.pack(">H", port)
    return bytes([IPV4 if address.version == 4 else IPV6]) + address.packed + struct.pack(">H", port)


def header_size(kind: int, first: int) -> int:
    return {IPV4: 4, NAMED: 1 + first, IPV6: 16}[kind] + 2


class SocksUdp:
    def __init__(self, proxy: str) -> None:
        parts = urlsplit(proxy)
        self.proxy = (str(parts.hostname), int(parts.port or 0))
        self.user = unquote(parts.username or "").encode()
        self.password = unquote(parts.password or "").encode()
        self.control = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.sound = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.target = b""
        try:
            self.control.settimeout(ANSWER_SECONDS)
            self.control.connect(self.proxy)
            self.sign_in()
            self.relay = self.associate()
        except accountRoute.RouteError:
            self.close()
            raise
        except OSError as error:
            self.close()
            raise refused(f"the account's proxy didn't open a path for UDP ({str(error)[:120]})") from error

    def read(self, size: int) -> bytes:
        held = b""
        while len(held) < size:
            more = self.control.recv(size - len(held))
            if not more:
                raise refused("the account's proxy closed the connection when asked for UDP")
            held += more
        return held

    def sign_in(self) -> None:
        offered = bytes([NO_SIGN_IN, WITH_PASSWORD]) if self.user else bytes([NO_SIGN_IN])
        self.control.sendall(bytes([5, len(offered)]) + offered)
        picked = self.read(2)[1]
        if picked == WITH_PASSWORD and self.user:
            self.control.sendall(b"\x01" + bytes([len(self.user)]) + self.user + bytes([len(self.password)]) + self.password)
            if self.read(2)[1] != 0:
                raise refused("the account's proxy didn't accept its user name and password")
        elif picked != NO_SIGN_IN:
            raise refused("the account's proxy asked for a sign-in Log has no answer for")

    def associate(self) -> tuple[str, int]:
        self.control.sendall(bytes([5, UDP_ASSOCIATE, 0]) + packed("0.0.0.0", 0))
        _, said, _, kind = self.read(4)
        if said != 0:
            raise refused(f"the account's proxy doesn't carry UDP (it answered {said})")
        first = self.read(1)
        rest = first + self.read(header_size(kind, first[0]) - 1)
        port = struct.unpack(">H", rest[-2:])[0]
        host = rest[1:-2].decode() if kind == NAMED else str(ipaddress.ip_address(rest[:-2]))
        if host in ("0.0.0.0", "::"):
            host = self.control.getpeername()[0]
        return host, port

    def connect(self, address: tuple[str, int]) -> None:
        self.target = b"\x00\x00\x00" + packed(*address)

    def settimeout(self, seconds: float | None) -> None:
        self.sound.settimeout(seconds)

    def send(self, data: bytes) -> int:
        self.sound.sendto(self.target + data, self.relay)
        return len(data)

    def recv(self, size: int) -> bytes:
        while True:
            packet, sender = self.sound.recvfrom(size + 262)
            if sender[1] == self.relay[1] and len(packet) > 5 and packet[2] == 0 and packet[3] in (IPV4, NAMED, IPV6):
                return packet[4 + header_size(packet[3], packet[4]):]

    def close(self) -> None:
        self.sound.close()
        self.control.close()


def open_udp(address: tuple[str, int] | None = None) -> Any:
    proxy = accountRoute.proxy()
    if not proxy:
        path: Any = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    elif urlsplit(proxy).scheme == "socks5h":
        path = SocksUdp(proxy)
    else:
        raise refused(f"the account's proxy is {urlsplit(proxy).scheme}, and only a SOCKS5 proxy can carry UDP")
    if address:
        path.connect(address)
    return path


def udp_problem() -> str | None:
    try:
        open_udp().close()
    except accountRoute.RouteError as error:
        return error.detail
    return None
