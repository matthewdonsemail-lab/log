# symphonyKit (widget build)

The kit that draws the memory map, the cards and a person's thread inside a chat widget. These are built files, not edited by hand:

- `kitModules.js`: the Symphony modules the kit uses, pulled out with REA, with their CSS as text and "Ask Truffle" changed to "Ask Log".
- `kit.js`: the kit's own code (the cards, the thread, the map data and find).
- `kit.css`: the kit's own styles.

The pictures, fonts and sounds the full kit carries are left out: the widget never loads them.

These are the files used by default (`kitWidgetFiles` in `src/mcp/apps/memoryMap/helpers/kitWidget.ts`), so a fresh install draws the map, cards and thread with nothing else to set up. Set `LOG_MEMORY_MAP_KIT` to a kit folder of your own to use its `distWidget/` build instead.

To update them: in the kit's folder run `npm run build:widget`, then copy `distWidget/kitModules.js`, `distWidget/kit.js` and `distWidget/kit-*.css` (as `kit.css`) here. How it all works: [docs/kitWidget.md](../../docs/kitWidget.md).
