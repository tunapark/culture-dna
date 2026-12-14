// 로컬 데모 모드: Apps Script 주소가 없을 때. 서버 코드(src/server/api.ts)를 브라우저 안에서 그대로 돌리고
// 데이터는 이 브라우저 localStorage 에만 둔다. 여러 기기 모임에는 Apps Script 모드를 쓴다.
import { handle, type Env } from '../server/api.ts'
import { MemoryStore, emptyData, type MemoryData } from '../server/store.ts'
import { sha256Hex } from '../server/sha256.ts'
import { createBackend, type Transport } from './client.ts'
import { getSession, setSession } from '../lib/session.ts'
import type { Answers } from '../engine/types.ts'

const KEY = 'cdna.localdb.v2'
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function loadData(): MemoryData { try { return { ...emptyData(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return emptyData() } }

const memCache = new Map<string, { v: string; exp: number }>()
function env(): Env {
  const store = new MemoryStore(loadData(), () => localStorage.setItem(KEY, JSON.stringify(store.d)))
  return {
    store,
    cache: {
      get: (k) => { const e = memCache.get(k); return e && e.exp > Date.now() ? e.v : null },
      put: (k, v, ttl) => { memCache.set(k, { v, exp: Date.now() + ttl * 1000 }) },
      remove: (k) => { memCache.delete(k) },
    },
    now: () => Date.now(),
    randomToken: () => { const b = new Uint8Array(32); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('') },
    randomCode: () => { const b = new Uint32Array(6); crypto.getRandomValues(b); return Array.from(b, (n) => ALPHA[n % ALPHA.length]).join('') },
    sha256: sha256Hex,
    withLock: (fn) => fn(),
  }
}

/** 실제 네트워크처럼 비동기 + 약간의 지연. 요청/응답은 JSON 문자열로 주고받아 원격과 똑같이 직렬화한다 */
export const localTransport: Transport = async (body) => {
  await new Promise((r) => setTimeout(r, 60))
  return JSON.parse(JSON.stringify(handle(env(), JSON.stringify(body))))
}

export const localBackend = createBackend('local', localTransport)

/** 데모: 가상 참가자를 실제 API 경로(입장 → 제출 → 동의)로 추가. 현재 내 세션은 보존 */
export async function seedLocalMembers(code: string, people: { nickname: string; avatar: string; answers: Answers; shareProfile: boolean; shareDetails: boolean }[]) {
  const mine = getSession(code)
  try {
    for (const p of people) {
      const j = await localTransport({ action: 'joinRoom', code, nickname: p.nickname, avatar: p.avatar, consent: true, shareProfile: p.shareProfile, shareDetails: p.shareDetails })
      if (!j.ok) throw new Error(j.error.message)
      const { member, token } = j.data as { member: { id: string }; token: string }
      const s = await localTransport({ action: 'submit', code, mid: member.id, tok: token, answers: p.answers, submissionId: crypto.randomUUID().replace(/-/g, '') })
      if (!s.ok) throw new Error(s.error.message)
    }
  } finally { if (mine) setSession(code, mine) }
}
