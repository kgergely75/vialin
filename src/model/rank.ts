/** The title and stars a Game's Score earns. */
export type Rank = 'BEGINNER' | 'SKILFUL' | 'MASTER' | 'VIRTUOSO'

export const MAX_STARS = 3

const RANKS: readonly { rank: Rank; stars: number; minScore: number }[] = [
  { rank: 'BEGINNER', stars: 0, minScore: 0 },
  { rank: 'SKILFUL', stars: 1, minScore: 5_000 },
  { rank: 'MASTER', stars: 2, minScore: 12_000 },
  { rank: 'VIRTUOSO', stars: 3, minScore: 20_000 },
]

export function rankOf(score: number): Rank {
  return RANKS.filter((r) => score >= r.minScore).at(-1)!.rank
}

export function starsOf(rank: Rank): number {
  return RANKS.find((r) => r.rank === rank)!.stars
}
