import { describe, expect, test } from 'bun:test'
import { planOf, stepsOf } from './client'

function stepsFor(first: Record<string, unknown>): string[] {
  const read = planOf({ server: 'pennyserver', channels: [{ name: 'learn', topic: 'start here', ...first }, { name: 'chat' }] })
  if (!read.ok) throw new Error(read.problems.join(', '))
  return stepsOf(read.plan, null).steps.map((s) => s.says)
}

describe('making a new server from a plan', () => {
  test('a first channel only the owner posts in is locked right after the server is made', () => {
    expect(stepsFor({ readOnly: true }).slice(0, 2)).toEqual(['make the server pennyserver with #learn', 'change #learn: only the owner posts'])
  })

  test('a first channel with slowmode gets it too', () => {
    expect(stepsFor({ slowmode: 60 })).toContain('change #learn: slowmode 60 s')
  })

  test('a plain first channel needs no second step', () => {
    expect(stepsFor({ hidden: false })).toEqual(['make the server pennyserver with #learn', 'add the text channel #chat'])
  })
})
