import { MEMORY_MAP_HEIGHT, MEMORY_MAP_THREAD_WIDTH } from "../types.ts";

export function memoryMapCss(): string {
  return `html,body{margin:0;padding:0;background:transparent;font:14px/1.4 ui-sans-serif,system-ui,sans-serif;color:#1a1a1a}
#root{position:relative;block-size:${MEMORY_MAP_HEIGHT}px;border-radius:20px;overflow:hidden;background:#d5dadd}
#root iframe{position:absolute;inset:0;inline-size:100%;block-size:100%;border:0}
[data-theme="dark"] body{color:#ececec}
[data-theme="dark"] #root{background:var(--logCanvas,#15171a)}
#root.logCardsRoot{block-size:auto;background:transparent;border-radius:0;overflow:visible}
#root.logCardsRoot iframe{position:static;display:block;inline-size:360px;max-inline-size:100%;block-size:200px;border:0}
#root.logThreadRoot{inline-size:${MEMORY_MAP_THREAD_WIDTH}px;max-inline-size:100%}
#root p{position:absolute;inset:0;margin:0;display:grid;place-items:center;padding:24px;text-align:center;opacity:.7}`;
}
