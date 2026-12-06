import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { createHash } from "node:crypto";
import { rulesLine } from "../../server/helpers/agentRules.ts";
import { guideLine } from "../../server/helpers/guides.ts";
import { MEMORY_MAP_DEPS } from "../memoryMap/client.ts";
import type { MemoryMapDeps } from "../memoryMap/client.ts";
import { KIT_LOOKS } from "../memoryMap/helpers/index.ts";
import { MEMORY_MAP_KIT_ENV } from "../memoryMap/types.ts";
import { REPORT_VIEW_META_KEY } from "../report/types.ts";
import { KIT_BUTTON_TONES, KIT_CARD_FAMILIES, KIT_CARD_STATES, KIT_CARDS_INPUT_SCHEMA, KIT_CARDS_LIMITS, KIT_CARDS_OUTPUT_SCHEMA, KIT_CARDS_TOOL, KIT_CARDS_VIEW, KIT_GLYPHS, KIT_PART_KINDS } from "./types.ts";
import type { KitButton, KitCard, KitCardsDropped, KitCardsPayload, KitHead, KitLead, KitPart, KitRow } from "./types.ts";

type ObjectSchema = { type: "object"; [key: string]: unknown };
type Loose = Record<string, unknown>;

export interface KitCardsToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: ObjectSchema;
  outputSchema: ObjectSchema;
  annotations: { title: string; readOnlyHint: true; destructiveHint: false; idempotentHint: true; openWorldHint: false };
  _meta?: Record<string, unknown>;
}

export function kitCardsTool(): KitCardsToolDefinition {
  return {
    name: KIT_CARDS_TOOL,
    title: "Cards",
    description: [
      "Draw cards in the chat, each built the same way: a head (who or what it is about, a title, and whether it is working, done or failed), a body of parts, and buttons.",
      "Use it for anything the owner has to read and answer: a drafted message to approve (family draft, with a draft part and Send and Discard buttons), a question with answers (family ask), something you propose (family action), a job that is running (family task, with progress), or a note or a link.",
      "A person lead takes a name and platform; log adds their picture and the platform's badge. A button's ask is what pressing it says to you, as the owner's next message; a draft the owner edited comes with it. Nothing is sent to anyone from a card.",
      `It is drawn by the card kit on this computer (${MEMORY_MAP_KIT_ENV} names its folder); without it, and on hosts that can't draw, the cards come back as text.`,
      'Example: {"cards":[{"family":"draft","head":{"title":"Reply to Sam","subtitle":["Discord"],"lead":{"kind":"person","name":"Sam","platform":"discord"}},"parts":[{"kind":"draft","to":"Sam","text":"sounds good, thursday works"}],"buttons":[{"label":"Send","tone":"primary","ask":"Send the reply to Sam on Discord"},{"label":"Discard","ask":"Drop the reply to Sam"}]}]}',
      guideLine("ui"),
      rulesLine(KIT_CARDS_TOOL),
    ].join("\n"),
    inputSchema: { ...KIT_CARDS_INPUT_SCHEMA } as ObjectSchema,
    outputSchema: { ...KIT_CARDS_OUTPUT_SCHEMA } as ObjectSchema,
    annotations: { title: "Cards", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  };
}

const words = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const loose = (value: unknown): Loose | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Loose) : null);
const listed = (value: unknown, most: number): unknown[] => (Array.isArray(value) ? value.slice(0, most) : []);
const oneOf = <T extends string>(all: readonly T[], value: unknown): T | null => all.find((each) => each === value) ?? null;
const linkOf = (value: unknown): string => {
  const url = words(value, KIT_CARDS_LIMITS.url);
  return /^https?:\/\//i.test(url) ? url : "";
};
const pictureOf = (value: unknown): string => {
  const url = typeof value === "string" ? value.trim() : "";
  return /^https:\/\//i.test(url) || /^data:image\/(png|jpeg|gif|webp);base64,/i.test(url) ? url : "";
};

export function leadOf(value: unknown): KitLead | null {
  const given = loose(value);
  if (!given) return null;
  const platform = words(given.platform, KIT_CARDS_LIMITS.line).toLowerCase();
  if (given.kind === "person") {
    const name = words(given.name, KIT_CARDS_LIMITS.line);
    return name ? { kind: "person", name, ...(platform ? { platform } : {}) } : null;
  }
  if (given.kind === "app") return platform ? { kind: "app", platform } : null;
  if (given.kind === "glyph") return { kind: "glyph", glyph: oneOf(KIT_GLYPHS, given.glyph) ?? "unknown" };
  if (given.kind === "picture") {
    const src = pictureOf(given.src);
    return src ? { kind: "picture", src } : null;
  }
  if (given.kind === "hint") {
    const hint = words(given.hint, KIT_CARDS_LIMITS.line);
    return hint ? { kind: "hint", hint } : null;
  }
  return null;
}

function rowOf(value: unknown): KitRow | null {
  const given = loose(value);
  const title = given ? words(given.title, KIT_CARDS_LIMITS.line) : "";
  if (!given || !title) return null;
  const detail = words(given.detail, KIT_CARDS_LIMITS.line);
  const url = linkOf(given.url);
  const ask = words(given.ask, KIT_CARDS_LIMITS.ask);
  const lead = leadOf(given.lead);
  return { title, ...(detail ? { detail } : {}), ...(url ? { url } : {}), ...(ask ? { ask } : {}), ...(lead ? { lead } : {}) };
}

export function partOf(value: unknown): KitPart | string {
  const given = loose(value);
  const kind = given ? oneOf(KIT_PART_KINDS, given.kind) : null;
  if (!given || !kind) return `kind must be one of ${KIT_PART_KINDS.join(", ")}`;
  if (kind === "divider") return { kind };
  if (kind === "text") {
    const markdown = words(given.markdown ?? given.text, KIT_CARDS_LIMITS.text);
    return markdown ? { kind, markdown } : "text needs markdown";
  }
  if (kind === "note") {
    const text = words(given.text, KIT_CARDS_LIMITS.line);
    return text ? { kind, text } : "note needs text";
  }
  if (kind === "link") {
    const url = linkOf(given.url);
    const label = words(given.label, KIT_CARDS_LIMITS.line);
    return url ? { kind, url, ...(label ? { label } : {}) } : "link needs an http(s) url";
  }
  if (kind === "rows") {
    const rows = listed(given.rows, KIT_CARDS_LIMITS.rows).map(rowOf).filter((row): row is KitRow => row !== null);
    const heading = words(given.heading, KIT_CARDS_LIMITS.line);
    return rows.length ? { kind, rows, ...(heading ? { heading } : {}) } : "rows needs at least one row with a title";
  }
  if (kind === "draft") {
    const text = words(given.text, KIT_CARDS_LIMITS.text);
    const to = words(given.to, KIT_CARDS_LIMITS.line);
    const subject = words(given.subject, KIT_CARDS_LIMITS.line);
    return text ? { kind, text, ...(to ? { to } : {}), ...(subject ? { subject } : {}) } : "draft needs text";
  }
  if (kind === "answer") {
    const placeholder = words(given.placeholder, KIT_CARDS_LIMITS.line);
    const ask = words(given.ask, KIT_CARDS_LIMITS.ask);
    return { kind, ...(placeholder ? { placeholder } : {}), ...(ask ? { ask } : {}) };
  }
  if (kind === "sources") {
    const sources = listed(given.sources, KIT_CARDS_LIMITS.rows)
      .map((each) => {
        const source = loose(each);
        const title = source ? words(source.title, KIT_CARDS_LIMITS.line) : "";
        const url = source ? linkOf(source.url) : "";
        return title ? { title, ...(url ? { url } : {}) } : null;
      })
      .filter((source): source is { title: string; url?: string } => source !== null);
    return sources.length ? { kind, sources } : "sources needs at least one source with a title";
  }
  const pictures = listed(given.pictures, KIT_CARDS_LIMITS.pictures).map(pictureOf).filter(Boolean);
  return pictures.length ? { kind: "pictures", pictures } : "pictures needs https or data image URLs";
}

function buttonOf(value: unknown, first: boolean): KitButton | null {
  const given = loose(value);
  const label = given ? words(given.label, KIT_CARDS_LIMITS.line) : "";
  if (!given || !label) return null;
  return { label, tone: oneOf(KIT_BUTTON_TONES, given.tone) ?? (first ? "primary" : "secondary"), ask: words(given.ask, KIT_CARDS_LIMITS.ask) || label };
}

function headOf(value: unknown): KitHead | null {
  const given = loose(value);
  const title = given ? words(given.title, KIT_CARDS_LIMITS.title) : "";
  if (!given || !title) return null;
  const subtitle = (typeof given.subtitle === "string" ? [given.subtitle] : listed(given.subtitle, KIT_CARDS_LIMITS.subtitle)).map((each) => words(each, KIT_CARDS_LIMITS.line)).filter(Boolean);
  const lead = leadOf(given.lead);
  const state = oneOf(KIT_CARD_STATES, given.state);
  const progress = loose(given.progress);
  const label = progress ? words(progress.label, KIT_CARDS_LIMITS.line) : "";
  const value100 = progress && typeof progress.value === "number" && Number.isFinite(progress.value) ? Math.max(0, Math.min(100, progress.value)) : null;
  return { title, subtitle, ...(lead ? { lead } : {}), ...(state ? { state } : {}), ...(label ? { progress: { label, ...(value100 === null ? {} : { value: value100 }) } } : {}) };
}

export function cardsOf(input: unknown): { title: string; cards: KitCard[]; dropped: KitCardsDropped[] } {
  const given = loose(input) ?? {};
  const dropped: KitCardsDropped[] = [];
  const cards: KitCard[] = [];
  const all = Array.isArray(given.cards) ? given.cards : [];
  all.forEach((each, index) => {
    const path = `cards[${index}]`;
    if (cards.length >= KIT_CARDS_LIMITS.cards) return void dropped.push({ path, why: `only ${KIT_CARDS_LIMITS.cards} cards are drawn at once` });
    const card = loose(each);
    const head = card ? headOf(card.head) : null;
    if (!card || !head) return void dropped.push({ path, why: "a card needs head.title" });
    const parts: KitPart[] = [];
    listed(card.parts, KIT_CARDS_LIMITS.parts).forEach((part, at) => {
      const read = partOf(part);
      if (typeof read === "string") dropped.push({ path: `${path}.parts[${at}]`, why: read });
      else parts.push(read);
    });
    const buttons = listed(card.buttons, KIT_CARDS_LIMITS.buttons)
      .map((button, at) => buttonOf(button, at === 0))
      .filter((button): button is KitButton => button !== null);
    const family = oneOf(KIT_CARD_FAMILIES, card.family) ?? (parts.some((part) => part.kind === "draft") ? "draft" : "note");
    cards.push({ id: words(card.id, KIT_CARDS_LIMITS.line) || `card${index + 1}`, family, head, parts, buttons });
  });
  return { title: words(given.title, KIT_CARDS_LIMITS.title), cards, dropped };
}

function partText(part: KitPart): string {
  if (part.kind === "text") return part.markdown;
  if (part.kind === "note") return `✓ ${part.text}`;
  if (part.kind === "link") return part.label ? `${part.label}: ${part.url}` : part.url;
  if (part.kind === "rows") return [...(part.heading ? [part.heading] : []), ...part.rows.map((row) => `- ${row.title}${row.detail ? ` (${row.detail})` : ""}${row.url ? ` ${row.url}` : ""}`)].join("\n");
  if (part.kind === "draft") return [`Draft${part.to ? ` to ${part.to}` : ""}${part.subject ? `, subject "${part.subject}"` : ""}:`, part.text].join("\n");
  if (part.kind === "answer") return "(the owner can type their own answer)";
  if (part.kind === "sources") return `From: ${part.sources.map((source) => (source.url ? `${source.title} ${source.url}` : source.title)).join("; ")}`;
  if (part.kind === "pictures") return `(${part.pictures.length} ${part.pictures.length === 1 ? "picture" : "pictures"})`;
  return "";
}

export function cardsText(title: string, cards: KitCard[]): string {
  const blocks = cards.map((card) => {
    const state = card.head.progress ? ` [${card.head.progress.label}${card.head.progress.value === undefined ? "" : ` ${Math.round(card.head.progress.value)}%`}]` : card.head.state ? ` [${card.head.state}]` : "";
    const head = `${card.head.title}${card.head.subtitle.length ? ` · ${card.head.subtitle.join(" · ")}` : ""}${state}`;
    const buttons = card.buttons.length ? `Choices: ${card.buttons.map((button, index) => `${index + 1}. ${button.label}`).join("  ")}` : "";
    return [head, ...card.parts.map(partText).filter(Boolean), buttons].filter(Boolean).join("\n");
  });
  return [...(title ? [title] : []), ...blocks].join("\n\n");
}

export interface KitCardsDeps {
  kit: MemoryMapDeps["kit"];
  serve: MemoryMapDeps["serve"];
  thread: MemoryMapDeps["thread"];
  avatar: MemoryMapDeps["avatar"];
}

function dressed(lead: KitLead | undefined, deps: KitCardsDeps): KitLead | undefined {
  if (!lead) return undefined;
  if (lead.kind === "app") return { ...lead, icon: KIT_LOOKS.iconOf(lead.platform) };
  if (lead.kind !== "person") return lead;
  let known: ReturnType<KitCardsDeps["thread"]> = null;
  try {
    known = deps.thread({ person: lead.name, platform: lead.platform ?? null });
  } catch {}
  const platform = lead.platform ?? known?.platform;
  const picture = KIT_LOOKS.pictureOf(known?.avatar ?? null);
  return { ...lead, ...(platform ? { platform, icon: KIT_LOOKS.iconOf(platform) } : {}), ...(picture ? { picture } : {}) };
}

export function dressedCards(cards: KitCard[], deps: KitCardsDeps): KitCard[] {
  return cards.map((card) => {
    const lead = dressed(card.head.lead, deps);
    const { lead: _bare, ...head } = card.head;
    return {
      ...card,
      head: { ...head, ...(lead ? { lead } : {}) },
      parts: card.parts.map((part) =>
        part.kind === "rows"
          ? {
              ...part,
              rows: part.rows.map((row) => {
                const rowLead = dressed(row.lead, deps);
                const { lead: _rowBare, ...rest } = row;
                return { ...rest, ...(rowLead ? { lead: rowLead } : {}) };
              }),
            }
          : part,
      ),
    };
  });
}

const kept = new Map<string, KitCardsPayload>();

export function keepCards(payload: KitCardsPayload): void {
  kept.delete(payload.rev);
  kept.set(payload.rev, payload);
  for (const rev of kept.keys()) {
    if (kept.size <= KIT_CARDS_LIMITS.kept) break;
    kept.delete(rev);
  }
}

export const keptCards = (rev: string): KitCardsPayload | null => kept.get(rev) ?? null;

export function kitCardsUrl(origin: string, rev: string): string {
  return `${origin}/?log=${KIT_CARDS_VIEW}&rev=${encodeURIComponent(rev)}`;
}

export const KIT_CARDS_DEPS: KitCardsDeps = { kit: MEMORY_MAP_DEPS.kit, serve: MEMORY_MAP_DEPS.serve, thread: MEMORY_MAP_DEPS.thread, avatar: MEMORY_MAP_DEPS.avatar };

export function runKitCards(input: unknown, ui: boolean, deps: KitCardsDeps = KIT_CARDS_DEPS): CallToolResult {
  const read = cardsOf(input);
  const issues = read.dropped.map((each) => `${each.path}: ${each.why}`);
  if (!read.cards.length) {
    const error = Array.isArray((loose(input) ?? {}).cards) && issues.length ? "cardsInvalid" : "cardsEmpty";
    return { content: [{ type: "text", text: `No card could be drawn (${error}). ${issues.join("; ") || "Pass cards: each needs head.title."}` }], structuredContent: { drawn: false, error, issues }, isError: true };
  }
  const text = cardsText(read.title, read.cards);
  const summary = { ...(read.title ? { title: read.title } : {}), cards: read.cards, dropped: read.dropped };
  const dist = ui ? deps.kit() : null;
  if (!dist) return { content: [{ type: "text", text }], structuredContent: { ...summary, drawn: false } };
  const cards = dressedCards(read.cards, deps);
  const rev = createHash("sha256").update(JSON.stringify([read.title, cards])).digest("hex").slice(0, 24);
  keepCards({ rev, ...(read.title ? { title: read.title } : {}), cards });
  const origin = deps.serve(dist, { cards: keptCards, avatar: deps.avatar });
  const view = { url: kitCardsUrl(origin, rev), rev: `cards:${rev}`, ask: {}, still: true };
  const said = `${read.cards.length === 1 ? "The card is" : `${read.cards.length} cards are`} shown to the person. What they press or type there comes to you as their next message; nothing was sent to anyone. Don't repeat the cards as text.`;
  return { content: [{ type: "text", text: `${text}\n\n${said}` }], structuredContent: { ...summary, drawn: true }, _meta: { [REPORT_VIEW_META_KEY]: view } };
}
