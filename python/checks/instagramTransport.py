from __future__ import annotations

import ast
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "python" / "instagramApi" / "engine.py"
VENDOR = ROOT / "vendor" / "instagrapi"
FORBIDDEN_IMPORTS = ("requests", "httpx", "aiohttp", "urllib.request", "urllib3", "websockets", "http.client")
OTHER_CLIENTS = {"requests", "httpx", "aiohttp", "urllib3", "http"}
REALTIME_SOCKET = "edge-mqtt.facebook.com MQTT, a raw TLS socket: not HTTP, so outside curl_cffi like Discord's gateway and X Chat's socket"


def engine_problems() -> list[str]:
    tree = ast.parse(ENGINE.read_text(encoding="utf-8"))
    problems: list[str] = []
    transport = None
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "TRANSPORT" for t in node.targets):
            transport = node.value.value if isinstance(node.value, ast.Constant) else None
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.name.split(".")[0] in {f.split(".")[0] for f in FORBIDDEN_IMPORTS}:
                    problems.append(f"{ENGINE.name}:{node.lineno} imports {alias.name}: the engine reaches Instagram only through instagrapi's curl transports")
        if isinstance(node, ast.ImportFrom) and node.module and any(node.module == f or node.module.startswith(f + ".") for f in FORBIDDEN_IMPORTS):
            problems.append(f"{ENGINE.name}:{node.lineno} imports from {node.module}: the engine reaches Instagram only through instagrapi's curl transports")
    if transport != "curl":
        problems.append(f"{ENGINE.name}: TRANSPORT is {transport!r}, it must be 'curl'")
    calls = [n for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == "set_retry_config"]
    if not calls:
        problems.append(f"{ENGINE.name}: client_of never calls set_retry_config, so instagrapi picks its own transports")
    for call in calls:
        given = {k.arg: k.value for k in call.keywords}
        for name in ("private_transport", "public_transport"):
            value = given.get(name)
            if not (isinstance(value, ast.Name) and value.id == "TRANSPORT"):
                problems.append(f"{ENGINE.name}:{call.lineno} set_retry_config must pass {name}=TRANSPORT")
    return problems


def client_problems() -> list[str]:
    sys.path.insert(0, str(VENDOR))
    sys.path.insert(0, str(ROOT / "python"))
    from instagramApi import engine

    client = engine.client_of()
    problems: list[str] = []
    for side in ("private", "public"):
        session = getattr(client, side)
        adapters = {prefix: type(adapter).__name__ for prefix, adapter in getattr(session, "adapters", {}).items()}
        if not adapters or not all("Curl" in name for name in adapters.values()):
            problems.append(f"instagrapi's {side} session isn't on curl_cffi: {adapters or type(session).__name__}")
    return problems


def swap_problems() -> list[str]:
    tree = ast.parse(ENGINE.read_text(encoding="utf-8"))
    targets = [t for n in ast.walk(tree) if isinstance(n, ast.Assign) for t in n.targets]
    return [
        f"{ENGINE.name}:{t.lineno} replaces client.{t.attr} while Log runs: change vendor/instagrapi instead"
        for t in targets
        if isinstance(t, ast.Attribute) and isinstance(t.value, ast.Name) and t.value.id == "client"
    ]


def upload_source_problems() -> list[str]:
    problems: list[str] = []
    for path in sorted((VENDOR / "instagrapi" / "mixins").glob("*.py")):
        for function in [n for n in ast.walk(ast.parse(path.read_text(encoding="utf-8"))) if isinstance(n, ast.FunctionDef)]:
            if not any(isinstance(n, ast.Constant) and "rupload" in str(n.value) for n in ast.walk(function)):
                continue
            for node in ast.walk(function):
                imported = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module or ""] if isinstance(node, ast.ImportFrom) else []
                called = ast.unparse(node.func) if isinstance(node, ast.Call) else ""
                if any(name.split(".")[0] in OTHER_CLIENTS for name in imported) or called.split(".")[0] in OTHER_CLIENTS:
                    problems.append(f"{path.name}:{node.lineno} {function.name} opens its own connection for an upload: use self._upload_session or self.private")
    return problems


def upload_call_problems() -> list[str]:
    from unittest.mock import patch

    from instagramApi import engine
    from instagrapi import transports
    from requests import Response
    from requests.adapters import HTTPAdapter

    client = engine.client_of()
    sent: list[str] = []
    plain: list[str] = []

    def answer(request: object) -> Response:
        response = Response()
        response.status_code, response._content, response.request = 200, b'{"offset": 0, "media_id": 1}', request
        response.url = request.url
        return response

    def on_curl(adapter: object, request: object, **_: object) -> Response:
        sent.append(request.url)
        return answer(request)

    def on_requests(adapter: object, request: object, **_: object) -> Response:
        plain.append(request.url)
        return answer(request)

    uploads = {
        "messenger_image": lambda: client._photo_rupload(b"photo", "1"),
        "messenger_video": lambda: client._video_rupload(b"video", "1", "1"),
        "messenger_audio": lambda: client._voice_rupload(b"voice", "1", 1),
    }
    problems: list[str] = []
    with patch.object(transports._CurlH2Adapter, "send", on_curl), patch.object(HTTPAdapter, "send", on_requests):
        for name, upload in uploads.items():
            sent.clear()
            plain.clear()
            upload()
            if plain or not sent or not all(f"/{name}/" in url for url in sent):
                problems.append(f"the {name} upload isn't on instagrapi's curl transport")
    return problems


def report() -> dict:
    problems = engine_problems() + swap_problems() + upload_source_problems()
    try:
        problems += client_problems() + upload_call_problems()
    except Exception as error:
        problems.append(f"instagrapi's client couldn't be built the engine's way: {type(error).__name__}: {error}")
    return {"ok": not problems, "problems": problems, "exception": REALTIME_SOCKET}


def main(argv: list[str]) -> int:
    mode = argv[1] if len(argv) > 1 else "--check"
    out = report()
    print(json.dumps(out, indent=2))
    if mode == "--check":
        return 0 if out["ok"] else 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
