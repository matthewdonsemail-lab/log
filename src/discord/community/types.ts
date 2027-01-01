export const CHANNEL_TYPES = { text: 0, voice: 2, category: 4, announcement: 5, stage: 13, forum: 15, media: 16 } as const

export type CommunityChannelKind = Exclude<keyof typeof CHANNEL_TYPES, 'category'>

export const NEEDS_COMMUNITY: ReadonlySet<CommunityChannelKind> = new Set(['forum', 'announcement', 'stage', 'media'])

export const TOPIC_MAX = { text: 1024, forum: 4096 } as const

export const TAGS_MAX = 20

export const VIEW_CHANNEL = 1n << 10n

export const THREADS = (1n << 35n) | (1n << 36n)

export const PINNED = { most: 5, charsMost: 1800 } as const

export const RETIRED = '-old'

export const POSTING = (1n << 11n) | (1n << 35n) | (1n << 36n) | (1n << 38n)

export const FORMAT_PARTS = { most: 10, messageMost: 150, patternMost: 260, exemptMost: 50 } as const

export const RULE_PREFIX = 'format for #'

export interface PlannedChannel {
  name: string
  kind: CommunityChannelKind
  category?: string
  topic?: string
  tags?: string[]
  hidden?: boolean
  readOnly?: boolean
  slowmode?: number
  format?: string[]
  threads?: boolean
  pinned?: string[]
  was?: string
}

export interface CommunityPlan {
  server: string
  icon?: string
  channels: PlannedChannel[]
  remove?: string[]
}

export interface Overwrite {
  id: string
  type: number
  allow: string
  deny: string
}

export interface ForumTag {
  id?: string
  name: string
  [field: string]: unknown
}

export interface LiveChannel {
  id: string
  name: string
  type: number
  parentId: string | null
  topic: string | null
  slowmode: number
  overwrites: Overwrite[]
  tags: ForumTag[]
  lastMessageId?: string | null
  position?: number
}

export interface LivePost {
  id: string
  text: string
  pinned: boolean
}

export interface FormatRule {
  id: string
  name: string
  enabled: boolean
  patterns: string[]
  message: string
  exempt: string[]
}

export interface LiveServer {
  id: string
  name: string
  hasIcon: boolean
  channels: LiveChannel[]
  rules?: FormatRule[]
  posts?: Record<string, LivePost[]>
}

export interface ChannelBody {
  name?: string
  type?: number
  topic?: string
  parent?: string
  position?: number
  slowmode?: number
  overwrites?: Overwrite[]
  tags?: ForumTag[]
}

export type CommunityStep =
  | { do: 'makeServer'; says: string }
  | { do: 'setIcon'; says: string }
  | { do: 'addCategory'; says: string; name: string }
  | { do: 'addChannel'; says: string; channel: PlannedChannel }
  | { do: 'editChannel'; says: string; channel: PlannedChannel; id: string }
  | { do: 'setFormat'; says: string; channel: PlannedChannel; id?: string }
  | { do: 'renameChannel'; says: string; id: string; name: string }
  | { do: 'orderChannels'; says: string }
  | { do: 'retireChannel'; says: string; id: string; name: string }
  | { do: 'removeChannel'; says: string; id: string; name: string }
  | { do: 'writePost'; says: string; channel: PlannedChannel; text: string }
  | { do: 'editPost'; says: string; channel: PlannedChannel; text: string }
  | { do: 'pinPost'; says: string; channel: PlannedChannel; text: string }
