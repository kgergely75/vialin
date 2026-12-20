export const MAX_POINTS = 1000
export const MIN_POINTS = 100
export const POINTS_LOST_PER_SECOND = 100

/** What a wrong answer costs, so that guessing at random scores below zero on average. */
export const WRONG_ANSWER_PENALTY = 300

/** Points for a correct answer given after `responseMillis`. */
export function points(responseMillis: number): number {
  return Math.max(MIN_POINTS, Math.round(MAX_POINTS - (POINTS_LOST_PER_SECOND * responseMillis) / 1000))
}

/** The Score after adding `pts` to `score`; a Score never drops below zero. */
export function addPoints(score: number, pts: number): number {
  return Math.max(0, score + pts)
}
