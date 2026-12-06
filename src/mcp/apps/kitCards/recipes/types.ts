import type { ConnectedContext } from "../../../../relate/graph/index.ts";
import type { ChatThreadAsk, MemoryMapItem, PersonThread, PersonThreadAsk } from "../../../../memory/map/index.ts";

export const KIT_RECIPE_KINDS = ["waiting", "person", "promise"] as const;
export const KIT_PROMISE_SLOTS = ["promisedByOwner", "promisedByThem", "owes", "owedToOwner"] as const;
export const KIT_RECIPE_LIMITS = { from: 6, name: 120, draft: 6000, quoteLines: 3, groupLines: 4, quote: 400, rooms: 3, introducers: 5, facts: 2, promises: 6, promiseRead: 200, relateMs: 6000 } as const;

export type KitRecipeKind = (typeof KIT_RECIPE_KINDS)[number];

export interface KitRecipe {
  kind: KitRecipeKind;
  name: string;
  platform?: string;
  account?: string;
  chat?: string;
  draft?: string;
}

export interface KitRecipeDeps {
  thread: (ask: PersonThreadAsk) => PersonThread | null;
  chat: (ask: ChatThreadAsk) => PersonThread | null;
  promises: (most: number) => MemoryMapItem[];
  relate: (prompt: string) => Promise<ConnectedContext[]>;
  room: (account: string, room: string) => KitRoomName | null;
  now: () => number;
}

export interface KitRoomName {
  name: string | null;
  platform: string;
}

export interface KitRecipeCards {
  cards: Record<string, unknown>[];
  dropped: { path: string; why: string }[];
}
