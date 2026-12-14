// 방 전체 통계: 모두 코드로 계산 (AI 없음)
// - 분모는 '실제로 그 문항에 응답한 사람 수'
// - 표본이 작으면(n < MIN_N) 순위·호불호 같은 해석을 내지 않는다
// - 유사도: 문항별 [인지, 경험, 선호] 벡터의 코사인 유사도 (결정적)
// - 세계관 지도: 유사도 특성 벡터의 PCA 2D (고정 초기값 거듭제곱법)
import type { Answers, DomainId, PersonalResult, SurveyPack, TrendQuestion } from './types.ts'
import { trendAnswer, isKnown } from './score.ts'

export const MIN_N = 3

export interface GroupMember {
  id: string
  nickname: string
  avatar: string
  /** 이름·유형 공개 동의 */
  shareProfile: boolean
  /** 희소 취향·개별 응답 하이라이트 공개 동의 */
  shareDetails: boolean
  answers: Answers
  result: PersonalResult
}

export interface ItemStat {
  qid: string
  title: string
  domain: DomainId
  emoji: string
  n: number // 응답자 수
  awareRate: number // 들어봤다+잘 안다
  deepRate: number // 잘 안다
  triedRate: number // 응답자 대비 경험
  triedAmongAware: number
  likeRate: number | null // 아는 사람 중 좋아함
  dislikeRate: number | null
  polarization: number | null // 0..1 (좋아함·취향아님이 반반이고 많을수록 ↑)
  gap: number // 인지율 - 경험률
  curiousAmongUnaware: number | null
}

export interface PairStat {
  a: string
  b: string
  similarity: number // -1..1
  /** 둘 다 좋아한 항목 */
  sharedLikes: string[]
  /** 한 명은 좋아함, 한 명은 취향 아님 */
  clashes: string[]
}

export interface GroupStats {
  memberCount: number
  submittedCount: number
  small: boolean
  items: ItemStat[]
  domains: { domain: DomainId; awareness: number; experience: number; n: number }[]
  axisAvg: { id: string; score: number }[]
  typeCounts: Record<string, number>
  distribution: 'concentrated' | 'clustered' | 'diverse' | 'tiny'
  topKnown: ItemStat[]
  leastKnown: ItemStat[]
  mostPolarizing: ItemStat[]
  knownNotTried: ItemStat[]
  consensusLoved: ItemStat[]
  /** 동의한 사람만, 방에서 혼자 좋아한 항목 */
  rareTastes: { memberId: string; qid: string; title: string }[]
  similarPairs: PairStat[]
  differentPairs: PairStat[]
  surprisePairs: PairStat[] // 유형 코드가 2글자 이상 다른데 유사도 높음
  map: { id: string; x: number; y: number }[]
  domainChampions: { domain: DomainId; memberId: string; engagement: number }[]
}

function vectorOf(pack: SurveyPack, answers: Answers): number[] {
  const v: number[] = []
  for (const q of pack.questions) {
    if (q.kind !== 'trend') continue
    const t = trendAnswer(answers, q.id)
    // 미응답은 0 (중립) — 인지 / 경험 / 선호를 각각 중심화
    if (!t) { v.push(0, 0, 0); continue }
    v.push(t.a / 2 - 0.5, t.x ? 0.5 : -0.5 * (t.a > 0 ? 1 : 0.4), t.p === undefined ? 0 : t.p * 0.8)
  }
  return v
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i] }
  if (na === 0 || nb === 0) return 0
  return dot / Math.sqrt(na * nb)
}

function pca2(vectors: number[][]): [number, number][] {
  const n = vectors.length
  if (n === 0) return []
  if (n === 1) return [[0, 0]]
  const d = vectors[0].length
  const mean = new Array(d).fill(0)
  for (const v of vectors) for (let i = 0; i < d; i++) mean[i] += v[i] / n
  const X = vectors.map((v) => v.map((x, i) => x - mean[i]))
  const comps: number[][] = []
  const project = (w: number[]) => X.map((r) => r.reduce((s, x, i) => s + x * w[i], 0))
  for (let c = 0; c < 2; c++) {
    // 결정적 초기값
    let w = new Array(d).fill(0).map((_, i) => Math.sin(i * 1.7 + c * 0.9 + 1))
    for (let it = 0; it < 80; it++) {
      const p = project(w)
      const nw = new Array(d).fill(0)
      for (let r = 0; r < n; r++) for (let i = 0; i < d; i++) nw[i] += X[r][i] * p[r]
      for (const prev of comps) {
        const dot = nw.reduce((s, x, i) => s + x * prev[i], 0)
        for (let i = 0; i < d; i++) nw[i] -= dot * prev[i]
      }
      const norm = Math.sqrt(nw.reduce((s, x) => s + x * x, 0)) || 1
      w = nw.map((x) => x / norm)
    }
    // 부호 고정: 첫 번째 0이 아닌 성분을 양수로
    const k = w.findIndex((x) => Math.abs(x) > 1e-9)
    if (k >= 0 && w[k] < 0) w = w.map((x) => -x)
    comps.push(w)
  }
  const p1 = project(comps[0]), p2 = project(comps[1])
  const s = Math.max(...p1.map(Math.abs), ...p2.map(Math.abs), 1e-9)
  return p1.map((x, i) => [x / s, p2[i] / s])
}

export function computeGroup(pack: SurveyPack, members: GroupMember[], axisIds: string[]): GroupStats {
  const trends = pack.questions.filter((q): q is TrendQuestion => q.kind === 'trend')
  const n = members.length
  const small = n < MIN_N

  const items: ItemStat[] = trends.map((q) => {
    let resp = 0, aware = 0, deep = 0, tried = 0, like = 0, dislike = 0, prefN = 0, unaware = 0, curious = 0
    for (const m of members) {
      const t = trendAnswer(m.answers, q.id)
      if (!t) continue
      resp++
      if (isKnown(t)) {
        aware++
        if (t.a === 2) deep++
        if (t.x) tried++
        if (t.p !== undefined) { prefN++; if (t.p === 1) like++; if (t.p === -1) dislike++ }
      } else { unaware++; if (t.c) curious++ }
    }
    const likeRate = prefN ? like / prefN : null
    const dislikeRate = prefN ? dislike / prefN : null
    // 호불호: 좋아함·취향아님 둘 다 많고 비슷할수록 높음
    const polarization = prefN >= MIN_N ? (Math.min(like, dislike) * 2) / prefN : null
    return {
      qid: q.id, title: q.title, domain: q.domain, emoji: q.emoji,
      n: resp,
      awareRate: resp ? aware / resp : 0,
      deepRate: resp ? deep / resp : 0,
      triedRate: resp ? tried / resp : 0,
      triedAmongAware: aware ? tried / aware : 0,
      likeRate, dislikeRate, polarization,
      gap: resp ? aware / resp - tried / resp : 0,
      curiousAmongUnaware: unaware ? curious / unaware : null,
    }
  })

  const domains = pack.domains.map((d) => {
    const ds = members.map((m) => m.result.metrics.domains.find((x) => x.domain === d.id)).filter((x) => x && x.answered > 0)
    const k = ds.length
    return {
      domain: d.id,
      awareness: k ? ds.reduce((s, x) => s + x!.awareness, 0) / k : 0,
      experience: k ? ds.reduce((s, x) => s + x!.experienceAll, 0) / k : 0,
      n: k,
    }
  })

  const axisAvg = axisIds.map((id) => ({
    id,
    score: n ? Math.round((members.reduce((s, m) => s + (m.result.axes.find((a) => a.id === id)?.score ?? 50), 0) / n) * 10) / 10 : 50,
  }))

  const typeCounts: Record<string, number> = {}
  for (const m of members) typeCounts[m.result.code] = (typeCounts[m.result.code] || 0) + 1
  const counts = Object.values(typeCounts).sort((a, b) => b - a)
  const distinct = counts.length
  let distribution: GroupStats['distribution'] = 'diverse'
  if (n < 4) distribution = 'tiny'
  else if (counts[0] / n >= 0.4) distribution = 'concentrated'
  else if (distinct <= Math.ceil(n / 3)) distribution = 'clustered'

  const withN = items.filter((i) => i.n >= MIN_N)
  const byTitle = (a: ItemStat, b: ItemStat) => a.qid.localeCompare(b.qid)
  const topKnown = small ? [] : withN.slice().sort((a, b) => b.awareRate - a.awareRate || b.deepRate - a.deepRate || byTitle(a, b)).slice(0, 5)
  const leastKnown = small ? [] : withN.slice().sort((a, b) => a.awareRate - b.awareRate || a.deepRate - b.deepRate || byTitle(a, b)).slice(0, 5)
  const mostPolarizing = small ? [] : withN.filter((i) => (i.polarization ?? 0) >= 0.3).sort((a, b) => (b.polarization ?? 0) - (a.polarization ?? 0) || byTitle(a, b)).slice(0, 5)
  const knownNotTried = small ? [] : withN.filter((i) => i.awareRate >= 0.6).sort((a, b) => b.gap - a.gap || byTitle(a, b)).slice(0, 5)
  const consensusLoved = small ? [] : withN.filter((i) => (i.likeRate ?? 0) >= 0.6 && i.awareRate >= 0.5).sort((a, b) => (b.likeRate ?? 0) - (a.likeRate ?? 0) || byTitle(a, b)).slice(0, 5)

  // 희소 취향: 아는 사람 3명 이상인데 좋아한 사람이 딱 1명 (동의자만 노출)
  const rareTastes: GroupStats['rareTastes'] = []
  if (n >= 5) {
    for (const q of trends) {
      const lovers = members.filter((m) => trendAnswer(m.answers, q.id)?.p === 1)
      const knowers = members.filter((m) => isKnown(trendAnswer(m.answers, q.id)))
      if (lovers.length === 1 && knowers.length >= MIN_N && lovers[0].shareDetails) {
        rareTastes.push({ memberId: lovers[0].id, qid: q.id, title: q.title })
      }
    }
  }

  // 유사도 (동의한 사람끼리만 쌍으로 노출). 500명이면 12만 쌍이라 개수만 세고, 뽑힌 쌍만 목록을 만든다
  const vecs = members.map((m) => vectorOf(pack, m.answers))
  const P = members.map((m) => trends.map((q) => trendAnswer(m.answers, q.id)?.p ?? 0))
  type Cand = { i: number; j: number; sim: number; shared: number; key: string }
  const cands: Cand[] = []
  for (let i = 0; i < n; i++) {
    if (!members[i].shareProfile) continue
    for (let j = i + 1; j < n; j++) {
      if (!members[j].shareProfile) continue
      let shared = 0
      const pi = P[i], pj = P[j]
      for (let k = 0; k < pi.length; k++) if (pi[k] === 1 && pj[k] === 1) shared++
      cands.push({ i, j, sim: Math.round(cosine(vecs[i], vecs[j]) * 1000) / 1000, shared, key: members[i].id + members[j].id })
    }
  }
  const toPair = (c: Cand): PairStat => {
    const sharedLikes: string[] = [], clashes: string[] = []
    trends.forEach((q, k) => {
      const pa = P[c.i][k], pb = P[c.j][k]
      if (pa === 1 && pb === 1) sharedLikes.push(q.id)
      if ((pa === 1 && pb === -1) || (pa === -1 && pb === 1)) clashes.push(q.id)
    })
    return { a: members[c.i].id, b: members[c.j].id, similarity: c.sim, sharedLikes, clashes }
  }
  const similarPairs = small ? [] : cands.slice().sort((a, b) => b.sim - a.sim || a.key.localeCompare(b.key)).slice(0, 3).map(toPair)
  const differentPairs = small ? [] : cands.slice().sort((a, b) => a.sim - b.sim || a.key.localeCompare(b.key)).slice(0, 3).map(toPair)
  const codeDiff = (x: string, y: string) => [...x].filter((c, i) => c !== y[i]).length
  const surprisePairs = small ? [] : cands.filter((c) => c.shared >= 3 && codeDiff(members[c.i].result.code, members[c.j].result.code) >= 2)
    .sort((a, b) => b.shared - a.shared || b.sim - a.sim).slice(0, 3).map(toPair)

  const coords = pca2(vecs)
  const map = members.map((m, i) => ({ id: m.id, x: coords[i]?.[0] ?? 0, y: coords[i]?.[1] ?? 0 }))

  const domainChampions = small ? [] : pack.domains.map((d) => {
    let best: { memberId: string; engagement: number } | null = null
    for (const m of members) {
      if (!m.shareProfile) continue
      const e = m.result.metrics.domains.find((x) => x.domain === d.id)?.engagement ?? 0
      if (!best || e > best.engagement) best = { memberId: m.id, engagement: e }
    }
    return best ? { domain: d.id, ...best } : null
  }).filter((x): x is NonNullable<typeof x> => !!x && x.engagement > 0)

  return {
    memberCount: n,
    submittedCount: n,
    small,
    items, domains, axisAvg, typeCounts, distribution,
    topKnown, leastKnown, mostPolarizing, knownNotTried, consensusLoved,
    rareTastes, similarPairs, differentPairs, surprisePairs, map, domainChampions,
  }
}

/** 개인 결과지에 넣을 '방 안 비교' 수치 (interpret 의 room.* 조건용) — 전원 것을 한 번에 계산 */
export function roomContextAll(pack: SurveyPack, members: GroupMember[]): Record<string, Record<string, number>> {
  const n = members.length
  const out: Record<string, Record<string, number>> = {}
  if (n < MIN_N) return out
  const trends = pack.questions.filter((q): q is TrendQuestion => q.kind === 'trend')
  const T = members.map((m) => trends.map((q) => trendAnswer(m.answers, q.id)))
  const like = trends.map((_, k) => T.filter((r) => r[k]?.p === 1).length)
  const dis = trends.map((_, k) => T.filter((r) => r[k]?.p === -1).length)
  const knowers = trends.map((_, k) => T.filter((r) => isKnown(r[k])).length)
  const typeN = new Map<string, number>()
  for (const m of members) typeN.set(m.result.code, (typeN.get(m.result.code) ?? 0) + 1)
  const rankOf = (key: (m: GroupMember) => number) => {
    const sorted = members.slice().sort((a, b) => key(b) - key(a))
    const pos = new Map<string, number>()
    sorted.forEach((m, i) => { if (!pos.has(m.id)) pos.set(m.id, i) })
    return pos
  }
  // 원래 구현과 같은 순위: 같은 값이면 먼저 나온 사람 기준 (findIndex)
  const awPos = rankOf((m) => m.result.metrics.awareness)
  const exPos = rankOf((m) => m.result.metrics.experienceAll)
  const vecs = members.map((m) => vectorOf(pack, m.answers))
  const twin = new Array(n).fill(-1)
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const c = cosine(vecs[i], vecs[j])
    if (c > twin[i]) twin[i] = c
    if (c > twin[j]) twin[j] = c
  }
  members.forEach((me, i) => {
    let rareLikes = 0, minoritySides = 0
    trends.forEach((_, k) => {
      const mine = T[i][k]
      if (mine?.p === 1 && like[k] === 1 && knowers[k] >= MIN_N) rareLikes++
      if (like[k] >= 2 && dis[k] >= 2 && (mine?.p === 1 || mine?.p === -1)) {
        const mySide = mine.p === 1 ? like[k] : dis[k], other = mine.p === 1 ? dis[k] : like[k]
        if (mySide < other) minoritySides++
      }
    })
    const sameType = typeN.get(me.result.code) ?? 0
    out[me.id] = {
      'room.n': n,
      'room.sameType': sameType,
      'room.sameTypeShare': sameType / n,
      'room.rareLikes': rareLikes,
      'room.minoritySides': minoritySides,
      'room.awRankPct': n > 1 ? awPos.get(me.id)! / (n - 1) : 0,
      'room.exRankPct': n > 1 ? exPos.get(me.id)! / (n - 1) : 0,
      'room.twinSim': Math.round(twin[i] * 100) / 100,
    }
  })
  return out
}

export function roomContextFor(pack: SurveyPack, members: GroupMember[], memberId: string): Record<string, number> | undefined {
  return roomContextAll(pack, members)[memberId]
}

// ── 서버 → 브라우저로 내려보내는 공개용 방 결과 ──────────────────
export interface PublicPerson { id: string; nickname: string; avatar: string; code: string; axes: { id: string; score: number }[]; tmi: string | null }
export interface PublicGroup {
  stats: GroupStats
  /** 이름·유형 공개에 동의한 사람만 */
  people: PublicPerson[]
  /** 공개 비동의 인원 수 (통계에는 익명으로 포함) */
  anonymousCount: number
}

/**
 * 동의 범위로 잘라 낸 방 결과. 원본 응답은 포함하지 않는다.
 * - 비동의자의 id 는 지도·대표 등에서 'anon-N' 으로 바꾼다
 * - TMI 는 shareDetails 동의자만
 */
export function toPublicGroup(pack: SurveyPack, members: GroupMember[], stats: GroupStats): PublicGroup {
  const alias = new Map<string, string>()
  let k = 0
  for (const m of members) if (!m.shareProfile) alias.set(m.id, `anon-${++k}`)
  const hide = (id: string) => alias.get(id) ?? id
  const s: GroupStats = {
    ...stats,
    map: stats.map.map((p) => ({ ...p, id: hide(p.id) })),
  }
  const tmiQ = pack.questions.find((q) => q.kind === 'text')
  const people = members.filter((m) => m.shareProfile).map((m) => {
    const t = tmiQ ? m.answers[tmiQ.id] : undefined
    return {
      id: m.id, nickname: m.nickname, avatar: m.avatar, code: m.result.code,
      axes: m.result.axes.map((a) => ({ id: a.id, score: a.score })),
      tmi: m.shareDetails && t && t.kind === 'text' ? t.v : null,
    }
  })
  return { stats: s, people, anonymousCount: alias.size }
}
