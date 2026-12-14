// 가상 참가자 응답 생성기 (테스트·데모용, 결정적 시드 난수)
import type { Answers, DomainId, SurveyPack, TrendAnswer } from '../engine/types.ts'

export function rng(seed: number) {
  // 시드 섞기(splitmix32): 가까운 시드끼리 상관되지 않게
  let z = (seed + 0x9e3779b9) | 0
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b)
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35)
  let s = (z ^ (z >>> 16)) >>> 0 || 1
  return () => {
    s ^= s << 13; s >>>= 0
    s ^= s >>> 17
    s ^= s << 5; s >>>= 0
    return (s >>> 0) / 4294967296
  }
}

export interface Persona {
  /** 전반적 인지 수준 0..1 */
  aw: number
  /** 아는 것을 직접 해 볼 확률 0..1 */
  doRate: number
  /** 아는 것에 대한 호감 0..1 (높을수록 좋아함) */
  warmth: number
  /** 분야별 관심 0..1 (없으면 0.5) */
  interest: Partial<Record<DomainId, number>>
  /** 마니아·세대 항목 친화도 0..1 */
  niche: number
  /** 밸런스 문항 성향: 축 id → 양수 쪽 선택 확률 */
  lean: Record<string, number>
}

const REACH_BASE = { national: 0.92, generation: 0.55, niche: 0.28 }

export function answersFor(pack: SurveyPack, p: Persona, seed: number): Answers {
  const r = rng(seed)
  const out: Answers = {}
  for (const q of pack.questions) {
    if (q.kind === 'trend') {
      const di = p.interest[q.domain] ?? 0.5
      const nicheBoost = q.reach === 'national' ? 1 : 0.6 + p.niche * 0.9
      const pAware = Math.min(0.98, REACH_BASE[q.reach] * (0.35 + p.aw * 0.9) * (0.55 + di * 0.9) * nicheBoost)
      const t: TrendAnswer = { a: 0 }
      if (r() < pAware) {
        t.a = r() < 0.25 + di * 0.6 ? 2 : 1
        t.x = r() < p.doRate * (0.4 + di * 0.9) * (t.a === 2 ? 1.2 : 0.7)
        const like = p.warmth * (0.6 + di * 0.6) * (t.x ? 1.2 : 0.8) * (q.reach === 'national' ? 1.1 - p.niche * 0.4 : 0.7 + p.niche * 0.6)
        const roll = r()
        t.p = roll < like ? 1 : roll < like + (1 - p.warmth) * 0.6 ? -1 : 0
        if (q.extra === 'timing') t.t = t.p === -1 ? 'never' : r() < p.niche * 0.7 ? 'early' : 'late'
        if (q.extra === 'opinion') t.o = r() < p.warmth * 0.9 + 0.05 ? 'worthy' : 'why'
      } else {
        t.c = r() < p.warmth * 0.8
      }
      out[q.id] = { kind: 'trend', v: t }
    } else if (q.kind === 'balance') {
      const ax = Object.keys(q.options[0].axis || {})[0]
      const posFirst = (q.options[0].axis?.[ax] ?? 0) > 0
      const pPos = p.lean[ax] ?? 0.5
      const choosePos = r() < pPos
      out[q.id] = { kind: 'balance', v: (choosePos === posFirst ? q.options[0] : q.options[1]).id }
    } else if (q.kind === 'pick') {
      const ranked = q.options.slice().sort((a, b) => (p.interest[b.domain!] ?? 0.5) + r() * 0.3 - ((p.interest[a.domain!] ?? 0.5) + r() * 0.3))
      out[q.id] = { kind: 'pick', v: ranked.slice(0, r() < 0.6 ? 2 : 1).map((o) => o.id) }
    }
  }
  return out
}

/** 완전 무작위 응답 (모든 선택지 균등) */
export function randomAnswers(pack: SurveyPack, seed: number): Answers {
  const r = rng(seed)
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]
  const out: Answers = {}
  for (const q of pack.questions) {
    if (r() < 0.03) continue // 가끔 미응답
    if (q.kind === 'trend') {
      const a = pick([0, 1, 2] as const)
      const t: TrendAnswer = { a }
      if (a > 0) {
        t.x = r() < 0.5
        t.p = pick([1, 0, -1] as const)
        if (q.extra === 'timing') t.t = pick(['early', 'late', 'never'] as const)
        if (q.extra === 'opinion') t.o = pick(['worthy', 'why'] as const)
      } else t.c = r() < 0.5
      out[q.id] = { kind: 'trend', v: t }
    } else if (q.kind === 'balance') out[q.id] = { kind: 'balance', v: pick(q.options).id }
    else if (q.kind === 'pick') out[q.id] = { kind: 'pick', v: [pick(q.options).id] }
  }
  return out
}

/** 현실적인 사람들: 성향을 무작위로 뽑아 생성 */
export function realisticPersona(seed: number): Persona {
  const r = rng(seed * 7919 + 17)
  const doms: DomainId[] = ['screen', 'music', 'style', 'food', 'net', 'issue', 'life']
  const interest: Partial<Record<DomainId, number>> = {}
  const focus = r() < 0.45 // 한두 분야 집중형
  const favs = new Set([doms[Math.floor(r() * 7)], doms[Math.floor(r() * 7)]])
  for (const d of doms) interest[d] = focus ? (favs.has(d) ? 0.75 + r() * 0.25 : 0.1 + r() * 0.35) : 0.3 + r() * 0.5
  const doRate = 0.15 + r() * 0.75
  const warmth = 0.2 + r() * 0.75
  const niche = r()
  return {
    aw: 0.2 + r() * 0.8,
    doRate,
    warmth,
    interest,
    niche,
    lean: {
      act: 0.15 + doRate * 0.7,
      vibe: 0.15 + warmth * 0.7,
      range: focus ? 0.3 : 0.7,
      path: 0.85 - niche * 0.7,
    },
  }
}

/** 16유형 의도 패턴: 각 코드가 실제로 나올 수 있는지 확인용 */
export function intendedPersona(code: string): Persona {
  const [a, v, rg, pa] = code.split('')
  const D = a === 'D', Y = v === 'Y', O = rg === 'O', L = pa === 'L'
  const doms: DomainId[] = ['screen', 'music', 'style', 'food', 'net', 'issue', 'life']
  const interest: Partial<Record<DomainId, number>> = {}
  doms.forEach((d, i) => (interest[d] = O ? 0.6 : i === 1 || i === 4 ? 0.95 : 0.12))
  return {
    aw: 0.7,
    doRate: D ? 0.85 : 0.15,
    warmth: Y ? 0.85 : 0.3,
    interest,
    niche: L ? 0.1 : 0.9,
    lean: { act: D ? 0.85 : 0.15, vibe: Y ? 0.85 : 0.15, range: O ? 0.85 : 0.15, path: L ? 0.85 : 0.15 },
  }
}
