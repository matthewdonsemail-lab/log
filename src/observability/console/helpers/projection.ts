import { localModelOf } from '../../../models/manifest/client'
import { MODEL_PROVIDERS } from '../types'
import type { ConsoleAction, ConsoleDatabase, ConsoleEvent, ConsoleEventPage, ModelProvider } from '../types'

const eventKinds: Record<string, string> = {
  message: 'Message received', ownMessage: 'Message sent', messageEdited: 'Message edited', messageDeleted: 'Message deleted',
  reaction: 'Reaction', reactionAdded: 'Reaction added', reactionRemoved: 'Reaction removed',
  conversationSeen: 'Conversation observed', attachmentsSeen: 'Attachment observed', identityLearned: 'Identity observed', accountIdentified: 'Account identified', profileSeen: 'Profile observed',
  typing: 'Typing', presence: 'Presence changed', read: 'Read receipt', receipt: 'Delivery receipt',
}

const PROVIDER_LABELS: Record<Exclude<ModelProvider, 'local'>, string> = { subq: 'SubQ', jev: 'Jev' }

const NONE = { model: null, provider: null, purpose: null, action: null } as const

function platformOf(value: string): ConsoleEvent['platform'] {
  if (value === 'x') return 'twitter'
  return ['facebook', 'twitter', 'discord', 'slack', 'instagram', 'reddit', 'linkedin', 'tiktok', 'youtube', 'fiverr'].includes(value) ? value : null
}

function modelOf(attrs: Record<string, unknown>): Pick<ConsoleEvent, 'model' | 'provider' | 'purpose'> | null {
  const provider = attrs.provider
  if (provider === 'subq' || provider === 'jev') return { model: PROVIDER_LABELS[provider], provider, purpose: null }
  if (provider !== 'local' || typeof attrs.model !== 'string' || !attrs.model) return null
  return { model: attrs.model, provider, purpose: localModelOf(attrs.model)?.purpose ?? null }
}

function metadata(value: string): Record<string, unknown> {
  try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {} } catch { return {} }
}

function number(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

export function projectConsoleEvents(database: ConsoleDatabase, actions: ReadonlyMap<string, ConsoleAction> = new Map()): ConsoleEventPage {
  const tables = new Set((database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('events', 'spans', 'ledger')").all() as { name: string }[]).map((row) => row.name))
  const events: ConsoleEvent[] = []
  if (tables.has('events')) {
    const rows = database.prepare('SELECT seq, type, platform, known, receivedAt FROM events ORDER BY seq DESC LIMIT 500').all() as { seq: number; type: string; platform: string; known: number; receivedAt: string }[]
    for (const row of rows) {
      const time = Date.parse(row.receivedAt)
      if (!Number.isFinite(time)) continue
      events.push({ id: `event${row.seq}`, type: 'event', time, status: row.known ? 'recorded' : 'unknown', kind: eventKinds[row.type] ?? 'Other event', ...NONE, platform: platformOf(row.platform), durationMs: null, usage: null })
    }
  }
  if (tables.has('spans') && actions.size) {
    const tools = [...actions.keys()]
    const calls = database.prepare(`SELECT spanId, tool, startedAt, ms, ok FROM spans WHERE name = 'call' AND tool IN (${tools.map(() => '?').join(', ')}) ORDER BY startedAt DESC LIMIT 500`).all(...tools) as { spanId: string; tool: string; startedAt: number; ms: number; ok: number }[]
    for (const row of calls) {
      const action = actions.get(row.tool)
      if (!action || !/^[a-f0-9]+$/.test(row.spanId)) continue
      events.push({ id: `action${row.spanId}`, type: 'event', time: row.startedAt, status: row.ok ? 'succeeded' : 'failed', kind: 'Action run', model: null, provider: null, purpose: null, action: { tool: action.tool, effect: action.effect, fills: action.fills }, platform: action.platform, durationMs: number(row.ms), usage: null })
    }
  }
  const spans = tables.has('spans') ? database.prepare(`SELECT spanId, startedAt, ms, ok, attrs FROM spans WHERE name = 'inference' AND json_valid(attrs) AND json_extract(attrs, '$.provider') IN (${MODEL_PROVIDERS.map((provider) => `'${provider}'`).join(', ')}) ORDER BY startedAt DESC LIMIT 500`).all() as { spanId: string; startedAt: number; ms: number; ok: number; attrs: string }[] : []
  const windows: { provider: string; start: number; end: number }[] = []
  for (const row of spans) {
    const attrs = metadata(row.attrs)
    const model = modelOf(attrs)
    if (!model) continue
    const input = number(attrs.inputTokens)
    const output = number(attrs.outputTokens)
    const balance = number(attrs.balance)
    const durationMs = number(row.ms)
    windows.push({ provider: String(attrs.provider), start: row.startedAt, end: row.startedAt + (durationMs ?? 0) + 1 })
    events.push({ id: `inference${row.spanId}`, type: 'inference', time: row.startedAt, status: row.ok && attrs.answered !== false ? 'succeeded' : 'failed', kind: 'Inference call', ...model, action: null, platform: null, durationMs, usage: input !== null && output !== null ? { type: 'tokens', input, output } : balance !== null ? { type: 'balance', amount: balance } : null })
  }
  if (tables.has('ledger')) {
    const rows = database.prepare("SELECT seq, provider, at, outcome FROM ledger WHERE kind = 'providerAnswer' AND provider IN ('subq', 'jev') ORDER BY seq DESC LIMIT 500").all() as { seq: number; provider: string; at: string; outcome: string }[]
    for (const row of rows) {
      const time = Date.parse(row.at)
      if (!Number.isFinite(time) || windows.some((window) => window.provider === row.provider && time >= window.start && time <= window.end)) continue
      events.push({ id: `provider${row.seq}`, type: 'inference', time, status: row.outcome === 'ok' ? 'succeeded' : row.outcome === 'failed' || row.outcome === 'outOfCredit' ? 'failed' : 'unknown', kind: 'Inference call', model: row.provider === 'subq' ? 'SubQ' : 'Jev', provider: row.provider === 'subq' ? 'subq' : 'jev', purpose: null, action: null, platform: null, durationMs: null, usage: null })
    }
  }
  return { schemaVersion: 1, source: 'workspace', generatedAt: new Date().toISOString(), events: events.sort((left, right) => right.time - left.time).slice(0, 1000) }
}
