// 실제 배포된 Apps Script 에 대한 소규모 부하 테스트 (본인 배포에만, 명시적으로 동의했을 때만)
// 사용: node scripts/loadtest-live.mjs --url https://script.google.com/macros/s/.../exec --people 18 --concurrency 6 --yes
// - 테스트 방 1개를 만들고 가상 참가자 입장·제출·결과 조회 후 방을 삭제한다
// - 기본 상한 100명. 500명은 --allow-big 이 있어야 함 (구글 하루 사용량·동시 실행 30개 한도 주의)
import { DEMO } from './demo-answers.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const has = (k) => process.argv.includes('--' + k)
const url = arg('url', process.env.VITE_API_URL)
const people = Number(arg('people', 18))
const conc = Math.min(30, Number(arg('concurrency', 6)))
if (!url || !has('yes')) { console.error('본인 배포 주소(--url)와 --yes 가 필요합니다. 예) --url https://script.google.com/macros/s/XXX/exec --people 18 --yes'); process.exit(1) }
if (people > 100 && !has('allow-big')) { console.error('100명 초과는 --allow-big 을 붙여야 합니다.'); process.exit(1) }

const post = async (body) => {
  const t = performance.now()
  for (let i = 0; i < 7; i++) {
    if (i) await new Promise((r) => setTimeout(r, Math.min(8000, 1000 * 2 ** (i - 1)) + Math.random() * 1000))
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      const j = await res.json().catch(() => null)
      if (j && j.ok) return { ok: true, data: j.data, ms: performance.now() - t, tries: i + 1 }
      if (j && j.error?.code !== 'BUSY') return { ok: false, code: j.error.code, ms: performance.now() - t, tries: i + 1 }
    } catch { /* 네트워크 → 재시도 */ }
  }
  return { ok: false, code: 'GAVE_UP', ms: performance.now() - t, tries: 7 }
}
async function pool(items, fn) {
  const out = []; let i = 0
  await Promise.all(Array.from({ length: conc }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k) } }))
  return out
}
const summary = (label, rs) => {
  const ok = rs.filter((r) => r.ok).map((r) => r.ms).sort((a, b) => a - b)
  const q = (p) => ok.length ? (ok[Math.min(ok.length - 1, Math.floor(p * ok.length))] / 1000).toFixed(1) + 's' : '-'
  const retried = rs.filter((r) => r.tries > 1).length
  console.log(`${label.padEnd(8)} 성공 ${ok.length}/${rs.length} · p50 ${q(0.5)} · p95 ${q(0.95)} · 최대 ${q(1)} · 재시도 ${retried}건${rs.some((r) => !r.ok) ? ' · 실패코드 ' + [...new Set(rs.filter((r) => !r.ok).map((r) => r.code))].join(',') : ''}`)
}

console.log(`대상 ${new URL(url).host} · ${people}명 · 동시 ${conc}`)
const c = await post({ action: 'createRoom', consent: true, room: { name: '부하테스트(자동 삭제)', revealMode: 'instant', retentionDays: 7 }, host: { nickname: '테스터', avatar: '🧪' } })
if (!c.ok) { console.error('방 만들기 실패', c.code); process.exit(1) }
const code = c.data.room.code
try {
  const joins = await pool([...Array(people).keys()], (i) => post({ action: 'joinRoom', code, nickname: 'T' + i, avatar: '🐻', consent: true, rid: 'lt' + code + i }))
  summary('입장', joins)
  const ms = joins.filter((j) => j.ok).map((j) => j.data)
  summary('제출', await pool(ms, (m, i) => post({ action: 'submit', code, mid: m.member.id, tok: m.token, answers: DEMO[i % DEMO.length].answers, submissionId: 'lt' + m.member.id.slice(0, 12) })))
  summary('결과조회', await pool(ms, (m) => post({ action: 'room', code, mid: m.member.id, tok: m.token })))
} finally {
  const d = await post({ action: 'deleteRoom', code, htok: c.data.hostToken })
  console.log('테스트 방 삭제:', d.ok ? '완료' : '실패(' + d.code + ') — 시트에서 직접 지워 주세요: ' + code)
}
