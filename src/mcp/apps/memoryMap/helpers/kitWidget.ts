import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MEMORY_MAP_KIT_AVATAR_PATH, MEMORY_MAP_KIT_ENV, MEMORY_MAP_KIT_WIDGET_DIR } from "../types.ts";
import { pictureTypeOf } from "./kitServer.ts";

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

const AVATAR_LINK = new RegExp(`"${MEMORY_MAP_KIT_AVATAR_PATH.replace(/\//g, "\\/")}([0-9a-f]{16,128})"`, "g");

export function withPicturesInline<T>(data: T, avatar: (hash: string) => Uint8Array | null): T {
  const pictures = new Map<string, string>();
  const json = JSON.stringify(data).replace(AVATAR_LINK, (_whole, hash: string) => {
    if (!pictures.has(hash)) {
      const bytes = avatar(hash);
      const type = bytes ? pictureTypeOf(bytes) : null;
      pictures.set(hash, bytes && type ? `data:${type};base64,${Buffer.from(bytes).toString("base64")}` : "");
    }
    return JSON.stringify(pictures.get(hash));
  });
  return JSON.parse(json) as T;
}
