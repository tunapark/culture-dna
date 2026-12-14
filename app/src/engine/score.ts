// 개인 스코어링: 응답 → 분야별 통계 + 4축 점수 + 유형 코드
// 원칙
//  - 인지도 / 경험 / 선호 / 집중도는 서로 다른 변수로 계산한다.
//  - 4축은 '수준'이 아니라 '비율·분포'로 계산해서, 많이 안다고
//    특정 글자로 쏠리지 않게 한다. (인지도 자체는 축이 아닌 통계)
//  - 모른다 ≠ 싫어한다. 모르는 항목은 선호 계산에서 빠진다.
//  - 같은 응답 → 같은 결과 (순수 함수, 난수 없음)
import type {
  Answers,
  AxisResult,
  DomainId,
  DomainStat,
  ItemHighlight,
  PersonalMetrics,
  PersonalResult,
  ScoringConfig,
  SurveyPack,
  TrendAnswer,
  TrendQuestion,
} from './types.ts'

export interface AxisCalibration {
  /** 문항 신호가 이 값이면 50점 */
  center: number
  /** center ± spread 에서 0 / 100점 */
  spread: number
  /** 문항 신호 신뢰도가 1이 되는 유효 표본 수 */
  fullAt: number
}

export interface ScoringRules extends ScoringConfig {
  calibration: Record<string, AxisCalibration>
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
const round1 = (n: number) => Math.round(n * 10) / 10

const NICHE_VALUE: Record<TrendQuestion['reach'], number> = { national: 0, generation: 0.5, niche: 1 }

export function isKnown(a: TrendAnswer | undefined): boolean {
  return !!a && a.a >= 1
}

export function trendAnswer(answers: Answers, qid: string): TrendAnswer | undefined {
  const v = answers[qid]
  return v && v.kind === 'trend' ? v.v : undefined
}

/** 문항 하나의 관여도 0..1 (인지 35% · 경험 35% · 호감 30%) */
export function engagementOf(t: TrendAnswer | undefined): number {
  if (!t) return 0
  const aw = t.a / 2
  const x = t.x ? 1 : 0
  const p = t.p === 1 ? 1 : 0
  return 0.35 * aw + 0.35 * x + 0.3 * p
}

function smoothed(hits: number, n: number, prior: number) {
  return (hits + prior * 0.5) / (n + prior)
}

export function computeMetrics(pack: SurveyPack, answers: Answers): PersonalMetrics {
  const trends = pack.questions.filter((q): q is TrendQuestion => q.kind === 'trend')
  let answered = 0
  for (const q of pack.questions) {
    const a = answers[q.id]
    if (a && a.kind !== 'skip') answered++
  }

  let awSum = 0, awN = 0
  let known = 0, tried = 0, liked = 0, prefN = 0
  let unknown = 0, curious = 0
  let early = 0, timingN = 0, why = 0, opinionN = 0
  let nicheW = 0, engagedW = 0
  const highlights: ItemHighlight[] = []

  const domains: DomainStat[] = pack.domains.map((d) => {
    const qs = trends.filter((q) => q.domain === d.id)
    let dAw = 0, dN = 0, dKnown = 0, dTried = 0, dPref = 0, dPrefN = 0, dEng = 0
    for (const q of qs) {
      const t = trendAnswer(answers, q.id)
      if (!t) continue
      dN++
      dAw += t.a / 2
      dEng += engagementOf(t)
      if (isKnown(t)) {
        dKnown++
        if (t.x) dTried++
        if (t.p !== undefined) { dPref += t.p; dPrefN++ }
      }
    }
    return {
      domain: d.id,
      asked: qs.length,
      answered: dN,
      awareness: dN ? dAw / dN : 0,
      experience: dKnown ? dTried / dKnown : 0,
      experienceAll: dN ? dTried / dN : 0,
      preference: dPrefN ? dPref / dPrefN : null,
      engagement: dN ? dEng / dN : 0,
    }
  })

  for (const q of trends) {
    const t = trendAnswer(answers, q.id)
    if (!t) continue
    awSum += t.a / 2
    awN++
    if (isKnown(t)) {
      known++
      if (t.x) tried++
      if (t.p !== undefined) { prefN++; if (t.p === 1) liked++ }
      const engagedItem = t.x || t.p === 1
      if (engagedItem) { engagedW++; nicheW += NICHE_VALUE[q.reach] }
      if (t.t) { timingN++; if (t.t === 'early') early++ }
      if (t.o) { opinionN++; if (t.o === 'why') why++ }

      if (t.p === -1 && t.a === 2) highlights.push({ qid: q.id, tag: 'known_disliked' })
      else if (t.p === -1) highlights.push({ qid: q.id, tag: 'known_disliked' })
      if (t.a === 2 && !t.x) highlights.push({ qid: q.id, tag: 'known_not_tried' })
      if (t.t === 'early') highlights.push({ qid: q.id, tag: 'early_adopter' })
      if (q.reach === 'niche' && t.p === 1) highlights.push({ qid: q.id, tag: 'loved_niche' })
      if (t.x && t.p === 1) highlights.push({ qid: q.id, tag: 'loved' })
      if (t.o === 'why') highlights.push({ qid: q.id, tag: 'why_trend' })
      if (q.reach === 'national' && t.p === 0 && !t.x) highlights.push({ qid: q.id, tag: 'skipped_mainstream' })
    } else {
      unknown++
      if (t.c) { curious++; highlights.push({ qid: q.id, tag: 'unknown_curious' }) }
      if (q.reach === 'national') highlights.push({ qid: q.id, tag: 'skipped_mainstream' })
    }
  }

  // 관심 분포 고르기: 정규화 엔트로피
  const eng = domains.map((d) => d.engagement + 0.02)
  const total = eng.reduce((s, v) => s + v, 0)
  let H = 0
  for (const e of eng) { const p = e / total; H -= p * Math.log(p) }
  const evenness = H / Math.log(eng.length)

  const ranked = domains.filter((d) => d.answered > 0).slice().sort((a, b) => b.engagement - a.engagement || a.domain.localeCompare(b.domain))
  const topDomain = ranked.length ? ranked[0].domain : null
  const lowDomain = ranked.length > 1 ? ranked[ranked.length - 1].domain : null

  return {
    packId: pack.id,
    packVersion: pack.version,
    answeredCount: answered,
    trendCount: awN,
    awareness: awN ? awSum / awN : 0,
    experience: known ? tried / known : 0,
    experienceAll: awN ? tried / awN : 0,
    likeRate: prefN ? liked / prefN : null,
    curiosityRate: unknown ? curious / unknown : null,
    earlyRate: timingN ? early / timingN : null,
    whyRate: opinionN ? why / opinionN : null,
    evenness,
    nicheShare: engagedW ? nicheW / engagedW : 0,
    domains,
    topDomain,
    lowDomain,
    highlights,
  }
}

/** 축별 문항 신호 (0..1, 양수 글자 쪽) 와 유효 표본 수 */
export function itemSignals(pack: SurveyPack, answers: Answers, prior: number): Record<string, { s: number; n: number }> {
  const trends = pack.questions.filter((q): q is TrendQuestion => q.kind === 'trend')
  // act (D 직접 해본다 ↔ W 지켜본다): 아는 것 중 직접 경험 비율
  let known = 0, tried = 0
  // vibe (Y 일단 좋아 ↔ Q 깐깐 검수): 아는 것에 대한 호감 + 의견 + 모르는 것에 대한 궁금증
  let vibeSum = 0, vibeN = 0
  // path (A 골목 ↔ L 광장): 관여한 항목의 마니아도 + 수용 시기
  let pathSum = 0, pathN = 0
  // range (O 잡식 ↔ M 몰입): 분야별 관여도의 상위 2개 집중도
  const dEng: Record<string, number[]> = {}

  for (const q of trends) {
    const t = trendAnswer(answers, q.id)
    if (!t) continue
    ;(dEng[q.domain] ||= []).push(engagementOf(t))
    if (isKnown(t)) {
      if (t.x !== undefined) { known++; if (t.x) tried++ }
      if (t.p !== undefined) { vibeN++; vibeSum += t.p === 1 ? 1 : t.p === 0 ? 0.4 : 0 }
      if (t.o) { vibeN++; vibeSum += t.o === 'worthy' ? 1 : 0 }
      if (t.x || t.p === 1) { pathN++; pathSum += NICHE_VALUE[q.reach] }
      if (t.t === 'early') { pathN++; pathSum += 1 }
      else if (t.t === 'late') { pathN++; pathSum += 0 }
    } else if (t.c !== undefined) {
      // 모르는 항목은 약하게만 반영 (모른다 ≠ 싫어한다)
      vibeN += 0.3
      vibeSum += t.c ? 0.3 * 0.85 : 0.3 * 0.4
    }
  }

  const doms = pack.domains.map((d) => {
    const arr = dEng[d.id] || []
    return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0
  })
  const sum = doms.reduce((s, v) => s + v, 0)
  const sorted = doms.slice().sort((a, b) => b - a)
  const top2 = sum > 0 ? (sorted[0] + sorted[1]) / sum : 2 / doms.length
  // O(잡식) 쪽 신호 = 1 - 집중도
  const rangeS = 1 - top2
  const rangeN = Math.min(sum * 4, 12) // 관여가 거의 없으면 신뢰도 낮음

  return {
    act: { s: smoothed(tried, known, prior), n: known },
    vibe: { s: (vibeSum + prior * 0.5) / (vibeN + prior), n: vibeN },
    range: { s: rangeS, n: rangeN },
    // L(광장)이 양수 글자: 마니아도가 낮을수록 L
    path: { s: 1 - (pathSum + prior * 0.5) / (pathN + prior), n: pathN },
  }
}

/** 밸런스/픽 문항 → 축별 0..1 (응답 없으면 null) */
export function choiceSignals(pack: SurveyPack, answers: Answers): Record<string, number | null> {
  const acc: Record<string, { sum: number; n: number }> = {}
  for (const q of pack.questions) {
    if (q.kind !== 'balance' && q.kind !== 'pick') continue
    const a = answers[q.id]
    if (!a) continue
    const ids = a.kind === 'balance' ? [a.v] : a.kind === 'pick' ? a.v : []
    // 이 문항이 다루는 축 (선택 안 한 쪽도 분모에 포함)
    const axesInQ = new Set<string>()
    for (const o of q.options) for (const k of Object.keys(o.axis || {})) axesInQ.add(k)
    for (const ax of axesInQ) {
      let v = 0
      for (const id of ids) {
        const o = q.options.find((x) => x.id === id)
        v += o?.axis?.[ax] ?? 0
      }
      if (q.kind === 'pick') v = Math.max(-1, Math.min(1, v))
      ;(acc[ax] ||= { sum: 0, n: 0 })
      acc[ax].sum += v
      acc[ax].n += 1
    }
  }
  const out: Record<string, number | null> = {}
  for (const [k, { sum, n }] of Object.entries(acc)) out[k] = n ? clamp01((sum / n + 1) / 2) : null
  return out
}

export function scoreAxes(pack: SurveyPack, answers: Answers, rules: ScoringRules): AxisResult[] {
  const items = itemSignals(pack, answers, rules.prior)
  const choices = choiceSignals(pack, answers)
  return rules.axes.map((ax) => {
    const cal = rules.calibration[ax.id]
    const it = items[ax.id]
    const z = clamp01(0.5 + (it.s - cal.center) / (2 * cal.spread))
    const confidence = clamp01(it.n / cal.fullAt)
    const b = choices[ax.id]
    let combined: number
    if (b === null || b === undefined) {
      // 밸런스 응답이 없으면 문항 신호를 신뢰도만큼, 나머지는 중립
      combined = 0.5 + (z - 0.5) * confidence
    } else {
      const wi = rules.itemWeight * confidence
      combined = wi * z + (1 - wi) * b
    }
    const score = round1(combined * 100)
    const letter = score > 50 ? ax.pos.letter : score < 50 ? ax.neg.letter : ax.tieBreak === 'pos' ? ax.pos.letter : ax.neg.letter
    return { id: ax.id, score, letter, borderline: Math.abs(score - 50) < rules.borderline, confidence: round1(confidence * 100) / 100 }
  })
}

/** 결정적 해시 (FNV-1a, 키 정렬) */
export function hashAnswers(answers: Answers): string {
  const canon = JSON.stringify(Object.keys(answers).sort().map((k) => [k, answers[k]]))
  let h = 0x811c9dc5
  for (let i = 0; i < canon.length; i++) {
    h ^= canon.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function scorePersonal(pack: SurveyPack, answers: Answers, rules: ScoringRules): PersonalResult {
  const clean = sanitizeAnswers(pack, answers)
  const axes = scoreAxes(pack, clean, rules)
  return {
    code: axes.map((a) => a.letter).join(''),
    axes,
    metrics: computeMetrics(pack, clean),
    answerHash: hashAnswers(clean),
  }
}

/**
 * 신뢰할 수 없는 입력 정리: 모르는 문항/선택지·모순 응답 제거.
 * 서버 재검증도 이 함수를 그대로 사용한다.
 */
export function sanitizeAnswers(pack: SurveyPack, raw: unknown): Answers {
  const out: Answers = {}
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  for (const q of pack.questions) {
    const v = r[q.id] as { kind?: string; v?: unknown } | undefined
    if (!v || typeof v !== 'object') continue
    if (v.kind === 'skip') { out[q.id] = { kind: 'skip' }; continue }
    if (q.kind === 'trend' && v.kind === 'trend' && v.v && typeof v.v === 'object') {
      const t = v.v as Record<string, unknown>
      const a = t.a === 0 || t.a === 1 || t.a === 2 ? t.a : null
      if (a === null) continue
      const ans: TrendAnswer = { a }
      if (a >= 1) {
        if (typeof t.x === 'boolean') ans.x = t.x
        if (t.p === 1 || t.p === 0 || t.p === -1) ans.p = t.p
        if (q.extra === 'timing' && (t.t === 'early' || t.t === 'late' || t.t === 'never')) ans.t = t.t
        if (q.extra === 'opinion' && (t.o === 'worthy' || t.o === 'why')) ans.o = t.o
      } else if (typeof t.c === 'boolean') ans.c = t.c
      out[q.id] = { kind: 'trend', v: ans }
    } else if (q.kind === 'balance' && v.kind === 'balance' && typeof v.v === 'string') {
      if (q.options.some((o) => o.id === v.v)) out[q.id] = { kind: 'balance', v: v.v }
    } else if (q.kind === 'pick' && v.kind === 'pick' && Array.isArray(v.v)) {
      const ids = [...new Set(v.v.filter((x): x is string => typeof x === 'string' && q.options.some((o) => o.id === x)))].slice(0, q.max)
      if (ids.length) out[q.id] = { kind: 'pick', v: ids }
    } else if (q.kind === 'text' && v.kind === 'text' && typeof v.v === 'string') {
      const s = v.v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, q.maxLength)
      if (s) out[q.id] = { kind: 'text', v: s }
    }
  }
  return out
}

export const DOMAIN_ORDER: DomainId[] = ['screen', 'music', 'style', 'food', 'net', 'issue', 'life']
