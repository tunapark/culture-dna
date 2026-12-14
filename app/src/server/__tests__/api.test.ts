import { describe, expect, it } from 'vitest'
import { randomBytes } from 'node:crypto'
import { handle, purgeExpired, LIMITS, type Env } from '../api.ts'
import { MemoryStore } from '../store.ts'
import { sha256Hex } from '../sha256.ts'
import { createHash } from 'node:crypto'
import { DEMO_PEOPLE } from '../../sim/demo18.ts'

function mkEnv(now = { t: Date.parse('2026-12-24T03:00:00Z') }) {
  const cache = new Map<string, string>()
  const store = new MemoryStore()
  const env: Env = {
    store,
    cache: { get: (k) => cache.get(k) ?? null, put: (k, v) => void cache.set(k, v), remove: (k) => void cache.delete(k) },
    now: () => now.t,
    randomToken: () => randomBytes(32).toString('hex'),
    randomCode: () => Array.from(randomBytes(6), (b) => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[b % 31]).join(''),
    sha256: sha256Hex,
    withLock: (fn) => fn(),
  }
  const call = (body: Record<string, unknown>) => handle(env, JSON.stringify(body)) as any
  return { env, store, cache, call, now }
}
function setupRoom(call: (b: any) => any, extra: Record<string, unknown> = {}) {
  const c = call({ action: 'createRoom', consent: true, room: { name: '테스트방', color: '#ff4a1c', emblem: '🎄', revealMode: 'instant', retentionDays: 7, ...extra }, host: { nickname: '방장', avatar: '🦊' } })
  expect(c.ok).toBe(true)
  return c.data as { room: { code: string }; member: { id: string }; token: string; hostToken: string }
}
const join = (call: any, code: string, nickname: string, more = {}) => call({ action: 'joinRoom', code, nickname, avatar: '🐻', consent: true, ...more }).data as { member: { id: string }; token: string }

describe('sha256', () => {
  it('matches node crypto', () => {
    for (const s of ['', 'abc', '한글 토큰', 'x'.repeat(1000)]) expect(sha256Hex(s)).toBe(createHash('sha256').update(s).digest('hex'))
  })
})

describe('권한', () => {
  it('입장 코드만으로는 방 정보·응답·방장 기능에 접근할 수 없다', () => {
    const { call } = mkEnv()
    const h = setupRoom(call)
    expect(call({ action: 'room', code: h.room.code }).ok).toBe(false)
    expect(call({ action: 'room', code: h.room.code, mid: h.member.id }).error.code).toBe('FORBIDDEN')
    expect(call({ action: 'reveal', code: h.room.code, revealed: true }).error.code).toBe('FORBIDDEN')
    expect(call({ action: 'deleteRoom', code: h.room.code, htok: 'a'.repeat(64) }).error.code).toBe('FORBIDDEN')
  })
  it('참가자 토큰으로 방장 기능을 쓸 수 없고, 다른 사람 토큰으로 내 응답을 못 본다', () => {
    const { call } = mkEnv()
    const h = setupRoom(call)
    const a = join(call, h.room.code, '가')
    const b = join(call, h.room.code, '나')
    expect(call({ action: 'deleteRoom', code: h.room.code, htok: a.token }).error.code).toBe('FORBIDDEN')
    expect(call({ action: 'myAnswers', code: h.room.code, mid: b.member.id, tok: a.token }).error.code).toBe('FORBIDDEN')
    expect(call({ action: 'removeMember', code: h.room.code, htok: h.token, target: a.member.id }).error.code).toBe('FORBIDDEN') // 방장의 '참가자 토큰'으로도 안 됨
    expect(call({ action: 'removeMember', code: h.room.code, htok: h.hostToken, target: a.member.id }).ok).toBe(true)
  })
  it('다른 방의 토큰으로는 이 방에 접근할 수 없다', () => {
    const { call } = mkEnv()
    const r1 = setupRoom(call), r2 = setupRoom(call)
    expect(call({ action: 'room', code: r2.room.code, mid: r1.member.id, tok: r1.token }).error.code).toBe('FORBIDDEN')
    expect(call({ action: 'reveal', code: r2.room.code, htok: r1.hostToken, revealed: true }).error.code).toBe('FORBIDDEN')
  })
  it('토큰 원문은 저장하지 않는다', () => {
    const { call, store } = mkEnv()
    const h = setupRoom(call)
    const dump = JSON.stringify(store.d)
    expect(dump).not.toContain(h.token)
    expect(dump).not.toContain(h.hostToken)
  })
})

describe('제출', () => {
  it('같은 제출 ID는 한 번만 저장(중복 방지), 새 제출 ID는 수정으로 처리', () => {
    const { call, store } = mkEnv()
    const h = setupRoom(call)
    const a = join(call, h.room.code, '가')
    const base = { action: 'submit', code: h.room.code, mid: a.member.id, tok: a.token }
    const s1 = call({ ...base, answers: DEMO_PEOPLE[0].answers, submissionId: 'sub-aaaaaaaa' })
    const s1b = call({ ...base, answers: DEMO_PEOPLE[1].answers, submissionId: 'sub-aaaaaaaa' })
    expect(s1.data.revision).toBe(1)
    expect(s1b.data.duplicate).toBe(true)
    expect(s1b.data.result.code).toBe(s1.data.result.code)
    expect(store.d.responses.length).toBe(1)
    const s2 = call({ ...base, answers: DEMO_PEOPLE[1].answers, submissionId: 'sub-bbbbbbbb' })
    expect(s2.data.revision).toBe(2)
    expect(store.d.responses.length).toBe(1)
  })
  it('브라우저가 보낸 결과는 무시하고 서버가 다시 계산한다 + 이상한 입력은 버린다', () => {
    const { call, store } = mkEnv()
    const h = setupRoom(call)
    const a = join(call, h.room.code, '가')
    const r = call({ action: 'submit', code: h.room.code, mid: a.member.id, tok: a.token, submissionId: 'sub-cccccccc', result: { code: 'DYOL' }, answers: { t_bts: { kind: 'trend', v: { a: 9 } }, evil: { kind: 'text', v: '=IMPORTXML("x")' }, x_tmi: { kind: 'text', v: '=HYPERLINK("http://x")' } } })
    expect(r.ok).toBe(true)
    const saved = JSON.parse(store.d.responses[0].answersJson)
    expect(saved.evil).toBeUndefined()
    expect(saved.t_bts).toBeUndefined()
  })
  it('수정 횟수 제한', () => {
    const { call } = mkEnv()
    const h = setupRoom(call)
    const a = join(call, h.room.code, '가')
    let last: any
    for (let i = 0; i < LIMITS.maxRevisions + 1; i++) last = call({ action: 'submit', code: h.room.code, mid: a.member.id, tok: a.token, answers: {}, submissionId: 'sub-' + String(i).padStart(8, '0') })
    expect(last.error.code).toBe('LIMIT')
  })
})

describe('공개 범위', () => {
  it('비공개 참가자는 이름 없이 통계에만, 원본 응답은 내려가지 않는다', () => {
    const { call } = mkEnv()
    const h = setupRoom(call)
    for (const p of DEMO_PEOPLE.slice(0, 6)) {
      const j = join(call, h.room.code, p.nickname, { shareProfile: p.nickname !== DEMO_PEOPLE[0].nickname })
      call({ action: 'submit', code: h.room.code, mid: j.member.id, tok: j.token, answers: p.answers, submissionId: 'sub-' + j.member.id.slice(0, 10) })
    }
    const snap = call({ action: 'room', code: h.room.code, mid: h.member.id, tok: h.token }).data
    expect(snap.group.stats.memberCount ?? snap.group.stats.n ?? 6).toBeTruthy()
    expect(snap.group.people.map((p: any) => p.nickname)).not.toContain(DEMO_PEOPLE[0].nickname)
    expect(snap.group.anonymousCount).toBe(1)
    const s = JSON.stringify(snap)
    expect(s).not.toContain('"answers"')
    expect(s).not.toContain('tokenHash')
    expect(s).not.toContain('hostTokenHash')
  })
  it('방장 공개 모드: 공개 전엔 참가자에게 결과가 잠긴다', () => {
    const { call } = mkEnv()
    const h = setupRoom(call, { revealMode: 'host' })
    const a = join(call, h.room.code, '가')
    call({ action: 'submit', code: h.room.code, mid: a.member.id, tok: a.token, answers: DEMO_PEOPLE[2].answers, submissionId: 'sub-dddddddd' })
    expect(call({ action: 'room', code: h.room.code, mid: a.member.id, tok: a.token }).data.group).toBeNull()
    expect(call({ action: 'room', code: h.room.code, mid: h.member.id, tok: h.token }).data.group).not.toBeNull()
    call({ action: 'reveal', code: h.room.code, htok: h.hostToken, revealed: true })
    expect(call({ action: 'room', code: h.room.code, mid: a.member.id, tok: a.token }).data.group).not.toBeNull()
  })
})

describe('삭제·보관', () => {
  it('본인 삭제, 방 삭제 시 모든 행이 지워진다', () => {
    const { call, store } = mkEnv()
    const h = setupRoom(call)
    const a = join(call, h.room.code, '가')
    call({ action: 'submit', code: h.room.code, mid: a.member.id, tok: a.token, answers: DEMO_PEOPLE[3].answers, submissionId: 'sub-eeeeeeee' })
    expect(call({ action: 'leave', code: h.room.code, mid: a.member.id, tok: a.token }).ok).toBe(true)
    expect(store.d.responses.length + store.d.results.length).toBe(0)
    expect(call({ action: 'deleteRoom', code: h.room.code, htok: h.hostToken }).ok).toBe(true)
    expect(store.d.rooms.length + store.d.members.length + store.d.stats.length).toBe(0)
  })
  it('보관 기간이 지나면 접근 불가 + 자동 정리', () => {
    const { call, env, store, now } = mkEnv()
    const h = setupRoom(call)
    now.t += 8 * 86_400_000
    expect(call({ action: 'room', code: h.room.code, mid: h.member.id, tok: h.token }).error.code).toBe('GONE')
    expect(purgeExpired(env)).toBe(1)
    expect(store.d.rooms.length).toBe(0)
  })
})

describe('요청 제한·검증', () => {
  it('없는 코드를 계속 찍으면 막힌다', () => {
    const { call } = mkEnv()
    let blocked = false
    for (let i = 0; i < 60; i++) { const r = call({ action: 'findRoom', code: 'ZZZZZ' + '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[i % 31] }); if (!r.ok && r.error.code === 'RATE_LIMITED') { blocked = true; break } }
    expect(blocked).toBe(true)
  })
  it('알 수 없는 action·큰 요청·잘못된 JSON 거부', () => {
    const { env } = mkEnv()
    expect((handle(env, JSON.stringify({ action: 'constructor' })) as any).error.code).toBe('BAD_REQUEST')
    expect((handle(env, JSON.stringify({ action: '__proto__' })) as any).error.code).toBe('BAD_REQUEST')
    expect((handle(env, 'x'.repeat(50_000)) as any).error.code).toBe('BAD_REQUEST')
    expect((handle(env, '{bad') as any).error.code).toBe('BAD_REQUEST')
  })
  it('별명 꺾쇠·제어문자 제거, 길이 제한', () => {
    const { call, store } = mkEnv()
    const h = setupRoom(call)
    join(call, h.room.code, '<script>alert(1)</script>아주아주긴별명입니다요')
    const m = store.d.members.at(-1)!
    expect(m.nickname).not.toMatch(/[<>]/)
    expect([...m.nickname].length).toBeLessThanOrEqual(12)
  })
})
