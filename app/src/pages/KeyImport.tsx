// 개인 링크(#/r/CODE/k/참가자ID.토큰)로 들어오면 이 브라우저에 접속 정보를 저장하고 주소창에서 토큰을 지운다
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Masthead } from '../components/ui.tsx'
import { getSession, parseKey, setSession } from '../lib/session.ts'

export default function KeyImport() {
  const { code = '', key = '' } = useParams()
  const nav = useNavigate()
  const [bad, setBad] = useState(false)
  useEffect(() => {
    const s = parseKey(key)
    if (!s) { setBad(true); return }
    const prev = getSession(code)
    // 같은 사람이면 방장 토큰은 유지
    setSession(code, prev?.memberId === s.memberId ? { ...prev, ...s } : s)
    nav(`/r/${code.toUpperCase()}`, { replace: true })
  }, [code, key, nav])
  return (
    <main className="page"><Masthead />
      {bad ? <><p>개인 링크가 올바르지 않아요.</p><Link className="btn" to="/" style={{ marginTop: 12 }}>처음으로</Link></> : <p className="muted">이어서 하는 중…</p>}
    </main>
  )
}
