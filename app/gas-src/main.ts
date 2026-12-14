// Google Apps Script 진입점. `npm run build:gas` 가 이 파일과 src/server·src/engine·팩 JSON 을 묶어
// ../gas/Code.gs 한 파일로 만든다. 스프레드시트에 붙은(컨테이너 바인딩) 스크립트로 쓰고,
// @OnlyCurrentDoc 로 "이 스프레드시트 하나"만 접근하도록 권한을 좁힌다.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ApiError, handle, purgeExpired, type Cache, type Env } from '../src/server/api.ts'
import type { MemberRow, ResponseRow, ResultRow, RoomRow, StatsRow, Store } from '../src/server/store.ts'
import { getPack } from '../src/packs/index.ts'

declare const SpreadsheetApp: any, LockService: any, CacheService: any, ContentService: any, Utilities: any, ScriptApp: any

// ── 시트 정의 ─────────────────────────────────────────────────
type Col = { key: string; t: 's' | 'n' | 'b' | 'sn' }
const AXES = getPack().rules.axes.map((a) => a.id)
const SHEETS: Record<string, Col[]> = {
  ROOMS: [
    { key: 'id', t: 's' }, { key: 'code', t: 's' }, { key: 'name', t: 's' }, { key: 'color', t: 's' }, { key: 'emblem', t: 's' },
    { key: 'deadline', t: 'sn' }, { key: 'revealMode', t: 's' }, { key: 'revealed', t: 'b' }, { key: 'retentionDays', t: 'n' },
    { key: 'packId', t: 's' }, { key: 'packVersion', t: 'n' }, { key: 'createdAt', t: 's' }, { key: 'expiresAt', t: 's' },
    { key: 'hostTokenHash', t: 's' },
  ],
  MEMBERS: [
    { key: 'id', t: 's' }, { key: 'roomId', t: 's' }, { key: 'nickname', t: 's' }, { key: 'avatar', t: 's' }, { key: 'isHost', t: 'b' },
    { key: 'shareProfile', t: 'b' }, { key: 'shareDetails', t: 'b' }, { key: 'tokenHash', t: 's' },
    { key: 'createdAt', t: 's' }, { key: 'updatedAt', t: 's' },
  ],
  RESPONSES: [
    { key: 'memberId', t: 's' }, { key: 'roomId', t: 's' }, { key: 'submissionId', t: 's' }, { key: 'revision', t: 'n' },
    { key: 'submittedAt', t: 's' }, { key: 'answersJson', t: 's' },
  ],
  RESULTS: [
    { key: 'memberId', t: 's' }, { key: 'roomId', t: 's' }, { key: 'code', t: 's' },
    ...AXES.map((a) => ({ key: 'axis_' + a, t: 'n' as const })),
    { key: 'domainsJson', t: 's' }, { key: 'resultJson', t: 's' }, { key: 'updatedAt', t: 's' },
  ],
  ROOM_STATS: [
    { key: 'roomId', t: 's' }, { key: 'fingerprint', t: 's' }, { key: 'updatedAt', t: 's' }, { key: 'parts', t: 'n' },
    ...Array.from({ length: 12 }, (_, i) => ({ key: 'chunk' + (i + 1), t: 's' as const })),
  ],
}
const CHUNK = 45_000 // 셀 하나에 넣는 최대 글자 수 (셀 한도 5만 자보다 작게)

/** 수식 삽입 방지: = + - @ 탭 CR 로 시작하는 문자열 앞에 ' 를 붙여 글자로만 저장 */
export function safeCell(v: string): string {
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v
}
function enc(c: Col, v: any): string | number {
  if (c.t === 'b') return v ? '1' : '0'
  if (c.t === 'n') return Number(v) || 0
  if (v === null || v === undefined) return ''
  return safeCell(String(v))
}
function dec(c: Col, v: any): any {
  if (c.t === 'b') return String(v) === '1' || v === true
  if (c.t === 'n') return Number(v) || 0
  if (c.t === 'sn') return v === '' || v === null ? null : String(v)
  return v === null || v === undefined ? '' : String(v)
}

class Table {
  name: string; cols: Col[]; sheet: any
  private rows: any[][] | null = null
  constructor(ss: any, name: string) { this.name = name; this.cols = SHEETS[name]; this.sheet = ss.getSheetByName(name); if (!this.sheet) throw new ApiError('SERVER', '시트가 준비되지 않았어요. setup 을 먼저 실행해 주세요.') }
  /** 일괄 읽기: 요청당 시트 하나를 한 번만 읽는다 */
  all(): any[][] {
    if (!this.rows) {
      const n = this.sheet.getLastRow() - 1
      this.rows = n > 0 ? this.sheet.getRange(2, 1, n, this.cols.length).getValues() : []
    }
    return this.rows!
  }
  invalidate() { this.rows = null }
  obj(r: any[]): any { const o: any = {}; this.cols.forEach((c, i) => (o[c.key] = dec(c, r[i]))); return o }
  row(o: any): any[] { return this.cols.map((c) => enc(c, o[c.key])) }
  find(key: string, val: string): { i: number; o: any } | null {
    const k = this.cols.findIndex((c) => c.key === key)
    const rows = this.all()
    for (let i = 0; i < rows.length; i++) if (String(rows[i][k]) === val) return { i, o: this.obj(rows[i]) }
    return null
  }
  /** 추가 저장 표(응답·결과)용: 가장 마지막 행 */
  findLast(key: string, val: string): any | null {
    const k = this.cols.findIndex((c) => c.key === key)
    const rows = this.all()
    for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][k]) === val) return this.obj(rows[i])
    return null
  }
  /** roomId 로 거르고 memberId 별 최신 1행만 */
  latest(filterKey: string, val: string, byKey: string): any[] {
    const m = new Map<string, any>()
    for (const o of this.filter(filterKey, val)) m.set(o[byKey], o)
    return [...m.values()]
  }
  filter(key: string, val: string): any[] {
    const k = this.cols.findIndex((c) => c.key === key)
    return this.all().filter((r) => String(r[k]) === val).map((r) => this.obj(r))
  }
  /** 추가: appendRow 한 번 (시트를 먼저 읽지 않음 → 잠금 시간 최소) */
  insert(o: any) {
    const r = this.row(o)
    this.sheet.appendRow(r)
    if (this.rows) this.rows.push(r)
  }
  update(i: number, o: any) {
    const r = this.row(o)
    this.sheet.getRange(i + 2, 1, 1, r.length).setValues([r])
    this.all()[i] = r
  }
  /** 일괄 삭제: 남길 행만 한 번에 다시 쓴다 */
  removeWhere(key: string, vals: Set<string>) {
    const k = this.cols.findIndex((c) => c.key === key)
    const rows = this.all()
    const keep = rows.filter((r) => !vals.has(String(r[k])))
    if (keep.length === rows.length) return
    if (rows.length) this.sheet.getRange(2, 1, rows.length, this.cols.length).clearContent()
    if (keep.length) this.sheet.getRange(2, 1, keep.length, this.cols.length).setValues(keep)
    this.rows = keep
  }
}

class SheetStore implements Store {
  t: Record<string, Table>
  locked = false
  constructor(ss: any) { this.t = Object.fromEntries(Object.keys(SHEETS).map((n) => [n, new Table(ss, n)])) }
  invalidate() { Object.values(this.t).forEach((x) => x.invalidate()) }
  private w() { if (!this.locked) throw new ApiError('SERVER', '잠금 없이 쓰기 시도') }
  getRoomByCode(code: string) { return (this.t.ROOMS.find('code', code)?.o as RoomRow) ?? null }
  getRoom(id: string) { return (this.t.ROOMS.find('id', id)?.o as RoomRow) ?? null }
  insertRoom(r: RoomRow) { this.w(); this.t.ROOMS.insert(r) }
  updateRoom(id: string, p: Partial<RoomRow>) { this.w(); const f = this.t.ROOMS.find('id', id); if (f) this.t.ROOMS.update(f.i, { ...f.o, ...p }) }
  listMembers(roomId: string) { return this.t.MEMBERS.filter('roomId', roomId) as MemberRow[] }
  getMember(id: string) { return (this.t.MEMBERS.find('id', id)?.o as MemberRow) ?? null }
  insertMember(m: MemberRow) { this.w(); this.t.MEMBERS.insert(m) }
  updateMember(id: string, p: Partial<MemberRow>) { this.w(); const f = this.t.MEMBERS.find('id', id); if (f) this.t.MEMBERS.update(f.i, { ...f.o, ...p }) }
  getResponse(memberId: string) { return (this.t.RESPONSES.findLast('memberId', memberId) as ResponseRow) ?? null }
  listResponses(roomId: string) { return this.t.RESPONSES.latest('roomId', roomId, 'memberId') as ResponseRow[] }
  putResponse(r: ResponseRow) { this.w(); this.t.RESPONSES.insert(r) }
  private toResult(o: any): ResultRow { return { ...o, axisScores: Object.fromEntries(AXES.map((a) => [a, o['axis_' + a]])) } }
  getResult(memberId: string) { const o = this.t.RESULTS.findLast('memberId', memberId); return o ? this.toResult(o) : null }
  listResults(roomId: string) { return this.t.RESULTS.latest('roomId', roomId, 'memberId').map((o) => this.toResult(o)) }
  putResult(r: ResultRow) {
    this.w()
    const o: any = { ...r }; AXES.forEach((a) => (o['axis_' + a] = r.axisScores[a]))
    this.t.RESULTS.insert(o)
  }
  getStats(roomId: string): StatsRow | null {
    const f = this.t.ROOM_STATS.find('roomId', roomId)
    if (!f) return null
    let json = ''; for (let i = 1; i <= f.o.parts; i++) json += f.o['chunk' + i]
    return { roomId, fingerprint: f.o.fingerprint, updatedAt: f.o.updatedAt, payloadJson: json }
  }
  putStats(s: StatsRow) {
    this.w()
    const parts = Math.ceil(s.payloadJson.length / CHUNK)
    if (parts > 12) return // 너무 크면 시트 캐시는 건너뜀 (매번 계산)
    const o: any = { roomId: s.roomId, fingerprint: s.fingerprint, updatedAt: s.updatedAt, parts }
    for (let i = 0; i < 12; i++) o['chunk' + (i + 1)] = s.payloadJson.slice(i * CHUNK, (i + 1) * CHUNK)
    const f = this.t.ROOM_STATS.find('roomId', s.roomId); if (f) this.t.ROOM_STATS.update(f.i, o); else this.t.ROOM_STATS.insert(o)
  }
  deleteMember(id: string) {
    this.w(); const s = new Set([id])
    this.t.MEMBERS.removeWhere('id', s); this.t.RESPONSES.removeWhere('memberId', s); this.t.RESULTS.removeWhere('memberId', s)
  }
  deleteRoom(id: string) {
    this.w(); const s = new Set([id])
    this.t.ROOMS.removeWhere('id', s)
    for (const n of ['MEMBERS', 'RESPONSES', 'RESULTS', 'ROOM_STATS']) this.t[n].removeWhere('roomId', s)
  }
  listExpiredRoomIds(nowIso: string) { return (this.t.ROOMS.all().map((r) => this.t.ROOMS.obj(r)) as RoomRow[]).filter((r) => r.expiresAt <= nowIso).map((r) => r.id) }
}

// ── 환경 ──────────────────────────────────────────────────────
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const hex = (bytes: number[]) => bytes.map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('')
function makeEnv(): Env {
  const store = new SheetStore(SpreadsheetApp.getActiveSpreadsheet())
  const sc = CacheService.getScriptCache()
  const cache: Cache = {
    get: (k) => { try { return sc.get(k) } catch { return null } },
    put: (k, v, ttl) => { try { sc.put(k, v, Math.min(21_600, Math.max(1, ttl))) } catch { /* 캐시 실패는 무시 */ } },
    remove: (k) => { try { sc.remove(k) } catch { /* */ } },
  }
  return {
    store, cache,
    now: () => Date.now(),
    randomToken: () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''),
    randomCode: () => { const h = Utilities.getUuid().replace(/-/g, ''); let s = ''; for (let i = 0; i < 6; i++) s += ALPHA[parseInt(h.slice(i * 4, i * 4 + 4), 16) % ALPHA.length]; return s },
    sha256: (s) => hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)),
    withLock: <T,>(fn: () => T): T => {
      if (store.locked) return fn()
      const lock = LockService.getScriptLock()
      if (!lock.tryLock(20_000)) throw new ApiError('BUSY', '지금 참가자가 몰려 있어요. 잠시 뒤 자동으로 다시 시도할게요.')
      store.locked = true
      store.invalidate() // 잠금 전에 읽은 내용은 버리고 최신 상태로 다시 읽는다
      try { const out = fn(); SpreadsheetApp.flush(); return out } finally { store.locked = false; lock.releaseLock() }
    },
  }
}

const out = (o: unknown) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)
const log = (action: string, code: string) => console.warn(`[cdna] ${action} ${code}`) // 개인정보 없이 오류 종류만

export function doGet() {
  return out({ ok: true, data: { service: 'culture-dna', hint: 'POST 로 요청하세요.' } })
}

export function doPost(e: any) {
  const raw = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : ''
  let env: Env
  try { env = makeEnv() } catch (err) { log('init', 'SERVER'); return out({ ok: false, error: { code: 'SERVER', message: (err as Error).message } }) }
  return out(handle(env, raw, log))
}

/** 처음 한 번 실행: 시트 5개 만들기 + 매일 자동 삭제 트리거 */
export function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  for (const [name, cols] of Object.entries(SHEETS)) {
    let sh = ss.getSheetByName(name)
    if (!sh) sh = ss.insertSheet(name)
    if (sh.getMaxRows() < 6000) sh.insertRowsAfter(sh.getMaxRows(), 6000 - sh.getMaxRows()) // 미리 늘려 두고 전부 '글자' 형식으로
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map((c) => c.key)]).setFontWeight('bold')
    sh.setFrozenRows(1)
    sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@') // 모든 칸을 '글자'로: 수식·날짜 자동 변환 방지
  }
  const def = ss.getSheetByName('시트1') || ss.getSheetByName('Sheet1')
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def)
  if (!ScriptApp.getProjectTriggers().some((t: any) => t.getHandlerFunction() === 'purgeExpiredDaily')) {
    ScriptApp.newTrigger('purgeExpiredDaily').timeBased().everyDays(1).atHour(4).create()
  }
  return '준비 완료'
}

/** 매일 새벽: 보관 기간이 지난 방 삭제 */
export function purgeExpiredDaily() {
  return purgeExpired(makeEnv())
}

/** 관리자용: 특정 방을 즉시 삭제 (편집기에서 코드 넣고 실행) */
export function adminDeleteRoom(code: string) {
  const env = makeEnv()
  const room = env.store.getRoomByCode(String(code).toUpperCase())
  if (!room) return '없는 방'
  env.withLock(() => env.store.deleteRoom(room.id))
  return '삭제됨'
}
