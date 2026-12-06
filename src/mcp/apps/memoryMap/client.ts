import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { fileURLToPath } from "node:url";
import { db } from "../../../inbox/store/index.ts";
import { kitMapOf } from "../../../memory/map/helpers/kitShape.ts";
import { memoryMapOf, memoryMapText, regionsOf } from "../../../memory/map/index.ts";
import { MEMORY_MAP_GROUPINGS, MEMORY_MAP_LIMITS } from "../../../memory/map/types.ts";
import type { MemoryMap, MemoryMapGrouping } from "../../../memory/map/types.ts";
import { rulesLine } from "../../server/helpers/agentRules.ts";
import { guideLine } from "../../server/helpers/guides.ts";
import { MCP_APP_MIME_TYPE } from "../browserView/types.ts";
import type { AppCsp } from "../meta.ts";
import { appResourceMeta } from "../meta.ts";
import { REPORT_VIEW_META_KEY } from "../report/types.ts";
import { readBlobBytes } from "../../../storage/platform/index.ts";
import { KIT_LOOKS, kitDist, kitMapUrl, kitOrigin, serveKit } from "./helpers/index.ts";
import type { KitFeed } from "./helpers/index.ts";
import { MEMORY_MAP_DESCRIPTION, MEMORY_MAP_KEEP_MS, MEMORY_MAP_KIT_ENV, MEMORY_MAP_OUTPUT_SCHEMA, MEMORY_MAP_TOOL, MEMORY_MAP_URI } from "./types.ts";

export interface MemoryMapServer {
  memoryMapHtml: () => Promise<string>;
  memoryMapPreviewHtml: (baked: unknown) => Promise<string>;
}

const MEMORY_MAP_SERVER = fileURLToPath(new URL("./widget/server.ts", import.meta.url));
let memoryMapServer: Promise<MemoryMapServer> | null = null;
export const loadMemoryMapServer = (): Promise<MemoryMapServer> => (memoryMapServer ??= import(MEMORY_MAP_SERVER) as Promise<MemoryMapServer>);

type ObjectSchema = { type: "object"; [key: string]: unknown };

export interface MemoryMapToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: ObjectSchema;
  outputSchema: ObjectSchema;
  annotations: { title: string; readOnlyHint: true; destructiveHint: false; idempotentHint: true; openWorldHint: false };
  _meta?: Record<string, unknown>;
}

export interface MemoryMapView {
  [key: string]: unknown;
  url: string;
  rev: string;
}

export interface MemoryMapDeps {
  read: (ask: { query: string | null; limit: number | null }) => MemoryMap;
  kit: () => string | null;
  serve: (dist: string, feed: KitFeed) => string;
  avatar: (hash: string) => Uint8Array | null;
}

export const MEMORY_MAP_DEPS: MemoryMapDeps = { read: (ask) => memoryMapOf(db(), ask), kit: () => kitDist(), serve: (dist, feed) => serveKit(dist, feed), avatar: (hash) => readBlobBytes(db(), hash) };

export const memoryMapCsp = (): AppCsp => ({ connectDomains: [], resourceDomains: [], frameDomains: [kitOrigin()] });

export function memoryMapTool(): MemoryMapToolDefinition {
  return {
    name: MEMORY_MAP_TOOL,
    title: "Memory map",
    description: [
      "Draw the memory map in the chat: everything log remembers (saved notes, facts about people, described pictures and files) as regions the owner zooms into, by topics, time, apps or people, with a card for each memory and the platform it came from.",
      "Pass query to keep only the memories that match. grouping only shapes the text version; the drawn map switches views itself.",
      `It reads the workspace's log.db only and sends nothing; the map stays open and picks up new memories by itself. It is drawn by the map kit on this computer (${MEMORY_MAP_KIT_ENV} names its folder); without it, and on hosts that can't draw, the regions come back as text.`,
      'Example: {"query":"invoice"}',
      guideLine("ui"),
      rulesLine(MEMORY_MAP_TOOL),
    ].join("\n"),
    inputSchema: {
      type: "object",
      properties: {
        grouping: { type: "string", enum: [...MEMORY_MAP_GROUPINGS], description: "How to group the text version (default topics)" },
        query: { type: "string", maxLength: MEMORY_MAP_LIMITS.query, description: "Words to look for; only matching memories are drawn" },
        limit: { type: "number", minimum: 1, maximum: MEMORY_MAP_LIMITS.maxItems, description: `How many memories to draw, newest first (default ${MEMORY_MAP_LIMITS.items})` },
      },
      additionalProperties: false,
    },
    outputSchema: { ...MEMORY_MAP_OUTPUT_SCHEMA } as ObjectSchema,
    annotations: { title: "Memory map", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  };
}

const line = (value: unknown, max: number): string | null => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);

export function groupingOf(value: unknown): MemoryMapGrouping {
  return MEMORY_MAP_GROUPINGS.find((grouping) => grouping === value) ?? "topics";
}

export function memoryMapSummary(map: MemoryMap, grouping: MemoryMapGrouping): Record<string, unknown> {
  return { grouping, shown: map.counts.shown, total: map.counts.total, notes: map.counts.notes, facts: map.counts.facts, media: map.counts.media, regions: regionsOf(map.items, grouping, 8).map((region) => ({ title: region.title, count: region.count })) };
}

let kept: { key: string; at: number; map: unknown } | null = null;

export function runMemoryMap(input: unknown, ui: boolean, deps: MemoryMapDeps = MEMORY_MAP_DEPS): CallToolResult {
  const given = (input ?? {}) as Record<string, unknown>;
  const grouping = groupingOf(given.grouping);
  const limit = typeof given.limit === "number" && Number.isFinite(given.limit) ? given.limit : null;
  const map = deps.read({ query: line(given.query, MEMORY_MAP_LIMITS.query), limit });
  const summary = memoryMapSummary(map, grouping);
  const dist = ui ? deps.kit() : null;
  if (!dist) return { content: [{ type: "text", text: memoryMapText(map, grouping) }], structuredContent: { ...summary, drawn: false } };
  const query = line(given.query, MEMORY_MAP_LIMITS.query);
  const key = `${query ?? ""}|${limit ?? ""}`;
  kept = { key, at: Date.now(), map: kitMapOf(map, KIT_LOOKS) };
  const origin = deps.serve(dist, {
    read: () => {
      if (kept && kept.key === key && Date.now() - kept.at < MEMORY_MAP_KEEP_MS) return kept.map;
      kept = { key, at: Date.now(), map: kitMapOf(deps.read({ query, limit }), KIT_LOOKS) };
      return kept.map;
    },
    avatar: deps.avatar,
  });
  const view: MemoryMapView = { url: kitMapUrl(origin, map.rev), rev: map.rev };
  const said = map.counts.shown ? `The memory map is shown to the person with ${map.counts.shown} of ${map.counts.total} memories. Say what stands out in a sentence or two, not the counts again.` : "The memory map is shown, and it is empty: log holds no notes, facts or described pictures yet.";
  return { content: [{ type: "text", text: said }], structuredContent: { ...summary, drawn: true }, _meta: { [REPORT_VIEW_META_KEY]: view } };
}

export async function readMemoryMapResource() {
  return { contents: [{ uri: MEMORY_MAP_URI, mimeType: MCP_APP_MIME_TYPE, text: await (await loadMemoryMapServer()).memoryMapHtml(), _meta: appResourceMeta(memoryMapCsp(), false, MEMORY_MAP_DESCRIPTION) }] };
}
