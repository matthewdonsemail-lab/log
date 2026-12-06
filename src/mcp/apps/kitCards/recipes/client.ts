import { FACT_TOPICS } from "../../../../memory/map/index.ts";
import type { MemoryMapItem, MemoryMapLine, PersonThread } from "../../../../memory/map/index.ts";
import { ago } from "../../../../relate/graph/index.ts";
import type { ConnectedContext } from "../../../../relate/graph/index.ts";
import { KIT_PROMISE_SLOTS, KIT_RECIPE_KINDS, KIT_RECIPE_LIMITS } from "./types.ts";
import type { KitRecipe, KitRecipeCards, KitRecipeDeps, KitRoomName } from "./types.ts";
import { replySteps } from "../../../../inbox/watch/client.ts";

type Card = Record<string, unknown>;

const nameKey = (value: string | null | undefined): string => (value ?? "").trim().replace(/^@/, "").toLowerCase();
const cut = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most - 1)}…` : text);
const flat = (text: string): string => text.replace(/\s+/g, " ").trim();
const msOf = (at: string | null): number | null => {
  const ms = at ? Date.parse(at) : Number.NaN;
  return Number.isFinite(ms) ? ms : null;
};
const listWords = (words: string[]): string => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : (words[0] ?? ""));
const PROMISE_TOPICS = new Set<string>(KIT_PROMISE_SLOTS.map((slot) => FACT_TOPICS[slot]).filter((topic): topic is string => Boolean(topic)));


const draftSteps = (thread: { platform: string; account: string; conversationId: string }): string =>
  `First claim the chat: \`inboxClaim\` { platform: "${thread.platform}", account: "${thread.account}", chat: "${thread.conversationId}" }. Then ${replySteps(thread.platform, thread.account)}`;

export function recipeOf(value: unknown): KitRecipe | string {
  const given = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  const kind = given ? KIT_RECIPE_KINDS.find((each) => each === given.kind) : undefined;
  if (!given || !kind) return `from.kind must be one of ${KIT_RECIPE_KINDS.join(", ")}`;
  const text = (key: string, most: number = KIT_RECIPE_LIMITS.name): string => (typeof given[key] === "string" ? (given[key] as string).trim().slice(0, most) : "");
  const name = text("name");
  const chat = kind === "promise" || kind === "find" ? "" : text("chat");
  if (kind === "find" && !name) return "find needs name: the words to look for";
  if (!name && !chat && kind !== "promise") return `${kind} needs name (who it is about) or chat (the conversation id a hook gave)`;
  const platform = text("platform").toLowerCase();
  const account = text("account");
  const draft = kind === "waiting" ? text("draft", KIT_RECIPE_LIMITS.draft) : "";
  return { kind, name, ...(platform ? { platform } : {}), ...(account ? { account } : {}), ...(chat ? { chat } : {}), ...(draft ? { draft } : {}) };
}

export function contextFor(contexts: readonly ConnectedContext[], thread: PersonThread | null, name: string): ConnectedContext | null {
  const wanted = new Set([nameKey(name), nameKey(thread?.person)].filter(Boolean));
  const named = contexts.filter((each) => wanted.has(nameKey(each.person.name)) || wanted.has(nameKey(each.person.handle)));
  return named.find((each) => !thread || each.person.platform === thread.platform) ?? named[0] ?? (contexts.length === 1 ? (contexts[0] ?? null) : null);
}

const ID_LIKE = /^[a-z]?\d{6,}$/i;
const APP_WORDS: Readonly<Record<string, string>> = { x: "X", twitter: "X", instagram: "Instagram", discord: "Discord", slack: "Slack", facebook: "Facebook", reddit: "Reddit", linkedin: "LinkedIn", tiktok: "TikTok", youtube: "YouTube" };

export function sharedRoomsText(context: ConnectedContext | null, room: (account: string, room: string) => KitRoomName | null, people: readonly string[]): string {
  const skip = new Set(people.map(nameKey).filter(Boolean));
  const named = (context?.sharedRooms ?? [])
    .filter((each) => each.members > 2)
    .map((each) => {
      const known = room(each.account, each.room);
      const name = each.server ? `${each.server} #${each.room}` : (known?.name ?? (ID_LIKE.test(each.room) ? null : each.room));
      if (name && !ID_LIKE.test(name) && !skip.has(nameKey(name))) return `**${name}**`;
      return `a group of ${each.members} on ${APP_WORDS[known?.platform ?? ""] ?? known?.platform ?? "one app"}`;
    });
  const rooms = [...new Set(named)].slice(0, KIT_RECIPE_LIMITS.rooms);
  if (!rooms.length) return "";
  const more = new Set(named).size - rooms.length;
  return `You are both in ${listWords(more > 0 ? [...rooms, `${more} more`] : rooms)}.`;
}

function introducersPart(context: ConnectedContext | null, self: readonly string[]): Card | null {
  const skip = new Set(self.map(nameKey).filter(Boolean));
  const people = (context?.introducers ?? []).filter((each) => !skip.has(nameKey(each.handle))).slice(0, KIT_RECIPE_LIMITS.introducers).map((each) => ({ name: each.handle.replace(/^@/, ""), ...(context ? { platform: context.person.platform } : {}) }));
  return people.length ? { kind: "people", heading: "Could introduce you", people } : null;
}

export function waitingLines(thread: PersonThread): MemoryMapLine[] {
  const lastMine = thread.lines.map((line) => line.mine).lastIndexOf(true);
  return thread.lines.slice(lastMine + 1).filter((line) => !line.mine);
}

const lead = (thread: PersonThread): Card => ({ kind: "person", name: thread.person, platform: thread.platform });
const idOf = (kind: string, name: string): string => `${kind}:${nameKey(name).replace(/[^a-z0-9._-]+/g, "-")}`;

const selfOf = (thread: PersonThread, context: ConnectedContext | null, name: string): string[] => [thread.person, name, context?.person.name ?? "", context?.person.handle ?? ""];

export function groupWaitingCard(recipe: KitRecipe, thread: PersonThread, now: number): Card {
  const waiting = waitingLines(thread);
  const shown = (waiting.length ? waiting : thread.lines.filter((line) => !line.mine).slice(-1)).slice(-KIT_RECIPE_LIMITS.groupLines);
  const last = msOf(thread.lines[thread.lines.length - 1]?.at ?? null);
  const rows = shown.map((line) => ({ title: line.who ?? "Someone", detail: cut(flat(line.text), KIT_RECIPE_LIMITS.quote), lead: { kind: "person", name: line.who ?? "Someone", platform: thread.platform } }));
  return {
    id: idOf("waiting", `${thread.platform}-${thread.conversationId}`),
    family: recipe.draft ? "draft" : "action",
    head: { title: waiting.length ? `${waiting.length} new in ${thread.person}` : thread.person, subtitle: [thread.app, waiting.length ? ago(last, now) : "you wrote last"], lead: { kind: "app", platform: thread.platform } },
    parts: [...(rows.length ? [{ kind: "rows", inline: true, rows }] : []), ...(recipe.draft ? [{ kind: "draft", to: thread.person, text: recipe.draft }] : [])],
    buttons: recipe.draft
      ? [{ label: "Send", tone: "primary", ask: `Send this reply in ${thread.person} on ${thread.app}` }, { label: "Discard", tone: "secondary", ask: `Drop the reply in ${thread.person}` }]
      : [{ label: "Draft a reply", tone: "primary", ask: `Draft a reply in ${thread.person} on ${thread.app}. ${draftSteps(thread)}` }, { label: "Open the chat", tone: "secondary", ask: `Open ${thread.person} on ${thread.app}` }],
  };
}

export function waitingCard(recipe: KitRecipe, thread: PersonThread, context: ConnectedContext | null, now: number, room: KitRecipeDeps["room"]): Card {
  const waiting = waitingLines(thread);
  const theirs = waiting.length ? waiting : thread.lines.filter((line) => !line.mine).slice(-1);
  const said = theirs.slice(-KIT_RECIPE_LIMITS.quoteLines);
  const last = msOf(thread.lines[thread.lines.length - 1]?.at ?? null);
  const rooms = sharedRoomsText(context, room, selfOf(thread, context, recipe.name));
  const app = thread.app;
  const parts: Card[] = [
    ...(said.length ? [{ kind: "quote", text: cut(said.map((line) => flat(line.text)).join(" "), KIT_RECIPE_LIMITS.quote), name: thread.person, platform: thread.platform }] : []),
    ...(rooms ? [{ kind: "text", markdown: rooms }] : []),
    ...(recipe.draft ? [{ kind: "draft", to: thread.person, text: recipe.draft }] : []),
  ];
  const buttons = recipe.draft
    ? [{ label: "Send", tone: "primary", ask: `Send this reply to ${thread.person} on ${app}` }, { label: "Discard", tone: "secondary", ask: `Drop the reply to ${thread.person}` }]
    : [{ label: "Draft a reply", tone: "primary", ask: `Draft a reply to ${thread.person} on ${app}. ${draftSteps(thread)}` }, { label: "Open the chat", tone: "secondary", ask: `Open my chat with ${thread.person} on ${app}` }];
  return {
    id: idOf("waiting", thread.person),
    family: recipe.draft ? "draft" : "action",
    head: { title: waiting.length ? `${thread.person} is waiting on you` : thread.person, subtitle: [app, waiting.length ? `${waiting.length} ${waiting.length === 1 ? "message" : "messages"}, ${ago(last, now)}` : "you wrote last"], lead: lead(thread) },
    parts,
    buttons,
  };
}

export function personCard(thread: PersonThread, context: ConnectedContext | null, now: number, room: KitRecipeDeps["room"], name: string): Card {
  const lastTheirs = thread.lines.filter((line) => !line.mine).slice(-1)[0];
  const talks = context?.talks ?? [];
  const theirs = talks.reduce((sum, each) => sum + each.theirs, 0);
  const ours = talks.reduce((sum, each) => sum + each.ours, 0);
  const lastTalk = Math.max(0, ...talks.map((each) => each.lastAtMs ?? 0), msOf(thread.lines[thread.lines.length - 1]?.at ?? null) ?? 0);
  const facts = [
    ...(theirs || ours ? [{ label: "Messages", value: `${theirs} from them`, note: `${ours} from you` }] : [{ label: "Messages", value: `${thread.total} in your chat` }]),
    { label: "Last talked", value: lastTalk ? ago(lastTalk, now) : "Not yet", platform: thread.platform },
  ];
  const known = thread.facts.slice(0, KIT_RECIPE_LIMITS.facts).map((fact) => ({ title: FACT_TOPICS[fact.slot] ?? "Known", detail: flat(fact.text) }));
  const self = selfOf(thread, context, name);
  const rooms = sharedRoomsText(context, room, self);
  const introducers = introducersPart(context, self);
  const parts: Card[] = [
    ...(lastTheirs ? [{ kind: "quote", text: cut(flat(lastTheirs.text), KIT_RECIPE_LIMITS.quote), name: thread.person, platform: thread.platform }] : []),
    { kind: "facts", facts },
    ...(known.length ? [{ kind: "rows", inline: true, rows: known }] : []),
    ...(rooms ? [{ kind: "text", markdown: rooms }] : []),
    ...(introducers ? [introducers] : []),
  ];
  return {
    id: idOf("person", thread.person),
    family: "note",
    head: { title: thread.person, subtitle: [thread.app, `${thread.total} ${thread.total === 1 ? "message" : "messages"}`], lead: lead(thread) },
    parts,
    buttons: [{ label: "Open the chat", tone: "primary", ask: `Open my chat with ${thread.person} on ${thread.app}` }, { label: "Draft a message", tone: "secondary", ask: `Draft a message to ${thread.person} on ${thread.app}` }],
  };
}

export function promiseCards(items: readonly MemoryMapItem[], name: string): Card[] {
  const wanted = nameKey(name);
  const promises = items.filter((item) => item.kind === "fact" && PROMISE_TOPICS.has(item.topic));
  const theirs = wanted ? promises.filter((item) => nameKey(item.person) === wanted) : promises;
  const words = wanted.split(/\s+/).filter(Boolean);
  const matching = theirs.length || !wanted ? theirs : promises.filter((item) => words.every((word) => `${item.title} ${item.preview}`.toLowerCase().includes(word)));
  return matching.slice(0, KIT_RECIPE_LIMITS.promises).map((item) => ({
    id: `promise:${item.id}`,
    family: "note",
    parts: [{ kind: "text", markdown: `**${item.title}**: ${flat(item.preview)}`, ...(item.person ? { lead: { kind: "person", name: item.person, platform: item.app.toLowerCase() } } : {}) }],
  }));
}

const PLATFORM_OF: Readonly<Record<string, string>> = { x: "twitter", log: "" };

export function findCards(items: readonly MemoryMapItem[]): Card[] {
  return items.slice(0, KIT_RECIPE_LIMITS.finds).map((item) => {
    const platform = PLATFORM_OF[item.app.toLowerCase()] ?? item.app.toLowerCase();
    const lead = item.person ? { kind: "person", name: item.person, ...(platform ? { platform } : {}) } : platform ? { kind: "app", platform } : { kind: "glyph", glyph: "system" };
    return { id: `find:${item.id}`, family: "note", parts: [{ kind: "text", lead, markdown: `**${item.title}**: ${flat(item.preview)}` }] };
  });
}

async function within<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work.catch(() => fallback), new Promise<T>((done) => { timer = setTimeout(() => done(fallback), ms); })]);
  } finally {
    clearTimeout(timer);
  }
}

export async function recipeCards(from: unknown, deps: KitRecipeDeps): Promise<KitRecipeCards> {
  const cards: Card[] = [];
  const dropped: { path: string; why: string }[] = [];
  const given = Array.isArray(from) ? from.slice(0, KIT_RECIPE_LIMITS.from) : [];
  const now = deps.now();
  const related = new Map<string, Promise<ConnectedContext[]>>();
  const relateOnce = (person: string): Promise<ConnectedContext[]> => {
    const key = nameKey(person);
    const known = related.get(key);
    if (known) return known;
    const asked = within(deps.relate(person), KIT_RECIPE_LIMITS.relateMs, []);
    related.set(key, asked);
    return asked;
  };
  for (const [at, value] of given.entries()) {
    const path = `from[${at}]`;
    const recipe = recipeOf(value);
    if (typeof recipe === "string") {
      dropped.push({ path, why: recipe });
      continue;
    }
    if (recipe.kind === "find") {
      const found = findCards(await deps.find(recipe.name, KIT_RECIPE_LIMITS.findRead));
      if (!found.length) dropped.push({ path, why: `log holds no memory with "${recipe.name}"` });
      cards.push(...found);
      continue;
    }
    if (recipe.kind === "promise") {
      const found = promiseCards(deps.promises(KIT_RECIPE_LIMITS.promiseRead), recipe.name);
      if (!found.length) dropped.push({ path, why: `log holds no promise${recipe.name ? ` matching "${recipe.name}"` : ""}` });
      cards.push(...found);
      continue;
    }
    const thread = recipe.chat ? deps.chat({ conversationId: recipe.chat, platform: recipe.platform ?? null, account: recipe.account ?? null }) : deps.thread({ person: recipe.name, platform: recipe.platform ?? null });
    if (!thread) {
      dropped.push({ path, why: recipe.chat ? `log holds no chat ${recipe.chat}${recipe.platform ? ` on ${recipe.platform}` : ""}` : `log holds no chat with "${recipe.name}"${recipe.platform ? ` on ${recipe.platform}` : ""}` });
      continue;
    }
    if (thread.group) {
      if (recipe.kind === "waiting") cards.push(groupWaitingCard(recipe, thread, now));
      else dropped.push({ path, why: `${thread.person} is a group chat; person needs one person's chat` });
      continue;
    }
    const context = contextFor(await relateOnce(thread.person), thread, recipe.name);
    cards.push(recipe.kind === "waiting" ? waitingCard(recipe, thread, context, now, deps.room) : personCard(thread, context, now, deps.room, recipe.name));
  }
  return { cards, dropped };
}
