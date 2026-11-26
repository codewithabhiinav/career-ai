export type HaveSkill = { id: number; name: string; proficiency: number }
export type NeedSkill = { id: number; name: string; level: number }

export type MatchResult = { percent: number | null; matched: NeedSkill[]; partial: NeedSkill[]; missing: NeedSkill[] }

/**
 * Deterministic, explainable skill match (no AI involved).
 * Each required skill scores min(your proficiency / required level, 1); the match is the average.
 * Returns percent = null when the opportunity lists no required skills.
 */
export function matchSkills(have: HaveSkill[], need: NeedSkill[]): MatchResult {
  if (!need.length) return { percent: null, matched: [], partial: [], missing: [] }
  const mine = new Map(have.map(s => [s.id, s.proficiency]))
  let total = 0
  const matched: NeedSkill[] = [], partial: NeedSkill[] = [], missing: NeedSkill[] = []
  for (const n of need) {
    const lvl = mine.get(n.id)
    if (lvl == null) { missing.push(n); continue }
    const score = Math.min(lvl / Math.max(n.level, 1), 1)
    total += score
    ;(score >= 1 ? matched : partial).push(n)
  }
  return { percent: Math.round((total / need.length) * 100), matched, partial, missing }
}
