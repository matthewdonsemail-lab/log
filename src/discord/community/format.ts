import { FORMAT_PARTS, RULE_PREFIX } from './types'
import type { FormatRule, LiveServer, PlannedChannel } from './types'

const LINK_MISSING = String.raw`(?:\A|\n)(?:[^:\n]|:(?::|/:)*/?[^:/\n])*(?::(?::|/:)*/?)?\z`

export function patternsOf(format: readonly string[]): string[] {
  const tooShort = String.raw`\A\s*[^\n]*(?:\n\s*[^\n]*){0,${format.length - 2}}\z`
  return format.at(-1) === 'link' ? [tooShort, LINK_MISSING] : [tooShort]
}

export function messageOf(channel: PlannedChannel): string {
  return `every post in here is ${channel.format!.join(', ')}. put each one on its own line and send it again`
}

export function formatProblems(raw: unknown, at: string, kind: string): string[] {
  if (raw === undefined) return []
  if (kind !== 'text' && kind !== 'announcement') return [`${at}: only a text or announcement channel has a format`]
  const parts = Array.isArray(raw) ? raw : []
  if (parts.length < 2 || parts.length > FORMAT_PARTS.most || parts.some((p) => typeof p !== 'string' || !p.trim())) return [`${at}: format is a list of 2 to ${FORMAT_PARTS.most} parts, like [title, description, link]`]
  if (parts.slice(0, -1).includes('link')) return [`${at}: link can only be the last part of a format`]
  const long = messageOf({ name: '', kind: 'text', format: parts }).length
  return long > FORMAT_PARTS.messageMost ? [`${at}: the format's names are ${long - FORMAT_PARTS.messageMost} characters too long`] : []
}

export function ruleFor(channel: PlannedChannel, server: LiveServer): Omit<FormatRule, 'id'> {
  return {
    name: `${RULE_PREFIX}${channel.name}`,
    enabled: true,
    patterns: patternsOf(channel.format!),
    message: messageOf(channel),
    exempt: server.channels.filter((c) => c.name !== channel.name && c.type !== 4).map((c) => c.id).sort(),
  }
}

export function ruleNeeded(channel: PlannedChannel, server: LiveServer): { needed: boolean; id?: string } {
  const wanted = ruleFor(channel, server)
  const held = server.rules?.find((r) => r.name === wanted.name)
  if (!held) return { needed: true }
  const { id, ...rest } = held
  const same = JSON.stringify({ ...rest, exempt: rest.exempt.filter((e) => server.channels.some((c) => c.id === e)).sort() }, Object.keys(wanted).sort()) === JSON.stringify(wanted, Object.keys(wanted).sort())
  return { needed: !same, id }
}
