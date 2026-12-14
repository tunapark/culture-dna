// 18·100·500명 부하 시뮬레이션.
// 1단계: 실제 Code.gs 를 가짜 시트로 돌려 요청마다 시트 읽기/쓰기 횟수와 CPU 시간을 잰다 (진짜 값)
// 2단계: 그 횟수에 '가정한' 구글 지연시간을 곱해, 동시 실행 30개 한도·스크립트 잠금·재시도를 넣은 사건 시뮬레이션
// ⚠️ 2단계의 지연시간은 가정이다. 실제 값은 배포 후 scripts/loadtest-live.mjs 로 재야 한다.
import { loadGas } from './gas-sim.mjs'
import { DEMO } from './demo-answers.mjs'
import { writeFileSync } from 'node:fs'

const ASSUME = { base: 900, read: 120, readPerRow: 0.15, write: 220, flush: 150, cpuFactor: 3, maxConcurrent: 30, lockTimeout: 20_000, retries: 7 }
const SLOW = { ...ASSUME, base: 1800, read: 250, write: 450, flush: 300 }

function profile(N) {
  const g = loadGas(); g.setup()
  const ops = []
  const run = (action, body, rows) => {
    const k = g.counters, r0 = k.reads, w0 = k.writes, lr0 = k.lockedReads, lw0 = k.lockedWrites, t0 = performance.now()
    const res = g.post({ action, ...body })
    ops.push({ action, reads: k.reads - r0, writes: k.writes - w0, lreads: k.lockedReads - lr0, lwrites: k.lockedWrites - lw0, cpu: performance.now() - t0, rows })
    if (!res.ok) throw new Error(action + ' ' + res.error.code)
    return res.data
  }
  const c = run('createRoom', { consent: true, room: { name: '부하', color: '#ff4a1c', emblem: '🎄', revealMode: 'instant', retentionDays: 7 }, host: { nickname: '방장', avatar: '🦊' } }, 0)
  const code = c.room.code
  const ppl = []
  for (let i = 0; i < N; i++) {
    const p = DEMO[i % DEMO.length]
    const j = run('joinRoom', { code, nickname: p.nickname + i, avatar: p.avatar, consent: true, shareProfile: i % 7 !== 0, shareDetails: i % 3 === 0 }, i)
    ppl.push(j)
  }
  for (let i = 0; i < N; i++) run('submit', { code, mid: ppl[i].member.id, tok: ppl[i].token, answers: DEMO[i % DEMO.length].answers, submissionId: 'sub' + ppl[i].member.id.slice(0, 12) }, N)
  for (let i = 0; i < N; i++) run('room', { code, mid: ppl[i].member.id, tok: ppl[i].token }, N)
  const statsPayload = g.sheets.get('ROOM_STATS').data[1]
  return { ops, statsParts: statsPayload ? Number(statsPayload[3]) : 0 }
}

/** 사건 시뮬레이션: 요청 = {t도착, 비잠금 시간, 잠금 시간} */
function simulate(reqs, A) {
  const out = []
  let lockFreeAt = 0
  const running = [] // 끝나는 시각들
  const queue = reqs.map((r) => ({ ...r, tries: 0, start: r.t })).sort((a, b) => a.t - b.t)
  let maxConc = 0, rejects = 0
  while (queue.length) {
    queue.sort((a, b) => a.t - b.t)
    const r = queue.shift()
    for (let i = running.length - 1; i >= 0; i--) if (running[i] <= r.t) running.splice(i, 1)
    const retry = () => { r.tries++; if (r.tries >= A.retries) out.push({ ...r, ok: false, end: r.t }); else { r.t += Math.min(8000, 1000 * 2 ** (r.tries - 1)) + Math.random() * 1000; queue.push(r) } }
    if (running.length >= A.maxConcurrent) { rejects++; retry(); continue } // 동시 실행 초과 → 오류 → 재시도
    let end = r.t + r.free
    if (r.locked > 0) {
      const want = r.t + r.free / 2
      const got = Math.max(want, lockFreeAt)
      if (got - want > A.lockTimeout) { running.push(want + A.lockTimeout); retry(); continue } // BUSY
      lockFreeAt = got + r.locked
      end = lockFreeAt + r.free / 2
    }
    running.push(end); maxConc = Math.max(maxConc, running.filter((e) => e > r.t).length)
    out.push({ ...r, ok: true, end })
  }
  const ok = out.filter((o) => o.ok).map((o) => o.end - o.start).sort((a, b) => a - b)
  const q = (p) => (ok.length ? ok[Math.min(ok.length - 1, Math.floor(p * ok.length))] / 1000 : 0)
  return { n: reqs.length, ok: ok.length, failed: out.length - ok.length, p50: q(0.5), p95: q(0.95), max: q(1), maxConc, concRejects: rejects, lastDone: Math.max(...out.map((o) => o.end)) / 1000 }
}

// 잠금 안/밖 시트 접근을 따로 잰 값으로 계산
function cost(op, A) {
  const rd = A.read + A.readPerRow * op.rows
  const lockedIO = op.lreads * rd + op.lwrites * A.write
  const freeIO = (op.reads - op.lreads) * rd + (op.writes - op.lwrites) * A.write
  const cpu = op.cpu * A.cpuFactor
  return { free: A.base + freeIO + cpu, locked: op.lwrites || op.lreads ? lockedIO + A.flush : 0 }
}

const lines = ['# 부하 시뮬레이션 결과 (자동 생성: npm run loadtest:sim)', '', '> 1단계(시트 접근 횟수·CPU)는 실제 Code.gs 를 가짜 시트로 실행해 잰 값. 2단계 지연시간은 **가정**이며 배포 후 `npm run loadtest:live` 로 실제 값을 재야 함.', '',
  `가정(보통): 요청 기본 ${ASSUME.base}ms · 시트 읽기 ${ASSUME.read}ms(+행당 ${ASSUME.readPerRow}ms) · 쓰기 ${ASSUME.write}ms · flush ${ASSUME.flush}ms · CPU ×${ASSUME.cpuFactor} · 동시 실행 ${ASSUME.maxConcurrent}개 · 잠금 대기 ${ASSUME.lockTimeout / 1000}초 · 재시도 ${ASSUME.retries}회`,
  `가정(느림): 기본 ${SLOW.base}ms · 읽기 ${SLOW.read}ms · 쓰기 ${SLOW.write}ms`, '']
for (const N of [18, 100, 500]) {
  const { ops, statsParts } = profile(N)
  const by = (a) => ops.filter((o) => o.action === a)
  const avg = (xs, k) => (xs.reduce((s, x) => s + x[k], 0) / xs.length)
  lines.push(`## ${N}명`, '', '| 요청 | 시트 읽기(평균) | 쓰기(평균) | 그중 잠금 안 읽기/쓰기 | CPU ms(Node, 평균/최대) |', '|---|---|---|---|---|')
  for (const a of ['joinRoom', 'submit', 'room']) { const x = by(a); lines.push(`| ${a} | ${avg(x, 'reads').toFixed(1)} | ${avg(x, 'writes').toFixed(1)} | ${avg(x, 'lreads').toFixed(1)} / ${avg(x, 'lwrites').toFixed(1)} | ${avg(x, 'cpu').toFixed(1)} / ${Math.max(...x.map((o) => o.cpu)).toFixed(0)} |`) }
  const roomFirst = by('room')[0]
  lines.push('', `방 통계 첫 계산(캐시 없음) CPU ${roomFirst.cpu.toFixed(0)}ms (Node) · 통계 캐시 시트 조각 ${statsParts}칸`, '')
  lines.push('| 상황 | 가정 | 요청 | 성공 | 실패 | 응답 p50 | p95 | 최대 | 최대 동시 | 동시초과 재시도 | 마지막 완료 |', '|---|---|---|---|---|---|---|---|---|---|---|')
  const scen = [
    ['입장: 5분에 고르게', 'joinRoom', 300_000],
    ['입장: 60초 몰림', 'joinRoom', 60_000],
    ['제출: 10분에 고르게', 'submit', 600_000],
    ['제출: 2분 몰림', 'submit', 120_000],
    ['결과 열기: 공개 직후 30초', 'room', 30_000],
  ]
  for (const [label, action, span] of scen) for (const [an, A] of [['보통', ASSUME], ['느림', SLOW]]) {
    const xs = by(action)
    const reqs = xs.map((op, i) => ({ id: i, t: Math.random() * span, ...cost(op, A) }))
    const r = simulate(reqs, A)
    lines.push(`| ${label} | ${an} | ${r.n} | ${r.ok} | ${r.failed} | ${r.p50.toFixed(1)}s | ${r.p95.toFixed(1)}s | ${r.max.toFixed(1)}s | ${r.maxConc} | ${r.concRejects} | ${r.lastDone.toFixed(0)}s |`)
  }
  lines.push('')
}
writeFileSync(new URL('../../docs/load-simulation.md', import.meta.url), lines.join('\n') + '\n')
console.log(lines.join('\n'))
