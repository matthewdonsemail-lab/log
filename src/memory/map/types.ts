export const MEMORY_MAP_GROUPINGS = ['topics', 'time', 'apps', 'people'] as const
export type MemoryMapGrouping = (typeof MEMORY_MAP_GROUPINGS)[number]

export const MEMORY_MAP_KINDS = ['note', 'fact', 'media'] as const
export type MemoryMapKind = (typeof MEMORY_MAP_KINDS)[number]

export const MEMORY_MAP_LIMITS = { items: 1200, maxItems: 3000, title: 80, preview: 140, body: 420, query: 120, regions: 60, linesBefore: 5, linesAfter: 2, line: 240, person: 80, threadLines: 80, threadLine: 1200, threadFacts: 2, threadMatches: 12, builtFacts: 20000 } as const

export const MEMORY_MAP_GROUPING_WORDS: Readonly<Record<MemoryMapGrouping, string>> = { topics: 'Topics', time: 'Time', apps: 'Apps', people: 'People' }

export const MEMORY_MAP_KIND_WORDS: Readonly<Record<MemoryMapKind, string>> = { note: 'Note', fact: 'Fact', media: 'Picture or file' }

export const NOTE_TOPICS: Readonly<Record<string, string>> = { rule: 'Rules', section: 'Rules', skill: 'How-to guides', doc: 'Docs', infra: 'Setup notes', memory: 'Saved memories', pageState: 'Page notes', account: 'Account notes', note: 'Notes' }

export const FACT_TOPICS: Readonly<Record<string, string>> = { job: 'Jobs', workplace: 'Where they work', building: 'What they are building', location: 'Where they are', relationship: 'How you know them', promisedByOwner: 'You promised', promisedByThem: 'They promised', owes: 'You owe', owedToOwner: 'Owed to you', interest: 'Interests' }

export const MEDIA_TOPICS: Readonly<Record<string, string>> = { image: 'Pictures', meme: 'Memes', gif: 'Memes', video: 'Videos', audio: 'Voice notes', file: 'Files' }

export const MEMORY_MAP_NO_PERSON = 'No one in particular'
export const MEMORY_MAP_NO_DATE = 'No date'
export const MEMORY_MAP_OWN_APP = 'log'
export const MEMORY_MAP_REST = 'Everything else'

export interface PersonThreadFact {
  slot: string
  title: string
  text: string
}

export interface PersonThread {
  person: string
  app: string
  platform: string
  account: string
  conversationId: string
  avatar: string | null
  lines: MemoryMapLine[]
  facts: PersonThreadFact[]
  total: number
  rev: string
  group?: boolean
}

export interface PersonThreadAsk {
  person: string
  platform?: string | null
}

export interface ChatThreadAsk {
  conversationId: string
  platform?: string | null
  account?: string | null
}

export interface MemoryMapLine {
  who: string | null
  mine: boolean
  text: string
  at: string | null
  avatar: string | null
}

export const FACT_TITLES: Readonly<Record<string, (person: string) => string>> = {
  promisedByOwner: (person) => `You promised ${person}`,
  promisedByThem: (person) => `${person} promised you`,
  owes: (person) => `You owe ${person}`,
  owedToOwner: (person) => `${person} owes you`,
  job: (person) => `What ${person} does`,
  workplace: (person) => `Where ${person} works`,
  building: (person) => `What ${person} is building`,
  location: (person) => `Where ${person} is`,
  relationship: (person) => `How you know ${person}`,
  interest: (person) => `What ${person} is into`,
}

export const OWNER_SLOTS: ReadonlySet<string> = new Set(['promisedByOwner', 'owes'])

export const MEDIA_WORDS: Readonly<Record<string, string>> = { image: 'Picture', meme: 'Meme', gif: 'Meme', video: 'Video', audio: 'Voice note', file: 'File' }

export interface MemoryMapItem {
  id: string
  kind: MemoryMapKind
  title: string
  preview: string
  body: string
  at: string | null
  topic: string
  app: string
  person: string | null
  ring: number | null
  source: string
  mine: boolean
  lines: MemoryMapLine[]
  avatar: string | null
}

export interface MemoryMapRegion {
  id: string
  title: string
  count: number
  items: number[]
}

export interface MemoryMapCounts {
  notes: number
  facts: number
  media: number
  people: number
  shown: number
  total: number
}

export interface MemoryMap {
  items: MemoryMapItem[]
  counts: MemoryMapCounts
  query: string | null
  rev: string
  builtAt: string
}

export interface MemoryMapAsk {
  query?: string | null
  limit?: number | null
}
