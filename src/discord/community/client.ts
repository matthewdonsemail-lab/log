import { formatProblems, ruleNeeded } from './format'
import { pinnedProblems, postSteps } from './posts'
import { CHANNEL_TYPES, FORMAT_PARTS, NEEDS_COMMUNITY, POSTING, RETIRED, TAGS_MAX, THREADS, TOPIC_MAX, VIEW_CHANNEL } from './types'
import type { ChannelBody, CommunityChannelKind, CommunityPlan, CommunityStep, LiveChannel, LiveServer, Overwrite, PlannedChannel } from './types'

const PLAN_KEYS = ['server', 'icon', 'channels', 'remove']
const CHANNEL_KEYS = ['name', 'kind', 'category', 'topic', 'tags', 'hidden', 'readOnly', 'slowmode', 'format', 'threads', 'pinned', 'was']
const SPOKEN: ReadonlySet<CommunityChannelKind> = new Set(['voice', 'stage'])

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export function channelName(said: string, kind: CommunityChannelKind): string {
  const name = said.trim().replace(/^#/, '')
  return SPOKEN.has(kind) ? name : name.toLowerCase().replace(/\s+/g, '-')
}

function channelProblems(raw: Record<string, unknown>, at: string): string[] {
  const out = Object.keys(raw).filter((k) => !CHANNEL_KEYS.includes(k)).map((k) => `${at}: ${k} is not one of ${CHANNEL_KEYS.join(', ')}`)
  const kind = String(raw.kind ?? 'text')
  if (kind === 'category' || !(kind in CHANNEL_TYPES)) out.push(`${at}: kind is ${kind}, and it has to be text, announcement, forum, media, voice or stage`)
  const name = String(raw.name ?? '').trim()
  if (!name || name.length > 100) out.push(`${at}: a name of 1 to 100 characters is needed`)
  for (const flag of ['hidden', 'readOnly', 'threads']) if (raw[flag] !== undefined && typeof raw[flag] !== 'boolean') out.push(`${at}: ${flag} is true or false`)
  for (const word of ['category', 'topic', 'was']) if (raw[word] !== undefined && typeof raw[word] !== 'string') out.push(`${at}: ${word} is text`)
  const most = kind === 'forum' || kind === 'media' ? TOPIC_MAX.forum : TOPIC_MAX.text
  if (typeof raw.topic === 'string' && raw.topic.trim().length > most) out.push(`${at}: the topic is ${raw.topic.trim().length} characters, the most is ${most}`)
  if (raw.slowmode !== undefined && !(Number.isInteger(raw.slowmode) && Number(raw.slowmode) >= 0 && Number(raw.slowmode) <= 21600)) out.push(`${at}: slowmode is whole seconds, 0 to 21600`)
  if (raw.tags !== undefined) {
    const tags = raw.tags
    if (kind !== 'forum' && kind !== 'media') out.push(`${at}: only a forum or media channel has tags`)
    if (!Array.isArray(tags) || tags.length > TAGS_MAX || tags.some((t) => typeof t !== 'string' || !t.trim() || t.trim().length > 20)) out.push(`${at}: tags is a list of up to ${TAGS_MAX} names, each 1 to 20 characters`)
  }
  return [...out, ...formatProblems(raw.format, at, kind), ...pinnedProblems(raw.pinned, at, kind)]
}

export function planOf(raw: unknown): { ok: true; plan: CommunityPlan } | { ok: false; problems: string[] } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, problems: ['the plan has to hold server and channels'] }
  const given = raw as Record<string, unknown>
  const problems = Object.keys(given).filter((k) => !PLAN_KEYS.includes(k)).map((k) => `${k} is not one of ${PLAN_KEYS.join(', ')}`)
  const server = typeof given.server === 'string' ? given.server.trim() : ''
  if (server.length < 2 || server.length > 100) problems.push('server is the name, 2 to 100 characters')
  if (given.icon !== undefined && typeof given.icon !== 'string') problems.push('icon is the path of a png, jpg, gif or webp file')
  const rows = Array.isArray(given.channels) ? given.channels : []
  if (!rows.length) problems.push('channels is a list with at least one channel')
  const channels: PlannedChannel[] = []
  for (const [i, row] of rows.entries()) {
    const at = `channel ${i + 1}`
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      problems.push(`${at}: it has to hold a name`)
      continue
    }
    const fields = row as Record<string, unknown>
    const wrong = channelProblems(fields, fields.name ? `${at} (${String(fields.name)})` : at)
    problems.push(...wrong)
    if (wrong.length) continue
    const kind = (fields.kind ?? 'text') as CommunityChannelKind
    const channel = { ...fields, kind, name: channelName(String(fields.name), kind) } as PlannedChannel
    if (channel.topic !== undefined) channel.topic = channel.topic.trim()
    if (channel.was) channel.was = channelName(channel.was, kind)
    if (channel.pinned) channel.pinned = [channel.pinned].flat().map((t) => t.trim())
    if (channel.format) channel.format = channel.format.map((p) => p.trim())
    if (channel.tags) channel.tags = channel.tags.map((t) => t.trim())
    if (channels.some((c) => c.name === channel.name)) problems.push(`${at}: ${channel.name} is in the plan twice`)
    channels.push(channel)
  }
  if (channels.some((c) => c.format) && channels.length > FORMAT_PARTS.exemptMost) problems.push(`a format needs every other channel exempted, and Discord exempts at most ${FORMAT_PARTS.exemptMost}`)
  const remove = given.remove === undefined ? [] : Array.isArray(given.remove) ? given.remove.map((n) => String(n).trim().replace(/^#/, '')) : null
  if (!remove) problems.push('remove is a list of channel names')
  for (const name of remove ?? []) if (channels.some((c) => same(c.name, name))) problems.push(`${name} is in both channels and remove`)
  return problems.length ? { ok: false, problems } : { ok: true, plan: { server, ...(given.icon ? { icon: String(given.icon) } : {}), channels, ...(remove?.length ? { remove } : {}) } }
}

export function overwritesFor(channel: PlannedChannel, serverId: string, held: readonly Overwrite[]): Overwrite[] {
  const everyone = held.find((o) => o.id === serverId) ?? { id: serverId, type: 0, allow: '0', deny: '0' }
  let allow = BigInt(everyone.allow)
  let deny = BigInt(everyone.deny)
  for (const [wanted, bits] of [[channel.hidden, VIEW_CHANNEL], [channel.readOnly, POSTING], [channel.threads === undefined ? undefined : !channel.threads, THREADS]] as const) {
    if (wanted === undefined) continue
    deny = wanted ? deny | bits : deny & ~bits
    if (wanted) allow &= ~bits
  }
  const others = held.filter((o) => o.id !== serverId)
  return allow || deny ? [...others, { id: serverId, type: 0, allow: String(allow), deny: String(deny) }] : others
}

const keyOf = (overwrites: readonly Overwrite[]): string => JSON.stringify(overwrites.map((o) => [o.id, o.allow, o.deny]).sort())

export function categoryId(server: LiveServer, name: string | undefined): string | undefined {
  return name ? server.channels.find((c) => c.type === CHANNEL_TYPES.category && same(c.name, name))?.id : undefined
}

export function changesTo(channel: PlannedChannel, held: LiveChannel, server: LiveServer): { body: ChannelBody; says: string[] } {
  const body: ChannelBody = {}
  const says: string[] = []
  if (channel.topic !== undefined && channel.topic !== (held.topic ?? '').trim()) {
    body.topic = channel.topic
    says.push(channel.kind === 'forum' ? 'post guidelines' : 'topic')
  }
  if (channel.slowmode !== undefined && channel.slowmode !== held.slowmode) {
    body.slowmode = channel.slowmode
    says.push(`slowmode ${channel.slowmode} s`)
  }
  const overwrites = overwritesFor(channel, server.id, held.overwrites)
  if (keyOf(overwrites) !== keyOf(held.overwrites)) {
    body.overwrites = overwrites
    says.push([channel.hidden === undefined ? '' : channel.hidden ? 'hidden' : 'not hidden', channel.readOnly === undefined ? '' : channel.readOnly ? 'only the owner posts' : 'everyone posts', channel.threads === undefined ? '' : channel.threads ? 'threads on' : 'no threads'].filter(Boolean).join(', '))
  }
  const missing = (channel.tags ?? []).filter((t) => !held.tags.some((h) => same(h.name, t)))
  if (missing.length) {
    body.tags = [...held.tags, ...missing.map((name) => ({ name }))]
    says.push(`tags ${missing.join(', ')}`)
  }
  const parent = categoryId(server, channel.category)
  if (channel.category && (!parent || parent !== held.parentId)) {
    if (parent) body.parent = parent
    says.push(`moved under ${channel.category}`)
  }
  return { body, says }
}

export function newChannelBody(channel: PlannedChannel, plan: CommunityPlan, server: LiveServer): ChannelBody {
  const parent = categoryId(server, channel.category)
  const overwrites = overwritesFor(channel, server.id, [])
  const allPlanned = server.channels.every((c) => c.type === CHANNEL_TYPES.category || c.name.endsWith(RETIRED) || plan.channels.some((p) => p.name === c.name))
  return {
    name: channel.name,
    type: CHANNEL_TYPES[channel.kind],
    ...(channel.topic ? { topic: channel.topic } : {}),
    ...(parent ? { parent } : {}),
    ...(channel.slowmode ? { slowmode: channel.slowmode } : {}),
    ...(overwrites.length ? { overwrites } : {}),
    ...(channel.tags?.length ? { tags: channel.tags.map((name) => ({ name })) } : {}),
    ...(allPlanned ? { position: plan.channels.indexOf(channel) } : {}),
  }
}

function described(channel: PlannedChannel): string {
  const notes = [channel.category ? `under ${channel.category}` : '', channel.hidden ? 'hidden' : '', channel.readOnly ? 'only the owner posts' : '', channel.slowmode ? `slowmode ${channel.slowmode} s` : '', channel.tags?.length ? `tags ${channel.tags.join(', ')}` : '', channel.format ? `posts are ${channel.format.join(', ')}` : ''].filter(Boolean)
  return `${channel.kind} channel #${channel.name}${notes.length ? ` (${notes.join('; ')})` : ''}`
}

function renaming(plan: CommunityPlan, server: LiveServer | null): { steps: CommunityStep[]; server: LiveServer | null } {
  if (!server) return { steps: [], server }
  const steps: CommunityStep[] = []
  const channels = server.channels.map((c) => {
    const planned = plan.channels.find((p) => p.was && same(p.was, c.name) && c.type === CHANNEL_TYPES[p.kind])
    if (!planned || server.channels.some((other) => same(other.name, planned.name)) || plan.channels.some((p) => same(p.name, c.name))) return c
    steps.push({ do: 'renameChannel', id: c.id, name: planned.name, says: `rename #${c.name} to #${planned.name}` })
    return { ...c, name: planned.name }
  })
  return { steps, server: { ...server, channels } }
}

function inPlace(a: LiveChannel, b: LiveChannel): number {
  return (a.position ?? 0) - (b.position ?? 0) || (BigInt(a.id) < BigInt(b.id) ? -1 : 1)
}

export function orderOf(plan: CommunityPlan, server: LiveServer): { id: string; position: number }[] {
  const place = (c: LiveChannel): number => plan.channels.findIndex((p) => same(p.name, c.name))
  const live = server.channels.filter((c) => c.type !== CHANNEL_TYPES.category).sort(inPlace)
  const planned = live.filter((c) => place(c) >= 0).sort((a, b) => place(a) - place(b))
  return [...planned, ...live.filter((c) => place(c) < 0)].map((c, position) => ({ id: c.id, position }))
}

function outOfOrder(plan: CommunityPlan, server: LiveServer): boolean {
  const groupOf = (c: LiveChannel): string => `${c.parentId} ${c.type === CHANNEL_TYPES.voice || c.type === CHANNEL_TYPES.stage}`
  const wanted = orderOf(plan, server).map((o) => server.channels.find((c) => c.id === o.id)!).filter((c) => plan.channels.some((p) => same(p.name, c.name)))
  return [...new Set(wanted.map(groupOf))].some((group) => {
    const mine = wanted.filter((c) => groupOf(c) === group)
    return [...mine].sort(inPlace).some((c, i) => c.id !== mine[i].id)
  })
}

function retiring(plan: CommunityPlan, server: LiveServer | null): { steps: CommunityStep[]; server: LiveServer | null } {
  if (!server) return { steps: [], server }
  const steps: CommunityStep[] = []
  const channels = server.channels.map((c) => {
    const planned = plan.channels.find((p) => same(p.name, c.name))
    if (c.type === CHANNEL_TYPES.category || !planned || c.type === CHANNEL_TYPES[planned.kind]) return c
    const name = `${c.name}${RETIRED}`
    steps.push({ do: 'retireChannel', id: c.id, name, says: `put the old #${c.name} away as #${name}, hidden (Discord can't change what kind of channel it is)` })
    return { ...c, name }
  })
  return { steps, server: { ...server, channels } }
}

export function retiredBody(held: LiveChannel, name: string, serverId: string): ChannelBody {
  return { name, overwrites: overwritesFor({ name, kind: 'text', hidden: true }, serverId, held.overwrites) }
}

function asMade(channel: PlannedChannel): LiveChannel {
  return { id: '', name: channel.name, type: CHANNEL_TYPES.text, topic: channel.topic ?? '', parentId: null, slowmode: 0, overwrites: [], tags: [] }
}

export function stepsOf(plan: CommunityPlan, live: LiveServer | null): { steps: CommunityStep[]; problems: string[] } {
  const renamed = renaming(plan, live)
  const { steps: retired, server } = retiring(plan, renamed.server)
  const steps: CommunityStep[] = [...renamed.steps, ...retired]
  const problems: string[] = []
  const first = plan.channels.find((c) => c.kind === 'text')
  if (!server && !first) return { steps, problems: ['a new server needs at least one text channel in its plan'] }
  if (!server) steps.push({ do: 'makeServer', says: `make the server ${plan.server} with #${first!.name}` })
  if (plan.icon && !server?.hasIcon) steps.push({ do: 'setIcon', says: 'set the server icon' })
  for (const name of [...new Set(plan.channels.map((c) => c.category).filter((c): c is string => Boolean(c)))]) {
    if (!server || !categoryId(server, name)) steps.push({ do: 'addCategory', name, says: `add the category ${name}` })
  }
  const later: CommunityStep[] = []
  for (const channel of plan.channels) {
    const into = NEEDS_COMMUNITY.has(channel.kind) ? later : steps
    const held = server?.channels.filter((c) => c.type !== CHANNEL_TYPES.category && same(c.name, channel.name)) ?? []
    if (!server && channel === first) {
      const { says } = changesTo(channel, asMade(channel), { id: '0', name: plan.server, channels: [] } as unknown as LiveServer)
      if (says.length) into.push({ do: 'editChannel', channel, id: '', says: `change #${channel.name}: ${says.join('; ')}` })
      continue
    }
    if (!held.length) {
      into.push({ do: 'addChannel', channel, says: `add the ${described(channel)}` })
      continue
    }
    if (held.length > 1) problems.push(`#${channel.name}: the server has ${held.length} channels with that name, so it was left alone`)
    else {
      const { says } = changesTo(channel, held[0], server!)
      if (says.length) into.push({ do: 'editChannel', channel, id: held[0].id, says: `change #${channel.name}: ${says.join('; ')}` })
    }
  }
  const channelsChange = [...steps, ...later].some((s) => s.do === 'addChannel')
  const formats: CommunityStep[] = []
  for (const channel of plan.channels.filter((c) => c.format)) {
    const rule = server ? ruleNeeded(channel, server) : { needed: true }
    if (rule.needed || channelsChange) formats.push({ do: 'setFormat', channel, ...(rule.id ? { id: rule.id } : {}), says: `block posts in #${channel.name} that aren't ${channel.format!.join(', ')}` })
  }
  const removals: CommunityStep[] = []
  for (const name of plan.remove ?? []) {
    const held = server?.channels.filter((c) => same(c.name, name)) ?? []
    if (held.length > 1) problems.push(`#${name}: the server has ${held.length} channels with that name, so none was removed`)
    else if (held[0]?.lastMessageId) problems.push(`#${name}: it has messages in it, so the owner deletes it in the app`)
    else if (held[0]) removals.push({ do: 'removeChannel', id: held[0].id, name, says: `delete the empty channel #${name}, which can't be undone` })
  }
  if (server && outOfOrder(plan, server)) later.push({ do: 'orderChannels', says: `put the channels in the plan's order: ${plan.channels.map((c) => `#${c.name}`).join(', ')}` })
  return { steps: [...steps, ...later, ...formats, ...postSteps(plan.channels, server), ...removals], problems }
}

export function firstChannelOf(plan: CommunityPlan): ChannelBody {
  const channel = plan.channels.find((c) => c.kind === 'text')!
  return { name: channel.name, type: CHANNEL_TYPES.text, ...(channel.topic ? { topic: channel.topic } : {}) }
}
