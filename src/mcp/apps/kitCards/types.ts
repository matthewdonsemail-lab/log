export const KIT_CARDS_TOOL = "showCards";
export const KIT_CARDS_PATH = "/logCards.json";
export const KIT_CARDS_VIEW = "cards";
export const KIT_CARD_FAMILIES = ["draft", "ask", "action", "task", "event", "note", "link"] as const;
export const KIT_CARD_STATES = ["working", "done", "failed"] as const;
export const KIT_LEAD_KINDS = ["person", "app", "glyph", "picture", "hint"] as const;
export const KIT_GLYPHS = ["user", "forward", "system", "error", "setup", "ai", "unknown"] as const;
export const KIT_PART_KINDS = ["text", "note", "link", "rows", "draft", "answer", "sources", "pictures", "divider"] as const;
export const KIT_BUTTON_TONES = ["primary", "secondary"] as const;
export const KIT_CARDS_LIMITS = { cards: 12, parts: 12, rows: 20, pictures: 8, buttons: 6, subtitle: 4, title: 160, line: 240, text: 6000, ask: 2000, url: 2000, kept: 24 } as const;
export const KIT_CARDS_REFUSALS = ["cardsEmpty", "cardsInvalid"] as const;

export type KitCardFamily = (typeof KIT_CARD_FAMILIES)[number];
export type KitCardState = (typeof KIT_CARD_STATES)[number];
export type KitGlyph = (typeof KIT_GLYPHS)[number];
export type KitButtonTone = (typeof KIT_BUTTON_TONES)[number];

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
  lead?: KitLead;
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
  | { kind: "divider" };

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
                kind: { type: "string", enum: [...KIT_PART_KINDS], description: "text (markdown), note (one line with a tick), link, rows, draft (text the owner can edit), answer (a field for the owner's own words), sources, pictures or divider" },
                markdown: { ...TEXT, description: "text: the words" },
                text: { ...TEXT, description: "note: the line. draft: the message" },
                url: { ...TEXT, description: "link: where it goes" },
                label: { ...TEXT, description: "link: what it says" },
                heading: { ...TEXT, description: "rows: a heading above them" },
                rows: { type: "array", maxItems: KIT_CARDS_LIMITS.rows, items: { type: "object", properties: { title: TEXT, detail: TEXT, url: TEXT, ask: { ...TEXT, description: "What pressing the row says to you" }, lead: KIT_LEAD_SCHEMA }, required: ["title"] }, description: "rows: each row" },
                to: { ...TEXT, description: "draft: who it is to" },
                subject: { ...TEXT, description: "draft: a subject line" },
                placeholder: { ...TEXT, description: "answer: the field's hint" },
                ask: { ...TEXT, description: "answer: words put before what the owner types" },
                sources: { type: "array", maxItems: KIT_CARDS_LIMITS.rows, items: { type: "object", properties: { title: TEXT, url: TEXT }, required: ["title"] }, description: "sources: where it came from" },
                pictures: { type: "array", maxItems: KIT_CARDS_LIMITS.pictures, items: TEXT, description: "pictures: https or data URLs" },
              },
              required: ["kind"],
            },
          },
          buttons: {
            type: "array",
            maxItems: KIT_CARDS_LIMITS.buttons,
            description: "The buttons under the card. Three or more on an ask card are numbered",
            items: { type: "object", properties: { label: TEXT, tone: { type: "string", enum: [...KIT_BUTTON_TONES] }, ask: { ...TEXT, maxLength: KIT_CARDS_LIMITS.ask, description: "What pressing it says to you, as the owner's next message (default: the label)" } }, required: ["label"] },
          },
        },
        required: ["head"],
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
