# How the kit draws inside the chat

log's memory map, its cards (`showCards`) and a person's thread (`memoryMap` with `person`) are drawn by the kit: the Symphony components pulled out with REA, plus the kit's own code that feeds log's data into them. This page explains how that drawing gets into a chat app such as the Claude Code tab, and what to do when you change it.

## The short version

The tool sends data, not a picture. The widget already holds the whole kit, so it draws the data itself, inside the chat, with nothing else running.

```mermaid
flowchart LR
  tool["memoryMap / showCards<br/>(log's MCP server)"] -- "data in _meta log/view" --> widget["log's widget<br/>(in the chat)"]
  kit["the kit's two bundles<br/>kitModules.js + kit.js"] -- "inside the widget page" --> widget
  widget -- "writes data + bundles<br/>into a blob frame" --> frame["the kit draws<br/>map, cards or thread"]
  frame -- "a click (logAsk)" --> widget -- "the owner's next message" --> chat["the chat"]
```

A real example: you ask for the memory map searched for "mommi". `memoryMap { find: "mommi" }` reads log.db (0.2 s once warm), puts the map in the result's `_meta["log/view"].data.map` with every person's picture already inlined, and the widget draws it in about a second. You can zoom, search and click, and nothing else is running: no browser in the background and no local server.

## Why it is built this way

The Claude Code tab only lets a widget load what is inside the widget itself. It blocks `localhost` frames, pictures and requests (anthropics/claude-code#105199), and a widget can't call back to the server (#106708). So:

- log's local kit server (`127.0.0.1:5297`) can't be shown there. It still works in apps that allow it.
- A snapshot made by a headless browser worked, but it took about 40 s for the map and couldn't be clicked. It has been removed.
- What works is to put the kit in the widget page, send only data, and draw in a `blob:` frame, which the tab allows.

## The pieces

| Piece | Where | What it does |
| --- | --- | --- |
| Widget bundles | `vendor/symphonyKit/kitModules.js`, `kit.js`, `kit.css` | Shipped in this repo, so a fresh install draws with nothing to set up. `kitModules.js` holds the extracted Symphony modules; `kit.js` is the kit's own code. `LOG_MEMORY_MAP_KIT` can point at a kit folder of your own, whose `distWidget/` build is used instead. |
| `kitWidgetFiles` | `src/mcp/apps/memoryMap/helpers/kitWidget.ts` | Loads the three files once (your own kit's build if `LOG_MEMORY_MAP_KIT` is set, else `VENDORED_KIT`), so the widget page can carry them. The tools draw whenever these files are found. |
| Widget page | `src/mcp/apps/memoryMap/widget/server.ts` | Puts the bundles in the page as plain-text script tags. |
| `kitPage`, `showLive` | `src/mcp/apps/memoryMap/widget/main.ts` | When a result arrives, writes its data, the view settings and the bundles into a blob frame. |
| Data | `runMemoryMap`, `runKitCards` | Send `search` (the kit's view settings, such as `?log=cards`) and `data` (`map`, `cards` or `thread`). `withPicturesInline` turns `/avatar/<hash>` links into data pictures. |
| Warm start | `warmMemoryMap`, `factItems` | 1.5 s after log's MCP starts, the whole map is read once and the widget page is built. After that a map read takes about 0.2 s instead of about 5 s. |
| Harness colours | `HARNESS_LOOKS`, `HARNESS_KIT_COLOURS`, `lookCss` | The kit takes the colours of the harness it runs in (see below). |

### What the frame gets before the kit starts

`prelude` in `widget/main.ts` sets these globals, then the two bundles run in order:

- `__kitSearch`: the view settings the kit would normally read from the address bar.
- `__logData`: `{ map }`, `{ cards }` or `{ thread }`.
- `__kitReady`, `__kitImport`: the kit waits until the Symphony modules are registered, then loads each one from the bundle instead of by address.
- `__kitAsset`: Symphony files too big to put in the bundle (big pictures, sounds) come back empty, so nothing breaks.
- `__logAsk`: a click in the kit posts `logAsk` to the widget, which sends it to the chat as the owner's next message. Nothing is sent to anyone.
- `window.api` stubs, a stand-in `localStorage` if the frame has none, and the kit's theme.

Symphony's own app also starts when its modules load and shows a "couldn't start" box. The page shows only `#kit`, so that box stays hidden.

## Harness colours

Each harness has its own background. The kit's dark theme is blue-tinted (#13171b) and Claude Code's dark chat is a flat #191919, so a card looked out of place.

1. If the harness sends its colours with its theme (`styles.variables`: `--color-background-primary`, `-secondary`, `-tertiary`), the widget uses them.
2. Otherwise it uses the harness's known look in `HARNESS_LOOKS`. Claude Code dark is there: #191919 behind, #232323 for cards, sampled from the app.
3. `lookCss` writes those colours over the kit's own surface colours (`HARNESS_KIT_COLOURS`: canvas, map ground, card, plates, code, document page), and the frame behind it takes the same background.

To add a harness, add its light and dark looks to `HARNESS_LOOKS` under the name it reports (`app.getHostVersion().name`). Issue #471.

## Building the kit for the widget

In the kit's folder:

```powershell
npm run build:widget
```

This runs two builds with `vite.widget.config.js`:

1. `--mode registry` builds `kitModules.js` from `src/widgetEntry.js`: every Symphony module the kit uses, its CSS as text, and "Ask Truffle" changed to "Ask Log". Symphony's preload step is skipped, because it builds links from the page address and a blob page has none.
2. `--mode kit` builds `kit.js` from `src/main.js`. Every `import(/* @vite-ignore */ …)` and `location.search` in the kit's own code goes through `__kitImport` and `__kitSearch`.

The kit's map screen uses log's own app logos for its app list when it holds log's data, so search results show each app's logo.

## When you change something

- **A kit change** (its CSS, `src/log/*.js`, the map screen): run `npm run build:widget`, copy the three files into `vendor/symphonyKit/` (see its README) and commit them, then restart Claude. The chat app keeps a widget page for the whole session, so a new page only shows after a restart.
- **A log change to the widget** (`widget/main.ts`, `style.ts`): commit it, move local main to it, then restart Claude for the same reason.
- **A log change to the tools only** (what data is sent): log's MCP picks up the new code by itself; the widget already open keeps working.
- **Test before asking for a restart.** Serve `memoryMapPreviewHtml(view)` from a small Bun page with the Code tab's policy (`default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: data:; img-src 'self' data: blob:; frame-src blob: data:`) and open it in a browser. Anything the tab would block shows up there as a blocked request or a broken picture.

## Things that went wrong, and why

- **Blank map:** the frame asked `127.0.0.1`, which the tab blocks. Send data instead.
- **"Symphony couldn't start" box:** Symphony's own app starts with its modules. Show only `#kit`.
- **`Cannot access … before initialization`:** one bundle ran the kit before the Symphony modules were registered. That's why there are two bundles and `__kitReady`.
- **`Invalid URL`:** code built links from `import.meta.url`, which is a blob address in the widget. `renderBuiltUrl` routes those through `__kitAsset`, and the preload step is skipped.
- **Broken pictures in search:** Symphony's app list pointed at `/symphony/assets/…`. The map now uses log's logos.
- **Replies broken mid-word:** a bubble was capped at 80% of a box that shrinks to fit it. The cap is on the row now.

Related: [the docs index](README.md), [Connect your agent](mcp.md), [memory](memory.md), [the MCP server spec](specs/mcpServer.md), [the UI guide](guides/ui.md).
