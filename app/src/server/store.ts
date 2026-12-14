// 저장소 추상화: 서버 로직(api.ts)은 이 인터페이스만 안다.
// - SheetStore (gas-src/sheetStore.ts): Google Sheets
// - MemoryStore (아래): 로컬 데모·테스트·부하 시뮬레이션
// 사용자가 많아져 시트 한계에 닿으면 같은 인터페이스로 다른 DB 저장소를 하나 더 만들면 된다.

export type RevealMode = 'instant' | 'host' | 'deadline'

export interface RoomRow {
  id: string
  code: string
  name: string
  color: string
  emblem: string
  deadline: string | null
  revealMode: RevealMode
  revealed: boolean
  retentionDays: number
  packId: string
  packVersion: number
  createdAt: string
  expiresAt: string
  hostTokenHash: string
}

export interface MemberRow {
  id: string
  roomId: string
  nickname: string
  avatar: string
  isHost: boolean
  shareProfile: boolean
  shareDetails: boolean
  tokenHash: string
  createdAt: string
  updatedAt: string
}

export interface ResponseRow {
  memberId: string
  roomId: string
  answersJson: string
  submissionId: string
  revision: number
  submittedAt: string
}

export interface ResultRow {
  memberId: string
  roomId: string
  code: string
  /** 축별 점수 (보기 쉽게 열로도 저장) */
  axisScores: Record<string, number>
  /** 분야별 통계 JSON */
  domainsJson: string
  /** PersonalResult 전체 JSON */
  resultJson: string
  updatedAt: string
}

export interface StatsRow {
  roomId: string
  /** 참가자·동의·제출 상태 지문. 같으면 저장된 통계를 그대로 쓴다 */
  fingerprint: string
  payloadJson: string
  updatedAt: string
}

export interface Store {
  getRoomByCode(code: string): RoomRow | null
  getRoom(id: string): RoomRow | null
  insertRoom(r: RoomRow): void
  updateRoom(id: string, patch: Partial<RoomRow>): void
  listMembers(roomId: string): MemberRow[]
  getMember(id: string): MemberRow | null
  insertMember(m: MemberRow): void
  updateMember(id: string, patch: Partial<MemberRow>): void
  /** 응답·결과는 '추가'로 저장(시트에서는 appendRow, 읽기 없이 빠름)하고 읽을 때 참가자별 최신 1건만 쓴다 */
  getResponse(memberId: string): ResponseRow | null
  listResponses(roomId: string): ResponseRow[]
  putResponse(r: ResponseRow): void
  getResult(memberId: string): ResultRow | null
  listResults(roomId: string): ResultRow[]
  putResult(r: ResultRow): void
  getStats(roomId: string): StatsRow | null
  putStats(s: StatsRow): void
  /** 참가자 1명과 그 응답·결과 삭제 */
  deleteMember(id: string): void
  /** 방과 그 안의 모든 데이터 삭제 */
  deleteRoom(id: string): void
  listExpiredRoomIds(nowIso: string): string[]
}

export interface MemoryData {
  rooms: RoomRow[]
  members: MemberRow[]
  responses: ResponseRow[]
  results: ResultRow[]
  stats: StatsRow[]
}

export const emptyData = (): MemoryData => ({ rooms: [], members: [], responses: [], results: [], stats: [] })

/** 메모리 저장소. onChange 로 localStorage 등에 저장할 수 있다. */
export class MemoryStore implements Store {
  d: MemoryData
  onChange?: () => void
  /** 부하 시뮬레이션용: 시트 읽기·쓰기 횟수 */
  reads = 0
  writes = 0
  constructor(d: MemoryData = emptyData(), onChange?: () => void) { this.d = d; this.onChange = onChange }
  private w() { this.writes++; this.onChange?.() }
  private r<T>(v: T): T { this.reads++; return v }
  getRoomByCode(code: string) { return this.r(this.d.rooms.find((x) => x.code === code) ?? null) }
  getRoom(id: string) { return this.r(this.d.rooms.find((x) => x.id === id) ?? null) }
  insertRoom(r: RoomRow) { this.d.rooms.push(r); this.w() }
  updateRoom(id: string, p: Partial<RoomRow>) { const x = this.d.rooms.find((r) => r.id === id); if (x) Object.assign(x, p); this.w() }
  listMembers(roomId: string) { return this.r(this.d.members.filter((m) => m.roomId === roomId)) }
  getMember(id: string) { return this.r(this.d.members.find((m) => m.id === id) ?? null) }
  insertMember(m: MemberRow) { this.d.members.push(m); this.w() }
  updateMember(id: string, p: Partial<MemberRow>) { const x = this.d.members.find((m) => m.id === id); if (x) Object.assign(x, p); this.w() }
  getResponse(memberId: string) { return this.r(this.d.responses.find((x) => x.memberId === memberId) ?? null) }
  listResponses(roomId: string) { return this.r(this.d.responses.filter((x) => x.roomId === roomId)) }
  putResponse(r: ResponseRow) { this.d.responses = this.d.responses.filter((x) => x.memberId !== r.memberId).concat(r); this.w() }
  getResult(memberId: string) { return this.r(this.d.results.find((x) => x.memberId === memberId) ?? null) }
  listResults(roomId: string) { return this.r(this.d.results.filter((x) => x.roomId === roomId)) }
  putResult(r: ResultRow) { this.d.results = this.d.results.filter((x) => x.memberId !== r.memberId).concat(r); this.w() }
  getStats(roomId: string) { return this.r(this.d.stats.find((x) => x.roomId === roomId) ?? null) }
  putStats(s: StatsRow) { this.d.stats = this.d.stats.filter((x) => x.roomId !== s.roomId).concat(s); this.w() }
  deleteMember(id: string) {
    this.d.members = this.d.members.filter((m) => m.id !== id)
    this.d.responses = this.d.responses.filter((x) => x.memberId !== id)
    this.d.results = this.d.results.filter((x) => x.memberId !== id)
    this.w()
  }
  deleteRoom(id: string) {
    this.d.rooms = this.d.rooms.filter((r) => r.id !== id)
    this.d.members = this.d.members.filter((m) => m.roomId !== id)
    this.d.responses = this.d.responses.filter((x) => x.roomId !== id)
    this.d.results = this.d.results.filter((x) => x.roomId !== id)
    this.d.stats = this.d.stats.filter((x) => x.roomId !== id)
    this.w()
  }
  listExpiredRoomIds(nowIso: string) { return this.r(this.d.rooms.filter((r) => r.expiresAt <= nowIso).map((r) => r.id)) }
}
