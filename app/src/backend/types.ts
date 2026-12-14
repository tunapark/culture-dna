import type { Answers, PersonalResult } from '../engine/types.ts'
import type { PublicMember, PublicRoom, SnapshotData } from '../server/api.ts'

export type { RevealMode } from '../server/store.ts'
export type Room = PublicRoom
export type Member = PublicMember
export type RoomSnapshot = SnapshotData
export type RoomPreview = Pick<Room, 'id' | 'code' | 'name' | 'color' | 'emblem' | 'deadline'>

/** 다른 사람이 볼 수 있는 결과 (동의 범위로 잘린 것) */
export interface VisibleResult {
  memberId: string
  code: string
  axes: PersonalResult['axes']
}

export interface CreateRoomInput {
  name: string
  color: string
  emblem: string
  hostNickname: string
  hostAvatar: string
  deadline: string | null
  revealMode: Room['revealMode']
  retentionDays: number
}

/** 화면이 쓰는 백엔드. 모든 방 작업은 입장 코드 + 이 브라우저에 저장된 토큰으로 한다 */
export interface Backend {
  mode: 'local' | 'remote'
  createRoom(input: CreateRoomInput): Promise<{ room: Room; member: Member }>
  findRoom(code: string): Promise<RoomPreview | null>
  joinRoom(code: string, nickname: string, avatar: string): Promise<Member>
  snapshot(code: string): Promise<RoomSnapshot>
  /** 서버에 저장된 내 마지막 제출 (수정용) */
  myAnswers(code: string): Promise<Answers | null>
  submit(code: string, answers: Answers, submissionId: string): Promise<{ result: PersonalResult; revision: number }>
  myResult(code: string): Promise<PersonalResult | null>
  publicResult(code: string, memberId: string): Promise<{ member: Member; result: VisibleResult; answers: Answers | null } | null>
  updateConsent(code: string, c: { shareProfile: boolean; shareDetails: boolean }): Promise<void>
  hostReveal(code: string, revealed: boolean): Promise<void>
  removeMember(code: string, memberId: string): Promise<void>
  leave(code: string): Promise<void>
  deleteRoom(code: string): Promise<void>
}
