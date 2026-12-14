import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { getPack } from '../packs/index.ts'
import type { AxisResult, DomainStat } from '../engine/types.ts'
import { issueNo } from '../lib/format.ts'

export function Masthead({ right, to = '/' }: { right?: ReactNode; to?: string }) {
  return (
    <header className="masthead">
      <Link to={to} className="logo">CULTURE<br /><b>DNA</b>/26</Link>
      <div className="meta">{right ?? <>VOL.2026 · 연말 특별호<br />같은 시대, 다른 세계.</>}</div>
    </header>
  )
}

/** 결정적 가짜 바코드 */
export function Barcode({ text, w = 90, h = 28 }: { text: string; w?: number; h?: number }) {
  let x = 0, seed = 0
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) >>> 0
  const bars: [number, number][] = []
  while (x < w) {
    seed = (seed * 1103515245 + 12345) >>> 0
    const bw = 1 + (seed % 3)
    if ((seed >> 4) % 3 !== 0) bars.push([x, bw])
    x += bw + 1
  }
  return (
    <span className="barcode" aria-hidden>
      <svg width={w} height={h}>{bars.map(([bx, bw], i) => <rect key={i} x={bx} y={0} width={bw} height={h} fill="#0e0e10" />)}</svg>
      <small>{text}</small>
    </span>
  )
}

export function Ticker({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <div className={'ticker ' + className} aria-hidden>
      <div>{[...items, ...items].map((t, i) => <span key={i}>{t}</span>)}</div>
    </div>
  )
}

export function CrossTicker({ a, b }: { a: string[]; b: string[] }) {
  return (
    <div className="marquee-x" aria-hidden>
      <Ticker items={b} className="b" />
      <Ticker items={a} className="a" />
    </div>
  )
}

const PALETTE = ['#ff8fd1', '#7fd6ff', '#d4ff3a', '#b9a6ff', '#ff4a1c', '#2b3bff']
export function auraVars(code: string): CSSProperties {
  const t = getPack().types[code]
  const n = issueNo(code)
  return { ['--dna-1' as string]: t?.color ?? '#ff4a1c', ['--dna-2' as string]: PALETTE[n % 6], ['--dna-3' as string]: PALETTE[(n * 5 + 2) % 6] }
}

/**
 * 유형 일러스트: 기본 도형 조합(유형 글자마다 다른 도형) + 광택 비닐 스티커 상징물.
 * 외부 이미지 없이 코드로 그려서 16종이 같은 세계관 안에서 각자 다르게 보이게 한다.
 */
export function TypeArt({ code, size = 260, animate = true }: { code: string; size?: number; animate?: boolean }) {
  const t = getPack().types[code]
  if (!t) return null
  const [a, v, r, p] = code.split('')
  const c = t.color
  const s = size
  return (
    <div className="aura-wrap" style={{ width: s, height: s, borderRadius: 28, ...auraVars(code) }}>
      {animate && <div className="aura" />}
      {!animate && <div className="aura" style={{ animation: 'none' }} />}
      <svg viewBox="0 0 200 200" width={s} height={s} style={{ position: 'absolute', inset: 0 }} aria-hidden>
        <defs>
          <pattern id={'dot' + code} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#0e0e10" /></pattern>
          <linearGradient id={'gl' + code} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        {/* 1번째 글자: D=폭발 별 / W=관람석 원 */}
        {a === 'D'
          ? <path d={starburst(100, 100, 82, 58, 14)} fill={c} stroke="#0e0e10" strokeWidth="2.5" />
          : <g><circle cx="100" cy="100" r="78" fill={c} stroke="#0e0e10" strokeWidth="2.5" /><circle cx="100" cy="100" r="60" fill="none" stroke="#0e0e10" strokeWidth="1.5" strokeDasharray="3 5" /></g>}
        <path d={a === 'D' ? starburst(100, 100, 82, 58, 14) : 'M100 22a78 78 0 1 1 0 156a78 78 0 1 1 0-156'} fill={`url(#gl${code})`} />
        {/* 2번째 글자: Y=하트 블롭 / Q=검수 도장 사각 */}
        {v === 'Y'
          ? <path d="M38 52c-10-14 8-30 20-18c12-12 30 4 20 18l-20 22z" fill="#ff8fd1" stroke="#0e0e10" strokeWidth="2" transform="rotate(-12 58 50)" />
          : <g transform="rotate(10 50 48)"><rect x="26" y="26" width="46" height="46" rx="6" fill="#fff" stroke="#0e0e10" strokeWidth="2" /><text x="49" y="56" fontSize="18" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="600" fill="#ff4a1c">OK?</text></g>}
        {/* 3번째 글자: O=흩어진 점 궤도 / M=깊은 우물(동심원) */}
        {r === 'O'
          ? <g>{[0, 1, 2, 3, 4, 5, 6].map((i) => { const ang = (i / 7) * Math.PI * 2; return <circle key={i} cx={160 + Math.cos(ang) * 22} cy={150 + Math.sin(ang) * 22} r="6" fill={PALETTE[i % 6]} stroke="#0e0e10" strokeWidth="1.5" /> })}</g>
          : <g>{[26, 18, 10].map((rr, i) => <circle key={i} cx="160" cy="152" r={rr} fill={i % 2 ? '#d4ff3a' : '#0e0e10'} stroke="#0e0e10" strokeWidth="1.5" />)}</g>}
        {/* 4번째 글자: L=광장 확성 줄무늬 / A=골목 점선 길 */}
        {p === 'L'
          ? <g transform="rotate(-18 150 42)"><rect x="118" y="30" width="64" height="22" rx="11" fill="#d4ff3a" stroke="#0e0e10" strokeWidth="2" /><text x="150" y="46" fontSize="11" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="600">ALL OF US</text></g>
          : <g><path d="M20 170 C 50 140, 30 120, 70 110" fill="none" stroke="#0e0e10" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" /><rect x="14" y="160" width="30" height="20" fill={`url(#dot${code})`} /></g>}
      </svg>
      <div className="sticker" style={{ position: 'absolute', inset: 0, fontSize: s * 0.36, display: 'grid', placeItems: 'center' }}>
        <span style={{ transform: 'rotate(-6deg)' }}>{t.emoji}</span>
      </div>
    </div>
  )
}

function starburst(cx: number, cy: number, R: number, r: number, n: number) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R
    const ang = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2
    pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`)
  }
  return 'M' + pts.join('L') + 'Z'
}

export function AxisBars({ axes }: { axes: AxisResult[] }) {
  const rules = getPack().rules
  return (
    <div className="col" style={{ gap: 16 }}>
      {axes.map((a) => {
        const def = rules.axes.find((x) => x.id === a.id)!
        const posWin = a.score >= 50
        const w = posWin ? a.score : 100 - a.score
        return (
          <div className="axis" key={a.id}>
            <span className={'L' + (posWin ? '' : ' dim')}>{def.pos.letter}</span>
            <div className="bar" role="img" aria-label={`${def.pos.label} ${Math.round(a.score)}% · ${def.neg.label} ${Math.round(100 - a.score)}%`}>
              <b className={posWin ? '' : 'right'} style={{ width: `${w}%`, background: posWin ? 'var(--ink)' : 'var(--cobalt)' }} />
            </div>
            <span className={'L' + (posWin ? ' dim' : '')}>{def.neg.letter}</span>
            <div className="lbl">
              <span><b>{def.pos.label}</b> {Math.round(a.score)}%</span>
              {a.borderline && <span className="chip yellow" style={{ fontSize: 10, padding: '0 6px' }}>경계형</span>}
              <span>{Math.round(100 - a.score)}% <b>{def.neg.label}</b></span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function DomainCols({ domains }: { domains: { domain: string; awareness: number; experience: number }[] }) {
  const pack = getPack()
  return (
    <div>
      <div className="cols">
        {domains.map((d) => (
          <div className="c" key={d.domain}>
            <div className="stk">
              <i className="aw" style={{ height: `${Math.max(2, d.awareness * 100)}%` }} title={`인지도 ${Math.round(d.awareness * 100)}%`} />
              <i className="ex" style={{ height: `${Math.max(2, d.experience * 100)}%` }} title={`경험률 ${Math.round(d.experience * 100)}%`} />
            </div>
          </div>
        ))}
      </div>
      <div className="cols-lbl">
        {domains.map((d) => {
          const dd = pack.survey.domains.find((x) => x.id === d.domain)!
          return <span key={d.domain}><em>{dd.emoji}</em>{dd.short}<br /><span className="muted mono" style={{ fontSize: 10 }}>{Math.round(d.awareness * 100)}·{Math.round(d.experience * 100)}</span></span>
        })}
      </div>
      <div className="legend"><span><i style={{ background: 'var(--yellow)' }} />인지도</span><span><i style={{ background: 'var(--red)' }} />직접 경험률</span><span className="muted">숫자 = 인지·경험 %</span></div>
    </div>
  )
}

export const toDomainCols = (ds: DomainStat[]) => ds.map((d) => ({ domain: d.domain, awareness: d.awareness, experience: d.experienceAll }))

export function QR({ text, size = 160 }: { text: string; size?: number }) {
  const [src, setSrc] = useState('')
  useEffect(() => { QRCode.toDataURL(text, { margin: 1, width: size * 2, color: { dark: '#0e0e10', light: '#ffffff' } }).then(setSrc) }, [text, size])
  return src ? <img src={src} width={size} height={size} alt="초대 QR 코드" style={{ borderRadius: 8, border: '2px solid var(--ink)' }} /> : <div style={{ width: size, height: size }} />
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2200); return () => clearTimeout(t) }, [msg])
  return { show: setMsg, node: msg ? <div className="toast" role="status">{msg}</div> : null }
}

export function Disclaimer({ style }: { style?: CSSProperties }) {
  return <p className="micro" style={{ textAlign: 'center', ...style }}>오락용 문화생활 해석 · 심리 진단이 아닙니다</p>
}

export const AVATARS = ['🦊', '🐻', '🐰', '🐸', '🐧', '🐙', '🦄', '🐯', '🐼', '🐨', '🦖', '🐳', '🍓', '🍩', '🌵', '🍄', '⭐', '🌙', '🔥', '🌈', '🎧', '🎮', '🧃', '🪩']
export const ROOM_COLORS = ['#ff4a1c', '#2b3bff', '#d4ff3a', '#ff8fd1', '#b9a6ff', '#7fd6ff', '#0e0e10']
export const EMBLEMS = ['🎄', '🎁', '🥂', '🍱', '🏢', '👯', '🏠', '💞', '🎓', '⚽', '🎤', '🌟']
