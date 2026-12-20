import { describe, expect, it } from 'vitest'
import { rankOf, starsOf } from './rank'

describe('rank', () => {
  it('thresholds are inclusive', () => {
    expect(rankOf(0)).toBe('BEGINNER')
    expect(rankOf(4_999)).toBe('BEGINNER')
    expect(rankOf(5_000)).toBe('SKILFUL')
    expect(rankOf(12_000)).toBe('MASTER')
    expect(rankOf(20_000)).toBe('VIRTUOSO')
    expect(rankOf(100_000)).toBe('VIRTUOSO')
  })

  it('stars match rank', () => {
    expect((['BEGINNER', 'SKILFUL', 'MASTER', 'VIRTUOSO'] as const).map(starsOf)).toEqual([0, 1, 2, 3])
  })
})
