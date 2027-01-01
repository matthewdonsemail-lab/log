import ast
import json
import sys
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WHOLE_CLIENTS = ("httpx", "aiohttp", "websockets", "websocket", "urllib.request", "http.client", "pycurl", "tls_client", "httpcloak", "primp", "rnet", "smtplib", "imaplib", "poplib", "ftplib", "telnetlib", "xmlrpc.client", "socks", "python_socks", "aiohttp_socks")
OPENERS = {
    "requests": {"get", "post", "put", "patch", "delete", "head", "options", "request", "Session", "session", "sessions", "api"},
    "urllib3": {"PoolManager", "ProxyManager", "HTTPConnectionPool", "HTTPSConnectionPool", "connection_from_url", "proxy_from_url", "request", "connection", "connectionpool", "poolmanager", "contrib"},
    "socket": {"socket", "create_connection", "socketpair", "fromfd", "SocketType"},
    "asyncio": {"open_connection", "open_unix_connection"},
    "ssl": {"wrap_socket"},
}
LOOP_OPENERS = {"create_datagram_endpoint", "sock_connect"}
WATCHED = ("curl_cffi", "requests", "urllib3", "socket", "ssl", "http", "urllib", "asyncio", "httpx", "aiohttp", "websocket", "websockets")


def packages():
    for folder in sorted((ROOT / "vendor").iterdir()):
        if folder.is_dir():
            yield folder.name, [folder / "src", folder] if (folder / "src").is_dir() else [folder]


@cache
def holds(root, top):
    return (root / f"{top}.py").is_file() or (root / top).is_dir() and any((root / top).rglob("*.py"))


@cache
def module_files(roots, name):
    parts = name.split(".")
    for root in roots:
        if not holds(root, parts[0]):
            continue
        if parts[-1] == "*":
            return sorted(root.joinpath(*parts[:-1]).glob("*.py"))
        found = []
        for size in range(1, len(parts) + 1):
            place = root.joinpath(*parts[:size])
            for file in (place / "__init__.py", place.with_suffix(".py")):
                if file.is_file():
                    found.append(file)
                    break
        return found
    return None


class Source:
    def __init__(self, path, root):
        self.path = path
        self.root = root
        self.name = path.relative_to(ROOT).as_posix()
        self.nodes = list(ast.walk(ast.parse(path.read_bytes())))
        self.modules = []
        self.names = {}
        self.findings = []
        self.texts = set()
        for node in self.nodes:
            self.read_import(node)
            if isinstance(node, ast.Constant) and isinstance(node.value, str) and len(node.value) < 200:
                self.texts.update(node.value.split("/"))
        self.connections()
        self.opened = self.findings

    def package(self):
        parts = list(self.path.relative_to(self.root).with_suffix("").parts)
        return parts[:-1]

    def read_import(self, node):
        if isinstance(node, ast.Import):
            for one in node.names:
                self.modules.append((one.name, node.lineno))
                self.names[one.asname or one.name.split(".")[0]] = one.name if one.asname else one.name.split(".")[0]
        elif isinstance(node, ast.ImportFrom):
            base = node.module or ""
            if node.level:
                package = self.package()
                base = ".".join([*package[: len(package) - node.level + 1], *([base] if base else [])])
            self.modules.append((base, node.lineno))
            for one in node.names:
                self.modules.append((f"{base}.{one.name}", node.lineno))
                self.names[one.asname or one.name] = f"{base}.{one.name}"
        elif isinstance(node, ast.Call) and node.args:
            called = node.func.attr if isinstance(node.func, ast.Attribute) else getattr(node.func, "id", "")
            name = node.args[0].values[0] if isinstance(node.args[0], ast.JoinedStr) and node.args[0].values else node.args[0]
            if called in ("import_module", "__import__") and isinstance(name, ast.Constant) and isinstance(name.value, str):
                self.modules.append((name.value if name is node.args[0] else f"{name.value.rpartition('.')[0]}.*", node.lineno))

    def full(self, node):
        parts = []
        while isinstance(node, ast.Attribute):
            parts.append(node.attr)
            node = node.value
        if not isinstance(node, ast.Name) or node.id not in self.names:
            return ""
        return ".".join([self.names[node.id], *reversed(parts)])

    def add(self, kind, line, what):
        if (kind, what) not in {(one["kind"], one["what"]) for one in self.findings}:
            self.findings.append({"file": self.name, "line": line, "kind": kind, "what": what})

    def connections(self):
        for module, line in self.modules:
            client = next((one for one in WHOLE_CLIENTS if module == one or module.startswith(f"{one}.")), None)
            if client:
                self.add("connection", line, client)
            top, _, rest = module.partition(".")
            if rest.split(".")[0] in OPENERS.get(top, ()):
                self.add("connection", line, f"{top}.{rest.split('.')[0]}")
        written = [part for node in self.nodes for part in (getattr(node, "annotation", None), getattr(node, "returns", None)) if isinstance(part, ast.AST)]
        types_only = {id(part) for one in written for part in ast.walk(one)}
        for node in self.nodes:
            if isinstance(node, ast.Attribute) and id(node) not in types_only:
                top, _, rest = self.full(node).partition(".")
                if rest.split(".")[0] in OPENERS.get(top, ()):
                    self.add("connection", node.lineno, f"{top}.{rest.split('.')[0]}")
                elif node.attr in LOOP_OPENERS:
                    self.add("connection", node.lineno, f"loop.{node.attr}")

    def swaps(self, library_of):
        local = {node.name for node in self.nodes if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))}
        for node in self.nodes:
            if isinstance(node, ast.ClassDef):
                for base in node.bases:
                    library = library_of(self.full(base))
                    if library:
                        self.add("subclass", node.lineno, f"{self.full(base)}")
            targets = node.targets if isinstance(node, ast.Assign) else [node.target] if isinstance(node, (ast.AugAssign, ast.AnnAssign)) else []
            value = getattr(node, "value", None)
            if isinstance(node, ast.Call) and getattr(node.func, "id", "") == "setattr" and len(node.args) == 3:
                named = node.args[1].value if isinstance(node.args[1], ast.Constant) else "?"
                targets, value = [ast.Attribute(value=node.args[0], attr=str(named), ctx=ast.Store())], node.args[2]
            for target in targets:
                if not isinstance(target, ast.Attribute):
                    continue
                place = self.full(target)
                if place and library_of(place):
                    self.add("swap", node.lineno, place)
                elif not place and not (isinstance(target.value, ast.Name) and target.value.id in ("self", "cls")):
                    bound = isinstance(value, ast.Call) and self.full(value.func) in ("types.MethodType", "functools.partial")
                    replaced = isinstance(value, ast.Lambda) or isinstance(value, ast.Name) and value.id in local
                    if bound or replaced:
                        self.add("swap", node.lineno, ast.unparse(target))


source_of = cache(Source)


def vendored(vendors, top):
    if top in sys.stdlib_module_names:
        return []
    return [name for name, roots in vendors.items() if any(holds(root, top) for root in roots)]


def walk(entries, vendors, named):
    python = ROOT / "python"
    library_roots = [root for name in sorted(named) for root in vendors[name]]
    seen, outside, asked, queue = {}, {}, set(), [(file, python) for file in entries]
    while queue:
        path, root = queue.pop()
        if path in seen:
            continue
        source = seen[path] = source_of(path, root)
        own = (python, *library_roots) if root == python else (root, *(one for one in library_roots if one != root), python)
        for module, line in source.modules:
            files = module_files(own, module) if module else []
            if files is None:
                top = module.split(".")[0]
                outside.setdefault(top, f"{source.name}:{line}")
                asked.update(vendored(vendors, top))
            for file in files or []:
                queue.append((file, next(one for one in own if one in file.parents)))
    asked.update(name for source in seen.values() if source.root == python for name in source.texts & set(vendors))
    if not asked <= named:
        return walk(entries, vendors, named | asked)
    return seen, outside, (python, *library_roots)


def report(entries, vendors):
    seen, outside, roots = walk(entries, vendors, frozenset())
    python = roots[0]

    def library_of(name):
        top = name.split(".")[0]
        if top in WATCHED:
            return True
        home = next((root for root in roots if top and holds(root, top)), python)
        return home != python

    findings = []
    for source in seen.values():
        source.findings = list(source.opened)
        if source.root == python:
            source.swaps(library_of)
        findings.extend(source.findings)
    return {
        "files": sorted(source.name for source in seen.values()),
        "outside": {name: at for name, at in sorted(outside.items()) if name not in sys.stdlib_module_names and name != "__main__"},
        "findings": findings,
    }


def skipped(file):
    return file.name.startswith("test_") or file.name.endswith("Test.py")


def main(platforms):
    vendors = dict(packages())
    out = {}
    for platform, folder in platforms.items():
        entries = [file for file in sorted((ROOT / folder).rglob("*.py")) if not skipped(file)]
        out[platform] = report(entries, vendors)
    print(json.dumps(out))


if __name__ == "__main__":
    main(json.loads(sys.argv[1]))
