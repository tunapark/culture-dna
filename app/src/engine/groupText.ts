// 방 전체 해석: 계산된 통계 → 조건부 문구 (API 없음)
import type { SurveyPack } from './types.ts'
import type { GroupStats } from './group.ts'
import { evalCond, fill, type Ctx, type Phrase } from './interpret.ts'

export interface GroupPhraseLib { limits: Record<string, number>; phrases: Phrase[]; cities: { when: Phrase['when']; name: string; desc: string }[] }

export function groupContext(pack: SurveyPack, g: GroupStats): Ctx {
  const counts = Object.values(g.typeCounts).sort((a, b) => b - a)
  const topType = Object.entries(g.typeCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const doms = g.domains.filter((d) => d.n > 0).slice().sort((a, b) => b.awareness - a.awareness)
  const exDoms = g.domains.filter((d) => d.n > 0).slice().sort((a, b) => b.experience - a.experience)
  const ctx: Ctx = {
    n: g.memberCount,
    distinct: counts.length,
    topTypeShare: counts.length ? counts[0] / g.memberCount : 0,
    topType: topType?.[0] ?? null,
    distribution: g.distribution,
    awTopDomain: doms[0]?.domain ?? null,
    awLowDomain: doms[doms.length - 1]?.domain ?? null,
    exTopDomain: exDoms[0]?.domain ?? null,
    awAvg: doms.length ? doms.reduce((s, d) => s + d.awareness, 0) / doms.length : 0,
    exAvg: doms.length ? doms.reduce((s, d) => s + d.experience, 0) / doms.length : 0,
    polarTitle: g.mostPolarizing[0]?.title ?? null,
    gapTitle: g.knownNotTried[0]?.title ?? null,
    gapPct: g.knownNotTried[0] ? g.knownNotTried[0].gap : null,
    lovedTitle: g.consensusLoved[0]?.title ?? null,
    lovedPct: g.consensusLoved[0]?.likeRate ?? null,
    topKnownTitle: g.topKnown[0]?.title ?? null,
    topKnownPct: g.topKnown[0]?.awareRate ?? null,
    leastKnownTitle: g.leastKnown[0]?.title ?? null,
    leastKnownPct: g.leastKnown[0]?.awareRate ?? null,
    rareCount: g.rareTastes.length,
    small: g.small ? 1 : 0,
  }
  for (const a of g.axisAvg) ctx[`axis.${a.id}`] = a.score
  void pack
  return ctx
}

export function interpretGroup(pack: SurveyPack, g: GroupStats, lib: GroupPhraseLib) {
  const ctx = groupContext(pack, g)
  const dl = (id: string) => pack.domains.find((d) => d.id === id)?.label ?? id
  const used = new Set<string>()
  const out: Record<string, string[]> = {}
  for (const p of lib.phrases.filter((p) => evalCond(p.when, ctx)).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))) {
    if (used.has(p.group)) continue
    const arr = (out[p.section] ||= [])
    if (arr.length >= (lib.limits[p.section] ?? 3)) continue
    arr.push(fill(p.text, ctx, dl))
    used.add(p.group)
  }
  const city = lib.cities.find((c) => evalCond(c.when, ctx)) ?? lib.cities[lib.cities.length - 1]
  return { lines: out, city: { name: fill(city.name, ctx, dl), desc: fill(city.desc, ctx, dl) }, ctx }
}
