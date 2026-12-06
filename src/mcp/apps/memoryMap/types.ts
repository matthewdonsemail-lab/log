export const MEMORY_MAP_URI = "ui://log/memoryMap";
export const MEMORY_MAP_TOOL = "memoryMap";
export const MEMORY_MAP_DESCRIPTION = "The memory map: everything log remembers (notes, facts about people, pictures and files) drawn as regions you zoom into, with cards for each memory";
export const MEMORY_MAP_DATA_ID = "log:memoryMap-data";
export const MEMORY_MAP_REFRESH_MS = 30_000;
export const MEMORY_MAP_KEEP_MS = 20_000;
export const MEMORY_MAP_HEIGHT = 640;
export const MEMORY_MAP_KIT_ENV = "LOG_MEMORY_MAP_KIT";
export const MEMORY_MAP_PORT_ENV = "LOG_MEMORY_MAP_PORT";
export const MEMORY_MAP_PORT = 5297;
export const MEMORY_MAP_KIT_FRAME = "App-CbtHwtX4.js#ContextMapPage";
export const MEMORY_MAP_KIT_PATH = "depth";
export const MEMORY_MAP_KIT_DATA_PATH = "/logMap.json";
export const MEMORY_MAP_KIT_AVATAR_PATH = "/avatar/";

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
    error: { type: "string", description: "The refusal code, when the map was refused" },
  },
} as const;
