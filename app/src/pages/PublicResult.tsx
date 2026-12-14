// 다른 참가자 결과 보기: 서버가 동의·공개 상태를 확인한 것만 내려 준다
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { backend } from '../lib/backend.ts'
import { getPack } from '../packs/index.ts'
import { scorePersonal } from '../engine/score.ts'
import ResultView, { Cover } from '../components/ResultView.tsx'
import { AxisBars, Disclaimer, Masthead } from '../components/ui.tsx'
import type { Member, VisibleResult } from '../backend/types.ts'
import type { PersonalResult } from '../engine/types.ts'

export default function PublicResult() {
  const { code = '', memberId = '' } = useParams()
  const [state, setState] = useState<{ member: Member; result: VisibleResult; full: PersonalResult | null } | null | 'none'>(null)

  useEffect(() => {
    backend.publicResult(code, memberId).then((r) => {
      if (!r) return setState('none')
      const pack = getPack()
      const full = r.answers ? scorePersonal(pack.survey, r.answers, pack.rules) : null
      setState({ member: r.member, result: r.result, full })
    }).catch(() => setState('none'))
  }, [code, memberId])

  return (
    <main className="page">
      <Masthead right={<Link to={`/r/${code}/room`} className="chip">방 결과로</Link>} />
      {state === null && <p className="muted">불러오는 중…</p>}
      {state === 'none' && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2 className="head">볼 수 없는 결과예요</h2>
          <p className="muted" style={{ marginTop: 8 }}>본인이 공개하지 않았거나, 아직 방 결과가 공개되지 않았거나, 이 방의 참가자가 아니에요.</p>
        </div>
      )}
      {state && state !== 'none' && (state.full
        ? <ResultView result={state.full} nickname={`${state.member.avatar} ${state.member.nickname}`} isMine={false} />
        : (
          <div style={{ marginTop: 20 }}>
            <Cover code={state.result.code} nickname={`${state.member.avatar} ${state.member.nickname}`} />
            <section className="sec"><h3 className="head">축 점수</h3><AxisBars axes={state.result.axes} /></section>
            <p className="muted" style={{ marginTop: 12 }}>세부 답변은 본인이 공개하지 않아 캐릭터와 축 점수만 보여요.</p>
            <Disclaimer />
          </div>
        ))}
    </main>
  )
}
