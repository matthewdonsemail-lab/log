from __future__ import annotations

from typing import Any

from platformKit import timing


def instrument_requests() -> None:
    from requests.adapters import HTTPAdapter

    plain_send = HTTPAdapter.send
    if getattr(plain_send, "logTimed", False):
        return

    def timed_send(self: Any, request: Any, *args: Any, **kwargs: Any) -> Any:
        if not timing.active():
            return plain_send(self, request, *args, **kwargs)
        sent = timing.sent_of({"headers": dict(request.headers or {}), "data": request.body if isinstance(request.body, (str, bytes)) else None})
        with timing.span(f"http {str(request.method).upper()} {timing.name_of_url(request.url)}", **sent) as row:
            try:
                response = plain_send(self, request, *args, **kwargs)
            except Exception as error:
                row.setdefault("attrs", {})["error"] = type(error).__name__
                raise
            timing.answered(row, response, {"stream": bool(kwargs.get("stream")) or response.status_code < 400})
            return response

    timed_send.logTimed = True
    HTTPAdapter.send = timed_send
