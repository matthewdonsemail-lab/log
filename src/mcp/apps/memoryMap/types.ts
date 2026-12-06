export const MEMORY_MAP_URI = "ui://log/memoryMap";
export const MEMORY_MAP_TOOL = "memoryMap";
export const MEMORY_MAP_DESCRIPTION = "The memory map: everything log remembers (notes, facts about people, pictures and files) drawn as regions you zoom into, with cards for each memory";
export const MEMORY_MAP_DATA_ID = "log:memoryMap-data";
export const MEMORY_MAP_REFRESH_MS = 30_000;
export const MEMORY_MAP_KEEP_MS = 20_000;
export const MEMORY_MAP_HEIGHT = 640;
export const MEMORY_MAP_KIT_ENV = "LOG_MEMORY_MAP_KIT";
export const MEMORY_MAP_KIT_WIDGET_DIR = "distWidget";
export const MEMORY_MAP_WARM_MS = 1500;
export const MEMORY_MAP_THREAD_WIDTH = 540;
export const MEMORY_MAP_KIT_PARTS = { modules: "logKitModules", kit: "logKitScript", css: "logKitCss" } as const;
export const MEMORY_MAP_PORT_ENV = "LOG_MEMORY_MAP_PORT";
export const MEMORY_MAP_PORT = 5297;
export const MEMORY_MAP_KIT_FRAME = "App-CbtHwtX4.js#ContextMapPage";
export const MEMORY_MAP_KIT_PATH = "depth";
export const MEMORY_MAP_KIT_DATA_PATH = "/logMap.json";
export const MEMORY_MAP_KIT_AVATAR_PATH = "/avatar/";
export const MEMORY_MAP_KIT_THREAD_PATH = "/logThread.json";
export const MEMORY_MAP_KIT_THREAD_VIEW = "thread";
export const MEMORY_MAP_ASK_MESSAGE = "logAsk";
export const MEMORY_MAP_READY_MESSAGE = "logKitReady";
export const MEMORY_MAP_READY_MS = 6000;
export const MEMORY_MAP_ASK_MAX = 2000;

export const MEMORY_MAP_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    grouping: { type: "string", description: "How the text version is grouped: topics, time, apps or people" },
    shown: { type: "number", description: "Memories on the map" },
    total: { type: "number", description: "Memories log holds" },
    notes: { type: "number", description: "Saved notes" },
    facts: { type: "number", description: "Facts about people" },
    media: { type: "number", description: "Described pictures and files" },
    regions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, count: { type: "number" } }, required: ["title", "count"] }, description: "The biggest regions and how many memories each holds" },
    drawn: { type: "boolean", description: "Whether the map was drawn, or only given as text" },
    person: { type: "string", description: "The person whose chat is shown, when person was passed" },
    app: { type: "string", description: "The app that chat is on" },
    messages: { type: "number", description: "Messages log holds in that chat" },
    lines: { type: "array", items: { type: "object", properties: { who: { type: "string" }, text: { type: "string" }, at: { type: "string" } }, required: ["who", "text"] }, description: "The newest messages of that chat, oldest first" },
    error: { type: "string", description: "The refusal code, when the map was refused" },
  },
} as const;
