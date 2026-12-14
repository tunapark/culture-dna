// 방 전체 결과 시각화 컴포넌트 (방 결과 페이지와 발표 모드가 공유)
import type { CSSProperties } from 'react'
import { getPack } from '../packs/index.ts'
import type { GroupStats, ItemStat, PublicGroup, PublicPerson } from '../engine/group.ts'
import { pct } from '../lib/format.ts'

const ROWS = ['DY', 'DQ', 'WY', 'WQ']
const COLS = ['OL', 'OA', 'ML', 'MA']

export function TypeGrid({ group, big = false, highlight }: { group: PublicGroup; big?: boolean; highlight?: string | null }) {
  const pack = getPack()
  const { stats, people } = group
  const max = Math.max(1, ...Object.values(stats.typeCounts))
  if (!big) {
    // 휴대폰: 4×4 표 대신 3열 카드. 많은 유형부터, 사람은 별명까지 보여 준다.
    const codes = ROWS.flatMap((r) => COLS.map((c) => r + c))
      .sort((a, b) => (stats.typeCounts[b] ?? 0) - (stats.typeCounts[a] ?? 0))
    return (
      <div className="tgrid">
        {codes.map((code) => {
          const t = pack.types[code]
          const n = stats.typeCounts[code] ?? 0
          const who = people.filter((p) => p.code === code)
          const on = n > 0
          return (
            <div key={code} className={'tcard' + (on ? ' on' : '') + (highlight === code ? ' hl' : '')}
              style={on ? { background: `color-mix(in srgb, ${t.color} ${25 + (n / max) * 55}%, #fff)` } : undefined}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="tcard-emoji">{t.emoji}</span>
                <span className="num" style={{ fontSize: 26, opacity: on ? 1 : 0.25 }}>{n}</span>
              </div>
              <div className="mono" style={{ fontSize: 10, fontWeight: 700, marginTop: 4 }}>{code}</div>
              <div className="tcard-name">{t.name}</div>
              {who.length > 0 && <div className="tcard-who">{who.map((p) => <span key={p.id}>{p.avatar} {p.nickname}</span>)}</div>}
              {!on && <div className="micro" style={{ marginTop: 6 }}>미발견 종</div>}
            </div>
          )
        })}
      </div>
    )
  }
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: `${big ? 60 : 36}px repeat(4, 1fr)`, gap: big ? 10 : 6 }}>
        <span />
        {COLS.map((c) => <span key={c} className="micro center">{c[0] === 'O' ? '뷔페' : '한우물'}·{c[1] === 'L' ? '광장' : '골목'}</span>)}
        {ROWS.map((r) => [
          <span key={r} className="micro" style={{ alignSelf: 'center' }}>{r[0] === 'D' ? '직접' : '관전'}<br />{r[1] === 'Y' ? '호감' : '검수'}</span>,
          ...COLS.map((c) => {
            const code = r + c
            const t = pack.types[code]
            const n = stats.typeCounts[code] ?? 0
            const who = people.filter((p) => p.code === code)
            const on = n > 0
            const hl = highlight === code
            return (
              <div key={code} style={{
                position: 'relative', minHeight: big ? 128 : 88, borderRadius: 16, padding: big ? 12 : 8,
                border: on ? '2px solid var(--ink)' : '1.5px dashed var(--ink-3)',
                background: on ? `color-mix(in srgb, ${t.color} ${20 + (n / max) * 60}%, #fff)` : 'transparent',
                boxShadow: hl ? '0 0 0 4px var(--yellow), 4px 4px 0 var(--ink)' : on ? '2px 2px 0 var(--ink)' : undefined,
                transform: hl ? 'scale(1.04)' : undefined, transition: 'transform .3s',
              }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="mono" style={{ fontSize: big ? 12 : 10, fontWeight: 600 }}>{code}</span>
                  <span className="num" style={{ fontSize: big ? 36 : 24, opacity: on ? 1 : 0.25 }}>{n}</span>
                </div>
                <div style={{ fontWeight: 800, fontSize: big ? 15 : 11.5, lineHeight: 1.25, marginTop: 2, opacity: on ? 1 : 0.45 }}>{t.emoji} {t.name}</div>
                <div style={{ marginTop: 4, fontSize: big ? 20 : 15, lineHeight: 1 }}>{who.map((p) => <span key={p.id} title={p.nickname}>{p.avatar}</span>)}</div>
                {!on && <span className="micro" style={{ position: 'absolute', bottom: 6, right: 8 }}>미발견 종</span>}
              </div>
            )
          }),
        ])}
      </div>
    </div>
  )
}

/** 축별 1차원 분포: 각자의 위치를 점으로 (공개 동의자는 아바타, 나머지는 회색 점) */
export function AxisStrips({ group, big = false }: { group: PublicGroup; big?: boolean }) {
  const pack = getPack()
  return (
    <div className="col" style={{ gap: big ? 26 : 18 }}>
      {pack.rules.axes.map((ax) => {
        const avg = group.stats.axisAvg.find((a) => a.id === ax.id)?.score ?? 50
        const pts = group.people.map((p) => ({ p, s: p.axes.find((a) => a.id === ax.id)?.score ?? 50 }))
        return (
          <div key={ax.id}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: big ? 16 : 13, fontWeight: 800 }}>
              <span>{ax.pos.letter} {ax.pos.label}</span><span className="micro">방 평균 {Math.round(avg)}</span><span>{ax.neg.label} {ax.neg.letter}</span>
            </div>
            <div style={{ position: 'relative', height: big ? 52 : 40, marginTop: 6, borderRadius: 999, border: '2px solid var(--ink)', background: 'linear-gradient(90deg, var(--yellow), #fff 50%, var(--lilac))' }}>
              <div style={{ position: 'absolute', left: '50%', top: -4, bottom: -4, borderLeft: '2px dashed var(--ink-3)' }} />
              <div title="방 평균" style={{ position: 'absolute', left: `${100 - avg}%`, top: -8, bottom: -8, width: 4, marginLeft: -2, background: 'var(--red)', borderRadius: 2 }} />
              {pts.map(({ p, s }, i) => (
                <span key={p.id} title={`${p.nickname} ${Math.round(s)}`} style={{ position: 'absolute', left: `calc(${100 - s}% - ${big ? 14 : 11}px)`, top: (i % 2) * (big ? 14 : 10) + 2, fontSize: big ? 24 : 18, filter: 'drop-shadow(0 1px 0 #fff)' }}>{p.avatar}</span>
              ))}
            </div>
          </div>
        )
      })}
      {group.anonymousCount > 0 && <p className="tiny muted">공개하지 않은 {group.anonymousCount}명은 평균에만 들어가 있어요.</p>}
    </div>
  )
}

/** 취향 세계관 지도: 응답 벡터 PCA 2D. 가까울수록 취향이 비슷 */
export function TasteMap({ group, height = 420, me }: { group: PublicGroup; height?: number; me?: string | null }) {
  const pack = getPack()
  const byId = new Map(group.people.map((p) => [p.id, p]))
  const pad = 40
  return (
    <div style={{ position: 'relative', height, borderRadius: 24, border: '2px solid var(--ink)', background: '#fff', overflow: 'hidden' }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }} aria-hidden>
        {[0.2, 0.4, 0.6, 0.8].map((r) => <ellipse key={r} cx="50%" cy="50%" rx={`${r * 55}%`} ry={`${r * 50}%`} fill="none" stroke="#0e0e10" strokeOpacity=".08" strokeWidth="1.5" />)}
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#0e0e10" strokeOpacity=".08" />
        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#0e0e10" strokeOpacity=".08" />
      </svg>
      {group.stats.map.map((pt) => {
        const p = byId.get(pt.id)
        const t = p ? pack.types[p.code] : null
        const style: CSSProperties = { position: 'absolute', left: `calc(${pad}px + ${(pt.x + 1) / 2} * (100% - ${pad * 2}px))`, top: `calc(${pad}px + ${(pt.y + 1) / 2} * (100% - ${pad * 2}px))`, transform: 'translate(-50%, -50%)', textAlign: 'center' }
        if (!p) return <span key={pt.id} style={{ ...style, width: 12, height: 12, borderRadius: 99, background: 'var(--ink-3)' }} title="비공개 참가자" />
        return (
          <div key={pt.id} style={style}>
            <div style={{ width: 40, height: 40, borderRadius: 99, display: 'grid', placeItems: 'center', fontSize: 22, background: t!.color, border: '2px solid var(--ink)', boxShadow: me === p.id ? '0 0 0 4px var(--yellow)' : '2px 2px 0 var(--ink)' }}>{p.avatar}</div>
            <div style={{ fontSize: 11, fontWeight: 800, marginTop: 2, background: 'rgba(255,255,255,.85)', borderRadius: 4, padding: '0 3px', whiteSpace: 'nowrap' }}>{p.nickname}</div>
          </div>
        )
      })}
      <span className="micro" style={{ position: 'absolute', left: 12, bottom: 10 }}>가까울수록 비슷한 취향 · 응답 벡터 2D 투영(PCA)</span>
    </div>
  )
}

export function ItemBars({ items, mode }: { items: ItemStat[]; mode: 'aware' | 'gap' | 'polar' | 'loved' | 'least' }) {
  if (!items.length) return <p className="small muted">표본이 부족해요 (문항당 3명 이상 필요).</p>
  return (
    <ol className="col" style={{ listStyle: 'none', gap: 10 }}>
      {items.map((it, i) => (
        <li key={it.qid}>
          <div className="row" style={{ gap: 8 }}>
            <span className="num" style={{ fontSize: 22, width: 22 }}>{i + 1}</span>
            <span style={{ fontSize: 18 }}>{it.emoji}</span>
            <b style={{ fontSize: 14 }}>{it.title}</b>
            <span className="spacer" />
            <span className="mono small">{mode === 'gap' ? `${pct(it.awareRate)} → ${pct(it.triedRate)}` : mode === 'polar' ? `💗${pct(it.likeRate)} / 🙅${pct(it.dislikeRate)}` : mode === 'loved' ? pct(it.likeRate) : pct(it.awareRate)}</span>
          </div>
          {mode === 'polar' ? (
            <div style={{ display: 'flex', height: 12, marginTop: 4, marginLeft: 30, border: '1.5px solid var(--ink)', borderRadius: 99, overflow: 'hidden' }}>
              <i style={{ width: pct(it.likeRate), background: 'var(--pink)' }} /><i style={{ flex: 1, background: '#fff' }} /><i style={{ width: pct(it.dislikeRate), background: 'var(--cobalt)' }} />
            </div>
          ) : mode === 'gap' ? (
            <div style={{ position: 'relative', height: 12, marginTop: 4, marginLeft: 30, border: '1.5px solid var(--ink)', borderRadius: 99, overflow: 'hidden', background: '#fff' }}>
              <i style={{ position: 'absolute', inset: 0, width: pct(it.awareRate), background: 'repeating-linear-gradient(-45deg, var(--yellow) 0 5px, #fff 5px 7px)' }} />
              <i style={{ position: 'absolute', inset: 0, width: pct(it.triedRate), background: 'var(--red)' }} />
            </div>
          ) : (
            <div style={{ height: 12, marginTop: 4, marginLeft: 30, border: '1.5px solid var(--ink)', borderRadius: 99, overflow: 'hidden', background: '#fff' }}>
              <i style={{ display: 'block', height: '100%', width: pct(mode === 'loved' ? it.likeRate : it.awareRate), background: mode === 'least' ? 'var(--lilac)' : mode === 'loved' ? 'var(--pink)' : 'var(--yellow)' }} />
            </div>
          )}
          <span className="micro" style={{ marginLeft: 30 }}>응답 {it.n}명</span>
        </li>
      ))}
    </ol>
  )
}

export function PairCard({ a, b, label, sub, tone = 'var(--mint)' }: { a: PublicPerson; b: PublicPerson; label: string; sub: string; tone?: string }) {
  return (
    <div className="card flat" style={{ background: tone, padding: 12 }}>
      <div className="micro">{label}</div>
      <div className="row" style={{ marginTop: 6, gap: 6 }}>
        <span style={{ fontSize: 26 }}>{a.avatar}</span><b>{a.nickname}</b><span className="mono">×</span><span style={{ fontSize: 26 }}>{b.avatar}</span><b>{b.nickname}</b>
      </div>
      <p className="small" style={{ marginTop: 4 }}>{sub}</p>
    </div>
  )
}

export function pairSub(stats: GroupStats, p: GroupStats['similarPairs'][number], kind: 'similar' | 'different' | 'surprise') {
  const title = (qid: string) => getPack().survey.questions.find((q) => q.id === qid)?.kind === 'trend' ? (getPack().survey.questions.find((q) => q.id === qid) as { title: string }).title : qid
  if (kind === 'similar') return `취향 유사도 ${Math.round(p.similarity * 100)}%${p.sharedLikes.length ? ` · 둘 다 좋아한 것: ${p.sharedLikes.slice(0, 2).map(title).join(', ')}` : ''}`
  if (kind === 'surprise') return `유형은 다른데 같이 좋아한 게 ${p.sharedLikes.length}개 (${p.sharedLikes.slice(0, 2).map(title).join(', ')}…)`
  void stats
  return `취향 유사도 ${Math.round(p.similarity * 100)}%${p.clashes.length ? ` · 정반대로 갈린 것: ${p.clashes.slice(0, 2).map(title).join(', ')}` : ''}`
}
