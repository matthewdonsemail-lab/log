import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MEMORY_MAP_KIT_ENV, MEMORY_MAP_KIT_WIDGET_DIR } from "../types.ts";

export interface KitWidgetFiles {
  modules: string;
  kit: string;
  css: string;
}

let files: KitWidgetFiles | null | undefined;

export const VENDORED_KIT = fileURLToPath(new URL("../../../../../vendor/symphonyKit", import.meta.url));

function filesIn(dist: string): KitWidgetFiles | null {
  const css = existsSync(dist) ? readdirSync(dist).find((name) => /^kit(-[\w-]+)?\.css$/.test(name)) : undefined;
  if (!css || !existsSync(join(dist, "kit.js")) || !existsSync(join(dist, "kitModules.js"))) return null;
  return { modules: readFileSync(join(dist, "kitModules.js"), "utf8"), kit: readFileSync(join(dist, "kit.js"), "utf8"), css: readFileSync(join(dist, css), "utf8") };
}

export function kitWidgetFiles(env: Record<string, string | undefined> = process.env): KitWidgetFiles | null {
  if (files !== undefined) return files;
  const root = env[MEMORY_MAP_KIT_ENV]?.trim();
  files = (root ? filesIn(join(root, MEMORY_MAP_KIT_WIDGET_DIR)) : null) ?? filesIn(VENDORED_KIT);
  return files;
}
