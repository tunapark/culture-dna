import { describe, expect, it } from 'vitest'
import { getPack } from '../../packs/index.ts'
import { scorePersonal, sanitizeAnswers } from '../score.ts'
import { interpret } from '../interpret.ts'
import { computeGroup, roomContextFor, type GroupMember } from '../group.ts'
import { answersFor, randomAnswers, realisticPersona } from '../../sim/personas.ts'
import { DEMO_PEOPLE } from '../../sim/demo18.ts'

const pack = getPack()
const { survey, rules } = pack

describe('개인 스코어링', () => {
  it('같은 응답 → 같은 결과', () => {
    const a = answersFor(survey, realisticPersona(1), 1)
    expect(scorePersonal(survey, a, rules)).toEqual(scorePersonal(survey, structuredClone(a), rules))
  })
  it('코드는 항상 16유형 중 하나', () => {
    for (let i = 0; i < 300; i++) {
      const r = scorePersonal(survey, randomAnswers(survey, i), rules)
      expect(pack.types[r.code]).toBeDefined()
    }
  })
  it('모르는 항목은 선호 계산에서 빠진다', () => {
    const a = { t_dujjonku: { kind: 'trend', v: { a: 0, c: false } } } as const
    const r = scorePersonal(survey, a, rules)
    expect(r.metrics.likeRate).toBeNull()
  })
  it('모르는 항목에는 경험·선호 값이 붙지 않는다 (서버 정제)', () => {
    const clean = sanitizeAnswers(survey, { t_dujjonku: { kind: 'trend', v: { a: 0, x: true, p: 1 } } })
    expect(clean.t_dujjonku).toEqual({ kind: 'trend', v: { a: 0 } })
  })
  it('없는 문항·선택지·범위 밖 값은 버린다', () => {
    const clean = sanitizeAnswers(survey, { nope: { kind: 'text', v: 'x' }, b_waiting: { kind: 'balance', v: 'hack' }, t_wangsa: { kind: 'trend', v: { a: 7 } } })
    expect(clean).toEqual({})
  })
})

describe('조건부 해석', () => {
  it('플레이스홀더가 남지 않고, group 이 중복되지 않고, 개수 제한을 지킨다', () => {
    for (let i = 0; i < 400; i++) {
      const r = scorePersonal(survey, answersFor(survey, realisticPersona(i), i), rules)
      const it = interpret(survey, r, pack.phrases)
      const all = [...it.headline, ...it.summary, ...it.domain, ...it.gap, ...it.axis, ...it.items.map((x) => x.text)]
      for (const t of all) expect(t).not.toMatch(/\{|\}|undefined|NaN/)
      expect(it.headline.length).toBe(1)
      expect(it.summary.length).toBeLessThanOrEqual(2)
      expect(it.items.length).toBeLessThanOrEqual(4)
      const groups = it.usedPhraseIds.map((id) => pack.phrases.phrases.find((p) => p.id === id)?.group).filter(Boolean)
      expect(new Set(groups).size).toBe(groups.length)
      expect(new Set(it.items.map((x) => x.qid)).size).toBe(it.items.length)
    }
  })
  it('같은 유형이라도 응답이 다르면 결과지 문장이 달라진다', () => {
    const byCode = new Map<string, Set<string>>()
    for (let i = 0; i < 600; i++) {
      const r = scorePersonal(survey, answersFor(survey, realisticPersona(i), i), rules)
      const key = interpret(survey, r, pack.phrases).usedPhraseIds.join('|')
      if (!byCode.has(r.code)) byCode.set(r.code, new Set())
      byCode.get(r.code)!.add(key)
    }
    for (const [, set] of byCode) expect(set.size).toBeGreaterThan(3)
  })
  it('문구 라이브러리 100개 이상', () => {
    expect(pack.phrases.phrases.length + pack.phrases.items.length).toBeGreaterThanOrEqual(100)
  })
})

describe('방 통계', () => {
  const members: GroupMember[] = DEMO_PEOPLE.map((p, i) => {
    const answers = sanitizeAnswers(survey, p.answers)
    return { id: 'm' + i, nickname: p.nickname, avatar: p.avatar, shareProfile: p.shareProfile, shareDetails: p.shareDetails, answers, result: scorePersonal(survey, answers, rules) }
  })
  it('18명 데모가 다양한 유형을 낸다', () => {
    expect(new Set(members.map((m) => m.result.code)).size).toBeGreaterThanOrEqual(8)
  })
  it('분모는 응답자 수, 결정적 계산', () => {
    const g1 = computeGroup(survey, members, rules.axes.map((a) => a.id))
    const g2 = computeGroup(survey, structuredClone(members), rules.axes.map((a) => a.id))
    expect(g1).toEqual(g2)
    for (const it of g1.items) expect(it.n).toBeLessThanOrEqual(members.length)
  })
  it('공개 비동의자는 쌍·희소취향·대표에 나오지 않는다', () => {
    const g = computeGroup(survey, members, rules.axes.map((a) => a.id))
    const hidden = new Set(members.filter((m) => !m.shareProfile).map((m) => m.id))
    const noDetail = new Set(members.filter((m) => !m.shareDetails).map((m) => m.id))
    for (const p of [...g.similarPairs, ...g.differentPairs, ...g.surprisePairs]) { expect(hidden.has(p.a)).toBe(false); expect(hidden.has(p.b)).toBe(false) }
    for (const r of g.rareTastes) expect(noDetail.has(r.memberId)).toBe(false)
    for (const c of g.domainChampions) expect(hidden.has(c.memberId)).toBe(false)
  })
  it('인원이 적으면 순위 해석을 하지 않는다', () => {
    const g = computeGroup(survey, members.slice(0, 2), rules.axes.map((a) => a.id))
    expect(g.small).toBe(true)
    expect(g.mostPolarizing).toEqual([])
    expect(roomContextFor(survey, members.slice(0, 2), 'm0')).toBeUndefined()
  })
})
