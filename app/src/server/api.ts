// 서버 로직 (한 벌). Apps Script(gas-src/main.ts)와 로컬 데모(src/backend/local.ts)가 같은 코드를 쓴다.
// - 모든 입력은 신뢰하지 않는다: 길이·형식·목록 검사 후 저장
// - 권한: 참가자 토큰(본인 응답), 방장 토큰(방 관리). 입장 코드만으로는 둘 다 얻을 수 없다
// - 토큰 원문은 저장하지 않고 SHA-256 해시만 저장
// - 원본 응답은 본인에게만. 방 결과는 동의 범위로 자른 통계만 내려준다
import type { Answers, PersonalResult } from '../engine/types.ts'
import { sanitizeAnswers, scorePersonal } from '../engine/score.ts'
import { computeGroup, roomContextAll, toPublicGroup, type GroupMember, type PublicGroup } from '../engine/group.ts'
import { getPack } from '../packs/index.ts'
import type { MemberRow, RevealMode, RoomRow, Store } from './store.ts'

export const API_VERSION = 1
export const LIMITS = {
  maxMembersPerRoom: 500,
  maxRevisions: 10,
  maxBodyChars: 40_000,
  createPerMinute: 20,
  joinPerRoomPerMinute: 600, // 방 정원(500)이 이미 상한이라 넉넉히
  findPerMinute: 300,
  findFailPerMinute: 40,
  memberActionsPerMinute: 30,
}

export interface Cache {
  get(key: string): string | null
  put(key: string, value: string, ttlSec: number): void
  remove(key: string): void
}

export interface Env {
  store: Store
  cache: Cache
  now(): number
  /** 추측 불가능한 무작위 토큰 (≥ 128bit) */
  randomToken(): string
  randomCode(): string
  sha256(s: string): string
  /** 쓰기 작업 직렬화. 잠금을 못 얻으면 BUSY 오류를 던진다 */
  withLock<T>(fn: () => T): T
}

export type ErrorCode = 'NETWORK' | 'BAD_REQUEST' | 'NOT_FOUND' | 'FORBIDDEN' | 'RATE_LIMITED' | 'BUSY' | 'LIMIT' | 'GONE' | 'SERVER'
export class ApiError extends Error {
  code: ErrorCode
  constructor(code: ErrorCode, message: string) { super(message); this.code = code }
}
export type ApiResponse = { ok: true; data: unknown } | { ok: false; error: { code: ErrorCode; message: string } }

// ── 공개용 타입 (브라우저로 나가는 모양) ─────────────────────────
export interface PublicRoom {
  id: string; code: string; name: string; color: string; emblem: string
  deadline: string | null; revealMode: RevealMode; revealed: boolean
  retentionDays: number; packId: string; packVersion: number; createdAt: string; expiresAt: string
}
export interface PublicMember {
  id: string; roomId: string; nickname: string; avatar: string; isHost: boolean
  status: 'joined' | 'submitted'; shareProfile: boolean; shareDetails: boolean; createdAt: string
}
export interface SnapshotData {
  room: PublicRoom
  members: PublicMember[]
  me: PublicMember
  group: PublicGroup | null
  myRoomCtx: Record<string, number> | null
  lockedReason: string | null
}

// ── 검증 도우미 ───────────────────────────────────────────────
const CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/
const ID_RE = /^[A-Za-z0-9_-]{8,64}$/
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/
const COLOR_RE = /^#[0-9a-fA-F]{6}$/
const REVEAL: RevealMode[] = ['instant', 'host', 'deadline']
const RETENTION = [7, 30, 90]

const bad = (m: string) => new ApiError('BAD_REQUEST', m)
function str(v: unknown, max: number, name: string, required = true): string {
  if (v === undefined || v === null || v === '') { if (required) throw bad(`${name}을(를) 입력해 주세요.`); return '' }
  if (typeof v !== 'string') throw bad(`${name} 형식이 올바르지 않아요.`)
  // 제어문자·꺾쇠 제거, 앞뒤 공백 정리
  // eslint-disable-next-line no-control-regex
  const t = v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()
  if (required && !t) throw bad(`${name}을(를) 입력해 주세요.`)
  return [...t].slice(0, max).join('')
}
/** 이모지 1개 정도의 짧은 문자열만 */
function emoji(v: unknown, fallback: string): string {
  if (typeof v !== 'string') return fallback
  const t = [...v.trim()].slice(0, 4).join('')
  return t && !/[A-Za-z0-9<>=+@"'`\\]/.test(t) ? t : fallback
}
const code = (v: unknown) => { const c = typeof v === 'string' ? v.trim().toUpperCase() : ''; if (!CODE_RE.test(c)) throw bad('입장 코드는 6자리예요.'); return c }
const id = (v: unknown) => { if (typeof v !== 'string' || !ID_RE.test(v)) throw bad('잘못된 요청이에요.'); return v }
const token = (v: unknown) => { if (typeof v !== 'string' || !TOKEN_RE.test(v)) throw new ApiError('FORBIDDEN', '접속 정보가 없어요. 처음 들어왔던 브라우저나 개인 링크로 열어 주세요.'); return v }
const bool = (v: unknown) => v === true

// ── 공개 범위 ─────────────────────────────────────────────────
export function isRevealed(room: Pick<RoomRow, 'revealMode' | 'revealed' | 'deadline'>, now: number): boolean {
  if (room.revealMode === 'instant') return true
  if (room.revealMode === 'host') return room.revealed
  return room.revealed || (!!room.deadline && now >= Date.parse(room.deadline))
}
export function lockedReasonFor(room: RoomRow, isHost: boolean, now: number): string | null {
  if (isRevealed(room, now) || isHost) return null
  if (room.revealMode === 'host') return '방장이 결과 공개 버튼을 누르면 열려요.'
  return room.deadline ? `${new Date(room.deadline).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}에 공개돼요.` : '마감 후 공개돼요.'
}
const pubRoom = (r: RoomRow): PublicRoom => ({
  id: r.id, code: r.code, name: r.name, color: r.color, emblem: r.emblem, deadline: r.deadline, revealMode: r.revealMode,
  revealed: r.revealed, retentionDays: r.retentionDays, packId: r.packId, packVersion: r.packVersion, createdAt: r.createdAt, expiresAt: r.expiresAt,
})
const pubMember = (m: MemberRow, submitted: boolean): PublicMember => ({
  id: m.id, roomId: m.roomId, nickname: m.nickname, avatar: m.avatar, isHost: m.isHost, status: submitted ? 'submitted' : 'joined',
  shareProfile: m.shareProfile, shareDetails: m.shareDetails, createdAt: m.createdAt,
})

// ── 요청 제한 (CacheService 카운터, 근사치) ───────────────────────
function rate(env: Env, key: string, limit: number, windowSec = 60) {
  const slot = Math.floor(env.now() / 1000 / windowSec)
  const k = `rl:${key}:${slot}`
  const n = Number(env.cache.get(k) || 0)
  if (n >= limit) throw new ApiError('RATE_LIMITED', '요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.')
  env.cache.put(k, String(n + 1), windowSec + 5)
}
function rateCheck(env: Env, key: string, limit: number, windowSec = 60) {
  const slot = Math.floor(env.now() / 1000 / windowSec)
  if (Number(env.cache.get(`rl:${key}:${slot}`) || 0) >= limit) throw new ApiError('RATE_LIMITED', '입장 코드를 너무 많이 틀렸어요. 1분 뒤에 다시 해 주세요.')
}

// ── 캐시 도우미 ───────────────────────────────────────────────
/** 방 상태 버전(CacheService). 제출·입장·동의·삭제 때 올린다. 캐시가 날아가면 새 값으로 시작 → 통계는 지문으로 재확인 */
function getVer(env: Env, roomId: string): string {
  let v = env.cache.get(`ver:${roomId}`)
  if (!v) { v = String(env.now()); env.cache.put(`ver:${roomId}`, v, 21_600) }
  return v
}
function bumpVer(env: Env, roomId: string) { env.cache.put(`ver:${roomId}`, String(Number(getVer(env, roomId)) + 1), 21_600) }

// ── 인증 ──────────────────────────────────────────────────────
function loadRoom(env: Env, c: string): RoomRow {
  const ck = `room:${c}`
  const hit = env.cache.get(ck)
  const room: RoomRow | null = hit ? JSON.parse(hit) : env.store.getRoomByCode(c)
  if (!room) throw new ApiError('NOT_FOUND', '방을 찾을 수 없어요. 코드를 다시 확인해 주세요.')
  if (!hit) env.cache.put(ck, JSON.stringify(room), 600)
  if (room.expiresAt <= new Date(env.now()).toISOString()) throw new ApiError('GONE', '보관 기간이 끝나 삭제된 방이에요.')
  return room
}
function authMember(env: Env, req: Record<string, unknown>): { room: RoomRow; me: MemberRow } {
  const room = loadRoom(env, code(req.code))
  const mid = id(req.mid)
  const tok = token(req.tok)
  const me = env.store.getMember(mid)
  if (!me || me.roomId !== room.id || me.tokenHash !== env.sha256(tok)) throw new ApiError('FORBIDDEN', '이 방의 참가 정보가 맞지 않아요.')
  rate(env, `m:${me.id}`, LIMITS.memberActionsPerMinute)
  return { room, me }
}
function authHost(env: Env, req: Record<string, unknown>): RoomRow {
  const room = loadRoom(env, code(req.code))
  const htok = token(req.htok)
  if (room.hostTokenHash !== env.sha256(htok)) throw new ApiError('FORBIDDEN', '방장만 할 수 있어요.')
  return room
}

// ── 방 상태 읽기 (버전별 캐시) ─────────────────────────────────
interface RoomView { members: MemberRow[]; submitted: string[] }
function roomView(env: Env, room: RoomRow, ver: string): RoomView {
  const ck = `view:${room.id}:${ver}`
  const hit = env.cache.get(ck)
  if (hit) return JSON.parse(hit)
  const members = env.store.listMembers(room.id)
  const resp = new Set(env.store.listResponses(room.id).map((r) => r.memberId))
  const v: RoomView = { members, submitted: members.filter((m) => resp.has(m.id)).map((m) => m.id) }
  const j = JSON.stringify(v)
  if (j.length < 95_000) env.cache.put(ck, j, 21_600)
  return v
}

// ── 통계 (캐시 → 시트 캐시(지문 확인) → 계산) ───────────────────
interface StatsPayload { group: PublicGroup | null; ctx: Record<string, Record<string, number>> }
function stats(env: Env, room: RoomRow, ver: string, view: RoomView): StatsPayload {
  const ck = `stats:${room.id}:${ver}`
  const hit = env.cache.get(ck)
  if (hit) return JSON.parse(hit)
  const responses = env.store.listResponses(room.id)
  const sub = new Set(view.submitted)
  // 지문: 누가 어떤 동의로 몇 번째 제출을 했는지
  const fp = env.sha256(view.members.filter((m) => sub.has(m.id)).map((m) => `${m.id}:${m.shareProfile ? 1 : 0}${m.shareDetails ? 1 : 0}:${responses.find((r) => r.memberId === m.id)?.submissionId ?? ''}`).sort().join('|'))
  const row = env.store.getStats(room.id)
  let json: string
  if (row && row.fingerprint === fp) json = row.payloadJson
  else {
    const pack = getPack(room.packId)
    const results = new Map(env.store.listResults(room.id).map((r) => [r.memberId, r]))
    const respBy = new Map(responses.map((r) => [r.memberId, r]))
    const gm: GroupMember[] = view.members.filter((m) => results.has(m.id) && respBy.has(m.id)).map((m) => ({
      id: m.id, nickname: m.nickname, avatar: m.avatar, shareProfile: m.shareProfile, shareDetails: m.shareDetails,
      answers: JSON.parse(respBy.get(m.id)!.answersJson) as Answers,
      result: JSON.parse(results.get(m.id)!.resultJson) as PersonalResult,
    }))
    const payload: StatsPayload = { group: null, ctx: {} }
    if (gm.length) {
      payload.group = toPublicGroup(pack.survey, gm, computeGroup(pack.survey, gm, pack.rules.axes.map((a) => a.id)))
      payload.ctx = roomContextAll(pack.survey, gm)
    }
    json = JSON.stringify(payload)
    try { env.withLock(() => env.store.putStats({ roomId: room.id, fingerprint: fp, payloadJson: json, updatedAt: new Date(env.now()).toISOString() })) } catch { /* 시트 캐시 저장 실패는 무시 */ }
  }
  if (json.length < 95_000) env.cache.put(ck, json, 21_600)
  return JSON.parse(json)
}

// ── 액션 ──────────────────────────────────────────────────────
type Handler = (env: Env, req: Record<string, unknown>) => unknown

/** 재시도해도 한 번만 실행되도록: rid(요청 ID)별 응답을 10분 보관 */
function once(env: Env, req: Record<string, unknown>, fn: () => unknown): unknown {
  const rid = typeof req.rid === 'string' && ID_RE.test(req.rid) ? req.rid : null
  if (rid) { const hit = env.cache.get(`rid:${rid}`); if (hit) return JSON.parse(hit) }
  const out = fn()
  if (rid) env.cache.put(`rid:${rid}`, JSON.stringify(out), 600)
  return out
}

const actions: Record<string, Handler> = {
  ping: (env) => ({ version: API_VERSION, time: new Date(env.now()).toISOString() }),

  createRoom: (env, req) => once(env, req, () => {
    rate(env, 'create', LIMITS.createPerMinute)
    const r = (req.room ?? {}) as Record<string, unknown>
    const h = (req.host ?? {}) as Record<string, unknown>
    if (!bool(req.consent)) throw bad('데이터 안내에 동의해 주세요.')
    const revealMode = REVEAL.includes(r.revealMode as RevealMode) ? (r.revealMode as RevealMode) : 'host'
    const retentionDays = RETENTION.includes(Number(r.retentionDays)) ? Number(r.retentionDays) : 30
    let deadline: string | null = null
    if (typeof r.deadline === 'string' && r.deadline) {
      const t = Date.parse(r.deadline)
      if (!Number.isFinite(t)) throw bad('마감 시간이 올바르지 않아요.')
      deadline = new Date(t).toISOString()
    }
    if (revealMode === 'deadline' && !deadline) throw bad('마감 공개를 고르면 마감 시간을 정해 주세요.')
    const name = str(r.name, 30, '방 이름')
    const nickname = str(h.nickname, 12, '별명')
    const pack = getPack()
    const now = env.now()
    const hostToken = env.randomToken()
    const memberToken = env.randomToken()
    // 잠금 밖에서 읽기: 코드 중복 확인 (31^6 ≈ 8.9억 조합이라 충돌은 거의 없음)
    let c = env.randomCode()
    for (let i = 0; env.store.getRoomByCode(c) && i < 10; i++) c = env.randomCode()
    const room: RoomRow = {
      id: env.randomToken().slice(0, 22), code: c,
      name, color: typeof r.color === 'string' && COLOR_RE.test(r.color) ? r.color : '#ff4a1c',
      emblem: emoji(r.emblem, '🎄'), deadline, revealMode, revealed: false, retentionDays,
      packId: pack.survey.id, packVersion: pack.survey.version,
      createdAt: new Date(now).toISOString(), expiresAt: new Date(now + retentionDays * 86_400_000).toISOString(),
      hostTokenHash: env.sha256(hostToken),
    }
    const me: MemberRow = {
      id: env.randomToken().slice(0, 22), roomId: room.id, nickname, avatar: emoji(h.avatar, '🦊'),
      isHost: true, shareProfile: true, shareDetails: false, tokenHash: env.sha256(memberToken),
      createdAt: room.createdAt, updatedAt: room.createdAt,
    }
    // 잠금 안에서는 추가만 (읽기 없음)
    env.withLock(() => { env.store.insertRoom(room); env.store.insertMember(me) })
    return { room: pubRoom(room), member: pubMember(me, false), token: memberToken, hostToken }
  }),

  findRoom: (env, req) => {
    rateCheck(env, 'findfail', LIMITS.findFailPerMinute)
    rate(env, 'find', LIMITS.findPerMinute)
    const c = code(req.code)
    const room = env.store.getRoomByCode(c)
    if (!room || room.expiresAt <= new Date(env.now()).toISOString()) { rate(env, 'findfail', LIMITS.findFailPerMinute + 1); return null }
    return { id: room.id, code: room.code, name: room.name, color: room.color, emblem: room.emblem, deadline: room.deadline }
  },

  joinRoom: (env, req) => once(env, req, () => {
    const room = loadRoom(env, code(req.code))
    rate(env, `join:${room.id}`, LIMITS.joinPerRoomPerMinute)
    if (!bool(req.consent)) throw bad('데이터 안내에 동의해 주세요.')
    const nickname = str(req.nickname, 12, '별명')
    const avatar = emoji(req.avatar, '🐻')
    // 정원 확인은 잠금 밖에서 (동시에 몰리면 몇 명 넘을 수 있는 '느슨한' 정원)
    if (env.store.listMembers(room.id).filter((m) => !m.isHost).length >= LIMITS.maxMembersPerRoom) throw new ApiError('LIMIT', `이 방은 정원(${LIMITS.maxMembersPerRoom}명)이 찼어요.`)
    const tok = env.randomToken()
    const now = new Date(env.now()).toISOString()
    const me: MemberRow = {
      id: env.randomToken().slice(0, 22), roomId: room.id, nickname, avatar, isHost: false,
      shareProfile: req.shareProfile === undefined ? true : bool(req.shareProfile), shareDetails: bool(req.shareDetails),
      tokenHash: env.sha256(tok), createdAt: now, updatedAt: now,
    }
    env.withLock(() => { env.store.insertMember(me); bumpVer(env, room.id) })
    return { member: pubMember(me, false), token: tok }
  }),

  room: (env, req): SnapshotData => {
    const { room, me } = authMember(env, req)
    const now = env.now()
    const ver = getVer(env, room.id)
    const view = roomView(env, room, ver)
    const sub = new Set(view.submitted)
    // 방금 입장해 캐시에 아직 없으면 목록에 나를 넣는다
    const members = view.members.some((m) => m.id === me.id) ? view.members : [...view.members, me]
    const open = isRevealed(room, now) || me.isHost
    const s = open && sub.size ? stats(env, room, ver, view) : null
    return {
      room: pubRoom(room), members: members.map((m) => pubMember(m, sub.has(m.id))), me: pubMember(me, sub.has(me.id)),
      group: s?.group ?? null, myRoomCtx: s?.ctx[me.id] ?? null,
      lockedReason: open ? null : lockedReasonFor(room, me.isHost, now),
    }
  },

  myAnswers: (env, req) => {
    const { me } = authMember(env, req)
    const r = env.store.getResponse(me.id)
    return r ? { answers: JSON.parse(r.answersJson), revision: r.revision } : null
  },

  submit: (env, req) => {
    const { room, me } = authMember(env, req)
    if (typeof req.answers !== 'object' || req.answers === null) throw bad('응답이 비어 있어요.')
    const sid = typeof req.submissionId === 'string' && ID_RE.test(req.submissionId) ? req.submissionId : null
    if (!sid) throw bad('잘못된 제출이에요.')
    // 중복 확인은 잠금 밖에서: 같은 제출 ID(더블클릭·재전송)면 저장된 결과를 그대로
    const prev = env.store.getResponse(me.id)
    if (prev && prev.submissionId === sid) {
      const saved = env.store.getResult(me.id)
      if (saved) return { result: JSON.parse(saved.resultJson), revision: prev.revision, duplicate: true }
    }
    const revision = (prev?.revision ?? 0) + 1
    if (revision > LIMITS.maxRevisions) throw new ApiError('LIMIT', `수정은 ${LIMITS.maxRevisions - 1}번까지만 할 수 있어요.`)
    const pack = getPack(room.packId)
    // 서버 재검증: 정제 → 재계산 (브라우저가 보낸 결과는 믿지 않는다)
    const clean = sanitizeAnswers(pack.survey, req.answers)
    const result = scorePersonal(pack.survey, clean, pack.rules)
    const now = new Date(env.now()).toISOString()
    // 잠금 안에서는 두 줄 추가만 → 잠금 시간이 짧아 동시 제출에 강함
    env.withLock(() => {
      env.store.putResponse({ memberId: me.id, roomId: room.id, answersJson: JSON.stringify(clean), submissionId: sid, revision, submittedAt: now })
      env.store.putResult({
        memberId: me.id, roomId: room.id, code: result.code,
        axisScores: Object.fromEntries(result.axes.map((a) => [a.id, a.score])),
        domainsJson: JSON.stringify(result.metrics.domains), resultJson: JSON.stringify(result), updatedAt: now,
      })
      bumpVer(env, room.id)
    })
    return { result, revision, duplicate: false }
  },

  myResult: (env, req) => {
    const { me } = authMember(env, req)
    const r = env.store.getResult(me.id)
    return r ? JSON.parse(r.resultJson) : null
  },

  publicResult: (env, req) => {
    const { room, me } = authMember(env, req)
    const target = env.store.getMember(id(req.target))
    if (!target || target.roomId !== room.id) return null
    const mine = target.id === me.id
    if (!mine && (!target.shareProfile || !isRevealed(room, env.now()))) return null
    const r = env.store.getResult(target.id)
    if (!r) return null
    const res = JSON.parse(r.resultJson) as PersonalResult
    const resp = mine || target.shareDetails ? env.store.getResponse(target.id) : null
    return { member: pubMember(target, true), result: { memberId: target.id, code: res.code, axes: res.axes }, answers: resp ? JSON.parse(resp.answersJson) : null }
  },

  consent: (env, req) => {
    const { room, me } = authMember(env, req)
    env.withLock(() => {
      env.store.updateMember(me.id, { shareProfile: bool(req.shareProfile), shareDetails: bool(req.shareDetails), updatedAt: new Date(env.now()).toISOString() })
      bumpVer(env, room.id)
    })
    return true
  },

  reveal: (env, req) => {
    const room = authHost(env, req)
    env.withLock(() => env.store.updateRoom(room.id, { revealed: bool(req.revealed) }))
    env.cache.remove(`room:${room.code}`)
    return true
  },

  removeMember: (env, req) => {
    const room = authHost(env, req)
    const target = env.store.getMember(id(req.target))
    if (!target || target.roomId !== room.id) return true
    if (target.isHost) throw bad('방장은 내보낼 수 없어요. 방을 삭제해 주세요.')
    env.withLock(() => { env.store.deleteMember(target.id); bumpVer(env, room.id) })
    return true
  },

  leave: (env, req) => {
    const { room, me } = authMember(env, req)
    if (me.isHost) throw bad('방장은 방 삭제로 데이터를 지울 수 있어요.')
    env.withLock(() => { env.store.deleteMember(me.id); bumpVer(env, room.id) })
    return true
  },

  deleteRoom: (env, req) => {
    const room = authHost(env, req)
    env.withLock(() => env.store.deleteRoom(room.id))
    env.cache.remove(`room:${room.code}`)
    env.cache.remove(`ver:${room.id}`)
    return true
  },
}

/** 요청 1건 처리. 예외는 모두 {ok:false} 로 바꾼다 (개인정보는 로그에 남기지 않음) */
export function handle(env: Env, raw: string, log?: (action: string, code: string) => void): ApiResponse {
  let action = '?'
  try {
    if (typeof raw !== 'string' || raw.length > LIMITS.maxBodyChars) throw bad('요청이 너무 커요.')
    let req: Record<string, unknown>
    try { req = JSON.parse(raw) } catch { throw bad('요청 형식이 올바르지 않아요.') }
    if (!req || typeof req !== 'object' || Array.isArray(req)) throw bad('요청 형식이 올바르지 않아요.')
    action = typeof req.action === 'string' ? req.action : '?'
    const fn = Object.prototype.hasOwnProperty.call(actions, action) ? actions[action] : null
    if (!fn) throw bad('알 수 없는 요청이에요.')
    return { ok: true, data: fn(env, req) ?? null }
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('SERVER', '서버에서 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.')
    log?.(action, err.code)
    return { ok: false, error: { code: err.code, message: err.message } }
  }
}

/** 보관 기간이 지난 방 삭제 (매일 1회 트리거) */
export function purgeExpired(env: Env): number {
  const ids = env.store.listExpiredRoomIds(new Date(env.now()).toISOString())
  if (ids.length) env.withLock(() => { for (const rid of ids) env.store.deleteRoom(rid) })
  return ids.length
}
