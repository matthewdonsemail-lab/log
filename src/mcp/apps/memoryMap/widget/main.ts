import { App as HostApp, applyDocumentTheme } from "@modelcontextprotocol/ext-apps";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { MEMORY_MAP_ASK_MAX, MEMORY_MAP_ASK_MESSAGE, MEMORY_MAP_DATA_ID, MEMORY_MAP_READY_MESSAGE, MEMORY_MAP_READY_MS, MEMORY_MAP_REFRESH_MS, MEMORY_MAP_TOOL } from "../types.ts";

interface MapView {
  url: string;
  rev: string;
  ask: Record<string, unknown>;
  still: boolean;
  page?: string;
}

interface ToolAnswer {
  _meta?: Record<string, unknown>;
}

const VIEW_KEY = "log/view";
const EMPTY_WORDS = "The map can't be drawn on this computer yet. Its regions are in the chat as text.";

const root = document.getElementById("root") as HTMLElement;
const app = new HostApp({ name: "log memory map", version: "1.0.0" });
let shown: MapView | null = null;
let ready = false;
let theme: "light" | "dark" = "light";

const framed = (view: MapView): string => `${view.url}&theme=${theme}`;

function themed(context: McpUiHostContext | undefined): void {
  const next = context?.theme === "dark" ? "dark" : context?.theme === "light" ? "light" : theme;
  applyDocumentTheme(next);
  if (next === theme) return;
  theme = next;
  if (shown?.page) return showPage(shown.page, shown.still);
  const frame = root.querySelector("iframe");
  if (frame && shown) frame.src = framed(shown);
}

const ASK_SCRIPT = `<script>document.addEventListener("click",function(e){var t=e.target&&e.target.closest&&e.target.closest("[logAsk]");if(t){parent.postMessage({${MEMORY_MAP_ASK_MESSAGE}:t.getAttribute("logAsk")},"*");t.setAttribute("logChosen","");}});</script>`;

const pageWithAsks = (page: string): string => page.replace("</body>", `${ASK_SCRIPT}</body>`);

function viewOf(answer: ToolAnswer | null | undefined): MapView | null {
  const view = answer?._meta?.[VIEW_KEY] as Partial<MapView> | undefined;
  return view && typeof view.url === "string" && typeof view.rev === "string" ? { url: view.url, rev: view.rev, ask: view.ask && typeof view.ask === "object" ? view.ask : {}, still: view.still === true, ...(typeof view.page === "string" ? { page: view.page } : {}) } : null;
}

function showPage(page: string, fitted: boolean): void {
  root.classList.toggle("logCardsRoot", fitted);
  const frame = document.createElement("iframe");
  frame.title = "Cards";
  frame.src = URL.createObjectURL(new Blob([pageWithAsks(page).replace(/data-kit-theme="(light|dark)"/, `data-kit-theme="${theme}"`)], { type: "text/html;charset=utf-8" }));
  if (fitted) frame.addEventListener("load", () => {
    const inside = frame.contentDocument;
    const cards = inside?.querySelector(".logCardsView");
    if (!inside || !cards) return;
    frame.style.inlineSize = `${Math.ceil(cards.scrollWidth) + 4}px`;
    frame.style.blockSize = `${Math.ceil(inside.documentElement.scrollHeight)}px`;
  });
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
  if (view.page) {
    ready = true;
    showPage(view.page, view.still);
    return;
  }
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
  if (!frame || !shown || event.source !== frame.contentWindow || (!shown.page && event.origin !== new URL(shown.url).origin)) return;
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
