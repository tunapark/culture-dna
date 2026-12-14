import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AVATARS, Masthead } from '../components/ui.tsx'
import { backend } from '../lib/backend.ts'
import { getSession } from '../lib/session.ts'

export default function Join() {
  const { code = '' } = useParams()
  const nav = useNavigate()
  const [room, setRoom] = useState<{ id: string; name: string; emblem: string; color: string } | null>(null)
  const [nick, setNick] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[Math.floor(Math.random() * AVATARS.length)])
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      try {
        const r = await backend.findRoom(code)
        if (!r) { setErr('방을 찾을 수 없어요. 링크나 코드를 확인해 주세요.'); return }
        setRoom(r)
        // 이미 참여한 브라우저면 바로 로비로 (이어서 응답)
        if (getSession(code)) nav(`/r/${code.toUpperCase()}`, { replace: true })
      } catch (e) { setErr((e as Error).message) }
    })()
  }, [code, nav])

  async function join() {
    if (!nick.trim()) { setErr('별명을 적어 주세요.'); return }
    setBusy(true)
    try {
      await backend.joinRoom(code, nick, avatar)
      nav(`/r/${code.toUpperCase()}/survey`)
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }

  return (
    <main className="page">
      <Masthead right={<>초대장 도착<br />CODE {code.toUpperCase()}</>} />
      {room ? (
        <>
          <div className="card" style={{ background: room.color, color: room.color === '#0e0e10' || room.color === '#2b3bff' ? '#fff' : 'var(--ink)' }}>
            <span className="micro" style={{ color: 'inherit', opacity: 0.8 }}>INVITATION · 2026 CULTURE DNA</span>
            <h1 className="disp" style={{ fontSize: 36, marginTop: 8 }}>{room.emblem} {room.name}</h1>
            <p className="small" style={{ marginTop: 6 }}>이 방의 2026 연말 특별호 표지 모델이 되어 주세요.</p>
          </div>
          <div className="col" style={{ gap: 18, marginTop: 22 }}>
            <div className="field"><label htmlFor="nk">별명</label><input id="nk" className="input" maxLength={12} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="방 사람들이 알아볼 이름" /><span className="tiny muted">같은 별명이 있어도 괜찮아요. 서로 다른 사람으로 구분돼요.</span></div>
            <div className="field"><label>아바타</label>
              <div className="emoji-grid">{AVATARS.map((a) => <button key={a} aria-pressed={avatar === a} onClick={() => setAvatar(a)} aria-label={'아바타 ' + a}>{a}</button>)}</div>
            </div>
            <label className="toggle"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span className="small">별명과 응답이 이 방에 저장되고 결과 계산에 쓰여요. 이름·유형 공개 여부는 결과 화면에서 언제든 바꿀 수 있어요. 외부 AI로 보내지 않아요. <a href="#/privacy" target="_blank">자세히</a></span>
            </label>
            {err && <p className="small" style={{ color: 'var(--red)' }}>{err}</p>}
            <button className="btn red block" onClick={join} disabled={!agree || busy}>참여하고 설문 시작 →</button>
          </div>
        </>
      ) : (
        <p className="small" style={{ color: err ? 'var(--red)' : undefined }}>{err ?? '방을 찾는 중…'}</p>
      )}
    </main>
  )
}
