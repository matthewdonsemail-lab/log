#!/usr/bin/env bun
import '../../src/config/userEnv/autoload.ts'
import { defaultDbPath, openDatabase } from '../../src/storage/schema/index'
import { factStream } from '../../src/people/facts/index'
import { botBackfillStream, defaultBotSources } from '../../src/people/bots/index'
import { indexStream } from '../../src/indexPass/index'
import { runGraphOwner, startGraphOwner } from '../../src/relate/owner/index'
import { codeStamp } from '../../src/mcp/freshness/client'
import { findItems, memoryMapOf, MEMORY_MAP_LIMITS } from '../../src/memory/map/index'
import { fileURLToPath } from 'node:url'

const stamp = () => new Date().toISOString()
let stopped = false
process.on('SIGTERM', () => { stopped = true })
process.on('SIGINT', () => { stopped = true })
const log = (line: string) => console.log(`${stamp()} ${line}`)
const handle = openDatabase(defaultDbPath())
const repo = fileURLToPath(new URL('../../', import.meta.url))
const words = (value: unknown, most: number) => String(value ?? '').trim().slice(0, most)
const routes = {
  memoryMap: async (body: Record<string, unknown>) => memoryMapOf(handle, { query: words(body.query, MEMORY_MAP_LIMITS.query) || null, limit: typeof body.limit === 'number' ? body.limit : null }),
  memoryFind: async (body: Record<string, unknown>) => findItems(handle, words(body.words, MEMORY_MAP_LIMITS.query), Math.min(Number(body.most) || MEMORY_MAP_LIMITS.items, MEMORY_MAP_LIMITS.maxItems)),
}
setTimeout(() => { try { memoryMapOf(handle, { query: null, limit: MEMORY_MAP_LIMITS.maxItems }) } catch {} }, 1500)
const bots = botBackfillStream(handle, { log, sources: () => defaultBotSources({ handle }) })
const outcome = await runGraphOwner({ dbPath: defaultDbPath(), log, stopped: () => stopped, facts: factStream(handle, { log }), pass: indexStream(handle, { log }), bots, codeStamp: () => codeStamp(repo), routes })
console.log(`${stamp()} graph owner: ${outcome.ok ? `stopped (${outcome.reason}) after ${outcome.batches} batches` : `${outcome.code}: ${outcome.reason}`}`)
if (outcome.ok && outcome.reason === 'new code') console.log(`${stamp()} graph owner: started pid ${startGraphOwner(repo, defaultDbPath())} on the new code`)
process.exit(outcome.ok ? 0 : outcome.code === 'graphOwnerRunning' ? 3 : 1)
