import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface ConsolePiece {
  piece: string;
  where: string;
  done: boolean;
}

export const CONSOLE_FILES = {
  connections: "site/apps/web/src/pages/console/ConnectionsPage.tsx",
  previews: "site/apps/web/src/landing/PlatformDemos.tsx",
  logos: "site/apps/web/src/pages/console/EventLogo.tsx",
} as const;

const SERVICE_KEYS: Readonly<Record<string, string>> = { twitter: "x" };

export function consoleServiceOf(platform: string): string {
  return SERVICE_KEYS[platform] ?? platform;
}

function readText(root: string, path: string): string {
  try {
    return readFileSync(join(root, path), "utf8");
  } catch {
    return "";
  }
}

function blockFrom(source: string, start: string): string {
  const at = source.indexOf(start);
  if (at < 0) return "";
  const end = source.indexOf("\n}", at);
  return source.slice(at, end < 0 ? undefined : end);
}

export function consolePieces(root: string, platform: string): ConsolePiece[] {
  const service = consoleServiceOf(platform);
  const card = readText(root, CONSOLE_FILES.connections).split("\n").find((line) => line.includes(`service: '${service}'`)) ?? "";
  const previews = blockFrom(readText(root, CONSOLE_FILES.previews), "export const PLATFORM_DEMOS");
  const logos = readText(root, CONSOLE_FILES.logos).split("\n").find((line) => line.startsWith("const platformIcons")) ?? "";
  return [
    { piece: "its card in Connections' \"Add a connection\" (label, logo and a one-line summary)", where: `PLATFORMS in ${CONSOLE_FILES.connections}, service '${service}'`, done: Boolean(card) },
    { piece: "a real logo on that card, not the plug fallback", where: `the icon of service '${service}' in ${CONSOLE_FILES.connections}`, done: Boolean(card) && !/icon: faPlug\b/.test(card) },
    { piece: "its animated preview above that card, showing what log really does there", where: `PLATFORM_DEMOS in ${CONSOLE_FILES.previews}, key ${service}`, done: new RegExp(`\\n\\s+${service}: `).test(previews) },
    { piece: "its logo in Events and Platforms, not the plug fallback", where: `platformIcons in ${CONSOLE_FILES.logos}, key ${platform}`, done: new RegExp(`[{,]\\s*${platform}: (?!faPlug\\b)\\w`).test(logos) },
    { piece: "its schema, which the Platforms pages and the terminal console read", where: `src/${platform}/schema.yaml`, done: existsSync(join(root, `src/${platform}/schema.yaml`)) },
  ];
}

export function missingConsolePieces(root: string, platform: string): ConsolePiece[] {
  return consolePieces(root, platform).filter((piece) => !piece.done);
}

export function unfinishedConsoleText(label: string, missing: ConsolePiece[]): string[] {
  if (!missing.length) return [];
  return [
    `!!! ${label} IS NOT FINISHED. The console still needs ${missing.length} piece(s), and check:platforms fails every commit until each one is there:`,
    ...missing.map((piece) => `  - ${piece.piece}: ${piece.where}`),
    "!!! Make every piece above in this same pass, then run bun run check:platforms.",
  ];
}
