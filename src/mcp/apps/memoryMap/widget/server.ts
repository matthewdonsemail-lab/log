import { fileURLToPath } from "node:url";
import { MEMORY_MAP_DATA_ID } from "../types.ts";
import { memoryMapCss } from "./style.ts";

const ENTRY = fileURLToPath(new URL("./main.ts", import.meta.url));

let script: Promise<string> | null = null;

export async function memoryMapScript(): Promise<string> {
  script ??= (async () => {
    const output = await Bun.build({ entrypoints: [ENTRY], target: "browser", format: "esm", minify: true, define: { "process.env.NODE_ENV": '"production"' } });
    if (!output.success || !output.outputs[0]) throw new Error(`memoryMapBuildFailed: ${output.logs.map((log) => log.message).join("; ")}`);
    return output.outputs[0].text();
  })().catch((error: unknown) => {
    script = null;
    throw error;
  });
  return script;
}

export function memoryMapPage(code: string, baked?: unknown): string {
  const safe = code.replace(/<\/script/gi, "<\\/script");
  const data = baked ? `<script type="application/json" id="${MEMORY_MAP_DATA_ID}">${JSON.stringify(baked).replace(/</g, "\\u003c")}</script>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>log memory map</title><style>${memoryMapCss()}</style>${data}</head><body><div id="root"></div><script type="module">${safe}</script></body></html>`;
}

let page: Promise<string> | null = null;

export function memoryMapHtml(): Promise<string> {
  page ??= memoryMapScript()
    .then((code) => memoryMapPage(code))
    .catch((error: unknown) => {
      page = null;
      throw error;
    });
  return page;
}

export async function memoryMapPreviewHtml(baked: unknown): Promise<string> {
  return memoryMapPage(await memoryMapScript(), baked);
}
