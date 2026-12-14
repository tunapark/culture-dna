import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AVATARS, EMBLEMS, Masthead, ROOM_COLORS } from '../components/ui.tsx'
import { backend } from '../lib/backend.ts'
import type { RevealMode } from '../backend/types.ts'

export default function NewRoom() {
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [nick, setNick] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [color, setColor] = useState(ROOM_COLORS[0])
  const [emblem, setEmblem] = useState(EMBLEMS[0])
  const [reveal, setReveal] = useState<RevealMode>('instant')
  const [deadline, setDeadline] = useState('')
  const [retention, setRetention] = useState(30)
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function create() {
    setErr(null)
    if (!name.trim() || !nick.trim()) { setErr('방 이름과 별명을 적어 주세요.'); return }
    if (reveal === 'deadline' && !deadline) { setErr('마감 후 공개를 고르면 마감일이 필요해요.'); return }
    setBusy(true)
    try {
      const { room } = await backend.createRoom({
        name, color, emblem, hostNickname: nick, hostAvatar: avatar,
        deadline: deadline ? new Date(deadline).toISOString() : null, revealMode: reveal, retentionDays: retention,
      })
      nav(`/r/${room.code}`)
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }

  return (
    <main className="page">
      <Masthead right={<>창간 준비호<br />방 만들기</>} />
      <h1 className="disp" style={{ fontSize: 40 }}>우리 모임의<br />연말 특별호 창간</h1>
      <p className="muted small" style={{ marginTop: 8 }}>공개 방식과 보관 기간은 만든 뒤 바꿀 수 없으니 한 번만 확인해 주세요. 회원가입은 없어요.</p>

      <div className="col" style={{ gap: 18, marginTop: 22 }}>
        <div className="field"><label htmlFor="rn">방 이름</label><input id="rn" className="input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 우리 팀 크리스마스 점심" /></div>
        <div className="field"><label htmlFor="nk">내 별명 (방장)</label><input id="nk" className="input" maxLength={12} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="예: 산타팀장" /></div>
        <div className="field"><label>내 아바타</label>
          <div className="emoji-grid">{AVATARS.map((a) => <button key={a} aria-pressed={avatar === a} onClick={() => setAvatar(a)} aria-label={'아바타 ' + a}>{a}</button>)}</div>
        </div>
        <div className="field"><label>표지 색 · 엠블럼</label>
          <div className="swatches">{ROOM_COLORS.map((c) => <button key={c} className="swatch" style={{ background: c }} aria-pressed={color === c} onClick={() => setColor(c)} aria-label={'색 ' + c} />)}</div>
          <div className="emoji-grid" style={{ marginTop: 6 }}>{EMBLEMS.map((a) => <button key={a} aria-pressed={emblem === a} onClick={() => setEmblem(a)} aria-label={'엠블럼 ' + a}>{a}</button>)}</div>
        </div>
        <div className="field"><label>방 전체 결과 공개 방식</label>
          <div className="seg">
            {([['instant', '제출 즉시'], ['host', '방장이 공개'], ['deadline', '마감 후']] as const).map(([v, l]) => <button key={v} aria-pressed={reveal === v} onClick={() => setReveal(v)}>{l}</button>)}
          </div>
          <p className="tiny muted">개인 결과는 언제나 본인이 바로 볼 수 있어요. 이 설정은 ‘방 전체 결과’와 ‘다른 사람 결과’에만 적용돼요.</p>
        </div>
        <div className="field"><label htmlFor="dl">설문 마감 (선택)</label><input id="dl" type="datetime-local" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
        <div className="field"><label>데이터 보관 기간</label>
          <div className="seg">{[7, 30, 90].map((d) => <button key={d} aria-pressed={retention === d} onClick={() => setRetention(d)}>{d}일</button>)}</div>
          <p className="tiny muted">기간이 지나면 방과 모든 응답이 자동 삭제돼요. 방장은 언제든 바로 삭제할 수 있어요.</p>
        </div>
        <label className="toggle"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span className="small">별명과 설문 응답이 이 방에 저장되고, 결과 계산에 쓰인다는 데 동의해요. 외부 AI로 보내지 않아요. <a href="#/privacy" target="_blank">자세히</a></span>
        </label>
        {err && <p className="small" style={{ color: 'var(--red)' }}>{err}</p>}
        <button className="btn red block" onClick={create} disabled={!agree || busy}>{busy ? '만드는 중…' : '창간하기 →'}</button>
      </div>
    </main>
  )
}
