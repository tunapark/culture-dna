import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Masthead, useToast } from '../components/ui.tsx'
import ResultView from '../components/ResultView.tsx'
import { backend } from '../lib/backend.ts'
import { useRoom } from '../lib/hooks.ts'
import type { PersonalResult } from '../engine/types.ts'
import { getPack } from '../packs/index.ts'

/** 결과 공개 연출: 탭할 때마다 한 장씩 (Wrapped 식 감정 곡선) */
function Reveal({ result, onDone }: { result: PersonalResult; onDone: () => void }) {
  const t = getPack().types[result.code]
  const [step, setStep] = useState(0)
  const m = result.metrics
  const slides = [
    { bg: 'var(--ink)', fg: 'var(--paper)', body: <><p className="micro" style={{ color: 'var(--yellow)' }}>ANALYZING · 30 TRENDS</p><h1 className="disp" style={{ fontSize: 44, marginTop: 10 }}>당신의 2026년을<br />인쇄하는 중…</h1></> },
    { bg: 'var(--yellow)', fg: 'var(--ink)', body: <><p className="micro">FACT No.1</p><div className="num" style={{ fontSize: 120 }}>{Math.round(m.awareness * 100)}%</div><h2 className="head" style={{ fontSize: 24 }}>올해 화제 중 당신이 알고 있던 비율</h2></> },
    { bg: 'var(--red)', fg: '#fff', body: <><p className="micro" style={{ color: '#fff' }}>FACT No.2</p><div className="num" style={{ fontSize: 120 }}>{Math.round(m.experience * 100)}%</div><h2 className="head" style={{ fontSize: 24 }}>그중 직접 해 본 비율</h2></> },
    { bg: t.color, fg: '#fff', body: <><p className="micro" style={{ color: '#fff' }}>THIS ISSUE'S COVER STAR IS…</p><div className="num" style={{ fontSize: 96, letterSpacing: '0.06em' }}>{result.code}</div><h1 className="disp" style={{ fontSize: 46 }}>{t.name}</h1><p style={{ fontSize: 80, marginTop: 10 }} className="sticker">{t.emoji}</p></> },
  ]
  const s = slides[step]
  return (
    <div role="dialog" aria-label="결과 공개" onClick={() => (step < slides.length - 1 ? setStep(step + 1) : onDone())}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: s.bg, color: s.fg, display: 'grid', placeItems: 'center', padding: 28, cursor: 'pointer', transition: 'background .4s' }}>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ scale: 0.8, opacity: 0, rotate: -3 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 1.1, opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} style={{ textAlign: 'center', maxWidth: 420 }}>
          {s.body}
        </motion.div>
      </AnimatePresence>
      <div style={{ position: 'absolute', bottom: 28, left: 0, right: 0, textAlign: 'center' }} className="micro">
        <span style={{ color: 'inherit' }}>{step + 1} / {slides.length} · 화면을 탭하세요</span>
        <button className="btn ghost sm" style={{ marginLeft: 10, color: 'inherit', borderColor: 'currentColor' }} onClick={(e) => { e.stopPropagation(); onDone() }}>건너뛰기</button>
      </div>
    </div>
  )
}

export default function MyResult() {
  const { code = '' } = useParams()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const { snap, error, reload } = useRoom(code)
  const [result, setResult] = useState<PersonalResult | null>(null)
  const toast = useToast()
  const me = snap?.me

  useEffect(() => {
    if (!me) return
    if (me.status !== 'submitted') { nav(`/r/${code}/survey`, { replace: true }); return }
    backend.myResult(code).then(setResult).catch((e) => toast.show((e as Error).message))
  }, [me, code, nav]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <main className="page"><Masthead /><p style={{ color: 'var(--red)' }}>{error}</p></main>
  if (!snap || !result || !me) return <main className="page"><Masthead /><p className="muted">표지 인쇄 중…</p></main>
  const secs = Number(sessionStorage.getItem('cdna.surveySeconds')) || null

  async function consent(shareProfile: boolean, shareDetails: boolean) {
    try { await backend.updateConsent(code, { shareProfile, shareDetails }); await reload(); toast.show('공개 설정을 저장했어요') } catch (e) { toast.show((e as Error).message) }
  }

  return (
    <main className="page">
      {sp.get('reveal') && <Reveal result={result} onDone={() => setSp({}, { replace: true })} />}
      <Masthead to={`/r/${code}`} right={<>{snap.room.emblem} {snap.room.name}<br />개인 결과 · 나만 보기</>} />
      <ResultView result={result} nickname={me.nickname} roomName={snap.room.name} roomCtx={snap.myRoomCtx} isMine surveySeconds={secs} />

      <section className="sec">
        <div className="sec-head"><span className="no">⚙</span><h2>공개 설정</h2></div>
        <div className="col">
          <label className="toggle"><input type="checkbox" checked={me.shareProfile} onChange={(e) => consent(e.target.checked, e.target.checked && me.shareDetails)} />
            <span className="small"><b>이름·유형 공개</b><br />방 사람들이 내 별명과 유형, 4축 점수를 볼 수 있어요. 끄면 방 통계에는 익명으로만 들어가요.</span></label>
          <label className="toggle"><input type="checkbox" checked={me.shareDetails} disabled={!me.shareProfile} onChange={(e) => consent(me.shareProfile, e.target.checked)} />
            <span className="small"><b>세부 공개</b><br />내 응답 하이라이트, ‘이 방에서 나만 좋아한 것’, TMI가 방 결과와 발표 화면에 나올 수 있어요.</span></label>
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>방 전체 결과 공개 방식: {snap.room.revealMode === 'instant' ? '제출 즉시' : snap.room.revealMode === 'host' ? '방장이 공개할 때' : '마감 후'}{snap.lockedReason ? ` · ${snap.lockedReason}` : ''}</p>
        <div className="col" style={{ marginTop: 16 }}>
          <Link className="btn block" to={`/r/${code}/room`}>방 전체 결과 보기 →</Link>
          <Link className="btn ghost sm" to={`/r/${code}/survey?edit=1`}>내 답 수정하기</Link>
          {me.isHost
            ? <p className="tiny muted">방장의 데이터는 로비의 ‘방 전체 삭제’로 지울 수 있어요.</p>
            : <button className="btn ghost sm" style={{ color: 'var(--red)' }} onClick={async () => { if (confirm('내 참여 기록과 응답·결과를 지금 삭제할까요? 되돌릴 수 없어요.')) { try { await backend.leave(code); nav('/') } catch (e) { toast.show((e as Error).message) } } }}>내 데이터 삭제하기</button>}
        </div>
      </section>
      {toast.node}
    </main>
  )
}
