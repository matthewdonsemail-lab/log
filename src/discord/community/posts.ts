import { PINNED } from './types'
import type { CommunityStep, LiveChannel, LivePost, LiveServer, PlannedChannel } from './types'

const keyOf = (text: string): string => text.trim().split('\n')[0].trim().toLowerCase()

export function liveChannel(server: LiveServer | null, name: string): LiveChannel | undefined {
  return server?.channels.find((c) => c.type !== 4 && c.name.toLowerCase() === name.toLowerCase())
}

export function linked(text: string, server: LiveServer | null): string {
  return text.trim().replace(/(?<![\w<])#([\p{L}\p{N}_-]+)/gu, (said, name: string) => {
    const id = liveChannel(server, name)?.id
    return id ? `<#${id}>` : said
  })
}

export function pinnedProblems(raw: unknown, at: string, kind: string): string[] {
  if (raw === undefined) return []
  if (kind !== 'text' && kind !== 'announcement') return [`${at}: only a text or announcement channel has pinned messages`]
  const texts = typeof raw === 'string' ? [raw] : Array.isArray(raw) ? raw : []
  if (!texts.length || texts.length > PINNED.most || texts.some((t) => typeof t !== 'string' || !t.trim() || t.length > PINNED.charsMost)) return [`${at}: pinned is one message or a list of up to ${PINNED.most}, each up to ${PINNED.charsMost} characters`]
  return new Set(texts.map((t) => keyOf(t as string))).size < texts.length ? [`${at}: two pinned messages start with the same line, which is how each one is found again`] : []
}

export function postFor(channel: PlannedChannel, text: string, server: LiveServer | null): LivePost | undefined {
  const id = liveChannel(server, channel.name)?.id
  const held = (id && server?.posts?.[id]) || []
  const named = held.find((p) => keyOf(p.text) === keyOf(linked(text, server)))
  if (named) return named
  const planned = (channel.pinned ?? []).map((t) => keyOf(linked(t, server)))
  const unnamed = planned.filter((key) => !held.some((p) => keyOf(p.text) === key))
  const spare = held.filter((p) => p.pinned && !planned.includes(keyOf(p.text))).sort((x, y) => (BigInt(x.id) < BigInt(y.id) ? -1 : 1))
  return spare[unnamed.indexOf(keyOf(linked(text, server)))]
}

export function postSteps(channels: readonly PlannedChannel[], server: LiveServer | null): CommunityStep[] {
  return channels.flatMap((channel) => (channel.pinned ?? []).flatMap((text): CommunityStep[] => {
    const held = postFor(channel, text, server)
    const called = `"${text.trim().split('\n')[0].replace(/[*#]/g, '').trim()}"`
    const out: CommunityStep[] = []
    if (!held) out.push({ do: 'writePost', channel, text, says: `post ${called} in #${channel.name}` })
    else if (held.text.trim() !== linked(text, server)) out.push({ do: 'editPost', channel, text, says: `update ${called} in #${channel.name}` })
    if (!held?.pinned) out.push({ do: 'pinPost', channel, text, says: `pin ${called} in #${channel.name}` })
    return out
  }))
}
