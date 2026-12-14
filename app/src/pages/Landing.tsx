import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Barcode, CrossTicker, Disclaimer, Masthead } from '../components/ui.tsx'
import { backend, isLocal } from '../lib/backend.ts'
import { seedLocalMembers } from '../backend/local.ts'
import { DEMO_PEOPLE } from '../sim/demo18.ts'
import { getPack } from '../packs/index.ts'
const TREND_N = getPack().survey.questions.filter((q) => q.kind === 'trend').length

export default function Landing() {
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const pack = getPack()
  const items = pack.survey.questions.filter((q) => q.kind === 'trend').map((q) => (q.kind === 'trend' ? `${q.emoji} ${q.title}` : ''))

  async function go() {
    setErr(null)
    const c = code.trim().toUpperCase()
    if (c.length !== 6) { setErr('입장 코드는 6자리예요.'); return }
    setBusy(true)
    try {
      const r = await backend.findRoom(c)
      if (!r) setErr('그런 방이 없어요. 코드를 다시 확인해 주세요.')
      else nav(`/j/${r.code}`)
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  async function demo() {
    setBusy(true)
    const { room } = await backend.createRoom({ name: '우리 팀 크리스마스 점심', color: '#ff4a1c', emblem: '🎄', hostNickname: '방장', hostAvatar: '🦊', deadline: null, revealMode: 'instant', retentionDays: 7 })
    await seedLocalMembers(room.code, DEMO_PEOPLE)
    nav(`/r/${room.code}`)
  }

  return (
    <main className="page">
      <Masthead right={<>VOL.2026 · No.00<br />YEAR-END SPECIAL</>} />
      <section className="aura-wrap" style={{ borderRadius: 28, border: '2px solid var(--ink)', padding: '26px 20px 22px', background: '#fff', ['--dna-1' as string]: '#ff8fd1', ['--dna-2' as string]: '#7fd6ff', ['--dna-3' as string]: '#d4ff3a' }}>
        <div className="aura" />
        <span className="crop tl" /><span className="crop tr" /><span className="crop bl" /><span className="crop br" />
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="micro">ISSUE No.00 · {new Date().toLocaleDateString('ko-KR')}</span>
          <span className="vinyl holo" style={{ ['--rot' as string]: '8deg' }}>16 TYPES</span>
        </div>
        <p className="latin" style={{ fontSize: 30, marginTop: 18, lineHeight: 1 }}>Same year,</p>
        <h1 className="disp" style={{ fontSize: 58, marginTop: 4 }}>같은 시대,<br /><span style={{ color: 'var(--red)' }}>다른 세계.</span></h1>
        <p style={{ marginTop: 16, fontSize: 15, lineHeight: 1.6, fontWeight: 500 }}>
          2026년 화제 <b>{TREND_N}개</b>를 얼마나 알고, 해 보고, 좋아했는지로 알아보는 <b className="hl">16가지 문화생활 캐릭터</b>. 우리 모임이 사실 얼마나 다른 행성에서 살았는지 같이 확인해요.
        </p>
        <div className="row" style={{ marginTop: 14, gap: 6, flexWrap: 'wrap' }}>
          <span className="chip">⏱ 약 7분</span><span className="chip">🙈 회원가입 없음</span><span className="chip">🤖 AI 호출 없음 · 즉시 결과</span>
        </div>
      </section>

      <CrossTicker a={items.slice(0, 15)} b={items.slice(15)} />

      <div className="col" style={{ gap: 12 }}>
        <button className="btn red block" onClick={() => nav('/new')}>방 만들고 창간하기 →</button>
        <div className="card flat" style={{ padding: 14 }}>
          <label className="micro" htmlFor="code">초대 코드로 입장</label>
          <div className="row" style={{ marginTop: 8 }}>
            <input id="code" className="input code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="K7Q2…" autoComplete="off" onKeyDown={(e) => e.key === 'Enter' && go()} />
            <button className="btn" onClick={go} disabled={busy}>입장</button>
          </div>
          {err && <p className="small" style={{ color: 'var(--red)', marginTop: 8 }}>{err}</p>}
        </div>
        {isLocal && (
          <button className="btn ghost block sm" onClick={demo} disabled={busy}>👀 가상 참가자 18명 데모 방 열어 보기</button>
        )}
      </div>

      <div className="row" style={{ marginTop: 26, justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div className="small muted" style={{ lineHeight: 1.6 }}>
          <a href="#/privacy">개인정보·데이터 안내</a>
        </div>
        <Barcode text="CDNA-2026-0000" />
      </div>
      <Disclaimer style={{ marginTop: 14 }} />
    </main>
  )
}
