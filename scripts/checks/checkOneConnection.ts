import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";
import { PLATFORMS } from "../../src/cli/runner/helpers/platforms.ts";

const root = join(import.meta.dir, "..", "..");
const ISSUES = "https://github.com/matthewdonsemail-lab/log/issues";
const ENGINE_FOLDERS: Readonly<Record<string, string>> = { facebook: "python/directApi" };
const NETWORK_MODULE = /^(node:)?(http|https|http2|net|tls|dgram)$|^(undici|axios|got|ky|node-fetch|ws|superagent|request|socks|impit|cycletls)$/;
const OUTSIDE_CLIENT = "wreq-js";

export interface Finding {
  file: string;
  line: number;
  kind: "connection" | "swap" | "subclass" | "library";
  what: string;
}

export interface Exception {
  file: string;
  uses: readonly string[];
  reason: string;
}

export const NEVER_CONNECT: readonly string[] = ["Cryptodome", "PIL", "av", "bs4", "browserforge", "certifi", "chat_xdk", "cryptography", "dave", "filetype", "imageio_ffmpeg", "js2py_", "moviepy", "myuri", "nacl", "numpy", "orjson", "pydantic", "pyotp", "screeninfo", "simplejson", "soundcard", "soundfile", "tzlocal", "ujson", "webvtt", "win32clipboard", "win32con", "win32gui"];

export const JUDGED_BY_USE: readonly string[] = ["aiohttp", "httpx", "python_socks", "requests", "socks", "urllib3", "websocket", "websockets"];

export const ROUTED_LIBRARIES: Readonly<Record<string, string>> = {
  camoufox: "the account's browser, which opens through python/browser/proxyGate.py",
  curl_adapter: "carries instagrapi's requests sessions over curl_cffi",
  curl_cffi: "the one client, held to the account's route by python/identity/accountRoute.py",
  m3u8: "reads playlist text that twikit already fetched with its own session",
  playwright: "drives the account's browser, which opens through python/browser/proxyGate.py",
};

export const EXCEPTIONS: readonly Exception[] = [
  {
    file: "python/identity/accountRoute.py",
    uses: ["connection socket.socket", "swap socket.getaddrinfo", "swap socket.socket.connect", "swap socket.socket.connect_ex", "swap curl_cffi.requests.Session.request", "swap curl_cffi.requests.AsyncSession.request", "swap curl_cffi.requests.Session.ws_connect", "swap curl_cffi.requests.AsyncSession.ws_connect"],
    reason: "the route itself: it gives every curl_cffi call the account's proxy and refuses any socket that would go around it",
  },
  {
    file: "python/identity/browserIdentity.py",
    uses: ["swap curl_cffi.requests.Session.request", "swap curl_cffi.requests.AsyncSession.request"],
    reason: "the identity itself: it puts the account's browser on every curl_cffi call",
  },
  {
    file: "python/platformKit/timing.py",
    uses: ["swap curl_cffi.requests.Session.request", "swap curl_cffi.requests.AsyncSession.request"],
    reason: "times each curl_cffi call and passes it on unchanged",
  },
  { file: "python/instagramApi/host.py", uses: ["connection socket.create_connection"], reason: "asks Log's own Instagram host on 127.0.0.1" },
  { file: "python/twitterApi/host.py", uses: ["connection socket.create_connection"], reason: "asks Log's own X host on 127.0.0.1" },
  { file: "src/twitter/account/session/helpers/hostClient.ts", uses: ["connection node:net"], reason: "asks Log's own X host on 127.0.0.1" },
  { file: "python/twitterApi/engine.py", uses: ["swap client.gql.create_tweet"], reason: "keeps a copy of X's answer to a post; the call still goes through twikit's own session" },
  { file: "python/telegramApi/engine.py", uses: ["swap telegramClient.SESSION_PATH", "swap telegramClient.Store.save"], reason: "where the saved session is kept and how it is written; no networking" },
  { file: "vendor/telegramClient/telegramClient.py", uses: ["connection socket.create_connection"], reason: "Telegram speaks MTProto over a raw socket, not HTTP; accountRoute.py refuses the socket when the account has a proxy, so it never goes around it" },
  { file: "vendor/instagrapi/instagrapi/realtime/mqttot.py", uses: ["connection socks", "connection socket.create_connection"], reason: "Instagram's live watch speaks MQTT over a raw socket, not HTTP; it takes the client's proxy, and accountRoute.py refuses it without one when the account has a proxy" },
  { file: "vendor/instagrapi/instagrapi/mixins/private.py", uses: ["connection requests.Session"], reason: "carried by curl_cffi through create_curl_h2_adapter" },
  { file: "vendor/instagrapi/instagrapi/mixins/public.py", uses: ["connection requests.Session"], reason: "carried by curl_cffi through BrowserCurlAdapter" },
  { file: "vendor/instagrapi/instagrapi/mixins/graphql.py", uses: ["connection requests.Session"], reason: "instagrapi's web GraphQL session, which Log makes no call on" },
  { file: "vendor/instagrapi/instagrapi/mixins/challenge.py", uses: ["connection requests.Session"], reason: "instagrapi's checkpoint form, which Log never fills in: a checkpoint is a stop" },
  { file: "vendor/instagrapi/instagrapi/mixins/photo.py", uses: ["connection requests.get"], reason: "instagrapi's photo download, which Log doesn't call" },
  { file: "vendor/instagrapi/instagrapi/mixins/video.py", uses: ["connection requests.get"], reason: "instagrapi's video download, which Log doesn't call" },
  { file: "vendor/instagrapi/instagrapi/mixins/track.py", uses: ["connection requests.get"], reason: "instagrapi's music download, which Log doesn't call" },
  { file: "vendor/instagrapi/instagrapi/image_util.py", uses: ["connection requests.get"], reason: "fetches a picture given as a web address; Log only gives it files" },
  { file: "vendor/instagrapi/instagrapi/utls_build.py", uses: ["connection requests.get"], reason: "instagrapi's installer for a transport Log doesn't use; never run by the client" },
  { file: "vendor/reverseChud/src/capsolver.ts", uses: ["connection fetch"], reason: "reverseChud's captcha service client, which Log doesn't use: a person solves captchas" },
  { file: "python/discordApi/browserRest.py", uses: ["subclass endcord.discord.Discord"], reason: "until Discord's own REST client lands in place of this subclass" },
  { file: "vendor/endcord/endcord/discord.py", uses: ["connection http.client", "connection python_socks"], reason: "until Discord's own REST client lands; browserRest.py refuses every connection it would open" },
  { file: "python/discordApi/voiceRoom.py", uses: ["subclass endcord.voice.CallHandler", "subclass endcord.voice.Gateway", "swap endcord.opus.load_libopus", "swap endcord.opus.logOpusReady"], reason: `until ${ISSUES}/22 lands` },
  { file: "vendor/endcord/endcord/voice.py", uses: ["connection websocket", "connection socket.socket"], reason: `until ${ISSUES}/22 lands` },
  { file: "vendor/endcord/endcord/socks.py", uses: ["connection socket.socket"], reason: `until ${ISSUES}/22 lands` },
  { file: "vendor/endcord/endcord/peripherals.py", uses: ["connection http.client", "connection python_socks"], reason: "endcord's helpers for its terminal app, which Log doesn't call; gone once nothing imports endcord" },
  { file: "python/instagramApi/engine.py", uses: ["swap client._voice_rupload"], reason: `until ${ISSUES}/24 lands` },
  { file: "vendor/instagrapi/instagrapi/mixins/direct.py", uses: ["connection requests.Session"], reason: `until ${ISSUES}/24 lands` },
  { file: "vendor/fbk/src/realtime/ws.py", uses: ["connection websockets"], reason: `until ${ISSUES}/25 lands` },
];

export const keyOf = (one: Pick<Finding, "kind" | "what">): string => `${one.kind} ${one.what}`;

export function engineFolder(platform: string): string {
  return ENGINE_FOLDERS[platform] ?? `python/${platform}Api`;
}

function files(folder: string): string[] {
  const full = join(root, folder);
  if (!existsSync(full)) return [];
  return (readdirSync(full, { recursive: true }) as string[]).map((file) => join(full, file)).filter((file) => /\.tsx?$/.test(file) && !/(\.test\.tsx?|\.d\.ts)$/.test(file) && statSync(file).isFile());
}

const importsOf = (source: ts.SourceFile): ts.ImportDeclaration[] => source.statements.filter(ts.isImportDeclaration);
const targetOf = (node: ts.ImportDeclaration): string => (node.moduleSpecifier as ts.StringLiteral).text;

function namesFromLibraries(source: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const node of importsOf(source)) {
    if (targetOf(node) !== OUTSIDE_CLIENT && !targetOf(node).includes("vendor/")) continue;
    const clause = node.importClause;
    if (clause?.name) names.add(clause.name.text);
    const bound = clause?.namedBindings;
    if (bound && ts.isNamespaceImport(bound)) names.add(bound.name.text);
    if (bound && ts.isNamedImports(bound)) for (const one of bound.elements) names.add(one.name.text);
  }
  return names;
}

const firstName = (node: ts.Expression): string => (ts.isPropertyAccessExpression(node) ? firstName(node.expression) : ts.isIdentifier(node) ? node.text : "");

export function typescriptFindings(name: string, text: string): Finding[] {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  const fromLibrary = namesFromLibraries(source);
  const found: Finding[] = [];
  const add = (kind: Finding["kind"], what: string, node: ts.Node): void => {
    if (!found.some((one) => one.kind === kind && one.what === what)) found.push({ file: name, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, kind, what });
  };
  const imported = (target: ts.Node | undefined, node: ts.Node): void => {
    if (target && ts.isStringLiteral(target) && NETWORK_MODULE.test(target.text)) add("connection", target.text, node);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) imported(node.moduleSpecifier, node);
    if (ts.isExportDeclaration(node) && !node.isTypeOnly) imported(node.moduleSpecifier, node);
    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === "require") imported(node.arguments[0], node);
      if (/^Bun\.(connect|udpSocket)$/.test(node.expression.getText(source))) add("connection", node.expression.getText(source), node);
      if (ts.isIdentifier(node.expression) && node.expression.text === "fetch") add("connection", "fetch", node);
      if (node.arguments.some((one) => ts.isIdentifier(one) && one.text === "fetch")) add("connection", "fetch", node);
    }
    if (ts.isPropertyAccessExpression(node) && node.getText(source) === "globalThis.fetch") add("connection", "fetch", node);
    if ((ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node) || ts.isParameter(node)) && node.initializer && ts.isIdentifier(node.initializer) && node.initializer.text === "fetch") add("connection", "fetch", node);
    if (ts.isNewExpression(node) && /^(WebSocket|EventSource|XMLHttpRequest)$/.test(node.expression.getText(source))) add("connection", node.expression.getText(source), node);
    if (ts.isHeritageClause(node) && node.token === ts.SyntaxKind.ExtendsKeyword && ts.isClassLike(node.parent)) for (const one of node.types) if (fromLibrary.has(firstName(one.expression))) add("subclass", one.expression.getText(source), node);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(node.left) && fromLibrary.has(firstName(node.left))) add("swap", node.left.getText(source), node);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

export function typescriptOf(platform: string): Record<string, string> {
  const texts: Record<string, string> = {};
  const queue = files(`src/${platform}`);
  while (queue.length) {
    const file = queue.pop()!;
    const name = relative(root, file).replace(/\\/g, "/");
    if (texts[name] !== undefined) continue;
    texts[name] = readFileSync(file, "utf8");
    for (const match of texts[name].matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      const base = join(dirname(file), match[1]);
      const next = [base, base.replace(/\.js$/, ".ts"), `${base}.ts`, join(base, "index.ts")].find((one) => existsSync(one) && statSync(one).isFile());
      if (next && relative(root, next).replace(/\\/g, "/").startsWith("vendor/")) queue.push(next);
    }
  }
  return texts;
}

interface PythonAnswer {
  files: string[];
  outside: Record<string, string>;
  findings: Finding[];
}

function python(): string {
  if (process.env.LOG_PYTHON) return process.env.LOG_PYTHON;
  const local = join(root, ".env.local");
  const line = existsSync(local) ? readFileSync(local, "utf8").split(/\r?\n/).find((one) => one.startsWith("LOG_PYTHON=")) : undefined;
  return line ? line.slice("LOG_PYTHON=".length).replace(/^"|"$/g, "") : "python";
}

export function pythonAnswers(platforms: readonly string[]): Record<string, PythonAnswer> {
  const folders = Object.fromEntries(platforms.map((platform) => [platform, engineFolder(platform)]));
  const run = spawnSync(python(), [join(root, "python", "checks", "ownConnections.py"), JSON.stringify(folders)], { windowsHide: true, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`python/checks/ownConnections.py failed: ${run.stderr || run.error?.message || "no answer"}`);
  return JSON.parse(run.stdout) as Record<string, PythonAnswer>;
}

export function libraryProblems(outside: Readonly<Record<string, string>>): string[] {
  const known = [...NEVER_CONNECT, ...Object.keys(ROUTED_LIBRARIES)];
  const fresh = Object.entries(outside).filter(([name]) => !known.includes(name) && !JUDGED_BY_USE.includes(name)).map(([name, at]) => `${at}: ${name} is a package this check hasn't met. If it opens connections, use python/identity/accountRoute.py instead; if it never does, add it to NEVER_CONNECT`);
  const gone = known.filter((name) => !(name in outside)).map((name) => `${name} is listed in this check but no platform imports it any more: take it out`);
  return [...fresh, ...gone];
}

export function connectionProblems(findings: readonly Finding[], exceptions: readonly Exception[] = EXCEPTIONS): string[] {
  const problems: string[] = [];
  const met = new Set<string>();
  const listed = new Set(exceptions.flatMap((one) => one.uses.map((use) => `${one.file}|${use}`)));
  for (const one of findings) {
    const key = `${one.file}|${keyOf(one)}`;
    if (listed.has(key)) {
      met.add(key);
      continue;
    }
    const said = one.kind === "connection" ? `opens its own connection (${one.what})` : one.kind === "swap" ? `swaps ${one.what} from outside the library` : `subclasses ${one.what} from outside the library`;
    problems.push(`${one.file}:${one.line}: ${said}. Build the curl_cffi session into the client itself, with the account's identity and route, or list it in EXCEPTIONS with a reason`);
  }
  for (const one of exceptions) {
    if (!one.reason.trim()) problems.push(`${one.file}: an exception needs a reason`);
    for (const use of one.uses) if (!met.has(`${one.file}|${use}`)) problems.push(`${one.file}: the exception "${use}" no longer matches anything: take it out of EXCEPTIONS`);
  }
  return problems;
}

if (import.meta.main) {
  const problems: string[] = [];
  const answers = pythonAnswers(PLATFORMS);
  const findings: Finding[] = [];
  const outside: Record<string, string> = {};
  const seen = new Set<string>();
  for (const platform of PLATFORMS) {
    if (!answers[platform].files.some((file) => file === `${engineFolder(platform)}/engine.py`)) problems.push(`${platform}: Log lists it, but ${engineFolder(platform)}/engine.py isn't there to read`);
    Object.assign(outside, answers[platform].outside);
    const own = Object.entries(typescriptOf(platform)).flatMap(([name, text]) => typescriptFindings(name, text));
    for (const file of answers[platform].files) seen.add(file);
    for (const one of [...answers[platform].findings, ...own]) if (!findings.some((have) => have.file === one.file && keyOf(have) === keyOf(one))) findings.push(one);
  }
  problems.push(...libraryProblems(outside), ...connectionProblems(findings));
  if (problems.length) {
    console.error(`oneConnection: ${problems.length} problem(s) (${ISSUES}/27):\n${problems.map((problem) => `  ${problem}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`oneConnection: ${PLATFORMS.length} platforms, ${seen.size} Python files and their TypeScript, each goes out only through its own client on the account's route; ${EXCEPTIONS.length} listed exceptions all still apply.`);
}
