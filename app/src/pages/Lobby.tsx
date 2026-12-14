import { Link, useNavigate, useParams } from 'react-router-dom'
import { Barcode, Masthead, QR, useToast } from '../components/ui.tsx'
import { backend, isLocal } from '../lib/backend.ts'
import { useRoom } from '../lib/hooks.ts'
import { joinUrl, personalUrl } from '../lib/format.ts'
import { seedLocalMembers } from '../backend/local.ts'
import { loadDraft } from '../lib/draft.ts'
import { clearSession, getSession, sessionKey, setSession } from '../lib/session.ts'
import { useState } from 'react'
import { DEMO_PEOPLE } from '../sim/demo18.ts'

export default function Lobby() {
  const { code = '' } = useParams()
  const nav = useNavigate()
  const { snap, error, reload, loading, at } = useRoom(code)
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  if (error) return <main className="page"><Masthead /><p style={{ color: 'var(--red)' }}>{error}</p><div className="row" style={{ marginTop: 12 }}><Link className="btn red" to={`/j/${code}`}>이 방에 참여하기</Link><Link className="btn" to="/">처음으로</Link></div></main>
  if (!snap) return <main className="page"><Masthead /><p className="muted">불러오는 중…</p></main>
  const { room, members, me } = snap
  const submitted = members.filter((m) => m.status === 'submitted').length
  const waiting = members.length - submitted
  const url = joinUrl(room.code)
  const draft = loadDraft(me.id)
  const sess = getSession(room.code)
  const personal = sess ? personalUrl(room.code, sessionKey(sess)) : ''
  const canHost = me.isHost && !!sess?.hostToken
  const prevDemo = localStorage.getItem('cdna.demo.prev.' + room.code)
  const act = async (fn: () => Promise<unknown>, done?: string) => { setBusy(true); try { await fn(); if (done) toast.show(done); await reload() } catch (e) { toast.show((e as Error).message) } finally { setBusy(false) } }
  const copy = async (t: string, label: string) => { try { await navigator.clipboard.writeText(t); toast.show(`${label} 복사했어요`) } catch { toast.show(t) } }

  return (
    <main className="page">
      <Masthead right={<>{room.emblem} LOBBY<br />CODE {room.code}</>} />
      <section className="card" style={{ background: room.color, color: ['#0e0e10', '#2b3bff', '#ff4a1c'].includes(room.color) ? '#fff' : 'var(--ink)' }}>
        <span className="micro" style={{ color: 'inherit', opacity: 0.85 }}>2026 CULTURE DNA · 단체 특별호 편집실</span>
        <h1 className="disp" style={{ fontSize: 34, marginTop: 6 }}>{room.emblem} {room.name}</h1>
        <div className="row" style={{ marginTop: 14, gap: 16, alignItems: 'flex-end' }}>
          <div><div className="num" style={{ fontSize: 56 }}>{members.length}</div><div className="micro" style={{ color: 'inherit' }}>참여</div></div>
          <div><div className="num" style={{ fontSize: 56 }}>{submitted}</div><div className="micro" style={{ color: 'inherit' }}>분석 완료</div></div>
          <div><div className="num" style={{ fontSize: 56 }}>{waiting}</div><div className="micro" style={{ color: 'inherit' }}>아직</div></div>
        </div>
      </section>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <span className="micro">{at ? `${new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 기준` : ''}</span>
        <button className="btn ghost sm" disabled={loading} onClick={reload}>{loading ? '불러오는 중…' : '↻ 새로고침'}</button>
      </div>
      {me ? (
        <div className="col" style={{ marginTop: 10, gap: 10 }}>
          {me.status === 'submitted'
            ? <><Link className="btn red block" to={`/r/${room.code}/me`}>내 표지(개인 결과) 보기 →</Link><Link className="btn ghost sm" to={`/r/${room.code}/survey?edit=1`}>내 답 수정하기</Link></>
            : <Link className="btn red block" to={`/r/${room.code}/survey`}>{draft ? `설문 이어서 하기 (${Math.round(draft.progress * 100)}%)` : '설문 시작하기 (약 7분)'} →</Link>}
          <Link className="btn block" to={`/r/${room.code}/room`}>방 전체 결과 보기</Link>
          {me.isHost && <Link className="btn ghost block" to={`/r/${room.code}/show`}>🎬 발표 모드 (16:9 전체화면)</Link>}
        </div>
      ) : (
        <Link className="btn red block" style={{ marginTop: 16 }} to={`/j/${room.code}`}>이 방에 참여하기</Link>
      )}

      <section className="card flat" style={{ marginTop: 18 }}>
        <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <QR text={url} size={110} />
          <div className="col" style={{ gap: 8, flex: 1, minWidth: 0 }}>
            <span className="micro">초대하기</span>
            <div className="num" style={{ fontSize: 34, letterSpacing: '0.12em' }}>{room.code}</div>
            <button className="btn sm" onClick={() => copy(url, '초대 링크')}>링크 복사</button>
            <button className="btn ghost sm" onClick={() => copy(room.code, '입장 코드')}>코드 복사</button>
          </div>
        </div>
      </section>

      <details className="card flat" style={{ marginTop: 12 }}>
        <summary className="head" style={{ fontSize: 16, cursor: 'pointer' }}>🔑 내 개인 링크 (다른 기기에서 이어 하기)</summary>
        <p className="small muted" style={{ marginTop: 6 }}>이 링크를 열면 어느 기기에서든 '나'로 이어서 할 수 있어요. 비밀번호와 같으니 다른 사람에게 보내지 마세요.{me.isHost && ' 방장 권한은 이 링크에 들어 있지 않아요(이 브라우저에만 있어요).'}</p>
        <button className="btn sm" style={{ marginTop: 8 }} onClick={() => copy(personal, '개인 링크')}>개인 링크 복사</button>
      </details>

      <section style={{ marginTop: 22 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><h2 className="head" style={{ fontSize: 20 }}>참가자</h2><span className="micro">{members.length}명</span></div>
        <ul style={{ listStyle: 'none', marginTop: 10 }} className="col">
          {members.map((m) => (
            <li key={m.id} className="row" style={{ padding: '10px 12px', border: '1.5px solid var(--line)', borderRadius: 14, background: '#fff' }}>
              <span style={{ fontSize: 24 }}>{m.avatar}</span>
              <span style={{ fontWeight: 700 }}>{m.nickname}</span>
              {m.isHost && <span className="chip ink">방장</span>}
              {m.id === me?.id && <span className="chip yellow">나</span>}
              <span className="spacer" />
              <span className="chip" style={{ background: m.status === 'submitted' ? 'var(--yellow)' : '#fff' }}>
                {m.status === 'submitted' ? '완료' : '참여 중'}
              </span>
              {canHost && !m.isHost && (
                <button className="tiny muted" aria-label={`${m.nickname} 내보내기`} disabled={busy} onClick={() => { if (confirm(`${m.nickname} 님과 응답을 삭제할까요? 되돌릴 수 없어요.`)) act(() => backend.removeMember(room.code, m.id), '내보냈어요') }}>✕</button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {me.isHost && !canHost && <p className="notice" style={{ marginTop: 22 }}>방장 도구(공개·내보내기·방 삭제)는 방을 만든 브라우저에서만 쓸 수 있어요.</p>}
      {canHost && (
        <section className="card flat" style={{ marginTop: 22 }}>
          <h2 className="head" style={{ fontSize: 18 }}>방장 도구</h2>
          <p className="small muted" style={{ marginTop: 4 }}>공개 방식: {room.revealMode === 'instant' ? '제출 즉시' : room.revealMode === 'host' ? '방장이 공개' : '마감 후'}{room.deadline && ` · 마감 ${new Date(room.deadline).toLocaleString('ko-KR')}`} · 보관 {room.retentionDays}일</p>
          <div className="col" style={{ marginTop: 12 }}>
            {room.revealMode !== 'instant' && (
              <button className="btn sm" disabled={busy} onClick={() => act(() => backend.hostReveal(room.code, !room.revealed))}>{room.revealed ? '결과 다시 숨기기' : '🔓 방 전체 결과 공개하기'}</button>
            )}
            {isLocal && (
              <button className="btn ghost sm" disabled={busy} onClick={() => act(() => seedLocalMembers(room.code, DEMO_PEOPLE), '가상 참가자 18명을 추가했어요')}>🧪 가상 참가자 18명 추가 (로컬 데모)</button>
            )}
            <button className="btn ghost sm" style={{ color: 'var(--red)' }} disabled={busy} onClick={async () => { if (confirm('방과 모든 참가자의 응답·결과를 지금 바로 삭제할까요? 되돌릴 수 없어요.')) { try { await backend.deleteRoom(room.code); nav('/') } catch (e) { toast.show((e as Error).message) } } }}>방 전체 삭제</button>
          </div>
        </section>
      )}

      {isLocal && me && (
        <details className="notice" style={{ marginTop: 18 }}>
          <summary>로컬 모드 안내 · 다른 참가자로 테스트하기</summary>
          <p style={{ marginTop: 6 }}>지금은 서버 없이 이 브라우저 안에만 저장되는 로컬 모드예요. 실제 모임에서 여러 사람의 휴대폰으로 쓰려면 README의 구글시트 + Apps Script 설정을 따라 주세요.</p>
          <button className="btn sm" style={{ marginTop: 8 }} onClick={() => { if (sess && !prevDemo) localStorage.setItem('cdna.demo.prev.' + room.code, JSON.stringify(sess)); clearSession(room.code); nav(`/j/${room.code}`) }}>새 참가자로 입장해 보기</button>
          {prevDemo && <button className="btn ghost sm" style={{ marginTop: 8, marginLeft: 8 }} onClick={() => { setSession(room.code, JSON.parse(prevDemo)); localStorage.removeItem('cdna.demo.prev.' + room.code); reload() }}>처음 계정(방장)으로 돌아가기</button>}
        </details>
      )}
      <div className="row" style={{ marginTop: 24, justifyContent: 'space-between' }}><Link className="small" to="/privacy">데이터 안내·삭제</Link><Barcode text={`CDNA-${room.code}`} /></div>
      {toast.node}
    </main>
  )
}
