import { MEMORY_MAP_HEIGHT } from "../types.ts";

export function memoryMapCss(): string {
  return `html,body{margin:0;padding:0;background:transparent;font:14px/1.4 ui-sans-serif,system-ui,sans-serif;color:#1a1a1a}
#root{position:relative;block-size:${MEMORY_MAP_HEIGHT}px;border-radius:20px;overflow:hidden;background:#d5dadd}
#root iframe{position:absolute;inset:0;inline-size:100%;block-size:100%;border:0}
[data-theme="dark"] body{color:#ececec}
[data-theme="dark"] #root{background:#15171a}
#root p{position:absolute;inset:0;margin:0;display:grid;place-items:center;padding:24px;text-align:center;opacity:.7}`;
}
