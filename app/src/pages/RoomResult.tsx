import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Barcode, CrossTicker, Disclaimer, DomainCols, Masthead } from '../components/ui.tsx'
import { AxisStrips, ItemBars, PairCard, TasteMap, TypeGrid, pairSub } from '../components/GroupViz.tsx'
import { useRoom } from '../lib/hooks.ts'
import { getPack } from '../packs/index.ts'
import { interpretGroup } from '../engine/groupText.ts'
import type { ReactNode } from 'react'

function Panel({ no, title, children, span = 1, tone = '#fff' }: { no: string; title: string; children: ReactNode; span?: number; tone?: string }) {
  return (
    <motion.section className="card" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ gridColumn: `span ${span}`, background: tone, boxShadow: 'none' }}>
      <div className="row" style={{ marginBottom: 12, alignItems: 'baseline' }}><span className="num" style={{ fontSize: 30, color: 'var(--red)' }}>{no}</span><h2 className="head" style={{ fontSize: 19 }}>{title}</h2></div>
      {children}
    </motion.section>
  )
}

export default function RoomResult() {
  const { code = '' } = useParams()
  const { snap, error } = useRoom(code)
  const pack = getPack()
  if (error) return <main className="page"><Masthead /><p style={{ color: 'var(--red)' }}>{error}</p></main>
  if (!snap) return <main className="page"><Masthead /><p className="muted">불러오는 중…</p></main>
  const { room, group, me } = snap
  if (!me) return <main className="page"><Masthead /><p>이 방의 참가자만 볼 수 있어요.</p><Link className="btn red" to={`/j/${room.code}`} style={{ marginTop: 12 }}>참여하기</Link></main>
  if (!group) return (
    <main className="page"><Masthead to={`/r/${code}`} />
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <div style={{ fontSize: 60 }}>🔒</div>
        <h1 className="head" style={{ fontSize: 24, marginTop: 8 }}>단체 특별호 인쇄 대기 중</h1>
        <p className="small muted" style={{ marginTop: 8 }}>{snap.lockedReason ?? '아직 제출한 사람이 없어요.'}</p>
        <p className="small" style={{ marginTop: 8 }}>제출 {snap.members.filter((m) => m.status === 'submitted').length} / 참여 {snap.members.length}</p>
        <Link className="btn" style={{ marginTop: 16 }} to={`/r/${code}`}>로비로</Link>
      </div>
    </main>
  )
  const { stats, people } = group
  const gi = interpretGroup(pack.survey, stats, pack.group)
  const name = (id: string) => people.find((p) => p.id === id)
  const topType = gi.ctx.topType as string | null
  const notSubmitted = snap.members.length - stats.memberCount

  return (
    <main className="page wide">
      <Masthead to={`/r/${code}`} right={<>{room.emblem} 단체 특별호 · {room.name}<br />응답 {stats.memberCount}명{notSubmitted > 0 ? ` · 미제출 ${notSubmitted}명은 제외` : ''}</>} />
      {!snap.room.revealed && snap.room.revealMode !== 'instant' && me.isHost && <p className="notice" style={{ marginBottom: 14 }}>방장 미리보기 화면이에요. 참가자에게는 아직 공개되지 않았어요.</p>}

      {/* 표지 스프레드 */}
      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.1fr) minmax(0,1fr)', gap: 18 }} className="spread">
        <div className="aura-wrap card" style={{ background: room.color, color: ['#0e0e10', '#2b3bff', '#ff4a1c'].includes(room.color) ? '#fff' : 'var(--ink)', padding: 26, minHeight: 360, ['--dna-1' as string]: '#ff8fd1', ['--dna-2' as string]: '#d4ff3a', ['--dna-3' as string]: '#7fd6ff' }}>
          <div className="aura" style={{ opacity: 0.5 }} />
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="micro" style={{ color: 'inherit' }}>SPECIAL GROUP ISSUE · VOL.2026</span><span className="vinyl holo">{stats.memberCount}명 · {Object.keys(stats.typeCounts).length}종</span></div>
          <p className="latin" style={{ fontSize: 34, marginTop: 20 }}>Same year, different worlds.</p>
          <h1 className="disp" style={{ fontSize: 'clamp(40px, 5vw, 72px)', marginTop: 6 }}>{room.emblem} {room.name}</h1>
          <p style={{ fontSize: 18, fontWeight: 700, marginTop: 14, lineHeight: 1.5 }}>{gi.lines.distribution?.[0]}</p>
        </div>
        <div className="card" style={{ background: 'var(--ink)', color: 'var(--paper)', padding: 26 }}>
          <span className="micro" style={{ color: 'var(--yellow)' }}>이 방이 하나의 도시라면</span>
          <h2 className="disp" style={{ fontSize: 36, marginTop: 10 }}>{gi.city.name}</h2>
          <p style={{ marginTop: 10, lineHeight: 1.65, opacity: 0.9 }}>{gi.city.desc}</p>
          <div className="hr" style={{ background: 'var(--paper)', opacity: 0.3 }} />
          <ul style={{ listStyle: 'none' }} className="col">
            {(gi.lines.summary ?? []).map((s, i) => <li key={i} style={{ lineHeight: 1.55 }}>✦ {s}</li>)}
          </ul>
        </div>
      </section>

      <CrossTicker a={(gi.lines.contrast ?? ['같은 시대, 다른 세계']).concat(['같은 시대, 다른 세계'])} b={people.map((p) => `${p.avatar} ${p.nickname} · ${pack.types[p.code].name}`)} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }} className="grid3">
        <Panel no="01" title="16종 캐릭터 분포" span={2}>
          <TypeGrid group={group} highlight={stats.distribution === 'concentrated' ? topType : null} />
          {stats.distribution === 'concentrated' && topType && <p className="small" style={{ marginTop: 10 }}>👑 이 방의 대표 종: <b>{pack.types[topType].name}</b> ({stats.typeCounts[topType]}명)</p>}
        </Panel>
        <Panel no="02" title="방 평균 문화 DNA" tone="var(--paper)">
          <AxisStrips group={group} />
        </Panel>

        <Panel no="03" title="취향 세계관 지도" span={2}>
          <TasteMap group={group} me={me.id} />
        </Panel>
        <Panel no="04" title="취향 궁합" tone="var(--paper)">
          <div className="col">
            {stats.similarPairs.slice(0, 2).map((p) => name(p.a) && name(p.b) && <PairCard key={p.a + p.b} a={name(p.a)!} b={name(p.b)!} label="🧲 취향 쌍둥이" sub={pairSub(stats, p, 'similar')} />)}
            {stats.surprisePairs.slice(0, 1).map((p) => name(p.a) && name(p.b) && <PairCard key={'s' + p.a + p.b} a={name(p.a)!} b={name(p.b)!} label="🤝 의외의 공통점" sub={pairSub(stats, p, 'surprise')} tone="var(--yellow)" />)}
            {stats.differentPairs.slice(0, 1).map((p) => name(p.a) && name(p.b) && <PairCard key={'d' + p.a + p.b} a={name(p.a)!} b={name(p.b)!} label="🪐 서로 다른 행성" sub={pairSub(stats, p, 'different')} tone="var(--lilac)" />)}
            {!stats.similarPairs.length && <p className="small muted">공개 동의한 사람이 3명 이상일 때 보여요.</p>}
          </div>
        </Panel>

        <Panel no="05" title="분야별 인지도·경험률 (방 평균)">
          <DomainCols domains={stats.domains} />
        </Panel>
        <Panel no="06" title="올해의 차트 · 가장 많이 알려진">
          <ItemBars items={stats.topKnown} mode="aware" />
        </Panel>
        <Panel no="07" title="가장 생소했던 유행" tone="var(--paper)">
          <ItemBars items={stats.leastKnown} mode="least" />
        </Panel>

        <Panel no="08" title="최대 호불호 격전지" tone="var(--paper)">
          <ItemBars items={stats.mostPolarizing} mode="polar" />
          <p className="tiny muted" style={{ marginTop: 8 }}>아는 사람 중 💗좋아함 / 🙅취향 아님. 모르는 사람은 빼고 계산.</p>
        </Panel>
        <Panel no="09" title="다 아는데 해 본 사람은 적은">
          <ItemBars items={stats.knownNotTried} mode="gap" />
          <p className="tiny muted" style={{ marginTop: 8 }}>줄무늬 = 인지율, 빨강 = 경험률</p>
        </Panel>
        <Panel no="10" title="모두가 공감한 것">
          <ItemBars items={stats.consensusLoved} mode="loved" />
        </Panel>

        <Panel no="11" title="방 안의 외로운 취향" tone="var(--pink)">
          {stats.rareTastes.length ? (
            <ul style={{ listStyle: 'none' }} className="col">
              {stats.rareTastes.slice(0, 6).map((r) => { const p = name(r.memberId); return p && <li key={r.memberId + r.qid}><b>{p.avatar} {p.nickname}</b> 혼자 좋아한 <b>‘{r.title}’</b></li> })}
            </ul>
          ) : <p className="small">세부 공개에 동의한 사람 중에서 아직 발견되지 않았어요.</p>}
        </Panel>
        <Panel no="12" title="분야별 대표 선수">
          <ul style={{ listStyle: 'none' }} className="col">
            {stats.domainChampions.map((c) => { const p = name(c.memberId); const d = pack.survey.domains.find((x) => x.id === c.domain)!; return p && <li key={c.domain} className="row"><span>{d.emoji} {d.short}</span><span className="spacer" /><b>{p.avatar} {p.nickname}</b></li> })}
          </ul>
        </Panel>
        <Panel no="13" title="편집부에 도착한 TMI" tone="var(--yellow)">
          {people.filter((p) => p.tmi).length ? (
            <ul style={{ listStyle: 'none' }} className="col">{people.filter((p) => p.tmi).slice(0, 8).map((p) => <li key={p.id}>“{p.tmi}” <span className="muted small">— {p.nickname}</span></li>)}</ul>
          ) : <p className="small">아직 공개된 TMI가 없어요.</p>}
        </Panel>
      </div>

      <div className="row" style={{ marginTop: 22, justifyContent: 'space-between' }}>
        <div className="row">
          <Link className="btn sm" to={`/r/${code}`}>← 로비</Link>
          {me.status === 'submitted' && <Link className="btn ghost sm" to={`/r/${code}/me`}>내 표지</Link>}
          {me.isHost && <Link className="btn red sm" to={`/r/${code}/show`}>🎬 발표 모드</Link>}
        </div>
        <Barcode text={`CDNA-${room.code}-GRP`} />
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>모든 수치는 실제 제출한 {stats.memberCount}명의 응답으로 계산했어요(문항별 분모 = 그 문항에 답한 사람). 이름·유형은 공개에 동의한 {people.length}명만 표시돼요.</p>
      <Disclaimer style={{ marginTop: 6 }} />
      <style>{`@media (max-width: 900px) { .grid3 { grid-template-columns: 1fr !important; } .grid3 > * { grid-column: auto !important; } .spread { grid-template-columns: 1fr !important; } }`}</style>
    </main>
  )
}
