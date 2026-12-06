export const KIT_CARDS_TOOL = "showCards";
export const KIT_CARDS_PATH = "/logCards.json";
export const KIT_CARDS_VIEW = "cards";
export const KIT_CARD_FAMILIES = ["draft", "ask", "action", "task", "event", "note", "link"] as const;
export const KIT_CARD_STATES = ["working", "done", "failed"] as const;
export const KIT_LEAD_KINDS = ["person", "app", "glyph", "picture", "hint"] as const;
export const KIT_GLYPHS = ["user", "forward", "system", "error", "setup", "ai", "unknown"] as const;
export const KIT_PART_KINDS = ["text", "note", "link", "rows", "draft", "answer", "sources", "pictures", "sheet", "divider", "facts", "quote", "table", "people", "days", "chart", "steps", "player", "files"] as const;
export const KIT_ATTENDEE_ANSWERS = ["going", "declined", "maybe", "waiting"] as const;
export const KIT_ITEM_FACES = ["conversation", "thread", "email", "event", "task", "document", "page", "picture", "notice"] as const;
export const KIT_DOCUMENT_LOOKS = ["notion", "docs", "pdf", "markdown"] as const;
export const KIT_EVENT_STATUSES = ["cancelled", "tentative"] as const;
export const KIT_BUTTON_TONES = ["primary", "secondary"] as const;
export const KIT_CARDS_LIMITS = { cards: 12, parts: 12, rows: 20, pictures: 8, buttons: 6, subtitle: 4, title: 160, line: 240, text: 6000, ask: 2000, url: 2000, kept: 24, turns: 40, sheetRows: 40, sheetColumns: 10, cell: 200, facts: 8, people: 12, days: 7, points: 120, tableRows: 12, tableColumns: 6, files: 8, attendees: 12 } as const;
export const KIT_CARDS_REFUSALS = ["cardsEmpty", "cardsInvalid"] as const;

export type KitCardFamily = (typeof KIT_CARD_FAMILIES)[number];
export type KitCardState = (typeof KIT_CARD_STATES)[number];
export type KitGlyph = (typeof KIT_GLYPHS)[number];
export type KitButtonTone = (typeof KIT_BUTTON_TONES)[number];
export type KitItemFace = (typeof KIT_ITEM_FACES)[number];
export type KitDocumentLook = (typeof KIT_DOCUMENT_LOOKS)[number];
export type KitEventStatus = (typeof KIT_EVENT_STATUSES)[number];
export type KitAttendeeAnswer = (typeof KIT_ATTENDEE_ANSWERS)[number];

export type KitLead =
  | { kind: "person"; name: string; platform?: string; picture?: string; icon?: string }
  | { kind: "app"; platform: string; icon?: string }
  | { kind: "glyph"; glyph: KitGlyph }
  | { kind: "picture"; src: string }
  | { kind: "hint"; hint: string };

export interface KitRow {
  title: string;
  detail?: string;
  url?: string;
  ask?: string;
  end?: string;
  lead?: KitLead;
}

export interface KitFact {
  label: string;
  value: string;
  was?: string;
}

export interface KitDay {
  label: string;
  day: string;
  note?: string;
  on?: boolean;
}

export interface KitFile {
  name: string;
  type?: string;
  detail?: string;
  url?: string;
}

export interface KitAttendee {
  name: string;
  answer: KitAttendeeAnswer;
  organizer?: boolean;
  picture?: string;
}

export type KitPart =
  | { kind: "text"; markdown: string }
  | { kind: "note"; text: string }
  | { kind: "link"; url: string; label?: string }
  | { kind: "rows"; heading?: string; rows: KitRow[] }
  | { kind: "draft"; text: string; to?: string; subject?: string }
  | { kind: "answer"; placeholder?: string; ask?: string }
  | { kind: "sources"; sources: { title: string; url?: string }[] }
  | { kind: "pictures"; pictures: string[] }
  | { kind: "sheet"; name?: string; cells: string[][] }
  | { kind: "divider" }
  | { kind: "facts"; facts: KitFact[] }
  | { kind: "quote"; text: string; name?: string; platform?: string; picture?: string; icon?: string }
  | { kind: "table"; cells: string[][] }
  | { kind: "people"; heading?: string; people: { name: string; platform?: string; picture?: string }[] }
  | { kind: "days"; days: KitDay[] }
  | { kind: "chart"; points: number[]; value?: string; label?: string; change?: string }
  | { kind: "steps"; label: string; done: number; of: number; detail?: string }
  | { kind: "player"; title: string; detail?: string; picture?: string; playing?: boolean }
  | { kind: "files"; files: KitFile[] };

export interface KitPerson {
  name: string;
  picture?: string;
}

export interface KitTurn {
  mine: boolean;
  text: string;
  name?: string;
  picture?: string;
}

export interface KitItem {
  face: KitItemFace;
  title?: string;
  words?: string;
  platform?: string;
  icon?: string;
  when?: number;
  person?: KitPerson;
  turns?: KitTurn[];
  count?: number;
  subject?: string;
  messages?: number;
  files?: number;
  start?: number;
  end?: number;
  allDay?: boolean;
  place?: string;
  status?: string;
  done?: boolean;
  due?: number;
  look?: KitDocumentLook;
  src?: string;
  url?: string;
  picture?: string;
  ask?: string;
  opened?: boolean;
  attendees?: KitAttendee[];
  join?: string;
}

export interface KitButton {
  label: string;
  tone: KitButtonTone;
  ask: string;
}

export interface KitHead {
  title: string;
  subtitle: string[];
  lead?: KitLead;
  state?: KitCardState;
  progress?: { label: string; value?: number };
}

export interface KitCard {
  id: string;
  family: KitCardFamily;
  head: KitHead;
  parts: KitPart[];
  buttons: KitButton[];
  item?: KitItem;
}

export interface KitCardsDropped {
  path: string;
  why: string;
}

export interface KitCardsPayload {
  rev: string;
  title?: string;
  cards: KitCard[];
}

const TEXT = { type: "string" } as const;

export const KIT_LEAD_SCHEMA = {
  type: "object",
  description: "The tile at the top left of the card: who or what it is about",
  properties: {
    kind: { type: "string", enum: [...KIT_LEAD_KINDS], description: "person (a picture with the app's badge), app (the platform's logo), glyph, picture or hint (a few words in a tile)" },
    name: { ...TEXT, description: "person: their name or handle; log looks up their picture" },
    platform: { ...TEXT, description: "person or app: the platform, e.g. discord" },
    glyph: { type: "string", enum: [...KIT_GLYPHS], description: "glyph: which one" },
    src: { ...TEXT, description: "picture: an https or data URL" },
    hint: { ...TEXT, description: "hint: a few words" },
  },
  required: ["kind"],
} as const;

const WHEN = { ...TEXT, description: "A date and time, ISO 8601" } as const;

export const KIT_ITEM_SCHEMA = {
  type: "object",
  description: "Instead of head and parts: one thing from an app, drawn as that kind of thing's own card. conversation (a chat with one person: their picture and the last two turns as overlapping sheets), thread (a group chat or channel: who said what, down a rail), email, event (a date leaf), task, document (a page), page (a web page), picture or notice",
  properties: {
    face: { type: "string", enum: [...KIT_ITEM_FACES] },
    title: { ...TEXT, description: "thread: the chat's name. event, task, document, page, notice: its title" },
    words: { ...TEXT, description: "Its words: the email's or document's opening, the notice's text, or a chat's last line when turns are not given" },
    platform: { ...TEXT, description: "The platform it is from, e.g. discord" },
    when: WHEN,
    person: { ...TEXT, description: "conversation: who it is with. email: who it is from. log looks up their picture" },
    turns: { type: "array", maxItems: KIT_CARDS_LIMITS.turns, items: { type: "object", properties: { mine: { type: "boolean", description: "true when the owner wrote it" }, name: { ...TEXT, description: "Who wrote it, in a thread" }, text: TEXT }, required: ["text"] }, description: "conversation, thread: the messages, oldest first" },
    count: { type: "number", description: "thread: how many messages it holds" },
    subject: { ...TEXT, description: "email: its subject" },
    messages: { type: "number", description: "email: how many messages" },
    files: { type: "number", description: "email: how many files are attached" },
    start: WHEN,
    end: WHEN,
    allDay: { type: "boolean" },
    place: { ...TEXT, description: "event: where" },
    status: { ...TEXT, description: "event: cancelled or tentative. task: its status in a word or two" },
    done: { type: "boolean", description: "task: whether it is done" },
    due: WHEN,
    look: { type: "string", enum: [...KIT_DOCUMENT_LOOKS], description: "document: which kind of page" },
    src: { ...TEXT, description: "picture: an https or data URL" },
    url: { ...TEXT, description: "page: its address" },
    picture: { ...TEXT, description: "page: a picture for it, https or data URL" },
    ask: { ...TEXT, maxLength: KIT_CARDS_LIMITS.ask, description: "What pressing the card says to you" },
    opened: { type: "boolean", description: "Draw the card opened: every turn, the facts in wells (when, where, status, due), who is invited and how each answered" },
    attendees: { type: "array", maxItems: KIT_CARDS_LIMITS.attendees, items: { type: "object", properties: { name: TEXT, answer: { type: "string", enum: [...KIT_ATTENDEE_ANSWERS] }, organizer: { type: "boolean" } }, required: ["name"] }, description: "event, opened: who is invited and how each answered" },
    join: { ...TEXT, description: "event, opened: the meeting link behind its Join button" },
  },
  required: ["face"],
} as const;

export const KIT_CARDS_INPUT_SCHEMA = {
  type: "object",
  properties: {
    title: { ...TEXT, maxLength: KIT_CARDS_LIMITS.title, description: "A line above the cards" },
    cards: {
      type: "array",
      minItems: 1,
      maxItems: KIT_CARDS_LIMITS.cards,
      description: "The cards, in the order to show them",
      items: {
        type: "object",
        properties: {
          id: { ...TEXT, description: "Your own id for the card; it comes back in what the owner presses" },
          family: { type: "string", enum: [...KIT_CARD_FAMILIES], description: "What the card is: draft (a message waiting for a yes), ask (a question with answers), action (something proposed), task (work running), event (a time and place), note (words) or link (a page)" },
          head: {
            type: "object",
            properties: {
              title: { ...TEXT, maxLength: KIT_CARDS_LIMITS.title },
              subtitle: { type: "array", items: TEXT, maxItems: KIT_CARDS_LIMITS.subtitle, description: "Short pieces shown under the title, joined by dots" },
              lead: KIT_LEAD_SCHEMA,
              state: { type: "string", enum: [...KIT_CARD_STATES], description: "working (a spinner), done or failed (a badge)" },
              progress: { type: "object", properties: { label: TEXT, value: { type: "number", minimum: 0, maximum: 100 } }, required: ["label"], description: "A running job: its label and, when known, how far along it is" },
            },
            required: ["title"],
          },
          parts: {
            type: "array",
            maxItems: KIT_CARDS_LIMITS.parts,
            description: "The body, top to bottom",
            items: {
              type: "object",
              properties: {
                kind: { type: "string", enum: [...KIT_PART_KINDS], description: "text (markdown), note (one line with a tick), link, rows (a list, each row with a lead: use person leads for a list of people), draft (text the owner can edit), answer (a field for the owner's own words), sources, pictures, sheet (a table as a spreadsheet grid), divider, facts (wells with a label, a value and the old value struck through), quote (someone's words in a well with their face), table (a small table in a well), people (a strip of faces with names), days (a strip of days), chart (a line with its figure), steps (how far along something is), player (a track with play controls) or files (files as rows in a well)" },
                markdown: { ...TEXT, description: "text: the words" },
                facts: { type: "array", maxItems: KIT_CARDS_LIMITS.facts, items: { type: "object", properties: { label: TEXT, value: TEXT, was: { ...TEXT, description: "The old value, shown struck through" } }, required: ["label", "value"] }, description: "facts: each well" },
                people: { type: "array", maxItems: KIT_CARDS_LIMITS.people, items: { type: "object", properties: { name: TEXT, platform: TEXT }, required: ["name"] }, description: "people: each face; log looks up the pictures" },
                days: { type: "array", maxItems: KIT_CARDS_LIMITS.days, items: { type: "object", properties: { label: { ...TEXT, description: "Mon" }, day: { ...TEXT, description: "14" }, note: TEXT, on: { type: "boolean", description: "The day that matters" } }, required: ["label", "day"] }, description: "days: each day" },
                points: { type: "array", maxItems: KIT_CARDS_LIMITS.points, items: { type: "number" }, description: "chart: the line, oldest first" },
                value: { ...TEXT, description: "chart: the figure above the line, e.g. $12,480" },
                change: { ...TEXT, description: "chart: the change beside the figure, e.g. +4.2%" },
                done: { type: "number", description: "steps: how many are done" },
                of: { type: "number", description: "steps: how many there are" },
                detail: { ...TEXT, description: "steps, player: a quiet line under the label or title" },
                title: { ...TEXT, description: "player: the track or playlist" },
                picture: { ...TEXT, description: "player: its cover, https or data URL" },
                playing: { type: "boolean", description: "player: whether it is playing" },
                platform: { ...TEXT, description: "quote: the platform they said it on" },
                files: { type: "array", maxItems: KIT_CARDS_LIMITS.files, items: { type: "object", properties: { name: TEXT, type: { ...TEXT, description: "PDF, DOC, PNG" }, detail: TEXT, url: TEXT }, required: ["name"] }, description: "files: each file" },
                text: { ...TEXT, description: "note: the line. draft: the message. quote: what they said" },
                url: { ...TEXT, description: "link: where it goes" },
                label: { ...TEXT, description: "link: what it says. chart: what the figure is. steps: where it stands, e.g. 10 min left" },
                heading: { ...TEXT, description: "rows: a heading above them" },
                rows: { type: "array", maxItems: KIT_CARDS_LIMITS.rows, items: { type: "object", properties: { title: TEXT, detail: TEXT, url: TEXT, ask: { ...TEXT, description: "What pressing the row says to you" }, end: { ...TEXT, description: "A word at the row's right, e.g. Going" }, lead: KIT_LEAD_SCHEMA }, required: ["title"] }, description: "rows: each row" },
                to: { ...TEXT, description: "draft: who it is to" },
                subject: { ...TEXT, description: "draft: a subject line" },
                placeholder: { ...TEXT, description: "answer: the field's hint" },
                ask: { ...TEXT, description: "answer: words put before what the owner types" },
                sources: { type: "array", maxItems: KIT_CARDS_LIMITS.rows, items: { type: "object", properties: { title: TEXT, url: TEXT }, required: ["title"] }, description: "sources: where it came from" },
                pictures: { type: "array", maxItems: KIT_CARDS_LIMITS.pictures, items: TEXT, description: "pictures: https or data URLs" },
                name: { ...TEXT, description: "sheet: the sheet's name. quote: who said it" },
                cells: { type: "array", maxItems: KIT_CARDS_LIMITS.sheetRows, items: { type: "array", maxItems: KIT_CARDS_LIMITS.sheetColumns, items: TEXT }, description: "sheet, table: the table, row by row, the column names first" },
              },
              required: ["kind"],
            },
          },
          item: KIT_ITEM_SCHEMA,
          buttons: {
            type: "array",
            maxItems: KIT_CARDS_LIMITS.buttons,
            description: "The buttons under the card. Three or more on an ask card are numbered",
            items: { type: "object", properties: { label: TEXT, tone: { type: "string", enum: [...KIT_BUTTON_TONES] }, ask: { ...TEXT, maxLength: KIT_CARDS_LIMITS.ask, description: "What pressing it says to you, as the owner's next message (default: the label)" } }, required: ["label"] },
          },
        },
      },
    },
  },
  required: ["cards"],
  additionalProperties: false,
} as const;

export const KIT_CARDS_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "The line above the cards" },
    cards: { type: "array", items: { type: "object" }, description: "The cards as log read them" },
    dropped: { type: "array", items: { type: "object", properties: { path: { type: "string" }, why: { type: "string" } }, required: ["path", "why"] }, description: "Each piece left out and why" },
    drawn: { type: "boolean", description: "Whether the cards were drawn, or only given as text" },
    error: { type: "string", description: "The refusal code, when the cards were refused" },
    issues: { type: "array", items: { type: "string" }, description: "What to fix, when refused" },
  },
} as const;
