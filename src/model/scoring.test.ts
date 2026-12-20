import { describe, expect, it } from 'vitest'
import { addPoints, points, WRONG_ANSWER_PENALTY } from './scoring'

describe('scoring', () => {
  it('instant answer earns maximum', () => {
    expect(points(0)).toBe(1000)
  })

  it('loses a hundred points per second', () => {
    expect(points(1_500)).toBe(850)
    expect(points(5_000)).toBe(500)
  })

  it('wrong answer costs the penalty but the score stays non-negative', () => {
    expect(addPoints(1_000, -WRONG_ANSWER_PENALTY)).toBe(700)
    expect(addPoints(200, -WRONG_ANSWER_PENALTY)).toBe(0)
  })

  it('random guessing loses points on average', () => {
    // One right in seven guesses, even at the fastest possible answer.
    expect(points(0) - 6 * WRONG_ANSWER_PENALTY).toBeLessThan(0)
  })

  it('never drops below the floor', () => {
    expect(points(9_000)).toBe(100)
    expect(points(60_000)).toBe(100)
  })
})
