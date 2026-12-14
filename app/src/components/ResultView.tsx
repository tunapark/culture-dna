import { useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { domToPng } from 'modern-screenshot'
import { getPack } from '../packs/index.ts'
import type { PersonalResult } from '../engine/types.ts'
import { interpret } from '../engine/interpret.ts'
import { AxisBars, Barcode, Disclaimer, DomainCols, TypeArt, auraVars, toDomainCols } from './ui.tsx'
import { issueNo, pct } from '../lib/format.ts'

export function relations(code: string) {
  const flip = (i: number) => code.split('').map((c, k) => (k === i ? ({ D: 'W', W: 'D', Y: 'Q', Q: 'Y', O: 'M', M: 'O', L: 'A', A: 'L' } as Record<string, string>)[c] : c)).join('')
  const opposite = code.split('').map((c) => ({ D: 'W', W: 'D', Y: 'Q', Q: 'Y', O: 'M', M: 'O', L: 'A', A: 'L' } as Record<string, string>)[c]).join('')
  return {
    bestie: { code: flip(0), why: '취향 결은 같은데 한 명은 직접 가고 한 명은 리뷰를 읽어 줘요. 같이 다니면 완벽한 콤비.' },
    twin: { code: flip(3), why: '보는 눈과 움직이는 방식이 같고, 고르는 장소만 광장과 골목으로 달라요. 서로의 추천 리스트를 바꿔 보세요.' },
    opposite: { code: opposite, why: '네 글자가 전부 반대. 대화가 끊기지 않는 이유는 서로가 모르는 세계를 하나씩 들고 있어서예요.' },
  }
}

function Sec({ no, title, children }: { no: string; title: string; children: ReactNode }) {
  return (
    <motion.section className="sec" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.45 }}>
      <div className="sec-head"><span className="no">{no}</span><h2>{title}</h2></div>
      {children}
    </motion.section>
  )
}

export function Cover({ code, nickname, roomName, small = false }: { code: string; nickname: string; roomName?: string; small?: boolean }) {
  const t = getPack().types[code]
  const n = issueNo(code)
  const dark = ['#1d3557', '#264653', '#3d405b', '#6a4c93', '#7b2cbf', '#2b9348', '#0f7173', '#588157', '#9c6644', '#b5651d', '#d7263d'].includes(t.color.toLowerCase())
  return (
    <div className="aura-wrap" style={{ borderRadius: 28, border: '2px solid var(--ink)', background: t.color, color: dark ? '#fff' : 'var(--ink)', padding: small ? 16 : '20px 18px 18px', ...auraVars(code) }}>
      <div className="aura" style={{ opacity: 0.55 }} />
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div className="num" style={{ fontSize: small ? 30 : 40, lineHeight: 0.85 }}>CULTURE<br />DNA<span style={{ fontSize: '0.5em' }}>/26</span></div>
        <div className="micro" style={{ color: 'inherit', textAlign: 'right' }}>VOL.2026<br />No.{String(n).padStart(2, '0')} / 16<br />{roomName ? roomName.slice(0, 14) : 'YEAR-END'}</div>
      </div>
      <div className="row" style={{ gap: 6, marginTop: 14 }}>
        {code.split('').map((c, i) => (
          <motion.span key={i} initial={{ y: -30, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: [-4, 3, -2, 5][i] }} transition={{ delay: 0.15 * i, type: 'spring', stiffness: 260, damping: 14 }}
            className="num" style={{ display: 'inline-grid', placeItems: 'center', width: small ? 40 : 52, height: small ? 46 : 60, background: '#fff', color: 'var(--ink)', border: '2px solid var(--ink)', borderRadius: 10, fontSize: small ? 30 : 40, boxShadow: '2px 3px 0 var(--ink)' }}>{c}</motion.span>
        ))}
      </div>
      <p className="micro" style={{ color: 'inherit', marginTop: 12 }}>this issue's cover star · <b style={{ fontSize: 12 }}>{nickname}</b></p>
      <h1 className="disp" style={{ fontSize: small ? 34 : 46, marginTop: 4, lineHeight: 1.02 }}>{t.name}</h1>
      <div style={{ display: 'grid', placeItems: 'center', margin: small ? '10px 0' : '14px 0' }}><TypeArt code={code} size={small ? 150 : 220} /></div>
      <p style={{ fontSize: small ? 14 : 17, fontWeight: 700, lineHeight: 1.45 }}>“{t.oneLiner}”</p>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 12, alignItems: 'flex-end' }}>
        <span className="micro" style={{ color: 'inherit', opacity: 0.85 }}>오락용 문화생활 해석<br />심리 진단 아님</span>
        <Barcode text={`CDNA-26-${code}`} w={70} h={22} />
      </div>
    </div>
  )
}

export function ShareCard({ code, nickname, result }: { code: string; nickname: string; result: PersonalResult }) {
  const t = getPack().types[code]
  const rules = getPack().rules
  return (
    <div style={{ width: 360, padding: 14, background: 'var(--paper)', borderRadius: 24 }}>
      <Cover code={code} nickname={nickname} small />
      <div className="bento" style={{ marginTop: 8, gridAutoRows: 64 }}>
        {result.axes.map((a) => {
          const def = rules.axes.find((x) => x.id === a.id)!
          const pos = a.score >= 50
          return (
            <div key={a.id} style={{ padding: 10, background: pos ? '#fff' : 'var(--paper-2)' }}>
              <div className="b-lbl">{pos ? def.pos.label : def.neg.label}</div>
              <div className="b-big" style={{ fontSize: 30 }}>{pos ? def.pos.letter : def.neg.letter}<span style={{ fontSize: 14 }}> {Math.round(pos ? a.score : 100 - a.score)}%</span></div>
            </div>
          )
        })}
      </div>
      <p style={{ fontSize: 13, fontWeight: 700, marginTop: 10, textAlign: 'center' }}>{t.shareCopy}</p>
      <p className="micro" style={{ textAlign: 'center', marginTop: 6 }}>2026 CULTURE DNA · 같은 시대, 다른 세계</p>
    </div>
  )
}

export default function ResultView({ result, nickname, roomName, roomCtx, isMine, surveySeconds }: {
  result: PersonalResult; nickname: string; roomName?: string; roomCtx?: Record<string, number> | null; isMine: boolean; surveySeconds?: number | null
}) {
  const pack = getPack()
  const t = pack.types[result.code]
  const it = interpret(pack.survey, result, pack.phrases, roomCtx ?? undefined)
  const m = result.metrics
  const rel = relations(result.code)
  const cardRef = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)
  const low = m.trendCount < 10

  async function saveCard() {
    if (!cardRef.current) return
    setSaving(true)
    try {
      const url = await domToPng(cardRef.current, { scale: 3, backgroundColor: '#f4f2ec' })
      const blob = await (await fetch(url)).blob()
      const file = new File([blob], `culture-dna-${result.code}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: t.shareCopy })
      else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click() }
    } catch { /* 사용자가 공유 취소 */ } finally { setSaving(false) }
  }

  return (
    <div>
      <Cover code={result.code} nickname={nickname} roomName={roomName} />
      {low && <p className="notice" style={{ marginTop: 12 }}>답한 트렌드 문항이 {m.trendCount}개라 해석이 조심스러워요. 건너뛴 문항이 많으면 결과가 중간값 쪽으로 모여요.</p>}

      <Sec no="01" title={`${nickname}의 2026 요약`}>
        <p className="quote">{it.headline[0]}</p>
        <div className="bento" style={{ marginTop: 16 }}>
          <div className="b-half" style={{ background: 'var(--yellow)' }}><div className="b-lbl">문화 레이더 수신율</div><div className="b-big">{pct(m.awareness)}</div></div>
          <div className="b-half" style={{ background: 'var(--red)', color: '#fff' }}><div className="b-lbl" style={{ color: '#fff' }}>아는 것 중 직접 경험</div><div className="b-big">{pct(m.experience)}</div></div>
          <div className="b-half"><div className="b-lbl">아는 것 중 좋아함</div><div className="b-big">{pct(m.likeRate)}</div></div>
          <div className="b-half" style={{ background: 'var(--lilac)' }}><div className="b-lbl">모르는 것 중 궁금함</div><div className="b-big">{pct(m.curiosityRate)}</div></div>
          {surveySeconds ? <div className="b-wide" style={{ background: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><div className="b-lbl" style={{ color: 'var(--paper)' }}>이 설문에 쓴 시간</div><div className="b-big" style={{ fontSize: 32 }}>{Math.floor(surveySeconds / 60)}분 {surveySeconds % 60}초</div></div> : null}
        </div>
        {it.summary.map((s, i) => <div className="obs" key={i}><span className="n">{i + 1}</span><p>{s}</p></div>)}
      </Sec>

      <Sec no="02" title={`${result.code}를 만든 네 개의 축`}>
        <AxisBars axes={result.axes} />
        <div style={{ marginTop: 14 }}>{it.axis.map((s, i) => <p key={i} className="small" style={{ lineHeight: 1.6, marginTop: 6 }}>✦ {s}</p>)}</div>
        <p className="tiny muted" style={{ marginTop: 10 }}>인지도는 축이 아니에요. 많이 안다고 특정 글자가 나오지 않도록, 축은 ‘아는 것 중 해 본 비율’, ‘아는 것에 대한 호감’, ‘관심의 분포’, ‘좋아한 것의 대중성’으로 계산해요.</p>
      </Sec>

      <Sec no="03" title="분야별 인지도·경험률">
        <DomainCols domains={toDomainCols(m.domains)} />
        <div style={{ marginTop: 14 }}>{[...it.domain, ...it.gap].map((s, i) => <div className="obs" key={i}><span className="n">{['A', 'B', 'C', 'D'][i]}</span><p>{s}</p></div>)}</div>
      </Sec>

      {it.items.length > 0 && (
        <Sec no="04" title="의외의 응답 하이라이트">
          <div className="col" style={{ gap: 10 }}>
            {it.items.map((h) => (
              <div key={h.qid} className="card flat" style={{ display: 'grid', gridTemplateColumns: '44px 1fr', gap: 10, alignItems: 'start', padding: 12 }}>
                <span className="sticker" style={{ fontSize: 34 }}>{h.emoji}</span>
                <p style={{ fontSize: 15, lineHeight: 1.55 }}>{h.text}</p>
              </div>
            ))}
          </div>
        </Sec>
      )}

      <Sec no="05" title={`${t.name} 해설`}>
        <p style={{ fontSize: 16, lineHeight: 1.75 }}>{t.detail}</p>
        <div className="bento" style={{ marginTop: 16, gridAutoRows: 'auto' }}>
          <div className="b-wide" style={{ background: '#fff' }}>
            <div className="b-lbl">대표 행동 패턴</div>
            <ul style={{ marginTop: 6, paddingLeft: 18, lineHeight: 1.7 }}>{t.behaviors.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
          <div className="b-wide" style={{ background: 'var(--pink)' }}>
            <div className="b-lbl">공감 주의 · 이런 특징</div>
            <ul style={{ marginTop: 6, paddingLeft: 18, lineHeight: 1.7 }}>{t.quirks.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
        </div>
        <h3 className="head" style={{ fontSize: 17, marginTop: 20 }}>다른 유형과의 관계</h3>
        <div className="col" style={{ marginTop: 8 }}>
          {([['찰떡 콤비', rel.bestie], ['평행이론 닮은꼴', rel.twin], ['정반대 (그래서 재밌는)', rel.opposite]] as const).map(([label, r]) => (
            <div key={label} className="row" style={{ alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <span className="sticker" style={{ fontSize: 30 }}>{pack.types[r.code].emoji}</span>
              <div><div className="micro">{label} · {r.code}</div><div style={{ fontWeight: 800 }}>{pack.types[r.code].name}</div><p className="small muted" style={{ marginTop: 2, lineHeight: 1.5 }}>{r.why}</p></div>
            </div>
          ))}
        </div>
      </Sec>

      {it.room.length > 0 && (
        <Sec no="06" title="이 방 안에서 나는">
          {it.room.map((s, i) => <div className="obs" key={i}><span className="n">{i + 1}</span><p>{s}</p></div>)}
        </Sec>
      )}

      <Sec no={it.room.length ? '07' : '06'} title="공유용 표지">
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <div ref={cardRef}><ShareCard code={result.code} nickname={nickname} result={result} /></div>
        </div>
        {isMine && <button className="btn red block" style={{ marginTop: 14 }} onClick={saveCard} disabled={saving}>{saving ? '인쇄 중…' : '📸 이미지로 저장·공유'}</button>}
      </Sec>
      <Disclaimer style={{ marginTop: 10 }} />
    </div>
  )
}
