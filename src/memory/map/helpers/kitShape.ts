import type { MemoryMap, PersonThread } from '../types'

export interface KitSource {
  id: string
  kind: string
  provider: string
  appId: string
  name: string
  icon: string
}

export interface KitTopic {
  id: string
  parent: string
  title: string
  summary: string
  count: number
}

export interface KitItem {
  key: string
  kind: string
  at: number
  topic: string
  title: string
  preview: string
  by: string | null
  shape: number
  place: string
  lines: [string, string, number][]
}

export interface KitMap {
  me: string
  rev: string
  sources: KitSource[]
  people: Record<string, { handleId: string; name: string; picture: string }>
  topics: KitTopic[]
  items: KitItem[]
}

export const KIT_OWNER = 'me'

export const KIT_SHAPES = { thread: 1, thing: 3, resource: 4 } as const

export const KIT_TOPIC_GROUPS: readonly { title: string; summary: string; topics: readonly string[] }[] = [
  { title: 'Promises and money', summary: 'What you and they said you would do, and who owes what', topics: ['You promised', 'They promised', 'You owe', 'Owed to you'] },
  { title: 'Who they are', summary: 'Jobs, what they are building, where they are and how you know them', topics: ['Jobs', 'Where they work', 'What they are building', 'Where they are', 'How you know them', 'Interests', 'Facts'] },
  { title: 'Pictures and files', summary: 'What was sent in your chats, described', topics: ['Pictures', 'Memes', 'Videos', 'Voice notes', 'Files'] },
  { title: 'Notes', summary: 'What log and its agents wrote down', topics: ['Saved memories', 'Notes', 'Rules', 'How-to guides', 'Docs', 'Setup notes', 'Page notes', 'Account notes'] },
]

const KIT_APP_IDS: Readonly<Record<string, string>> = { x: 'twitter' }

const appKey = (app: string): string => app.toLowerCase().replace(/[^a-z0-9]/g, '') || 'log'

export interface KitLooks {
  iconOf: (appKey: string) => string
  pictureOf: (avatar: string | null) => string
}

export const KIT_PLAIN_LOOKS: KitLooks = { iconOf: () => '', pictureOf: () => '' }

export function kitMapOf(map: MemoryMap, looks: KitLooks = KIT_PLAIN_LOOKS, now: Date = new Date()): KitMap {
  const apps = [...new Set(map.items.map((item) => item.app))]
  const sources = apps.map((app) => ({ id: `src-${appKey(app)}`, kind: appKey(app), provider: appKey(app), appId: KIT_APP_IDS[appKey(app)] ?? appKey(app), name: app, icon: looks.iconOf(appKey(app)) }))
  const seen = new Map<string, { app: string; avatar: string | null }>()
  const meet = (name: string | null, app: string, avatar: string | null): void => {
    if (!name) return
    const known = seen.get(name)
    if (!known) seen.set(name, { app, avatar })
    else if (!known.avatar && avatar) known.avatar = avatar
  }
  for (const item of map.items) {
    meet(item.person, appKey(item.app), item.avatar)
    for (const line of item.lines) meet(line.who, appKey(item.app), line.avatar)
  }
  const people = Object.fromEntries([...seen].map(([name, known], index) => [name, { handleId: `h-${index + 1}`, name, picture: looks.pictureOf(known.avatar) }]))
  const topics: KitTopic[] = []
  const topicIds = new Map<string, string>()
  KIT_TOPIC_GROUPS.forEach((group, groupIndex) => {
    const groupId = String((groupIndex + 1) * 100)
    const made: KitTopic[] = []
    group.topics.forEach((title, topicIndex) => {
      const count = map.items.filter((item) => item.topic === title).length
      if (!count) return
      const id = String((groupIndex + 1) * 100 + topicIndex + 1)
      topicIds.set(title, id)
      made.push({ id, parent: groupId, title, summary: `${count} ${count === 1 ? 'memory' : 'memories'}`, count })
    })
    if (made.length) topics.push({ id: groupId, parent: '0', title: group.title, summary: group.summary, count: made.reduce((sum, topic) => sum + topic.count, 0) }, ...made)
  })
  const items: KitItem[] = []
  for (const item of map.items) {
    const topic = topicIds.get(item.topic)
    if (!topic) continue
    const at = item.at ? Date.parse(item.at) : Number.NaN
    const stamp = Number.isNaN(at) ? now.getTime() : at
    const lines = item.lines.filter((line) => line.mine || line.who).map((line): [string, string, number] => [line.mine ? KIT_OWNER : (line.who as string), line.text, line.at ? Date.parse(line.at) : stamp])
    const shape = item.kind === 'note' ? KIT_SHAPES.resource : item.kind === 'fact' || lines.length ? KIT_SHAPES.thread : KIT_SHAPES.thing
    items.push({ key: `u-${items.length}`, kind: appKey(item.app), at: stamp, topic, title: item.title, preview: item.kind === 'note' ? item.body || item.preview : item.preview, by: item.kind === 'fact' ? (item.mine ? KIT_OWNER : item.person) : null, shape, place: item.source, lines })
  }
  return { me: 'You', rev: map.rev, sources, people, topics, items }
}

export interface KitSuggestion {
  id: string
  title: string
  subtitle: string
  ask: string
}

export interface KitThread {
  me: string
  rev: string
  person: { name: string; picture: string }
  app: { id: string; name: string; icon: string }
  place: string
  total: number
  lines: [string, string, number][]
  suggestions: KitSuggestion[]
}

export function kitThreadOf(thread: PersonThread, looks: KitLooks = KIT_PLAIN_LOOKS, now: Date = new Date()): KitThread {
  const key = appKey(thread.app)
  const lines = thread.lines.filter((line) => line.mine || line.who).map((line): [string, string, number] => [line.mine ? KIT_OWNER : (line.who as string), line.text, line.at ? Date.parse(line.at) : now.getTime()])
  const where = `my chat with ${thread.person} on ${thread.app}`
  const suggestions: KitSuggestion[] = [
    { id: 'catchUp', title: `Catch me up on ${thread.person}`, subtitle: 'Where you left off and what is still open', ask: `Catch me up on ${where}: where we left off and what is still open.` },
    { id: 'reply', title: `Draft a reply to ${thread.person}`, subtitle: 'You see it before anything is sent', ask: `Draft a reply to ${thread.person} on ${thread.app} from our chat. Show it to me first and send nothing.` },
    ...thread.facts.map((fact, index) => ({ id: `fact${index}`, title: fact.title, subtitle: fact.text, ask: `Tell me more about this from ${where}: ${fact.text}` })),
  ]
  return { me: 'You', rev: thread.rev, person: { name: thread.person, picture: looks.pictureOf(thread.avatar) }, app: { id: KIT_APP_IDS[key] ?? key, name: thread.app, icon: looks.iconOf(key) }, place: `Your chat with ${thread.person} on ${thread.app}`, total: thread.total, lines, suggestions }
}
