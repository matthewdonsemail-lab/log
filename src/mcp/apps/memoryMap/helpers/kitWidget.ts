import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MEMORY_MAP_KIT_ENV, MEMORY_MAP_KIT_WIDGET_DIR } from "../types.ts";

export interface KitWidgetFiles {
  modules: string;
  kit: string;
  css: string;
}

let files: KitWidgetFiles | null | undefined;

export function kitWidgetFiles(env: Record<string, string | undefined> = process.env): KitWidgetFiles | null {
  if (files !== undefined) return files;
  const root = env[MEMORY_MAP_KIT_ENV]?.trim();
  const dist = root ? join(root, MEMORY_MAP_KIT_WIDGET_DIR) : null;
  const css = dist && existsSync(dist) ? readdirSync(dist).find((name) => /^kit-[\w-]+\.css$/.test(name)) : undefined;
  const ready = dist && css && existsSync(join(dist, "kit.js")) && existsSync(join(dist, "kitModules.js"));
  files = ready ? { modules: readFileSync(join(dist, "kitModules.js"), "utf8"), kit: readFileSync(join(dist, "kit.js"), "utf8"), css: readFileSync(join(dist, css), "utf8") } : null;
  return files;
}
