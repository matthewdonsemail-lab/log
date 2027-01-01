import { MAX_TILES, TILE_HEIGHT, TILE_OVERLAP, TILE_WIDTH, WIDEST_SHAPE, WORDS_LIMIT } from '../types'
import type { Box } from '../types'

export function sidesToAdd(width: number, height: number): [number, number, number, number] {
  const across = Math.max(0, Math.ceil(height / WIDEST_SHAPE) - width)
  const down = Math.max(0, Math.ceil(width / WIDEST_SHAPE) - height)
  return [Math.floor(across / 2), Math.ceil(across / 2), Math.floor(down / 2), Math.ceil(down / 2)]
}

function startsOf(length: number, tile: number): number[] {
  if (length <= tile) return [0]
  const count = Math.ceil((length - TILE_OVERLAP) / (tile - TILE_OVERLAP))
  return Array.from({ length: count }, (_, i) => Math.round((i * (length - tile)) / (count - 1)))
}

export function tilesOf(width: number, height: number): { width: number; height: number; boxes: Box[] } {
  let scale = Math.min(1, ((width > height ? 2 : 1) * TILE_WIDTH - (width > height ? TILE_OVERLAP : 0)) / width)
  for (;;) {
    const size = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
    const boxes = startsOf(size.height, TILE_HEIGHT).flatMap((top) => startsOf(size.width, TILE_WIDTH).map((left) => ({ left, top, right: Math.min(size.width, left + TILE_WIDTH) - 1, bottom: Math.min(size.height, top + TILE_HEIGHT) - 1 })))
    if (boxes.length <= MAX_TILES) return { ...size, boxes }
    scale *= 0.9
  }
}

export function wordsOf(answers: readonly string[]): string {
  const seen = new Set<string>()
  const lines: string[] = []
  for (const line of answers.flatMap((answer) => answer.split('\n'))) {
    const said = line.trim()
    const key = said.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
    if (!key || key === 'none' || seen.has(key)) continue
    seen.add(key)
    lines.push(said)
  }
  const text = lines.join(' / ')
  return text.length > WORDS_LIMIT ? `${text.slice(0, WORDS_LIMIT - 1)}…` : text
}
