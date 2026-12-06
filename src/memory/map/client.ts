import type { Database } from 'bun:sqlite'
import { hatedNames } from '../../people/hated/index'
import { placeNameOf } from '../../storage/platform/helpers/places'
import { logDbMemoryStore } from '../helpers/store'
import { matchesQuery, regionsOf } from './helpers/index'
import { FACT_TITLES, FACT_TOPICS, MEDIA_TOPICS, MEDIA_WORDS, OWNER_SLOTS, MEMORY_MAP_GROUPING_WORDS, MEMORY_MAP_LIMITS, MEMORY_MAP_OWN_APP, NOTE_TOPICS } from './types'
import type { MemoryMap, MemoryMapAsk, MemoryMapGrouping, MemoryMapItem, MemoryMapLine, PersonThread, PersonThreadAsk, ChatThreadAsk } from './types'

interface FactLine {
  factId: string
  platform: string | null
  slot: string
  text: string
  quote: string
  sourceMessageKeys: string | null
  validFrom: string
  personName: string | null
  handle: string | null
  displayName: string | null
  ring: number | null
  avatarHash: string | null
}

interface MediaLine {
  id: number
  platform: string
  kind: string
  name: string
  description: string
  createdAt: string
  describedAt: string | null
  chatId: number | string | null
  chatName: string | null
  chatKind: string | null
  account: string | null
  conversationId: string | null
}

interface ChatLine {
  senderLabel: string | null
  fromOwner: number
  text: string | null
  sentAtMs: number | null
  avatarHash: string | null
  personName: string | null
  displayName: string | null
  handle: string | null
}

interface ChatSpot {
  chatId: number | string
  sentAtMs: number | null
  name: string | null
  kind: string | null
  platform: string
  account: string
  conversationId: string
}

const APP_WORDS: Readonly<Record<string, string>> = { twitter: 'X', discord: 'Discord', instagram: 'Instagram', slack: 'Slack', linkedin: 'LinkedIn', reddit: 'Reddit', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', fiverr: 'Fiverr', local: 'This computer' }

const cut = (text: string, most: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > most ? `${flat.slice(0, most - 1).trimEnd()}…` : flat
}

const said = (description: string): string => description.replace(/^\s*(image|meme|gif|video|audio|file)\s*:\s*/i, '').replace(/^(this|the) (image|picture|photo|screenshot|video|meme) (appears to be|shows|is|depicts)\s+/i, '').replace(/^./, (first) => first.toUpperCase())

const appOf = (platform: string | null): string => (platform ? (APP_WORDS[platform] ?? platform) : 'Across apps')

const nameKey = (value: string | null): string => (value ?? '').trim().replace(/^@/, '').toLowerCase()

function tableExists(handle: Database, name: string): boolean {
  return Boolean(handle.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name))
}

function countOf(handle: Database, sql: string): number {
  return (handle.prepare(sql).get() as { n: number } | null)?.n ?? 0
}

function firstKey(keys: string | null): string | null {
  try {
    const first = (JSON.parse(keys ?? '[]') as unknown[])[0]
    return typeof first === 'string' ? first : null
  } catch {
    return null
  }
}

interface ChatRoom {
  platform: string
  account: string
}

const READABLE = /[\p{L}\p{N}]/u

const readableName = (...names: (string | null | undefined)[]): string | null => {
  const cleaned = names.map((name) => name?.replace(/^@/, '').trim() ?? '').filter(Boolean)
  return cleaned.find((name) => READABLE.test(name)) ?? cleaned[0] ?? null
}

const linkedPerson = (handle: Database, identity: string, sender: { platform: string; userId: string }): string =>
  tableExists(handle, 'identityLinks')
    ? ` LEFT JOIN identityLinks k ON k.platform = ${sender.platform} AND k.userId = ${sender.userId} AND k.revokedAt IS NULL LEFT JOIN persons p ON p.personId = COALESCE(k.personId, ${identity}.personId)`
    : ` LEFT JOIN persons p ON p.personId = ${identity}.personId`

function namedIn(handle: Database, room: ChatRoom | null, text: string): string {
  if (!room || !text.includes('<')) return text
  return text
    .replace(/<#(\d{5,25})>/g, (_tag, id: string) => {
      const place = placeNameOf(handle, room.platform, room.account, id)
      return place ? place.replace(/^.* #/, '#') : '#channel'
    })
    .replace(/<@!?(\d{5,25})>/g, (_tag, id: string) => {
      const known = handle.prepare(`SELECT i.displayName AS displayName, i.handle AS handle, p.name AS name FROM identities i${linkedPerson(handle, 'i', { platform: 'i.platform', userId: 'i.userId' })} WHERE i.platform = ? AND i.userId = ?`).get(room.platform, id) as { displayName: string | null; handle: string | null; name: string | null } | null
      return `@${readableName(known?.name, known?.displayName, known?.handle) ?? 'someone'}`
    })
    .replace(/<@&\d{5,25}>/g, '@role')
    .replace(/<a?:([A-Za-z0-9_]{1,40}):\d{5,25}>/g, ':$1:')
}

const linePick = (handle: Database): string =>
  `SELECT m.senderLabel AS senderLabel, m.fromOwner AS fromOwner, m.text AS text, m.sentAtMs AS sentAtMs, ${tableExists(handle, 'identityProfiles') ? 'a.avatarHash' : 'NULL'} AS avatarHash, p.name AS personName, i.displayName AS displayName, i.handle AS handle FROM messages m LEFT JOIN identities i ON i.platform = m.senderPlatform AND i.userId = m.senderUserId${linkedPerson(handle, 'i', { platform: 'm.senderPlatform', userId: 'm.senderUserId' })}${tableExists(handle, 'identityProfiles') ? ' LEFT JOIN identityProfiles a ON a.platform = m.senderPlatform AND a.userId = m.senderUserId' : ''}`

const lineOf = (handle: Database, room: ChatRoom | null, most: number) => (line: ChatLine): MemoryMapLine => ({ who: line.fromOwner ? null : readableName(line.personName, line.displayName, line.handle, line.senderLabel), mine: Boolean(line.fromOwner), text: cut(namedIn(handle, room, line.text ?? ''), most), at: line.sentAtMs ? new Date(line.sentAtMs).toISOString() : null, avatar: line.fromOwner ? null : line.avatarHash })

function linesAround(handle: Database, chatId: number | string | null, atMs: number | null, room: ChatRoom | null): MemoryMapLine[] {
  if (chatId === null || atMs === null || !Number.isFinite(atMs) || !tableExists(handle, 'messages')) return []
  const picked = linePick(handle)
  const before = handle.prepare(`${picked} WHERE m.chatId = ? AND m.sentAtMs <= ? AND m.text IS NOT NULL AND m.text != '' ORDER BY m.sentAtMs DESC LIMIT ?`).all(chatId, atMs, MEMORY_MAP_LIMITS.linesBefore) as ChatLine[]
  const after = handle.prepare(`${picked} WHERE m.chatId = ? AND m.sentAtMs > ? AND m.text IS NOT NULL AND m.text != '' ORDER BY m.sentAtMs ASC LIMIT ?`).all(chatId, atMs, MEMORY_MAP_LIMITS.linesAfter) as ChatLine[]
  return [...before.reverse(), ...after].map(lineOf(handle, room, MEMORY_MAP_LIMITS.line))
}

interface KnownIdentity {
  platform: string
  userId: string
  handle: string | null
  displayName: string | null
  personName: string | null
}

interface DirectChat {
  chatId: number | string
  platform: string
  account: string
  conversationId: string
  lastAtMs: number | null
  total: number
}

function identitiesNamed(handle: Database, wanted: string, platform: string | null): KnownIdentity[] {
  const picked = `SELECT i.platform AS platform, i.userId AS userId, i.handle AS handle, i.displayName AS displayName, p.name AS personName FROM identities i${linkedPerson(handle, 'i', { platform: 'i.platform', userId: 'i.userId' })}`
  const onPlatform = platform ? ' AND i.platform = ?' : ''
  const exact = handle.prepare(`${picked} WHERE (lower(p.name) = ? OR lower(i.displayName) = ? OR lower(replace(i.handle, '@', '')) = ?)${onPlatform} LIMIT ?`).all(wanted, wanted, wanted, ...(platform ? [platform] : []), MEMORY_MAP_LIMITS.threadMatches) as KnownIdentity[]
  if (exact.length) return exact
  const close = `%${wanted.replace(/[%_]/g, '')}%`
  return handle.prepare(`${picked} WHERE (lower(p.name) LIKE ? OR lower(i.displayName) LIKE ? OR lower(i.handle) LIKE ?)${onPlatform} LIMIT ?`).all(close, close, close, ...(platform ? [platform] : []), MEMORY_MAP_LIMITS.threadMatches) as KnownIdentity[]
}

function directChatOf(handle: Database, identity: KnownIdentity): DirectChat | null {
  return (handle.prepare("SELECT c.chatId AS chatId, c.platform AS platform, c.account AS account, c.conversationId AS conversationId, MAX(m.sentAtMs) AS lastAtMs, (SELECT COUNT(*) FROM messages n WHERE n.chatId = c.chatId) AS total FROM messages m JOIN chats c ON c.chatId = m.chatId WHERE c.kind = 'dm' AND m.senderPlatform = ? AND m.senderUserId = ? AND m.fromOwner = 0 GROUP BY c.chatId ORDER BY lastAtMs DESC LIMIT 1").get(identity.platform, identity.userId) as DirectChat | null) ?? null
}

export function personThreadOf(handle: Database, ask: PersonThreadAsk): PersonThread | null {
  const wanted = nameKey(ask.person).slice(0, MEMORY_MAP_LIMITS.person)
  if (!wanted || !tableExists(handle, 'messages') || !tableExists(handle, 'identities') || !tableExists(handle, 'chats')) return null
  if (hatedNow(handle).has(wanted)) return null
  const found = identitiesNamed(handle, wanted, ask.platform?.trim().toLowerCase() || null)
    .map((identity) => ({ identity, chat: directChatOf(handle, identity) }))
    .filter((each): each is { identity: KnownIdentity; chat: DirectChat } => each.chat !== null)
    .sort((a, b) => (b.chat.lastAtMs ?? 0) - (a.chat.lastAtMs ?? 0))[0]
  if (!found) return null
  const { identity, chat } = found
  const person = readableName(identity.personName, identity.displayName, identity.handle) ?? ask.person.trim()
  if (hatedNow(handle).has(nameKey(person))) return null
  const rows = handle.prepare(`${linePick(handle)} WHERE m.chatId = ? AND m.text IS NOT NULL AND m.text != '' ORDER BY m.sentAtMs DESC LIMIT ?`).all(chat.chatId, MEMORY_MAP_LIMITS.threadLines) as ChatLine[]
  const facts = tableExists(handle, 'personFacts')
    ? (handle.prepare('SELECT slot, text FROM personFacts WHERE platform = ? AND userId = ? AND closedAt IS NULL ORDER BY validFrom DESC LIMIT ?').all(identity.platform, identity.userId, MEMORY_MAP_LIMITS.threadFacts) as { slot: string; text: string }[])
    : []
  const avatar = tableExists(handle, 'identityProfiles') ? ((handle.prepare('SELECT avatarHash FROM identityProfiles WHERE platform = ? AND userId = ?').get(identity.platform, identity.userId) as { avatarHash: string | null } | null)?.avatarHash ?? null) : null
  return {
    person,
    app: appOf(chat.platform),
    platform: chat.platform,
    account: chat.account,
    conversationId: chat.conversationId,
    avatar,
    lines: rows.reverse().map(lineOf(handle, chat, MEMORY_MAP_LIMITS.threadLine)),
    facts: facts.map((fact) => ({ slot: fact.slot, title: FACT_TITLES[fact.slot]?.(person) ?? person, text: cut(fact.text, MEMORY_MAP_LIMITS.preview) })),
    total: chat.total,
    rev: `${chat.chatId}:${chat.total}:${chat.lastAtMs ?? 0}`,
  }
}

export function chatThreadOf(handle: Database, ask: ChatThreadAsk): PersonThread | null {
  if (!ask.conversationId.trim() || !tableExists(handle, 'messages') || !tableExists(handle, 'chats')) return null
  const where = ['c.conversationId = ?', ...(ask.platform ? ['c.platform = ?'] : []), ...(ask.account ? ['c.account = ?'] : [])].join(' AND ')
  const chat = handle.prepare(`SELECT c.chatId AS chatId, c.platform AS platform, c.account AS account, c.conversationId AS conversationId, c.kind AS kind, c.name AS name, (SELECT MAX(m.sentAtMs) FROM messages m WHERE m.chatId = c.chatId) AS lastAtMs, (SELECT COUNT(*) FROM messages n WHERE n.chatId = c.chatId) AS total FROM chats c WHERE ${where} ORDER BY lastAtMs DESC LIMIT 1`).get(ask.conversationId.trim(), ...(ask.platform ? [ask.platform.toLowerCase()] : []), ...(ask.account ? [ask.account] : [])) as (DirectChat & { kind: string | null; name: string | null }) | null
  if (!chat) return null
  const hated = hatedNow(handle)
  const rows = handle.prepare(`${linePick(handle)} WHERE m.chatId = ? AND m.text IS NOT NULL AND m.text != '' ORDER BY m.sentAtMs DESC LIMIT ?`).all(chat.chatId, MEMORY_MAP_LIMITS.threadLines) as ChatLine[]
  const lines = rows.reverse().map(lineOf(handle, chat, MEMORY_MAP_LIMITS.threadLine)).filter((line) => !line.who || !hated.has(nameKey(line.who)))
  const group = chat.kind !== 'dm'
  const person = group ? (roomNameOf(handle, chat.kind, chat.name, chat) ?? 'A group chat') : (lines.find((line) => !line.mine && line.who)?.who ?? chat.name ?? 'Someone')
  if (!group && hated.has(nameKey(person))) return null
  return {
    person,
    app: appOf(chat.platform),
    platform: chat.platform,
    account: chat.account,
    conversationId: chat.conversationId,
    avatar: group ? null : (lines.find((line) => !line.mine)?.avatar ?? null),
    lines,
    facts: [],
    total: chat.total,
    rev: `${chat.chatId}:${chat.total}:${chat.lastAtMs ?? 0}`,
    group,
  }
}

function spotOf(handle: Database, messageKey: string | null): ChatSpot | null {
  if (!messageKey || !tableExists(handle, 'messages')) return null
  return (handle.prepare('SELECT m.chatId AS chatId, m.sentAtMs AS sentAtMs, c.name AS name, c.kind AS kind, c.platform AS platform, c.account AS account, c.conversationId AS conversationId FROM messages m JOIN chats c ON c.chatId = m.chatId WHERE m.messageKey = ?').get(messageKey) as ChatSpot | null) ?? null
}

function roomNameOf(handle: Database, kind: string | null, name: string | null, room: (ChatRoom & { conversationId: string }) | null): string | null {
  if (!kind || kind === 'dm') return null
  const placed = room ? placeNameOf(handle, room.platform, room.account, room.conversationId) : null
  return placed ?? name ?? (kind === 'group' ? 'a group chat' : 'a channel')
}

const placeOf = (person: string | null, roomName: string | null, app: string): string => (roomName ? `In ${roomName} on ${app}` : person ? `Your chat with ${person} on ${app}` : `A chat on ${app}`)

export function noteItems(handle: Database): MemoryMapItem[] {
  if (!tableExists(handle, 'kbArticles')) return []
  return logDbMemoryStore(handle)
    .list()
    .map((article) => ({ id: `note:${article.key}`, kind: 'note' as const, title: cut(article.title || article.key, MEMORY_MAP_LIMITS.title), preview: cut(article.body, MEMORY_MAP_LIMITS.preview), body: cut(article.body, MEMORY_MAP_LIMITS.body), at: article.syncedAt || null, topic: NOTE_TOPICS[article.kind] ?? 'Notes', app: MEMORY_MAP_OWN_APP, person: null, ring: null, source: article.source || article.key, mine: false, lines: [], avatar: null }))
}

export function factItems(handle: Database, most: number, slots: readonly string[] | null = null, withLines: boolean = true, words: readonly string[] = []): MemoryMapItem[] {
  if (!tableExists(handle, 'personFacts') || !tableExists(handle, 'identityProfiles')) return []
  const onlySlots = slots?.length ? ` AND f.slot IN (${slots.map(() => '?').join(', ')})` : ''
  const onlyWords = words.map(() => " AND lower(coalesce(f.text, '') || ' ' || coalesce(f.quote, '') || ' ' || coalesce(p.name, '') || ' ' || coalesce(i.handle, '') || ' ' || coalesce(i.displayName, '')) LIKE ?").join('')
  const rows = handle.prepare(`SELECT f.factId AS factId, f.platform AS platform, f.slot AS slot, f.text AS text, f.quote AS quote, f.sourceMessageKeys AS sourceMessageKeys, f.validFrom AS validFrom, p.name AS personName, i.handle AS handle, i.displayName AS displayName, r.ring AS ring, a.avatarHash AS avatarHash FROM personFacts f LEFT JOIN persons p ON p.personId = f.personId LEFT JOIN identities i ON i.platform = f.platform AND i.userId = f.userId LEFT JOIN networkRings r ON r.platform = f.platform AND r.userId = f.userId LEFT JOIN identityProfiles a ON a.platform = f.platform AND a.userId = f.userId WHERE f.closedAt IS NULL${onlySlots}${onlyWords} ORDER BY f.validFrom DESC LIMIT ?`).all(...(slots?.length ? slots : []), ...words.map((word) => `%${word.replace(/[%_]/g, '')}%`), most) as FactLine[]
  return rows.map((row) => {
    const key = `${row.factId}:${withLines ? 1 : 0}:${row.validFrom ?? ''}`
    const known = builtFacts.get(key)
    if (known) return known
    const built = factItem(handle, row, withLines)
    if (builtFacts.size >= MEMORY_MAP_LIMITS.builtFacts) builtFacts.delete(builtFacts.keys().next().value as string)
    builtFacts.set(key, built)
    return built
  })
}

const builtFacts = new Map<string, MemoryMapItem>()

function factItem(handle: Database, row: FactLine, withLines: boolean): MemoryMapItem {
  const spot = spotOf(handle, firstKey(row.sourceMessageKeys))
  const app = appOf(row.platform)
  const person = row.personName || row.displayName || row.handle?.replace(/^@/, '') || (spot?.kind === 'dm' ? spot.name : null) || null
  const titled = person ? FACT_TITLES[row.slot] : undefined
  const roomName = spot ? roomNameOf(handle, spot.kind, spot.name, spot) : null
  const title = person && titled ? `${titled(person)}${roomName ? ` in ${roomName}` : ''}` : row.text
  return { id: `fact:${row.factId}`, kind: 'fact' as const, title: cut(title, MEMORY_MAP_LIMITS.title), preview: cut(namedIn(handle, spot, row.quote || row.text), MEMORY_MAP_LIMITS.preview), body: cut(row.quote ? `${row.text} They said: "${row.quote}"` : row.text, MEMORY_MAP_LIMITS.body), at: row.validFrom || null, topic: FACT_TOPICS[row.slot] ?? 'Facts', app, person, ring: row.ring, source: placeOf(person, roomName, app), mine: OWNER_SLOTS.has(row.slot), lines: withLines ? linesAround(handle, spot?.chatId ?? null, spot?.sentAtMs ?? null, spot) : [], avatar: row.avatarHash }
}

export function mediaItems(handle: Database, most: number): MemoryMapItem[] {
  if (!tableExists(handle, 'media')) return []
  const rows = handle.prepare("SELECT m.id AS id, m.platform AS platform, m.kind AS kind, m.name AS name, m.description AS description, m.createdAt AS createdAt, m.describedAt AS describedAt, c.chatId AS chatId, m.account AS account, m.conversationId AS conversationId, c.name AS chatName, c.kind AS chatKind FROM media m LEFT JOIN chats c ON c.platform = m.platform AND c.account = m.account AND c.conversationId = m.conversationId WHERE m.status = 'described' AND m.description IS NOT NULL AND m.description != '' ORDER BY m.id DESC LIMIT ?").all(most) as MediaLine[]
  return rows.map((row) => {
    const person = row.chatKind === 'dm' ? row.chatName : null
    const app = appOf(row.platform)
    const word = MEDIA_WORDS[row.kind] ?? 'File'
    const room = row.account && row.conversationId ? { platform: row.platform, account: row.account, conversationId: row.conversationId } : null
    const roomName = roomNameOf(handle, row.chatKind, row.chatName, room)
    const where = roomName ? `in ${roomName}` : person ? `in your chat with ${person}` : `on ${app}`
    const at = row.createdAt || row.describedAt
    return { id: `media:${row.id}`, kind: 'media' as const, title: cut(`${word} ${where}`, MEMORY_MAP_LIMITS.title), preview: cut(said(row.description), MEMORY_MAP_LIMITS.preview), body: cut(said(row.description), MEMORY_MAP_LIMITS.body), at, topic: MEDIA_TOPICS[row.kind] ?? 'Files', app, person, ring: null, source: placeOf(person, roomName, app), mine: false, lines: linesAround(handle, row.chatId, at ? Date.parse(at) : null, room), avatar: null }
  })
}

export function findItems(handle: Database, words: string, most: number): MemoryMapItem[] {
  const wanted = nameKey(words).split(/\s+/).filter(Boolean)
  if (!wanted.length) return []
  const hated = hatedNow(handle)
  const all = [...factItems(handle, most, null, false, wanted), ...noteItems(handle), ...mediaItems(handle, most)]
  return all.filter((item) => {
    if (item.person && hated.has(nameKey(item.person))) return false
    const text = `${item.title} ${item.preview} ${item.body} ${item.person ?? ''} ${item.source}`.toLowerCase()
    return wanted.every((word) => text.includes(word))
  })
}

export function promiseItems(handle: Database, most: number): MemoryMapItem[] {
  const hated = hatedNow(handle)
  return factItems(handle, most, Object.keys(FACT_TITLES), false).filter((item) => !item.person || !hated.has(nameKey(item.person)))
}

function hatedNow(handle: Database): Set<string> {
  try {
    return hatedNames(handle)
  } catch {
    return new Set()
  }
}

export function memoryMapOf(handle: Database, ask: MemoryMapAsk = {}, now: Date = new Date()): MemoryMap {
  const most = Math.max(1, Math.min(MEMORY_MAP_LIMITS.maxItems, Math.floor(ask.limit ?? MEMORY_MAP_LIMITS.items)))
  const query = ask.query?.trim().slice(0, MEMORY_MAP_LIMITS.query) || null
  const hated = hatedNow(handle)
  const all = [...noteItems(handle), ...factItems(handle, MEMORY_MAP_LIMITS.maxItems), ...mediaItems(handle, MEMORY_MAP_LIMITS.maxItems)].filter((item) => !item.person || !hated.has(nameKey(item.person)))
  const found = query ? all.filter((item) => matchesQuery(item, query)) : all
  const items = found.sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')).slice(0, most)
  const notes = tableExists(handle, 'kbArticles') ? countOf(handle, 'SELECT COUNT(*) AS n FROM kbArticles') : 0
  const facts = tableExists(handle, 'personFacts') ? countOf(handle, 'SELECT COUNT(*) AS n FROM personFacts WHERE closedAt IS NULL') : 0
  const media = tableExists(handle, 'media') ? countOf(handle, "SELECT COUNT(*) AS n FROM media WHERE status = 'described' AND description IS NOT NULL AND description != ''") : 0
  const people = new Set(items.map((item) => item.person).filter(Boolean)).size
  const latest = all.reduce((max, item) => ((item.at ?? '') > max ? (item.at ?? '') : max), '')
  return { items, counts: { notes, facts, media, people, shown: items.length, total: notes + facts + media }, query, rev: `${notes}:${facts}:${media}:${latest}`, builtAt: now.toISOString() }
}

export function memoryMapText(map: MemoryMap, grouping: MemoryMapGrouping = 'topics'): string {
  const regions = regionsOf(map.items, grouping, 12)
  const head = `Memory map by ${MEMORY_MAP_GROUPING_WORDS[grouping].toLowerCase()}: ${map.counts.shown} of ${map.counts.total} memories (${map.counts.notes} notes, ${map.counts.facts} facts about people, ${map.counts.media} pictures and files)${map.query ? ` matching "${map.query}"` : ''}.`
  const lines = regions.map((region) => `- ${region.title} (${region.count}): ${region.items.slice(0, 3).map((index) => map.items[index]?.title ?? '').filter(Boolean).join(' · ')}`)
  return [head, ...lines].join('\n')
}
