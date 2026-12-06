import { MEMORY_MAP_LIMITS, MEMORY_MAP_NO_DATE, MEMORY_MAP_NO_PERSON, MEMORY_MAP_REST } from '../types'
import type { MemoryMapGrouping, MemoryMapItem, MemoryMapRegion } from '../types'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function monthOf(at: string | null): { id: string; title: string } {
  const match = at ? /^(\d{4})-(\d{2})/.exec(at) : null
  if (!match) return { id: 'none', title: MEMORY_MAP_NO_DATE }
  return { id: `${match[1]}-${match[2]}`, title: `${MONTHS[Number(match[2]) - 1] ?? match[2]} ${match[1]}` }
}

export function regionKeyOf(item: MemoryMapItem, grouping: MemoryMapGrouping): { id: string; title: string } {
  if (grouping === 'time') return monthOf(item.at)
  if (grouping === 'apps') return { id: item.app.toLowerCase(), title: item.app }
  if (grouping === 'people') return item.person ? { id: item.person.toLowerCase(), title: item.person } : { id: 'none', title: MEMORY_MAP_NO_PERSON }
  return { id: item.topic.toLowerCase(), title: item.topic }
}

export function regionsOf(items: readonly MemoryMapItem[], grouping: MemoryMapGrouping, most: number = MEMORY_MAP_LIMITS.regions): MemoryMapRegion[] {
  const byId = new Map<string, MemoryMapRegion>()
  items.forEach((item, index) => {
    const key = regionKeyOf(item, grouping)
    const region = byId.get(key.id) ?? { id: key.id, title: key.title, count: 0, items: [] }
    region.count += 1
    region.items.push(index)
    byId.set(key.id, region)
  })
  const all = [...byId.values()]
  if (grouping === 'time') return all.sort((a, b) => (a.id === 'none' ? 1 : b.id === 'none' ? -1 : b.id.localeCompare(a.id)))
  const sorted = all.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
  if (sorted.length <= most) return sorted
  const kept = sorted.slice(0, most - 1)
  const rest = sorted.slice(most - 1)
  return [...kept, { id: 'rest', title: MEMORY_MAP_REST, count: rest.reduce((sum, r) => sum + r.count, 0), items: rest.flatMap((r) => r.items) }]
}

export function matchesQuery(item: MemoryMapItem, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = `${item.title} ${item.preview} ${item.body} ${item.person ?? ''} ${item.topic} ${item.app}`.toLowerCase()
  return words.every((word) => hay.includes(word))
}
