import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Masthead } from '../components/ui.tsx'
import { backend } from '../lib/backend.ts'
import { getRoomInfo, getSession, setSession } from '../lib/session.ts'
import { clearDraft, loadDraft, newSubmissionId, saveDraft } from '../lib/draft.ts'
import { getPack } from '../packs/index.ts'
import type { AnswerValue, Answers, Question, TrendAnswer, TrendQuestion } from '../engine/types.ts'
import itemImages from '../packs/culture-2026/images.json'

type Img = { url: string; credit: string; source: string; fit?: 'contain' } | null
const IMAGES = itemImages as Record<string, Img>

/** 문항 순서: 트렌드 4개마다 밸런스 1개 끼워 리듬 만들기, 마지막에 픽·TMI */
function ordered(qs: Question[]): Question[] {
  const trends = qs.filter((q) => q.kind === 'trend')
  const bal = qs.filter((q) => q.kind === 'balance')
  const rest = qs.filter((q) => q.kind === 'pick' || q.kind === 'text')
  const out: Question[] = []
  trends.forEach((t, i) => { out.push(t); if (i % 4 === 3 && bal.length) out.push(bal.shift()!) })
  return [...out, ...bal, ...rest]
}

function complete(q: Question, a: AnswerValue | undefined): boolean {
  if (!a) return false
  if (a.kind === 'skip') return true
  if (q.kind === 'trend' && a.kind === 'trend') {
    const t = a.v
    if (t.a === 0) return t.c !== undefined
    if (t.x === undefined || t.p === undefined) return false
    if (q.extra === 'timing' && !t.t) return false
    if (q.extra === 'opinion' && !t.o) return false
    return true
  }
  if (q.kind === 'pick') return a.kind === 'pick' && a.v.length > 0
  return true
}

export default function Survey() {
  const { code = '' } = useParams()
  const [sp] = useSearchParams()
  const editing = sp.get('edit') === '1'
  const nav = useNavigate()
  const pack = getPack()
  const qs = useMemo(() => ordered(pack.survey.questions), [pack])
  const session = useMemo(() => getSession(code), [code])
  const info = useMemo(() => getRoomInfo(code), [code])
  const [answers, setAnswers] = useState<Answers>({})
  const [idx, setIdx] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const startedAt = useRef(Date.now())
  const subId = useRef<string>('')

  // 설문 중에는 서버를 부르지 않는다: 브라우저 임시 저장본에서 이어서. (제출 후 '수정하기'일 때만 서버의 마지막 제출을 한 번 불러옴)
  useEffect(() => {
    if (!session || loaded) return
    if (session.submitted && !editing) { nav(`/r/${code}/me`, { replace: true }); return }
    const start = (saved: Answers, sid?: string) => {
      subId.current = sid || newSubmissionId()
      setAnswers(saved)
      const first = qs.findIndex((q) => !complete(q, saved[q.id]))
      setIdx(first === -1 ? qs.length - 1 : first)
      setLoaded(true)
    }
    const d = loadDraft(session.memberId)
    if (d) start(d.answers, d.submissionId)
    else if (editing) backend.myAnswers(code).then((a) => start(a ?? {})).catch((e) => setErr((e as Error).message))
    else start({})
  }, [session, loaded, qs, code, nav, editing])

  const q = qs[idx]
  const doneCount = qs.filter((x) => complete(x, answers[x.id])).length

  function setAnswer(id: string, v: AnswerValue, autoNext = false) {
    const next = { ...answers, [id]: v }
    setAnswers(next)
    if (session) saveDraft(session.memberId, { answers: next, progress: qs.filter((x) => complete(x, next[x.id])).length / qs.length, submissionId: subId.current, updatedAt: Date.now() })
    if (autoNext && complete(qs[idx], v)) window.setTimeout(() => setIdx((i) => Math.min(i + 1, qs.length - 1)), 260)
  }

  async function submit() {
    if (!session) return
    setSubmitting(true); setErr(null)
    try {
      // 전체 응답을 한 번에 전송. 같은 제출 ID로 재시도하면 서버가 중복 저장하지 않는다
      await backend.submit(code, answers, subId.current)
      clearDraft(session.memberId)
      setSession(code, { ...session, submitted: true })
      sessionStorage.setItem('cdna.surveySeconds', String(Math.round((Date.now() - startedAt.current) / 1000)))
      nav(`/r/${code}/me?reveal=1`)
    } catch (e) { setErr((e as Error).message + ' 응답은 이 브라우저에 그대로 남아 있어요. 다시 눌러 주세요.'); setSubmitting(false) }
  }

  if (!session) return <main className="page"><Masthead /><p>이 브라우저에는 이 방 참여 정보가 없어요.</p><Link className="btn red" to={`/j/${code}`} style={{ marginTop: 12 }}>참여하기</Link></main>
  if (err && !loaded) return <main className="page"><Masthead /><p style={{ color: 'var(--red)' }}>{err}</p></main>
  if (!loaded || !q) return <main className="page"><Masthead /><p className="muted">불러오는 중…</p></main>

  const isLast = idx === qs.length - 1
  const allDone = qs.every((x) => x.kind === 'text' || complete(x, answers[x.id]))

  return (
    <main className="page" style={{ paddingBottom: 120 }}>
      <Masthead to={`/r/${code}`} right={<>{info?.emblem} {info?.name}<br />p.{String(idx + 1).padStart(2, '0')} / {qs.length}</>} />
      <div className="ruler" aria-label={`진행 ${doneCount}/${qs.length}`}>
        {qs.map((x, i) => <i key={x.id} className={i === idx ? 'now' : complete(x, answers[x.id]) ? 'on' : ''} />)}
      </div>
      <div className="row micro" style={{ justifyContent: 'space-between', marginTop: 6 }}>
        <span>{sectionName(q)}</span><span>남은 문항 {qs.length - doneCount}개 · 이 기기에 임시 저장</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={q.id} initial={{ opacity: 0, x: 40, rotate: 1.5 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -40, rotate: -1.5 }} transition={{ duration: 0.22 }} style={{ marginTop: 16 }}>
          {q.kind === 'trend' && <TrendCard q={q} a={answers[q.id]} onChange={(v) => setAnswer(q.id, v, true)} />}
          {q.kind === 'balance' && (
            <div>
              <span className="vinyl" style={{ ['--c' as string]: 'var(--yellow)' }}>밸런스 게임</span>
              <h2 className="head" style={{ fontSize: 26, marginTop: 14, lineHeight: 1.3 }}>{q.prompt}</h2>
              <div className="col" style={{ marginTop: 18, gap: 12 }}>
                {q.options.map((o, i) => {
                  const on = answers[q.id]?.kind === 'balance' && (answers[q.id] as { v: string }).v === o.id
                  return (
                    <button key={o.id} className="card" onClick={() => setAnswer(q.id, { kind: 'balance', v: o.id }, true)} aria-pressed={on}
                      style={{ textAlign: 'left', display: 'flex', gap: 14, alignItems: 'center', background: on ? (i ? 'var(--mint)' : 'var(--pink)') : '#fff', transform: on ? 'rotate(-1deg)' : undefined }}>
                      <span className="sticker" style={{ fontSize: 40 }}>{o.emoji}</span>
                      <span style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.4 }}>{o.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {q.kind === 'pick' && (
            <div>
              <span className="vinyl" style={{ ['--c' as string]: 'var(--lilac)' }}>고르기 · 최대 {q.max}개</span>
              <h2 className="head" style={{ fontSize: 24, marginTop: 14, lineHeight: 1.3 }}>{q.prompt}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 16 }}>
                {q.options.map((o) => {
                  const cur = answers[q.id]?.kind === 'pick' ? (answers[q.id] as { v: string[] }).v : []
                  const on = cur.includes(o.id)
                  return (
                    <button key={o.id} className="card" aria-pressed={on} style={{ padding: 14, background: on ? 'var(--yellow)' : '#fff', textAlign: 'center' }}
                      onClick={() => {
                        const next = on ? cur.filter((x) => x !== o.id) : [...cur, o.id].slice(-q.max)
                        setAnswer(q.id, { kind: 'pick', v: next })
                      }}>
                      <div className="sticker" style={{ fontSize: 36 }}>{o.emoji}</div>
                      <div style={{ fontWeight: 700, marginTop: 6 }}>{o.label}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {q.kind === 'text' && (
            <div>
              <span className="vinyl" style={{ ['--c' as string]: 'var(--mint)' }}>TMI · 선택</span>
              <h2 className="head" style={{ fontSize: 24, marginTop: 14, lineHeight: 1.3 }}>{q.prompt}</h2>
              <input className="input" style={{ marginTop: 16 }} maxLength={q.maxLength} placeholder={q.placeholder}
                value={answers[q.id]?.kind === 'text' ? (answers[q.id] as { v: string }).v : ''}
                onChange={(e) => setAnswer(q.id, { kind: 'text', v: e.target.value })} />
              <p className="tiny muted" style={{ marginTop: 8 }}>점수에는 쓰이지 않아요. ‘세부 공개’에 동의했을 때만 방 사람들에게 보여요. 이름·연락처 같은 개인정보는 적지 마세요.</p>
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      <nav style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: 'var(--paper)', borderTop: '2px solid var(--ink)', padding: '10px 18px calc(10px + env(safe-area-inset-bottom))' }}>
        <div className="row" style={{ maxWidth: 444, margin: '0 auto' }}>
          <button className="btn ghost sm" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>← 이전</button>
          {q.kind !== 'text' && !complete(q, answers[q.id]) && (
            <button className="btn ghost sm" onClick={() => setAnswer(q.id, { kind: 'skip' }, true)}>건너뛰기</button>
          )}
          <span className="spacer" />
          {isLast
            ? <button className="btn red" onClick={submit} disabled={submitting || !allDone}>{submitting ? '인쇄 중…' : '제출하고 표지 받기 →'}</button>
            : <button className="btn" onClick={() => setIdx((i) => Math.min(qs.length - 1, i + 1))} disabled={!complete(q, answers[q.id]) && q.kind !== 'text'}>다음 →</button>}
        </div>
        {err && <p className="small center" style={{ color: 'var(--red)', marginTop: 6 }}>{err}</p>}
        {isLast && !allDone && <p className="tiny center muted" style={{ marginTop: 6 }}>아직 안 고른 문항이 있어요. 위 눈금에서 회색 칸을 확인해 주세요. (건너뛰기도 응답으로 쳐요)</p>}
      </nav>
    </main>
  )
}

function sectionName(q: Question) {
  if (q.kind === 'trend') { const d = getPack().survey.domains.find((x) => x.id === q.domain)!; return `${d.emoji} ${d.label}` }
  if (q.kind === 'balance') return '⚖️ 밸런스 게임'
  if (q.kind === 'pick') return '🎯 고르기'
  return '✍️ TMI'
}

function Opt({ on, onClick, children, color = 'var(--ink)' }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      style={{ flex: 1, minHeight: 50, borderRadius: 14, border: '2px solid var(--ink)', fontWeight: 700, fontSize: 14, lineHeight: 1.2, padding: '6px 4px', background: on ? color : '#fff', color: on && (color === 'var(--ink)' || color === 'var(--cobalt)') ? '#fff' : 'var(--ink)', transition: 'transform .1s', transform: on ? 'translateY(-2px)' : undefined, boxShadow: on ? '2px 3px 0 var(--ink)' : undefined }}>
      {children}
    </button>
  )
}

function TrendCard({ q, a, onChange }: { q: TrendQuestion; a: AnswerValue | undefined; onChange: (v: AnswerValue) => void }) {
  const t: TrendAnswer | undefined = a?.kind === 'trend' ? a.v : undefined
  const img = IMAGES[q.id]
  const [imgOk, setImgOk] = useState(true)
  const set = (patch: Partial<TrendAnswer>) => {
    const base: TrendAnswer = t ? { ...t } : { a: 0 }
    const next = { ...base, ...patch } as TrendAnswer
    if (patch.a !== undefined) {
      // 인지도를 바꾸면 하위 답 초기화 (모르는 항목에 경험·선호가 남지 않게)
      if (patch.a === 0) { delete next.x; delete next.p; delete next.t; delete next.o }
      else delete next.c
    }
    onChange({ kind: 'trend', v: next })
  }
  const reach = q.reach === 'national' ? '전국구' : q.reach === 'generation' ? '세대 화제' : '마니아 픽'
  return (
    <article>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="aura-wrap" style={{ height: img?.fit === 'contain' && imgOk ? 236 : 168, display: 'grid', placeItems: 'center', borderBottom: '2px solid var(--ink)', background: '#fff' }}>
          {img && imgOk
            ? img.fit === 'contain'
              ? <>
                  {/* 포스터·커버는 잘리지 않게 통째로, 뒤에는 같은 그림을 흐리게 */}
                  <img src={img.url} alt="" aria-hidden referrerPolicy="no-referrer" style={{ position: 'absolute', inset: -20, width: 'calc(100% + 40px)', height: 'calc(100% + 40px)', objectFit: 'cover', filter: 'blur(18px) saturate(1.2)', opacity: 0.75 }} />
                  <img src={img.url} alt="" referrerPolicy="no-referrer" onError={() => setImgOk(false)} style={{ position: 'relative', height: 212, width: 'auto', maxWidth: '86%', objectFit: 'contain', borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,.28)' }} />
                </>
              : <img src={img.url} alt="" referrerPolicy="no-referrer" onError={() => setImgOk(false)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <><div className="aura" /><span className="sticker" style={{ fontSize: 84 }}>{q.emoji}</span></>}
          <span className="vinyl" style={{ position: 'absolute', top: 12, right: 12, ['--c' as string]: q.reach === 'niche' ? 'var(--lilac)' : q.reach === 'generation' ? 'var(--mint)' : 'var(--yellow)', ['--rot' as string]: '5deg' }}>{reach}</span>
        </div>
        <div style={{ padding: '14px 16px 16px' }}>
          <h2 className="head" style={{ fontSize: 26, lineHeight: 1.2 }}>{q.title}</h2>
          <p style={{ marginTop: 6, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-2)' }}>{q.blurb}</p>
          {q.origin && <p className="origin-chip">📍 {q.origin}</p>}
          {img && imgOk && <a className="micro" href={img.source} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 6, textTransform: 'none' }}>{img.credit}</a>}
        </div>
      </div>

      <div className="col" style={{ gap: 14, marginTop: 16 }}>
        <div>
          <p className="micro" style={{ marginBottom: 6 }}>A · 이거 알아요?</p>
          <div className="row" style={{ gap: 6 }}>
            <Opt on={t?.a === 0} onClick={() => set({ a: 0 })}>처음 본다</Opt>
            <Opt on={t?.a === 1} onClick={() => set({ a: 1 })}>들어봤다</Opt>
            <Opt on={t?.a === 2} onClick={() => set({ a: 2 })}>잘 안다</Opt>
          </div>
        </div>
        {t && t.a === 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="micro" style={{ marginBottom: 6 }}>B · 방금 알게 됐는데…</p>
            <div className="row" style={{ gap: 6 }}>
              <Opt on={t.c === true} color="var(--pink)" onClick={() => set({ c: true })}>오 궁금하다</Opt>
              <Opt on={t.c === false} color="var(--paper-2)" onClick={() => set({ c: false })}>딱히?</Opt>
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>모른다고 감점되는 건 없어요. 모르는 건 ‘싫어함’으로 계산하지 않아요.</p>
          </motion.div>
        )}
        {t && t.a > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="col" style={{ gap: 14 }}>
            <div>
              <p className="micro" style={{ marginBottom: 6 }}>B · 직접 {q.verb.replace(/다$/, '')}나요?</p>
              <div className="row" style={{ gap: 6 }}>
                <Opt on={t.x === true} color="var(--red)" onClick={() => set({ x: true })}>네, {q.verb}</Opt>
                <Opt on={t.x === false} color="var(--paper-2)" onClick={() => set({ x: false })}>아직 안 해봤다</Opt>
              </div>
            </div>
            <div>
              <p className="micro" style={{ marginBottom: 6 }}>C · 내 취향은</p>
              <div className="row" style={{ gap: 6 }}>
                <Opt on={t.p === 1} color="var(--pink)" onClick={() => set({ p: 1 })}>좋아한다 💗</Opt>
                <Opt on={t.p === 0} color="var(--paper-2)" onClick={() => set({ p: 0 })}>관심 없다</Opt>
                <Opt on={t.p === -1} color="var(--cobalt)" onClick={() => set({ p: -1 })}>취향 아님</Opt>
              </div>
            </div>
            {q.extra === 'timing' && (
              <div>
                <p className="micro" style={{ marginBottom: 6 }}>D · 언제부터 관심?</p>
                <div className="row" style={{ gap: 6 }}>
                  <Opt on={t.t === 'early'} color="var(--yellow)" onClick={() => set({ t: 'early' })}>유행 전부터</Opt>
                  <Opt on={t.t === 'late'} color="var(--mint)" onClick={() => set({ t: 'late' })}>유행 보고</Opt>
                  <Opt on={t.t === 'never'} color="var(--paper-2)" onClick={() => set({ t: 'never' })}>유행해도 무관심</Opt>
                </div>
              </div>
            )}
            {q.extra === 'opinion' && (
              <div>
                <p className="micro" style={{ marginBottom: 6 }}>D · 솔직히 이 유행은</p>
                <div className="row" style={{ gap: 6 }}>
                  <Opt on={t.o === 'worthy'} color="var(--yellow)" onClick={() => set({ o: 'worthy' })}>뜰 만했다 👍</Opt>
                  <Opt on={t.o === 'why'} color="var(--lilac)" onClick={() => set({ o: 'why' })}>왜 뜬 거지? 🤔</Opt>
                </div>
              </div>
            )}
          </motion.div>
        )}
        {t && q.fact && (
          <motion.aside className="fact" initial={{ opacity: 0, y: 10, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.15 }}>
            <p className="micro">💡 알고 있었어?</p>
            <div className="fact-stat">{q.fact.stat}</div>
            <p className="fact-text">{q.fact.text}</p>
            {q.fact.url
              ? <a className="micro fact-src" href={q.fact.url} target="_blank" rel="noreferrer">{q.origin ? '' : '출처: '}{q.fact.source}</a>
              : <span className="micro fact-src">{q.origin ? '' : '출처: '}{q.fact.source}</span>}
          </motion.aside>
        )}
      </div>
    </article>
  )
}
