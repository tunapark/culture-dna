// 배포 확인 페이지 (#/check): GitHub Pages 에 올린 실제 앱에서 Apps Script 와의 통신(CORS·리디렉션·POST·오류 응답)을 직접 검사
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Masthead } from '../components/ui.tsx'
import { API_URL, isLocal } from '../lib/backend.ts'

type Row = { name: string; ok: boolean | null; detail: string; ms?: number }

async function timed<T>(fn: () => Promise<T>): Promise<[T, number]> { const t = performance.now(); const v = await fn(); return [v, Math.round(performance.now() - t)] }

export default function Check() {
  const [rows, setRows] = useState<Row[]>([])
  const [running, setRunning] = useState(false)
  async function run() {
    setRunning(true)
    const out: Row[] = []
    const push = (r: Row) => { out.push(r); setRows([...out]) }
    const post = (body: unknown) => fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
    try {
      const [res, ms] = await timed(() => fetch(API_URL, { redirect: 'follow' }))
      const j = await res.json().catch(() => null)
      push({ name: '1. GET (배포 주소 열림)', ok: res.ok && j?.ok === true, detail: `HTTP ${res.status}, 최종 주소 ${new URL(res.url).host}${res.redirected ? ' (리디렉션됨)' : ''}`, ms })
    } catch (e) { push({ name: '1. GET (배포 주소 열림)', ok: false, detail: '실패: ' + (e as Error).message + ' — 주소가 맞는지, 액세스가 "모든 사용자"인지 확인' }) }
    try {
      const [res, ms] = await timed(() => post({ action: 'ping' }))
      const j = await res.json().catch(() => null)
      push({ name: '2. POST ping (CORS·리디렉션 후 응답 읽기)', ok: j?.ok === true, detail: j?.ok ? `서버 시각 ${j.data.time}, API v${j.data.version}` : `응답을 읽을 수 없음 (HTTP ${res.status})`, ms })
    } catch (e) { push({ name: '2. POST ping (CORS·리디렉션 후 응답 읽기)', ok: false, detail: '실패: ' + (e as Error).message }) }
    try {
      const [res, ms] = await timed(() => post({ action: 'room', code: 'ZZZZZZ', mid: 'xxxxxxxxxx', tok: 'y'.repeat(40) }))
      const j = await res.json().catch(() => null)
      push({ name: '3. 오류 응답이 오류로 읽히는지', ok: j?.ok === false && !!j.error?.code, detail: j ? `ok=${j.ok}, code=${j.error?.code}` : '응답 없음', ms })
    } catch (e) { push({ name: '3. 오류 응답이 오류로 읽히는지', ok: false, detail: (e as Error).message }) }
    try {
      const big = 'x'.repeat(45_000)
      const [res, ms] = await timed(() => post({ action: 'ping', pad: big }))
      const j = await res.json().catch(() => null)
      push({ name: '4. 너무 큰 요청 거부', ok: j?.ok === false && j.error?.code === 'BAD_REQUEST', detail: j ? `code=${j.error?.code ?? 'ok'}` : '응답 없음', ms })
    } catch (e) { push({ name: '4. 너무 큰 요청 거부', ok: false, detail: (e as Error).message }) }
    try {
      const times: number[] = []
      for (let i = 0; i < 5; i++) { const [, ms] = await timed(() => post({ action: 'ping' }).then((r) => r.json())); times.push(ms) }
      times.sort((a, b) => a - b)
      push({ name: '5. 왕복 시간 5회', ok: true, detail: `최소 ${times[0]}ms · 중간 ${times[2]}ms · 최대 ${times[4]}ms` })
    } catch (e) { push({ name: '5. 왕복 시간 5회', ok: false, detail: (e as Error).message }) }
    setRunning(false)
  }
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Masthead />
      <div className="micro" style={{ marginTop: 20 }}>DEPLOY CHECK</div>
      <h1 className="head" style={{ fontSize: 30, marginTop: 6 }}>서버 연결 확인</h1>
      {isLocal ? (
        <p className="notice" style={{ marginTop: 16 }}>지금은 로컬 데모 모드예요(VITE_API_URL 없음). Apps Script 주소를 넣고 다시 빌드·배포한 뒤 이 페이지를 열어 주세요.</p>
      ) : (
        <>
          <p className="small muted" style={{ marginTop: 8, wordBreak: 'break-all' }}>대상: {API_URL}</p>
          <p className="small" style={{ marginTop: 8 }}>방을 만들거나 데이터를 저장하지 않는 검사만 해요. 응답을 실제로 읽어서 확인하고, 읽지 못하면 실패로 표시해요.</p>
          <button className="btn red" style={{ marginTop: 14 }} onClick={run} disabled={running}>{running ? '검사 중…' : '검사 시작'}</button>
        </>
      )}
      <ul style={{ listStyle: 'none', marginTop: 18 }} className="col">
        {rows.map((r) => (
          <li key={r.name} className="card flat">
            <b>{r.ok ? '✅' : r.ok === false ? '❌' : '…'} {r.name}</b>{r.ms !== undefined && <span className="micro"> · {r.ms}ms</span>}
            <p className="small" style={{ marginTop: 4, wordBreak: 'break-all' }}>{r.detail}</p>
          </li>
        ))}
      </ul>
      <Link className="btn ghost" to="/" style={{ marginTop: 18 }}>처음으로</Link>
    </main>
  )
}
