import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { fileURLToPath } from "node:url";
import { db } from "../../../inbox/store/index.ts";
import { kitMapOf, kitThreadOf } from "../../../memory/map/helpers/kitShape.ts";
import { findItems, memoryMapOf, memoryMapText, personThreadOf, regionsOf } from "../../../memory/map/index.ts";
import { ownerRequest } from "../../../relate/owner/helpers/link.ts";
import { MEMORY_MAP_GROUPINGS, MEMORY_MAP_LIMITS } from "../../../memory/map/types.ts";
import type { MemoryMap, MemoryMapGrouping, MemoryMapItem, PersonThread, PersonThreadAsk } from "../../../memory/map/types.ts";
import { rulesLine } from "../../server/helpers/agentRules.ts";
import { guideLine } from "../../server/helpers/guides.ts";
import { MCP_APP_MIME_TYPE } from "../browserView/types.ts";
import type { AppCsp } from "../meta.ts";
import { appResourceMeta } from "../meta.ts";
import { REPORT_VIEW_META_KEY } from "../report/types.ts";
import { readBlobBytes } from "../../../storage/platform/index.ts";
import { KIT_LOOKS, kitDist, kitMapUrl, kitOrigin, kitThreadUrl, serveKit, VENDORED_KIT, kitWidgetFiles, withPicturesInline } from "./helpers/index.ts";
import type { KitFeed } from "./helpers/index.ts";
import { MEMORY_MAP_DESCRIPTION, MEMORY_MAP_KEEP_MS, MEMORY_MAP_WARM_MS, MEMORY_MAP_KIT_ENV, MEMORY_MAP_OUTPUT_SCHEMA, MEMORY_MAP_TOOL, MEMORY_MAP_URI } from "./types.ts";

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
  ask: Record<string, unknown>;
}

export interface MemoryMapDeps {
  read: (ask: { query: string | null; limit: number | null }) => MemoryMap;
  shared: (ask: { query: string | null; limit: number | null }) => Promise<MemoryMap>;
  thread: (ask: PersonThreadAsk) => PersonThread | null;
  kit: () => string | null;
  serve: (dist: string, feed: Partial<KitFeed>) => string;
  avatar: (hash: string) => Uint8Array | null;
}

export async function sharedMemoryMap(ask: { query: string | null; limit: number | null }): Promise<MemoryMap> {
  const reply = await ownerRequest<MemoryMap>(db(), "memoryMap", ask);
  return reply?.ok ? reply.value : memoryMapOf(db(), ask);
}

export async function sharedFindItems(words: string, most: number): Promise<MemoryMapItem[]> {
  const reply = await ownerRequest<MemoryMapItem[]>(db(), "memoryFind", { words, most });
  return reply?.ok ? reply.value : findItems(db(), words, most);
}

export const MEMORY_MAP_DEPS: MemoryMapDeps = { read: (ask) => memoryMapOf(db(), ask), shared: sharedMemoryMap, thread: (ask) => personThreadOf(db(), ask), kit: () => kitDist() ?? (kitWidgetFiles() ? VENDORED_KIT : null), serve: (dist, feed) => (dist === VENDORED_KIT ? kitOrigin() : serveKit(dist, feed)), avatar: (hash) => readBlobBytes(db(), hash) };

export const memoryMapCsp = (): AppCsp => ({ connectDomains: [kitOrigin()], resourceDomains: [kitOrigin()], frameDomains: [kitOrigin()] });

let warmed = false;

export function warmMemoryMap(deps: MemoryMapDeps = MEMORY_MAP_DEPS): void {
  if (warmed || !deps.kit()) return;
  warmed = true;
  setTimeout(() => {
    void loadMemoryMapServer().then((server) => server.memoryMapHtml()).catch(() => {});
  }, MEMORY_MAP_WARM_MS);
}

export function memoryMapTool(): MemoryMapToolDefinition {
  warmMemoryMap();
  return {
    name: MEMORY_MAP_TOOL,
    title: "Memory map",
    description: [
      "Draw the memory map in the chat: everything log remembers (saved notes, facts about people, described pictures and files) as regions the owner zooms into, by topics, time, apps or people, with a card for each memory and the platform it came from.",
      "Pass find to drive the map: every memory stays on it, the ones that match gather in the middle under a crumb with the words, and the rest dims. Clearing the crumb sends them home. Pass query instead to keep only the memories that match. grouping only shapes the text version; the drawn map switches views itself.",
      "Pass person (and platform to pick one app) to open that person's chat instead of the map: the conversation as a thread with suggestions to pick. What the owner picks there comes to you as their next message; nothing is sent to the person.",
      `It reads the workspace's log.db only and sends nothing; the map stays open and picks up new memories by itself. It is drawn by the map kit on this computer (${MEMORY_MAP_KIT_ENV} names its folder); without it, and on hosts that can't draw, the regions come back as text.`,
      'Example: {"find":"invoice"}, {"query":"invoice"} or {"person":"Sam","platform":"discord"}',
      guideLine("ui"),
      rulesLine(MEMORY_MAP_TOOL),
    ].join("\n"),
    inputSchema: {
      type: "object",
      properties: {
        grouping: { type: "string", enum: [...MEMORY_MAP_GROUPINGS], description: "How to group the text version (default topics)" },
        find: { type: "string", maxLength: MEMORY_MAP_LIMITS.query, description: "Words to look for on the whole map: the matches gather together and the rest dims" },
        query: { type: "string", maxLength: MEMORY_MAP_LIMITS.query, description: "Words to look for; only matching memories are drawn" },
        person: { type: "string", maxLength: MEMORY_MAP_LIMITS.person, description: "A person's name or handle: opens the chat with them instead of the map" },
        platform: { type: "string", maxLength: MEMORY_MAP_LIMITS.person, description: "With person: the app to open their chat on (default the one they last wrote on)" },
        limit: { type: "number", minimum: 1, maximum: MEMORY_MAP_LIMITS.maxItems, description: `How many memories to draw, newest first (default ${MEMORY_MAP_LIMITS.items})` },
      },
      additionalProperties: false,
    },
    outputSchema: { ...MEMORY_MAP_OUTPUT_SCHEMA } as ObjectSchema,
    annotations: { title: "Memory map", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  };
}

const THREAD_TEXT_LINES = 30;

const line = (value: unknown, max: number): string | null => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);

export function groupingOf(value: unknown): MemoryMapGrouping {
  return MEMORY_MAP_GROUPINGS.find((grouping) => grouping === value) ?? "topics";
}

export function memoryMapSummary(map: MemoryMap, grouping: MemoryMapGrouping): Record<string, unknown> {
  return { grouping, shown: map.counts.shown, total: map.counts.total, notes: map.counts.notes, facts: map.counts.facts, media: map.counts.media, regions: regionsOf(map.items, grouping, 8).map((region) => ({ title: region.title, count: region.count })) };
}

let kept: { key: string; at: number; map: unknown } | null = null;
let mapAsk: { query: string | null; limit: number | null } = { query: null, limit: null };

export function feedOf(deps: MemoryMapDeps): Partial<KitFeed> {
  return {
    read: () => {
      const key = `${mapAsk.query ?? ""}|${mapAsk.limit ?? ""}`;
      if (kept && kept.key === key && Date.now() - kept.at < MEMORY_MAP_KEEP_MS) return kept.map;
      kept = { key, at: Date.now(), map: kitMapOf(deps.read(mapAsk), KIT_LOOKS) };
      return kept.map;
    },
    thread: (ask) => {
      const thread = deps.thread(ask);
      return thread ? kitThreadOf(thread, KIT_LOOKS) : null;
    },
    avatar: deps.avatar,
  };
}

export function threadText(thread: PersonThread): string {
  const lines = thread.lines.slice(-THREAD_TEXT_LINES).map((each) => `${each.mine ? "You" : (each.who ?? thread.person)}: ${each.text}`);
  return [`Your chat with ${thread.person} on ${thread.app}: ${thread.total} messages, the newest ${lines.length} below.`, ...lines].join("\n");
}

function runPersonThread(person: string, platform: string | null, ui: boolean, deps: MemoryMapDeps): CallToolResult {
  const thread = deps.thread({ person, platform });
  if (!thread) return { content: [{ type: "text", text: `log holds no chat with "${person}"${platform ? ` on ${platform}` : ""}. Try their handle, or leave platform out.` }], structuredContent: { drawn: false, error: "noChatWithPerson" }, isError: true };
  const summary = { person: thread.person, app: thread.app, messages: thread.total, lines: thread.lines.slice(-THREAD_TEXT_LINES).map((each) => ({ who: each.mine ? "You" : (each.who ?? thread.person), text: each.text, ...(each.at ? { at: each.at } : {}) })) };
  const dist = ui ? deps.kit() : null;
  if (!dist) return { content: [{ type: "text", text: threadText(thread) }], structuredContent: { ...summary, drawn: false } };
  const origin = deps.serve(dist, feedOf(deps));
  const url = kitThreadUrl(origin, { person: thread.person, platform: thread.platform }, thread.rev);
  const view: MemoryMapView = { url, rev: `thread:${thread.rev}`, ask: { person: thread.person, platform: thread.platform }, search: new URL(url).search, data: { thread: withPicturesInline(kitThreadOf(thread, KIT_LOOKS), deps.avatar) } };
  return { content: [{ type: "text", text: `${threadText(thread)}\nThe chat is shown to the person as a thread with suggestions to pick. Say what stands out in a sentence or two; send nothing to ${thread.person} unless the owner asks.` }], structuredContent: { ...summary, drawn: true }, _meta: { [REPORT_VIEW_META_KEY]: view } };
}

export async function runMemoryMap(input: unknown, ui: boolean, deps: MemoryMapDeps = MEMORY_MAP_DEPS): Promise<CallToolResult> {
  const given = (input ?? {}) as Record<string, unknown>;
  const person = line(given.person, MEMORY_MAP_LIMITS.person);
  if (person) return runPersonThread(person, line(given.platform, MEMORY_MAP_LIMITS.person), ui, deps);
  const grouping = groupingOf(given.grouping);
  const limit = typeof given.limit === "number" && Number.isFinite(given.limit) ? given.limit : null;
  const find = line(given.find, MEMORY_MAP_LIMITS.query);
  const query = find ? null : line(given.query, MEMORY_MAP_LIMITS.query);
  const [map, found] = await Promise.all([deps.shared({ query, limit: find && !limit ? MEMORY_MAP_LIMITS.maxItems : limit }), find ? deps.shared({ query: find, limit }) : Promise.resolve(null)]);
  const summary = { ...memoryMapSummary(map, grouping), ...(find && found ? { find, found: memoryMapSummary(found, grouping) } : {}) };
  const dist = ui ? deps.kit() : null;
  if (!dist) return { content: [{ type: "text", text: memoryMapText(found ?? map, grouping) }], structuredContent: { ...summary, drawn: false } };
  mapAsk = { query, limit };
  kept = { key: `${query ?? ""}|${limit ?? ""}`, at: Date.now(), map: kitMapOf(map, KIT_LOOKS) };
  const origin = deps.serve(dist, feedOf(deps));
  const url = kitMapUrl(origin, map.rev, find);
  const view: MemoryMapView = { url, rev: find ? `${map.rev}:find:${find}` : map.rev, ask: { ...(find ? { find } : {}), ...(query ? { query } : {}), ...(limit ? { limit } : {}) }, search: new URL(url).search, data: { map: withPicturesInline(kept.map, deps.avatar) } };
  const said = find && found ? `The memory map is shown to the person with the ${found.counts.shown} ${found.counts.shown === 1 ? "memory" : "memories"} that match "${find}" gathered together and the rest dimmed. Say what they have in common in a sentence or two.` : map.counts.shown ? `The memory map is shown to the person with ${map.counts.shown} of ${map.counts.total} memories. Say what stands out in a sentence or two, not the counts again.` : "The memory map is shown, and it is empty: log holds no notes, facts or described pictures yet.";
  return { content: [{ type: "text", text: said }], structuredContent: { ...summary, drawn: true }, _meta: { [REPORT_VIEW_META_KEY]: view } };
}

export async function readMemoryMapResource() {
  return { contents: [{ uri: MEMORY_MAP_URI, mimeType: MCP_APP_MIME_TYPE, text: await (await loadMemoryMapServer()).memoryMapHtml(), _meta: appResourceMeta(memoryMapCsp(), false, MEMORY_MAP_DESCRIPTION) }] };
}
