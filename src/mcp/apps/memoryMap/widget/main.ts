import { App as HostApp, applyDocumentTheme } from "@modelcontextprotocol/ext-apps";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { HARNESS_KIT_COLOURS, HARNESS_LOOKS, MEMORY_MAP_ASK_MAX, MEMORY_MAP_ASK_MESSAGE, MEMORY_MAP_DATA_ID, MEMORY_MAP_KIT_PARTS, MEMORY_MAP_READY_MESSAGE, MEMORY_MAP_READY_MS, MEMORY_MAP_REFRESH_MS, MEMORY_MAP_TOOL } from "../types.ts";
import type { HarnessLook } from "../types.ts";

interface MapView {
  url: string;
  rev: string;
  ask: Record<string, unknown>;
  still: boolean;
  search?: string;
  data?: Record<string, unknown>;
}

interface ToolAnswer {
  _meta?: Record<string, unknown>;
}

const VIEW_KEY = "log/view";
const EMPTY_WORDS = "The map can't be drawn on this computer yet. Its regions are in the chat as text.";
const FIT_POLL_MS = 60;
const FIT_TRIES = 200;

const root = document.getElementById("root") as HTMLElement;
const app = new HostApp({ name: "log memory map", version: "1.0.0" });
let shown: MapView | null = null;
let ready = false;
let theme: "light" | "dark" = "light";

const framed = (view: MapView): string => `${view.url}&theme=${theme}`;
const partOf = (id: string): string => document.getElementById(id)?.textContent ?? "";
const kitHere = (): boolean => Boolean(partOf(MEMORY_MAP_KIT_PARTS.kit));
const live = (view: MapView): boolean => Boolean(view.search && view.data && kitHere());

let hostColours: Record<string, string | undefined> = {};
let lookKey = "";

function harnessName(): string {
  const name = app.getHostVersion()?.name ?? "";
  return !name || /claude/i.test(name) ? "claudeCode" : name;
}

function lookNow(): HarnessLook | null {
  const known = HARNESS_LOOKS[harnessName()]?.[theme] ?? null;
  const primary = hostColours["--color-background-primary"];
  if (!primary) return known;
  const secondary = hostColours["--color-background-secondary"] ?? known?.card ?? primary;
  const tertiary = hostColours["--color-background-tertiary"] ?? known?.plate ?? primary;
  return { canvas: primary, card: secondary, plate: tertiary, code: tertiary, page: secondary };
}

function lookCss(look: HarnessLook | null): string {
  if (!look) return "";
  const pairs = (Object.keys(HARNESS_KIT_COLOURS) as (keyof HarnessLook)[]).flatMap((role) => HARNESS_KIT_COLOURS[role].map((name) => `${name}:${look[role]}!important`));
  return `html[data-kit-theme="${theme}"],html[data-kit-theme="${theme}"] *{${pairs.join(";")}}`;
}

function themed(context: McpUiHostContext | undefined): void {
  const next = context?.theme === "dark" ? "dark" : context?.theme === "light" ? "light" : theme;
  applyDocumentTheme(next);
  hostColours = (context?.styles?.variables ?? hostColours) as Record<string, string | undefined>;
  theme = next;
  const look = lookNow();
  const key = `${next}|${JSON.stringify(look)}`;
  if (key === lookKey) return;
  lookKey = key;
  document.documentElement.style.setProperty("--logCanvas", look?.canvas ?? "");
  if (!shown) return;
  if (live(shown)) return showLive(shown);
  const frame = root.querySelector("iframe");
  if (frame) frame.src = framed(shown);
}

function viewOf(answer: ToolAnswer | null | undefined): MapView | null {
  const view = answer?._meta?.[VIEW_KEY] as Partial<MapView> | undefined;
  if (!view || typeof view.url !== "string" || typeof view.rev !== "string") return null;
  return { url: view.url, rev: view.rev, ask: view.ask && typeof view.ask === "object" ? view.ask : {}, still: view.still === true, ...(typeof view.search === "string" ? { search: view.search } : {}), ...(view.data && typeof view.data === "object" ? { data: view.data } : {}) };
}

const json = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

const KIT_ONLY = "html,body{margin:0;background:transparent}body>:not(#kit):not(script){display:none!important}";
const CARDS_FIT = "#kit.frameHost{height:auto!important;width:auto!important}.logCardsView{position:static!important;overflow:visible!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;padding:2px 2px 6px!important;gap:10px!important}.logCardsTitle{display:none!important}html,body{height:auto!important;overflow:visible!important}";

function prelude(view: MapView): string {
  return `(function(){
try{window.localStorage.length}catch(e){var m=new Map();Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:function(k){return m.has(k)?m.get(k):null},setItem:function(k,v){m.set(k,String(v))},removeItem:function(k){m.delete(k)},clear:function(){m.clear()},key:function(i){return Array.from(m.keys())[i]||null},get length(){return m.size}}})}
try{localStorage.setItem("kitTheme",${json(theme)})}catch(e){}
var fn=function(){return Promise.resolve(undefined)};var make=function(){return new Proxy(fn,{get:function(t,k){return k==="then"?undefined:(k===Symbol.toPrimitive?function(){return ""}:make())},apply:function(){return Promise.resolve(undefined)}})};window.api=make();window.electron=make();
globalThis.__kitSearch=${json(`${view.search}&theme=${theme}`)};
globalThis.__logData=${json(view.data)};
globalThis.__kitAsset=function(){return "data:,"};
globalThis.__kitReady=new Promise(function(done){globalThis.__kitRegistered=done});
globalThis.__kitImport=async function(url){await globalThis.__kitReady;var name=String(url).split("/").pop().split("?")[0];var found=globalThis.__kitModules[name];if(found)return found;throw new Error("notInKit "+name)};
globalThis.__logAsk=function(text){parent.postMessage({${MEMORY_MAP_ASK_MESSAGE}:text},"*")};
})();`;
}

function kitPage(view: MapView): string {
  return `<!doctype html><html data-kit-theme="${theme}"><head><meta charset="utf-8"><style>${partOf(MEMORY_MAP_KIT_PARTS.css)}</style><style>${KIT_ONLY}${view.still ? CARDS_FIT : ""}${lookCss(lookNow())}</style></head><body><div id="root"></div><div id="kit"></div><script>${prelude(view)}</script><script type="module">${partOf(MEMORY_MAP_KIT_PARTS.modules)}</script><script type="module">${partOf(MEMORY_MAP_KIT_PARTS.kit)}</script></body></html>`;
}

function fitCards(frame: HTMLIFrameElement): void {
  let tries = 0;
  const tick = setInterval(() => {
    tries += 1;
    const inside = frame.contentDocument;
    const cards = inside?.querySelector(".logCardsView .logCard") ? inside.querySelector(".logCardsView") : null;
    if (inside && cards) {
      clearInterval(tick);
      const size = (): void => {
        frame.style.inlineSize = `${Math.ceil(cards.scrollWidth) + 4}px`;
        frame.style.blockSize = `${Math.ceil(inside.documentElement.scrollHeight)}px`;
      };
      size();
      new ResizeObserver(size).observe(cards);
    } else if (tries > FIT_TRIES || !frame.isConnected) clearInterval(tick);
  }, FIT_POLL_MS);
}

function showLive(view: MapView): void {
  ready = true;
  root.classList.toggle("logCardsRoot", view.still);
  root.classList.toggle("logThreadRoot", new URLSearchParams(view.search).get("log") === "thread");
  const frame = document.createElement("iframe");
  frame.title = view.still ? "Cards" : "Memory map";
  frame.src = URL.createObjectURL(new Blob([kitPage(view)], { type: "text/html;charset=utf-8" }));
  if (view.still) fitCards(frame);
  root.replaceChildren(frame);
}

function show(view: MapView | null): void {
  if (!view) {
    if (shown) return;
    const words = document.createElement("p");
    words.textContent = EMPTY_WORDS;
    root.replaceChildren(words);
    return;
  }
  if (shown?.rev === view.rev) return;
  shown = view;
  if (live(view)) return showLive(view);
  ready = false;
  const status = document.createElement("p");
  status.className = "logStatus";
  status.textContent = view.still ? "Loading the cards…" : "Loading the map…";
  const frame = document.createElement("iframe");
  frame.title = view.still ? "Cards" : "Memory map";
  frame.src = framed(view);
  root.replaceChildren(status, frame);
  setTimeout(() => {
    if (!ready && status.isConnected) status.textContent = `This app didn't open log's page at ${new URL(view.url).origin}, so nothing can show here. log is running and holds the ${view.still ? "cards" : "map"}; the host is blocking the page.`;
  }, MEMORY_MAP_READY_MS);
}

async function refresh(): Promise<void> {
  if (shown?.still) return;
  try {
    show(viewOf((await app.callServerTool({ name: MEMORY_MAP_TOOL, arguments: shown?.ask ?? {} })) as ToolAnswer));
  } catch {}
}

function asked(event: MessageEvent): void {
  const frame = root.querySelector("iframe");
  if (!frame || !shown || event.source !== frame.contentWindow || (!live(shown) && event.origin !== new URL(shown.url).origin)) return;
  if ((event.data as Record<string, unknown> | null)?.[MEMORY_MAP_READY_MESSAGE] === true) {
    ready = true;
    root.querySelector(".logStatus")?.remove();
    return;
  }
  const text = (event.data as Record<string, unknown> | null)?.[MEMORY_MAP_ASK_MESSAGE];
  if (typeof text !== "string" || !text.trim()) return;
  void app.sendMessage({ role: "user", content: [{ type: "text", text: text.trim().slice(0, MEMORY_MAP_ASK_MAX) }] }).catch(() => {});
}

window.addEventListener("message", asked);

app.ontoolresult = (result) => show(viewOf(result as ToolAnswer));
app.onhostcontextchanged = (context) => themed(context as McpUiHostContext);
app.onteardown = async () => ({});

const baked = document.getElementById(MEMORY_MAP_DATA_ID)?.textContent;
if (baked) {
  show(viewOf({ _meta: { [VIEW_KEY]: JSON.parse(baked) } }));
} else {
  await app.connect();
  themed(app.getHostContext());
  setInterval(() => void refresh(), MEMORY_MAP_REFRESH_MS);
}
