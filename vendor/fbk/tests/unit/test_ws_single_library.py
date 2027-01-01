"""ws_connect has one way out: curl_cffi, or a clear error.

A curl_cffi build with no sync WS API raises WebSocketUnsupportedError and
opens nothing. A genuine handshake/network failure escapes untouched. No
second WebSocket library is ever tried, because it would show the same
account with a second identity.

Unit (offline): curl_cffi's Session is swapped for stubs at the resolved
binding and every socket connect is refused; no network.

Note: the patch targets ``curl_cffi.requests.Session`` itself — the one
object every binding style (module-top import or in-function lazy
import) resolves through.
"""
from __future__ import annotations

import socket
from types import SimpleNamespace

import pytest

import realtime.ws as ws_module

COOKIES = {"c_user": "1", "xs": "x"}
HEADERS = {"Origin": "https://www.facebook.com"}


class _StubSession:
    """A curl_cffi Session look-alike whose ws_connect fails on demand."""

    def __init__(self, *, ws_connect=None, close_error=None):
        # the jar update must succeed — only ws_connect is under test
        self.cookies = SimpleNamespace(update=lambda *a, **k: None)
        self.closed = 0
        self._close_error = close_error
        if ws_connect is not None:
            self.ws_connect = ws_connect

    def close(self):
        self.closed += 1
        if self._close_error:
            raise self._close_error


def _raising(exc):
    def ws_connect(*args, **kwargs):
        raise exc
    return ws_connect


@pytest.fixture
def connects(monkeypatch):
    """Record and refuse every socket connect made during the test."""
    made: list[object] = []

    def refuse(self, address):
        made.append(address)
        raise AssertionError(f"a socket was opened to {address!r}")

    monkeypatch.setattr(socket.socket, "connect", refuse)
    return made


def _install(monkeypatch, stub) -> None:
    """Point ws_connect's Session resolution at one pre-built stub."""
    import curl_cffi.requests as creq
    monkeypatch.setattr(creq, "Session", lambda: stub)


@pytest.mark.parametrize("stub", [
    _StubSession(),
    _StubSession(ws_connect=_raising(NotImplementedError("no sync WS"))),
    _StubSession(close_error=RuntimeError("close failed")),
], ids=["no ws_connect", "not implemented", "close fails too"])
def test_missing_ws_support_is_a_clear_error(monkeypatch, connects, stub):
    """No WS support: a named error, a released session, no connection."""
    _install(monkeypatch, stub)
    with pytest.raises(ws_module.WebSocketUnsupportedError,
                       match="no connection was made: install curl_cffi"):
        ws_module.ws_connect("wss://edge-chat.facebook.com/chat",
                             cookies=COOKIES, headers=HEADERS, timeout=3.0)
    assert stub.closed == 1
    assert connects == []


@pytest.mark.parametrize("exc", [
    ConnectionError("connection refused"),
    TimeoutError("handshake timed out"),
    RuntimeError("curl handle exploded"),
    OSError("network unreachable"),
    AttributeError("a bug, not a missing API"),
])
def test_real_failures_propagate(monkeypatch, connects, exc):
    """A genuine failure escapes untouched and nothing else is tried."""
    stub = _StubSession(ws_connect=_raising(exc))
    _install(monkeypatch, stub)
    with pytest.raises(type(exc), match=str(exc)) as caught:
        ws_module.ws_connect("wss://gw", cookies=COOKIES)
    assert caught.value is exc
    assert stub.closed == 1
    assert connects == []
