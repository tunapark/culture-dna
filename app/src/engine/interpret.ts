// API 없는 개인화 엔진: 조건부 문구 라이브러리(JSON) → 결과지 문장
// 구조 = 고정 캐릭터 정보 + 개인 수치 + 조건부 문구 + 실제 응답 하이라이트
// - 조건(when)은 계산된 수치만 본다 (지어내지 않음)
// - priority 높은 순, 같은 group 은 1개만, excludes 로 모순 방지
// - section 별 출력 개수 제한
import type { DomainId, ItemHighlight, PersonalResult, SurveyPack, TrendQuestion } from './types.ts'

export type Op = '>=' | '<=' | '>' | '<' | '==' | '!='
export interface Leaf { m: string; op: Op; v: number | string }
export interface Cond { all?: Cond[]; any?: Cond[]; not?: Cond; m?: string; op?: Op; v?: number | string }

export interface Phrase {
  id: string
  section: 'headline' | 'summary' | 'domain' | 'gap' | 'axis' | 'room'
  priority: number
  group: string
  excludes?: string[]
  when: Cond
  text: string
}

export interface ItemPhrase {
  id: string
  tag: ItemHighlight['tag']
  /** 특정 문항 전용 문구 (없으면 공용) */
  qid?: string
  priority: number
  text: string
}

export interface PhraseLibrary {
  version: number
  limits: Record<Phrase['section'] | 'item', number>
  phrases: Phrase[]
  items: ItemPhrase[]
}

export type Ctx = Record<string, number | string | null>

/** 수치 → 평평한 조건 컨텍스트 */
export function buildContext(pack: SurveyPack, r: PersonalResult, room?: Ctx): Ctx {
  const m = r.metrics
  const ctx: Ctx = {
    awareness: m.awareness,
    experience: m.experience,
    experienceAll: m.experienceAll,
    likeRate: m.likeRate,
    curiosityRate: m.curiosityRate,
    earlyRate: m.earlyRate,
    whyRate: m.whyRate,
    evenness: m.evenness,
    nicheShare: m.nicheShare,
    gapAwareTried: m.awareness - m.experienceAll,
    topDomain: m.topDomain,
    lowDomain: m.lowDomain,
    code: r.code,
    answered: m.answeredCount,
  }
  for (const a of r.axes) {
    ctx[`axis.${a.id}`] = a.score
    ctx[`axis.${a.id}.border`] = a.borderline ? 1 : 0
  }
  r.code.split('').forEach((c, i) => (ctx[`L${i + 1}`] = c))
  const engs = m.domains.map((d) => d.engagement)
  const maxE = Math.max(...engs), minE = Math.min(...engs)
  ctx.domainSpread = maxE - minE
  for (const d of m.domains) {
    ctx[`dom.${d.domain}.aw`] = d.awareness
    ctx[`dom.${d.domain}.ex`] = d.experienceAll
    ctx[`dom.${d.domain}.exk`] = d.experience
    ctx[`dom.${d.domain}.pref`] = d.preference
    ctx[`dom.${d.domain}.eng`] = d.engagement
    ctx[`dom.${d.domain}.gap`] = d.awareness - d.experienceAll
  }
  // 분야 쌍 비교용: 인지도 최고/최저
  const byAw = m.domains.slice().sort((a, b) => b.awareness - a.awareness)
  ctx.awTopDomain = byAw[0]?.domain ?? null
  ctx.awLowDomain = byAw[byAw.length - 1]?.domain ?? null
  ctx.awTopMinusLow = (byAw[0]?.awareness ?? 0) - (byAw[byAw.length - 1]?.awareness ?? 0)
  const hl = (tag: ItemHighlight['tag']) => m.highlights.filter((h) => h.tag === tag).length
  ctx['hl.known_disliked'] = hl('known_disliked')
  ctx['hl.unknown_curious'] = hl('unknown_curious')
  ctx['hl.known_not_tried'] = hl('known_not_tried')
  ctx['hl.early_adopter'] = hl('early_adopter')
  ctx['hl.loved_niche'] = hl('loved_niche')
  ctx['hl.skipped_mainstream'] = hl('skipped_mainstream')
  ctx['hl.loved'] = hl('loved')
  ctx['hl.why_trend'] = hl('why_trend')
  ctx.trendCount = m.trendCount
  void pack
  if (room) Object.assign(ctx, room)
  return ctx
}

export function evalCond(c: Cond, ctx: Ctx): boolean {
  if (c.all) return c.all.every((x) => evalCond(x, ctx))
  if (c.any) return c.any.some((x) => evalCond(x, ctx))
  if (c.not) return !evalCond(c.not, ctx)
  if (!c.m || !c.op) return true
  const val = ctx[c.m]
  if (val === null || val === undefined) return false // 판단 보류: 값이 없으면 조건 불성립
  const v = c.v
  switch (c.op) {
    case '>=': return typeof val === 'number' && val >= (v as number)
    case '<=': return typeof val === 'number' && val <= (v as number)
    case '>': return typeof val === 'number' && val > (v as number)
    case '<': return typeof val === 'number' && val < (v as number)
    case '==': return val === v
    case '!=': return val !== v
  }
}

const pct = (n: unknown) => (typeof n === 'number' ? `${Math.round(n * 100)}%` : '—')

export function fill(text: string, ctx: Ctx, domainLabel: (id: string) => string, extra: Record<string, string> = {}): string {
  return text.replace(/\{([^}]+)\}/g, (_, key: string) => {
    if (key in extra) return extra[key]
    if (key.startsWith('pct:')) return pct(ctx[key.slice(4)])
    if (key.startsWith('label:')) { const v = ctx[key.slice(6)]; return typeof v === 'string' ? domainLabel(v) : '—' }
    const v = ctx[key]
    return v === null || v === undefined ? '—' : String(v)
  })
}

export interface Interpretation {
  headline: string[]
  summary: string[]
  domain: string[]
  gap: string[]
  axis: string[]
  room: string[]
  items: { qid: string; title: string; emoji: string; tag: ItemHighlight['tag']; text: string }[]
  usedPhraseIds: string[]
}

export function interpret(pack: SurveyPack, r: PersonalResult, lib: PhraseLibrary, room?: Ctx): Interpretation {
  const ctx = buildContext(pack, r, room)
  const dl = (id: string) => pack.domains.find((d) => d.id === id)?.label ?? id
  const matched = lib.phrases
    .filter((p) => evalCond(p.when, ctx))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
  const usedGroups = new Set<string>()
  const blocked = new Set<string>()
  const out: Interpretation = { headline: [], summary: [], domain: [], gap: [], axis: [], room: [], items: [], usedPhraseIds: [] }
  for (const p of matched) {
    if (usedGroups.has(p.group) || blocked.has(p.group)) continue
    const bucket = out[p.section]
    if (bucket.length >= (lib.limits[p.section] ?? 2)) continue
    bucket.push(fill(p.text, ctx, dl))
    usedGroups.add(p.group)
    for (const g of p.excludes || []) blocked.add(g)
    out.usedPhraseIds.push(p.id)
  }

  // 응답 하이라이트: 태그별 1개, 문항 중복 없이, 전용 문구 우선
  const trends = pack.questions.filter((q): q is TrendQuestion => q.kind === 'trend')
  const reachRank = { national: 0, generation: 1, niche: 2 } as const
  const tagOrder: ItemHighlight['tag'][] = ['known_disliked', 'unknown_curious', 'early_adopter', 'loved_niche', 'known_not_tried', 'why_trend', 'skipped_mainstream', 'loved']
  const usedQ = new Set<string>()
  for (const tag of tagOrder) {
    if (out.items.length >= lib.limits.item) break
    const cands = r.metrics.highlights.filter((h) => h.tag === tag && !usedQ.has(h.qid))
    if (!cands.length) continue
    // 전용 문구가 있는 문항 우선 → 전국구 우선(공감) → 문항 순서
    const scored = cands.map((h) => {
      const q = trends.find((t) => t.id === h.qid)!
      const special = lib.items.find((ip) => ip.tag === tag && ip.qid === h.qid)
      return { h, q, special, rank: (special ? 0 : 10) + (tag === 'loved_niche' ? 0 : reachRank[q.reach]) }
    }).sort((a, b) => a.rank - b.rank || trends.indexOf(a.q) - trends.indexOf(b.q))
    const pick = scored[0]
    const phrase = pick.special || lib.items.filter((ip) => ip.tag === tag && !ip.qid).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0]
    if (!phrase) continue
    usedQ.add(pick.h.qid)
    out.items.push({ qid: pick.q.id, title: pick.q.title, emoji: pick.q.emoji, tag, text: fill(phrase.text, ctx, dl, { title: pick.q.title, domain: dl(pick.q.domain) }) })
    out.usedPhraseIds.push(phrase.id)
  }
  return out
}

export type { DomainId }
