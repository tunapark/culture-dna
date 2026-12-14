// 방별 접속 정보(참가자 토큰·방장 토큰)를 이 브라우저에만 저장한다. 서버에는 해시만 있다.
export interface Session { memberId: string; token: string; hostToken?: string; submitted?: boolean }
const KEY = 'cdna.sess.v1'
const all = (): Record<string, Session> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
export const getSession = (code: string): Session | null => all()[code.toUpperCase()] ?? null
export function setSession(code: string, s: Session) { const a = all(); a[code.toUpperCase()] = s; localStorage.setItem(KEY, JSON.stringify(a)) }
export function clearSession(code: string) { const a = all(); delete a[code.toUpperCase()]; localStorage.setItem(KEY, JSON.stringify(a)) }
/** 개인 링크용 키: 참가자ID.토큰 (방장 토큰은 넣지 않는다) */
export const sessionKey = (s: Session) => `${s.memberId}.${s.token}`
export function parseKey(k: string): Session | null {
  const m = /^([A-Za-z0-9_-]{8,64})\.([A-Za-z0-9_-]{32,128})$/.exec(k)
  return m ? { memberId: m[1], token: m[2] } : null
}

/** 설문 화면에서 서버를 부르지 않도록, 로비에서 받은 방 이름·이모지를 기억 */
export interface RoomInfo { name: string; emblem: string; color: string }
export const getRoomInfo = (code: string): RoomInfo | null => { try { return JSON.parse(localStorage.getItem('cdna.room.' + code.toUpperCase()) || 'null') } catch { return null } }
export const setRoomInfo = (code: string, r: RoomInfo) => localStorage.setItem('cdna.room.' + code.toUpperCase(), JSON.stringify(r))
