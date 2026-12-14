// 화면 ↔ 서버 연결. transport 만 바꾸면 로컬 데모(브라우저 안 서버) / Apps Script(원격) 둘 다 같은 코드로 동작
import type { ApiResponse } from '../server/api.ts'
import { clearSession, getSession, setSession } from '../lib/session.ts'
import type { Backend } from './types.ts'

export type Transport = (body: Record<string, unknown>) => Promise<ApiResponse>

export class ApiFail extends Error {
  code: string
  constructor(code: string, message: string) { super(message); this.code = code }
}

const rid = () => crypto.randomUUID().replace(/-/g, '')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function createBackend(mode: Backend['mode'], transport: Transport): Backend {
  /** BUSY(잠금 대기 초과)·네트워크 오류는 같은 요청 ID로 재시도(쓰기 최대 7번) → 서버가 중복 실행하지 않음 */
  async function call<T>(action: string, body: Record<string, unknown> = {}, retry = false): Promise<T> {
    const req = { action, ...body, ...(retry ? { rid: rid() } : {}) }
    let last: unknown
    // 1·2·4·8·8·8초 + 무작위(동시에 몰린 요청이 다시 한꺼번에 몰리지 않게) → 최대 약 40초 기다림
    for (let i = 0; i < (retry ? 7 : 2); i++) {
      if (i) await sleep(Math.min(8000, 1000 * 2 ** (i - 1)) + Math.random() * 1000)
      try {
        const res = await transport(req)
        if (res.ok) return res.data as T
        if (res.error.code === 'FORBIDDEN' && body.code && body.tok) { /* 토큰이 무효해진 경우(삭제 등) */ }
        if (res.error.code !== 'BUSY') throw new ApiFail(res.error.code, res.error.message)
        last = new ApiFail(res.error.code, res.error.message)
      } catch (e) {
        if (e instanceof ApiFail && e.code !== 'BUSY' && e.code !== 'NETWORK') throw e
        last = e
      }
    }
    throw last instanceof Error ? last : new ApiFail('NETWORK', '서버에 연결하지 못했어요.')
  }
  const auth = (code: string) => {
    const s = getSession(code)
    if (!s) throw new ApiFail('FORBIDDEN', '이 브라우저에는 이 방의 참가 정보가 없어요. 초대 링크로 입장하거나 개인 링크로 열어 주세요.')
    return { code: code.toUpperCase(), mid: s.memberId, tok: s.token }
  }
  const host = (code: string) => {
    const s = getSession(code)
    if (!s?.hostToken) throw new ApiFail('FORBIDDEN', '방장만 할 수 있어요.')
    return { code: code.toUpperCase(), htok: s.hostToken }
  }

  return {
    mode,
    async createRoom(input) {
      const d = await call<{ room: any; member: any; token: string; hostToken: string }>('createRoom', {
        consent: true,
        room: { name: input.name, color: input.color, emblem: input.emblem, deadline: input.deadline, revealMode: input.revealMode, retentionDays: input.retentionDays },
        host: { nickname: input.hostNickname, avatar: input.hostAvatar },
      }, true)
      setSession(d.room.code, { memberId: d.member.id, token: d.token, hostToken: d.hostToken })
      return { room: d.room, member: d.member }
    },
    findRoom: (code) => call('findRoom', { code: code.trim().toUpperCase() }),
    async joinRoom(code, nickname, avatar) {
      const d = await call<{ member: any; token: string }>('joinRoom', { code: code.toUpperCase(), nickname, avatar, consent: true }, true)
      setSession(code, { memberId: d.member.id, token: d.token })
      return d.member
    },
    async snapshot(code) {
      try { return await call('room', auth(code)) } catch (e) {
        if (e instanceof ApiFail && (e.code === 'FORBIDDEN' || e.code === 'GONE')) { /* 삭제된 경우 세션 정리 */ if (e.code === 'GONE') clearSession(code) }
        throw e
      }
    },
    async myAnswers(code) { const d = await call<{ answers: any } | null>('myAnswers', auth(code)); return d?.answers ?? null },
    submit: (code, answers, submissionId) => call('submit', { ...auth(code), answers, submissionId }, true),
    myResult: (code) => call('myResult', auth(code)),
    publicResult: (code, target) => call('publicResult', { ...auth(code), target }),
    async updateConsent(code, c) { await call('consent', { ...auth(code), ...c }, true) },
    async hostReveal(code, revealed) { await call('reveal', { ...host(code), revealed }, true) },
    async removeMember(code, target) { await call('removeMember', { ...host(code), target }, true) },
    async leave(code) { await call('leave', auth(code), true); clearSession(code) },
    async deleteRoom(code) { await call('deleteRoom', host(code), true); clearSession(code) },
  }
}
