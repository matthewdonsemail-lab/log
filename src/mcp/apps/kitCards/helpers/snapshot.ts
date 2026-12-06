import { KIT_SNAPSHOT_LIMITS } from "../types.ts";

interface SnapshotPage {
  goto: (url: string, options: { waitUntil: "load"; timeout: number }) => Promise<unknown>;
  waitForSelector: (selector: string, options: { timeout: number }) => Promise<unknown>;
  waitForTimeout: (ms: number) => Promise<void>;
  evaluate: (script: string) => Promise<unknown>;
  close: () => Promise<void>;
}

interface SnapshotBrowser {
  newPage: (options: { viewport: { width: number; height: number }; deviceScaleFactor: number }) => Promise<SnapshotPage>;
  isConnected: () => boolean;
}

let browser: Promise<SnapshotBrowser | null> | null = null;
let script: Promise<string> | null = null;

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

interface Asks {
  cards: { id: string; buttons: { ask: string }[] }[];
}

export async function snapshotCards(url: string, asks: Asks): Promise<string | null> {
  const open = await browserNow();
  if (!open) return null;
  const page = await open.newPage({ viewport: { width: KIT_SNAPSHOT_LIMITS.width, height: KIT_SNAPSHOT_LIMITS.height }, deviceScaleFactor: 1 });
  try {
    await page.goto(url, { waitUntil: "load", timeout: KIT_SNAPSHOT_LIMITS.loadMs });
    await page.waitForSelector(".logCard", { timeout: KIT_SNAPSHOT_LIMITS.loadMs });
    await page.waitForTimeout(KIT_SNAPSHOT_LIMITS.settleMs);
    const html = String(await page.evaluate(`${await pageScript()}(${JSON.stringify({ asks, most: KIT_SNAPSHOT_LIMITS.inlineBytes })})`));
    return html.length > KIT_SNAPSHOT_LIMITS.pageBytes ? null : html;
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}
