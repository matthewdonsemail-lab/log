import { KIT_SNAPSHOT_LIMITS } from "../types.ts";

interface SnapshotPage {
  goto: (url: string, options: { waitUntil: "load"; timeout: number }) => Promise<unknown>;
  waitForFunction: (script: string, arg: unknown, options: { timeout: number }) => Promise<unknown>;
  waitForTimeout: (ms: number) => Promise<void>;
  evaluate: (script: string) => Promise<unknown>;
  isClosed: () => boolean;
  close: () => Promise<void>;
}

interface SnapshotBrowser {
  newPage: (options: { viewport: { width: number; height: number }; deviceScaleFactor: number }) => Promise<SnapshotPage>;
  isConnected: () => boolean;
}

interface Asks {
  cards: { id: string; buttons: { ask: string }[] }[];
}

interface PageParts {
  attributes: string;
  css: string | null;
  view: string;
  kit: string;
  kitClass: string;
}

let browser: Promise<SnapshotBrowser | null> | null = null;
let script: Promise<string> | null = null;
let warm: { origin: string; page: SnapshotPage; css: string | null } | null = null;
let queue: Promise<unknown> = Promise.resolve();

const pageScript = (): Promise<string> => (script ??= Bun.file(new URL("./snapshotPage.js", import.meta.url)).text());

async function launched(): Promise<SnapshotBrowser | null> {
  try {
    const library = (await import("playwright-core")) as unknown as { chromium: { launch: (options: { headless: boolean }) => Promise<SnapshotBrowser> } };
    return await library.chromium.launch({ headless: true });
  } catch {
    return null;
  }
}

async function browserNow(): Promise<SnapshotBrowser | null> {
  const held = browser ? await browser : null;
  if (held?.isConnected()) return held;
  browser = launched();
  return browser;
}

export function warmSnapshot(): void {
  void browserNow();
}

async function pageFor(url: string): Promise<{ page: SnapshotPage; fresh: boolean } | null> {
  const origin = new URL(url).origin;
  if (warm && warm.origin === origin && !warm.page.isClosed()) return { page: warm.page, fresh: false };
  const open = await browserNow();
  if (!open) return null;
  const page = await open.newPage({ viewport: { width: KIT_SNAPSHOT_LIMITS.width, height: KIT_SNAPSHOT_LIMITS.height }, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "load", timeout: KIT_SNAPSHOT_LIMITS.loadMs });
  warm = { origin, page, css: null };
  return { page, fresh: true };
}

async function snapshotNow(url: string, asks: Asks): Promise<string | null> {
  const rev = new URL(url).searchParams.get("rev") ?? "";
  try {
    const held = await pageFor(url);
    if (!held || !warm) return null;
    const { page } = held;
    if (!held.fresh) {
      const swapped = await page.evaluate(`window.__logCards ? window.__logCards(${JSON.stringify(rev)}) : false`);
      if (!swapped) await page.goto(url, { waitUntil: "load", timeout: KIT_SNAPSHOT_LIMITS.loadMs });
    }
    await page.waitForFunction(`document.documentElement.getAttribute("logCardsRev") === ${JSON.stringify(rev)} && Boolean(document.querySelector(".logCard"))`, null, { timeout: KIT_SNAPSHOT_LIMITS.loadMs });
    await page.waitForTimeout(held.fresh ? KIT_SNAPSHOT_LIMITS.settleMs : KIT_SNAPSHOT_LIMITS.swapMs);
    const parts = JSON.parse(String(await page.evaluate(`${await pageScript()}(${JSON.stringify({ asks, most: KIT_SNAPSHOT_LIMITS.inlineBytes, skipCss: warm.css !== null })})`))) as PageParts;
    if (parts.css !== null) warm.css = parts.css;
    const html = `<!doctype html><html ${parts.attributes}><head><meta charset="utf-8"><style>${warm.css ?? ""}</style><style>${KIT_SNAPSHOT_FIT}</style></head><body><div id="kit" class="frameHost logCards"><div class="frameInner">${parts.view}</div></div></body></html>`;
    return html.length > KIT_SNAPSHOT_LIMITS.pageBytes ? null : html;
  } catch {
    warm = null;
    return null;
  }
}

let mapCss: string | null = null;

async function snapshotMapNow(url: string): Promise<string | null> {
  const open = await browserNow();
  if (!open) return null;
  const page = await open.newPage({ viewport: { width: KIT_SNAPSHOT_LIMITS.mapWidth, height: KIT_SNAPSHOT_LIMITS.mapHeight }, deviceScaleFactor: 1 });
  try {
    await page.goto(url, { waitUntil: "load", timeout: KIT_SNAPSHOT_LIMITS.loadMs });
    await page.waitForTimeout(KIT_SNAPSHOT_LIMITS.mapSettleMs);
    const parts = JSON.parse(String(await page.evaluate(`${await pageScript()}(${JSON.stringify({ asks: { cards: [] }, most: KIT_SNAPSHOT_LIMITS.inlineBytes, skipCss: mapCss !== null })})`))) as PageParts;
    if (parts.css !== null) mapCss = parts.css;
    if (!parts.kit) return null;
    const html = `<!doctype html><html ${parts.attributes}><head><meta charset="utf-8"><style>${mapCss ?? ""}</style></head><body><div id="kit" class="${parts.kitClass}">${parts.kit}</div></body></html>`;
    return html.length > KIT_SNAPSHOT_LIMITS.pageBytes ? null : html;
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}

export function snapshotMap(url: string): Promise<string | null> {
  const next = queue.then(() => snapshotMapNow(url));
  queue = next.catch(() => null);
  return next;
}

export function snapshotCards(url: string, asks: Asks): Promise<string | null> {
  const next = queue.then(() => snapshotNow(url, asks));
  queue = next.catch(() => null);
  return next;
}

const KIT_SNAPSHOT_FIT = "html.kitFrame,html.kitFrame body{height:auto!important;overflow:visible!important;background:transparent!important;margin:0}html.kitFrame #kit.frameHost{height:auto!important;width:auto!important}html.kitFrame .logCardsView{position:static!important;overflow:visible!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;padding:2px 2px 6px!important;gap:10px!important}html.kitFrame .logCardsTitle{display:none!important}";
