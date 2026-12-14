// 발표 모드: 16:9 무대를 화면에 맞춰 확대. 진행자가 ←/→, Space(공개), P(자동 넘김), F(전체화면)로 진행
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useRoom } from '../lib/hooks.ts'
import { getPack } from '../packs/index.ts'
import { interpretGroup } from '../engine/groupText.ts'
import { TasteMap, TypeGrid } from '../components/GroupViz.tsx'
import { TypeArt, auraVars } from '../components/ui.tsx'
import { pct } from '../lib/format.ts'
import type { ItemStat, PublicGroup } from '../engine/group.ts'
import type { TrendQuestion } from '../engine/types.ts'

const W = 1600, H = 900
/** 긴 제목이 무대 밖으로 나가지 않게 글자 수로 크기 조절 (한글 1자 ≈ 1em) */
const fit = (text: string, max: number, width = 1360) => Math.min(max, Math.floor(width / Math.max(1, [...text].length * 0.92)))

interface Slide { key: string; steps: number; render: (step: number) => ReactNode; bg?: string; fg?: string }

function Big({ children, size = 120, color }: { children: ReactNode; size?: number; color?: string }) {
  return <div className="num" style={{ fontSize: size, color }}>{children}</div>
}
function Kicker({ children }: { children: ReactNode }) {
  return <div className="mono" style={{ fontSize: 20, letterSpacing: '.1em', textTransform: 'uppercase', opacity: 0.8 }}>{children}</div>
}
function Pop({ show, children, delay = 0 }: { show: boolean; children: ReactNode; delay?: number }) {
  return <AnimatePresence>{show && <motion.div initial={{ opacity: 0, scale: 0.7, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16, delay }}>{children}</motion.div>}</AnimatePresence>
}

/** 4지선다 퀴즈 보기: 정답 + 다른 3개 (결정적으로 섞기) */
function quizOptions(answer: ItemStat, pool: ItemStat[]): ItemStat[] {
  const others = pool.filter((p) => p.qid !== answer.qid).slice(0, 3)
  const all = [answer, ...others]
  return all.sort((a, b) => a.qid.localeCompare(b.qid))
}

function buildSlides(roomName: string, emblem: string, group: PublicGroup): Slide[] {
  const pack = getPack()
  const { stats, people } = group
  const gi = interpretGroup(pack.survey, stats, pack.group)
  const slides: Slide[] = []
  const aw = gi.ctx.awAvg as number, ex = gi.ctx.exAvg as number

  slides.push({ key: 'intro', steps: 1, bg: 'var(--ink)', fg: 'var(--paper)', render: (s) => (
    <div style={{ textAlign: 'center' }}>
      <Kicker>2026 CULTURE DNA · 연말 특집쇼</Kicker>
      <motion.h1 className="disp" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ fontSize: 150, marginTop: 30, lineHeight: 0.95 }}>같은 시대,<br /><span style={{ color: 'var(--yellow)' }}>다른 세계.</span></motion.h1>
      <Pop show={s >= 1}><p style={{ fontSize: 40, marginTop: 40, fontWeight: 700 }}>{emblem} {roomName} · {stats.memberCount}명의 2026년 분석 결과</p></Pop>
    </div>
  ) })

  if (!stats.small) {
    slides.push({ key: 'radar', steps: 2, bg: 'var(--yellow)', render: (s) => (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center', width: '100%' }}>
        <div><Kicker>FACT No.1 · 방 평균</Kicker><h2 className="head" style={{ fontSize: 56, marginTop: 16 }}>우리는 올해 화제를<br />얼마나 알았을까?</h2></div>
        <div>
          <Pop show={s >= 1}><Big size={220}>{pct(aw)}</Big><p style={{ fontSize: 30, fontWeight: 700 }}>평균 인지도</p></Pop>
          <Pop show={s >= 2}><Big size={120} color="var(--red)">{pct(ex)}</Big><p style={{ fontSize: 26, fontWeight: 700 }}>그중 직접 해 본 비율</p></Pop>
        </div>
      </div>
    ) })
  }

  slides.push({ key: 'city', steps: 1, bg: 'var(--cobalt)', fg: '#fff', render: (s) => (
    <div style={{ maxWidth: 1200 }}>
      <Kicker>이 방이 하나의 도시라면</Kicker>
      <h2 className="disp" style={{ fontSize: fit(gi.city.name, 110, 1180), marginTop: 20 }}>{gi.city.name}</h2>
      <Pop show={s >= 1}><p style={{ fontSize: 36, lineHeight: 1.5, marginTop: 30, fontWeight: 600 }}>{gi.city.desc}</p></Pop>
    </div>
  ) })

  if (stats.topKnown[0]) {
    const ans = stats.topKnown[0]
    const opts = quizOptions(ans, [...stats.leastKnown, ...stats.topKnown.slice(1)])
    slides.push({ key: 'quiz-known', steps: 1, bg: 'var(--paper)', render: (s) => (
      <div style={{ width: '100%' }}>
        <Kicker>QUIZ 1 · 응답 분포 예측</Kicker>
        <h2 className="head" style={{ fontSize: 60, marginTop: 12 }}>이 방에서 <span className="hl">가장 많은 사람이 알고 있던</span> 유행은?</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 40 }}>
          {opts.map((o, i) => {
            const right = o.qid === ans.qid
            return (
              <div key={o.qid} className="card" style={{ padding: 26, fontSize: 34, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 18, background: s >= 1 ? (right ? 'var(--yellow)' : '#fff') : '#fff', opacity: s >= 1 && !right ? 0.45 : 1, transition: 'all .4s' }}>
                <span className="num" style={{ fontSize: 44 }}>{'ABCD'[i]}</span><span>{o.emoji} {o.title}</span>
                {s >= 1 && <span className="mono" style={{ marginLeft: 'auto', fontSize: 28 }}>{pct(o.awareRate)}</span>}
              </div>
            )
          })}
        </div>
      </div>
    ) })
  }

  if (stats.consensusLoved[0] || stats.topKnown[1]) {
    const it = stats.consensusLoved[0] ?? stats.topKnown[1]
    slides.push({ key: 'quiz-like', steps: 1, bg: 'var(--pink)', render: (s) => (
      <div style={{ textAlign: 'center' }}>
        <Kicker>QUIZ 2 · 숫자 맞히기</Kicker>
        <h2 className="head" style={{ fontSize: 64, marginTop: 14 }}>{it.emoji} ‘{it.title}’을(를) 아는 사람 중<br />좋아한다고 답한 비율은?</h2>
        <Pop show={s >= 1}><Big size={260}>{pct(it.likeRate)}</Big><p style={{ fontSize: 26 }}>아는 사람 {Math.round(it.awareRate * it.n)}명 기준</p></Pop>
      </div>
    ) })
  }

  if (stats.mostPolarizing[0]) {
    const it = stats.mostPolarizing[0]
    slides.push({ key: 'polar', steps: 1, bg: 'var(--ink)', fg: 'var(--paper)', render: (s) => (
      <div style={{ width: '100%', textAlign: 'center' }}>
        <Kicker>최대 호불호 격전지</Kicker>
        <h2 className="disp" style={{ fontSize: fit(it.emoji + ' ' + it.title, 120), marginTop: 16 }}>{it.emoji} {it.title}</h2>
        <Pop show={s >= 1}>
          <div style={{ display: 'flex', height: 90, marginTop: 50, borderRadius: 999, overflow: 'hidden', border: '3px solid var(--paper)' }}>
            <div style={{ width: pct(it.likeRate), background: 'var(--pink)', color: 'var(--ink)', display: 'grid', placeItems: 'center', fontSize: 36, fontWeight: 800 }}>💗 {pct(it.likeRate)}</div>
            <div style={{ flex: 1 }} />
            <div style={{ width: pct(it.dislikeRate), background: 'var(--cobalt)', display: 'grid', placeItems: 'center', fontSize: 36, fontWeight: 800 }}>🙅 {pct(it.dislikeRate)}</div>
          </div>
          <p style={{ fontSize: 28, marginTop: 20 }}>오늘 점심 토론 주제는 이걸로.</p>
        </Pop>
      </div>
    ) })
  }

  if (stats.knownNotTried[0]) {
    const it = stats.knownNotTried[0]
    slides.push({ key: 'gap', steps: 1, bg: 'var(--mint)', render: (s) => (
      <div style={{ width: '100%' }}>
        <Kicker>다 아는데 아무도 안 해 본</Kicker>
        <h2 className="disp" style={{ fontSize: fit(it.emoji + ' ' + it.title, 110), marginTop: 10 }}>{it.emoji} {it.title}</h2>
        <div style={{ display: 'flex', gap: 80, marginTop: 40 }}>
          <div><Big size={180}>{pct(it.awareRate)}</Big><p style={{ fontSize: 30, fontWeight: 700 }}>알고 있음</p></div>
          <Pop show={s >= 1}><div><Big size={180} color="var(--red)">{pct(it.triedRate)}</Big><p style={{ fontSize: 30, fontWeight: 700 }}>직접 해 봄</p></div></Pop>
        </div>
      </div>
    ) })
  }

  // 숫자로 보는 2026: 이 방에서 많이 아는 유행 중 '알고 있었어?' 숫자가 있는 것 3개
  const facts = [...stats.items].sort((a, b) => b.awareRate - a.awareRate)
    .map((it) => ({ it, q: pack.survey.questions.find((q) => q.id === it.qid) }))
    .filter((x): x is { it: ItemStat; q: TrendQuestion & { fact: NonNullable<TrendQuestion['fact']> } } => !!(x.q && x.q.kind === 'trend' && x.q.fact))
    .slice(0, 3)
  facts.forEach(({ it, q }, i) => {
    slides.push({ key: 'fact-' + q.id, steps: 1, bg: i % 2 ? 'var(--paper)' : 'var(--yellow)', render: (s) => (
      <div style={{ width: '100%', textAlign: 'center' }}>
        <Kicker>숫자로 보는 2026 · {i + 1}/{facts.length} · 이 숫자는 뭘까?</Kicker>
        <Big size={fit(q.fact.stat, 260, 1300)}>{q.fact.stat}</Big>
        <Pop show={s >= 1}>
          <h2 className="head" style={{ fontSize: fit(q.emoji + q.title, 64, 1300), marginTop: 10 }}>{q.emoji} {q.title}</h2>
          <p style={{ fontSize: 32, lineHeight: 1.5, marginTop: 14, fontWeight: 600 }}>{q.fact.text}</p>
          <p style={{ fontSize: 26, marginTop: 18 }}>우리 방은 <b>{pct(it.awareRate)}</b>가 알고, <b>{pct(it.triedRate)}</b>가 직접 해 봤어요.</p>
          {q.origin && <p style={{ fontSize: 24, marginTop: 14, fontWeight: 700 }}>📍 {q.origin}</p>}<p className="mono" style={{ fontSize: 16, marginTop: 18, opacity: 0.7 }}>{q.origin ? '' : '출처: '}{q.fact.source}</p>
        </Pop>
      </div>
    ) })
  })

  slides.push({ key: 'types', steps: 0, bg: 'var(--paper)', render: () => (
    <div style={{ width: '100%' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}><div><Kicker>16종 캐릭터 분포</Kicker><h2 className="head" style={{ fontSize: 48, marginTop: 6 }}>{gi.lines.distribution?.[0]}</h2></div></div>
      <div style={{ marginTop: 24 }}><TypeGrid group={group} big highlight={stats.distribution === 'concentrated' ? (gi.ctx.topType as string) : null} /></div>
    </div>
  ) })

  // 캐릭터 정체 맞히기: 공개 동의자 중 TMI 있거나 순서대로 최대 5명
  const guess = people.slice().sort((a, b) => (b.tmi ? 1 : 0) - (a.tmi ? 1 : 0) || a.id.localeCompare(b.id)).slice(0, Math.min(5, people.length))
  for (const p of guess) {
    const t = pack.types[p.code]
    slides.push({ key: 'guess-' + p.id, steps: 1, bg: t.color, fg: '#fff', render: (s) => (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 520px', gap: 60, alignItems: 'center', width: '100%' }}>
        <div>
          <Kicker>WHO AM I? · 캐릭터 정체 맞히기</Kicker>
          <h2 className="disp" style={{ fontSize: fit(t.name, 96, 860), marginTop: 14 }}>{t.name}</h2>
          <p style={{ fontSize: 30, marginTop: 16, fontWeight: 700 }}>“{t.oneLiner}”</p>
          {p.tmi && <p className="card" style={{ marginTop: 26, fontSize: 30, color: 'var(--ink)', display: 'inline-block' }}>힌트 · 올해의 TMI: “{p.tmi}”</p>}
          <Pop show={s >= 1}><div style={{ marginTop: 30, fontSize: 64, fontWeight: 900 }} className="head">정답은… {p.avatar} {p.nickname}!</div></Pop>
        </div>
        <div style={{ display: 'grid', placeItems: 'center' }}><TypeArt code={p.code} size={460} /></div>
      </div>
    ) })
  }

  // 의외의 조합
  const nm = (id: string) => people.find((p) => p.id === id)
  const pairs = [...stats.surprisePairs.slice(0, 1).map((p) => ({ p, label: '유형은 다른데 취향은 통하는 의외의 조합' })), ...stats.similarPairs.slice(0, 1).map((p) => ({ p, label: '이 방의 취향 쌍둥이' }))]
  for (const { p, label } of pairs) {
    const a = nm(p.a), b = nm(p.b)
    if (!a || !b) continue
    slides.push({ key: 'pair-' + p.a + p.b + label, steps: 1, bg: 'var(--lilac)', render: (s) => (
      <div style={{ textAlign: 'center', width: '100%' }}>
        <Kicker>{label}</Kicker>
        <div className="row" style={{ justifyContent: 'center', gap: 40, marginTop: 40 }}>
          {[a, b].map((x, i) => (
            <Pop key={x.id} show={s >= 1} delay={i * 0.2}>
              <div><div style={{ fontSize: 160 }}>{x.avatar}</div><div className="head" style={{ fontSize: 48 }}>{x.nickname}</div><div style={{ fontSize: 26 }}>{pack.types[x.code].name}</div></div>
            </Pop>
          ))}
        </div>
        <p style={{ fontSize: 30, marginTop: 30, fontWeight: 700 }}>취향 유사도 {Math.round(p.similarity * 100)}% · 같이 좋아한 것 {p.sharedLikes.length}개</p>
      </div>
    ) })
  }

  slides.push({ key: 'map', steps: 0, bg: 'var(--paper)', render: () => (
    <div style={{ width: '100%' }}><Kicker>취향 세계관 지도</Kicker><div style={{ marginTop: 16 }}><TasteMap group={group} height={720} /></div></div>
  ) })

  // 개인 캐릭터 순차 등장 (공개 동의자 전원, 한 장에 6명씩)
  for (let i = 0; i < people.length; i += 6) {
    const chunk = people.slice(i, i + 6)
    slides.push({ key: 'parade-' + i, steps: chunk.length, bg: 'var(--ink)', fg: 'var(--paper)', render: (s) => (
      <div style={{ width: '100%' }}>
        <Kicker>오늘의 표지 모델들 ({i + 1}–{i + chunk.length} / {people.length})</Kicker>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 22, marginTop: 24 }}>
          {chunk.map((p, k) => (
            <Pop key={p.id} show={s > k}>
              <div className="aura-wrap" style={{ borderRadius: 24, border: '3px solid var(--paper)', padding: 18, background: pack.types[p.code].color, color: '#fff', height: 330, ...auraVars(p.code) }}>
                <div className="aura" style={{ opacity: 0.6 }} />
                <div className="row" style={{ justifyContent: 'space-between' }}><span style={{ fontSize: 44 }}>{p.avatar}</span><span className="num" style={{ fontSize: 44 }}>{p.code}</span></div>
                <div className="head" style={{ fontSize: 30, marginTop: 6 }}>{p.nickname}</div>
                <div className="disp" style={{ fontSize: 38, marginTop: 8 }}>{pack.types[p.code].emoji} {pack.types[p.code].name}</div>
                <p style={{ fontSize: 18, marginTop: 10, fontWeight: 600 }}>{pack.types[p.code].oneLiner}</p>
              </div>
            </Pop>
          ))}
        </div>
      </div>
    ) })
  }

  slides.push({ key: 'final', steps: 1, bg: 'var(--red)', fg: '#fff', render: (s) => (
    <div style={{ textAlign: 'center', width: '100%' }}>
      <Kicker>FINAL · 단체 표지</Kicker>
      <h2 className="disp" style={{ fontSize: fit(emblem + ' ' + roomName, 120), marginTop: 16 }}>{emblem} {roomName}</h2>
      <div style={{ fontSize: 64, marginTop: 20, letterSpacing: 6 }}>{people.map((p) => p.avatar).join('')}{group.anonymousCount ? ' ' + '⚪'.repeat(Math.min(group.anonymousCount, 10)) : ''}</div>
      <Pop show={s >= 1}><p className="head" style={{ fontSize: 54, marginTop: 30 }}>같은 2026년, {Object.keys(stats.typeCounts).length}개의 다른 세계에서 살았습니다.</p><p style={{ fontSize: 26, marginTop: 14 }}>메리 크리스마스 🎄 · 2027년에 또 만나요</p></Pop>
    </div>
  ) })
  return slides
}

export default function Show() {
  const { code = '' } = useParams()
  const { snap, error } = useRoom(code)
  const [i, setI] = useState(0)
  const [step, setStep] = useState(0)
  const [auto, setAuto] = useState(false)
  const [scale, setScale] = useState(1)
  const [hud, setHud] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const slides = useMemo(() => (snap?.group ? buildSlides(snap.room.name, snap.room.emblem, snap.group) : []), [snap])

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H))
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [])

  const next = useCallback(() => {
    const s = slides[i]
    if (!s) return
    if (step < s.steps) setStep(step + 1)
    else if (i < slides.length - 1) { setI(i + 1); setStep(0) }
  }, [slides, i, step])
  const prev = useCallback(() => { if (step > 0) setStep(0); else if (i > 0) { setI(i - 1); setStep(0) } }, [i, step])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev()
      else if (e.key.toLowerCase() === 'p') setAuto((a) => !a)
      else if (e.key.toLowerCase() === 'f') (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen())?.catch(() => {})
      else if (e.key.toLowerCase() === 'h') setHud((v) => !v)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [next, prev])
  useEffect(() => { if (!auto) return; const t = setInterval(next, 4500); return () => clearInterval(t) }, [auto, next])

  if (error) return <main className="page"><p style={{ color: 'var(--red)' }}>{error}</p></main>
  if (!snap) return <main className="page"><p className="muted">무대 준비 중…</p></main>
  if (!snap.me?.isHost && !snap.group) return <main className="page"><p>아직 결과가 공개되지 않았어요.</p></main>
  if (!slides.length) return <main className="page"><p>제출한 사람이 있어야 쇼를 시작할 수 있어요.</p><Link className="btn" to={`/r/${code}`}>로비로</Link></main>
  const s = slides[i]

  return (
    <div ref={ref} onClick={next} style={{ position: 'fixed', inset: 0, background: '#0e0e10', display: 'grid', placeItems: 'center', overflow: 'hidden', cursor: 'pointer' }}>
      <div style={{ width: W, height: H, position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: 'center' }}>
        <AnimatePresence mode="wait">
          <motion.div key={s.key} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.35 }}
            className="aura-wrap" style={{ position: 'absolute', inset: 0, background: s.bg, color: s.fg ?? 'var(--ink)', padding: '80px 110px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {s.render(step)}
            <div className="mono" style={{ position: 'absolute', left: 40, bottom: 28, fontSize: 16, opacity: 0.6 }}>2026 CULTURE DNA · {snap.room.name}</div>
            <div className="mono" style={{ position: 'absolute', right: 40, bottom: 28, fontSize: 16, opacity: 0.6 }}>{String(i + 1).padStart(2, '0')} / {slides.length}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      {hud && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', bottom: 14, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, background: 'rgba(14,14,16,.85)', padding: 8, borderRadius: 999, color: '#fff', fontSize: 13, alignItems: 'center' }}>
          <button className="btn sm" style={{ background: '#fff', color: 'var(--ink)' }} onClick={prev}>← 이전</button>
          <button className="btn sm red" onClick={next}>{step < s.steps ? '공개 ✦' : '다음 →'}</button>
          <button className="btn sm" style={{ background: '#fff', color: 'var(--ink)' }} onClick={() => setAuto(!auto)}>{auto ? '⏸ 일시정지' : '▶ 자동'}</button>
          <button className="btn sm" style={{ background: '#fff', color: 'var(--ink)' }} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen())?.catch(() => {})}>⛶ 전체화면</button>
          <Link className="btn sm" style={{ background: '#fff', color: 'var(--ink)' }} to={`/r/${code}/room`}>나가기</Link>
          <span style={{ opacity: 0.6, padding: '0 6px' }}>←/→ · Space 공개 · P 자동 · F 전체 · H 숨기기</span>
        </div>
      )}
    </div>
  )
}
