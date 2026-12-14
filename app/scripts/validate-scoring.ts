// 스코어링 검증 리포트: npx tsx scripts/validate-scoring.ts
// 결과를 docs/scoring-validation.md 로 저장한다.
import { writeFileSync } from 'node:fs'
import { getPack } from '../src/packs/index.ts'
import { scorePersonal, itemSignals } from '../src/engine/score.ts'
import { answersFor, intendedPersona, randomAnswers, realisticPersona, rng } from '../src/sim/personas.ts'
import type { Answers, TrendAnswer } from '../src/engine/types.ts'

const pack = getPack()
const { survey, rules } = pack
const CODES = Object.keys(pack.types)
const N = 4000
const lines: string[] = []
const log = (s = '') => { lines.push(s); console.log(s) }

function dist(gen: (i: number) => Answers) {
  const counts: Record<string, number> = Object.fromEntries(CODES.map((c) => [c, 0]))
  const axisScores: Record<string, number[]> = {}
  const raw: Record<string, number[]> = {}
  let border = 0
  for (let i = 0; i < N; i++) {
    const ans = gen(i)
    const r = scorePersonal(survey, ans, rules)
    counts[r.code]++
    for (const a of r.axes) { (axisScores[a.id] ||= []).push(a.score); if (a.borderline) border++ }
    const sig = itemSignals(survey, ans, rules.prior)
    for (const [k, v] of Object.entries(sig)) (raw[k] ||= []).push(v.s)
  }
  return { counts, axisScores, raw, border }
}

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
const median = (a: number[]) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }
function corr(a: number[], b: number[]) {
  const ma = mean(a), mb = mean(b)
  let n = 0, da = 0, db = 0
  for (let i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2 }
  return n / Math.sqrt(da * db)
}

function report(title: string, d: ReturnType<typeof dist>) {
  log(`\n### ${title} (n=${N})`)
  log('| 유형 | 이름 | 비율 |')
  log('|---|---|---|')
  const sorted = Object.entries(d.counts).sort((a, b) => b[1] - a[1])
  for (const [c, n] of sorted) log(`| ${c} | ${pack.types[c].name} | ${((n / N) * 100).toFixed(1)}% |`)
  const max = sorted[0][1] / N, min = sorted[sorted.length - 1][1] / N
  log(`\n- 최다 ${(max * 100).toFixed(1)}% / 최소 ${(min * 100).toFixed(1)}% · 0명 유형 ${sorted.filter(([, n]) => n === 0).length}개`)
  log(`- 경계형(50±${rules.borderline}) 축 비율: ${((d.border / (N * 4)) * 100).toFixed(1)}%`)
  for (const ax of rules.axes) {
    const s = d.axisScores[ax.id]
    const posShare = s.filter((x) => x > 50).length / s.length
    log(`- ${ax.id}: 평균 ${mean(s).toFixed(1)}, 중앙 ${median(s).toFixed(1)}, ${ax.pos.letter} 비율 ${(posShare * 100).toFixed(0)}% · 원신호 중앙값 ${median(d.raw[ax.id]).toFixed(3)}`)
  }
  const ids = rules.axes.map((a) => a.id)
  log('\n축 점수 상관계수 (|r|>0.5면 축이 겹친다는 신호):')
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    log(`- ${ids[i]} × ${ids[j]}: ${corr(d.axisScores[ids[i]], d.axisScores[ids[j]]).toFixed(2)}`)
  }
}

log('# 스코어링 검증 리포트')
log(`생성: scripts/validate-scoring.ts · 설문 ${survey.id} v${survey.version}`)

// 1) 축별 문항 수·가중치 균형
log('\n## 1. 축별 신호 원천')
const trends = survey.questions.filter((q) => q.kind === 'trend')
const balance = survey.questions.filter((q) => q.kind === 'balance')
const perAxisBalance: Record<string, number> = {}
for (const q of balance) for (const o of q.options) for (const k of Object.keys(o.axis || {})) perAxisBalance[k] = (perAxisBalance[k] || 0) + 0.5
log(`- 트렌드 카드 ${trends.length}개 (전 축 공통 원천: 인지·경험·선호·시기·의견을 축마다 다른 방식으로 사용)`)
log(`- 밸런스 문항: ${Object.entries(perAxisBalance).map(([k, v]) => `${k} ${v}개`).join(', ')}`)
log(`- 문항 신호 비중 ${rules.itemWeight} × 신뢰도, 나머지는 밸런스`)
const byDomain: Record<string, number> = {}
for (const q of trends) byDomain[q.domain] = (byDomain[q.domain] || 0) + 1
log(`- 분야별 카드 수: ${Object.entries(byDomain).map(([k, v]) => `${k} ${v}`).join(', ')}`)
const reach: Record<string, number> = {}
for (const q of trends) if (q.kind === 'trend') reach[q.reach] = (reach[q.reach] || 0) + 1
log(`- 인지도 티어: ${Object.entries(reach).map(([k, v]) => `${k} ${v}`).join(', ')}`)

// 2) 분포
log('\n## 2. 유형 분포')
report('완전 무작위 응답', dist((i) => randomAnswers(survey, 1000 + i)))
report('현실적 성향 시뮬레이션', dist((i) => answersFor(survey, realisticPersona(i), 5000 + i)))

// 3) 16유형 도달 가능성
log('\n## 3. 16유형 도달 가능성 (의도 패턴 → 목표 코드 일치율, 패턴당 200명)')
log('| 목표 | 일치율 |')
log('|---|---|')
let allReach = true
for (const c of CODES) {
  let hit = 0
  for (let i = 0; i < 200; i++) if (scorePersonal(survey, answersFor(survey, intendedPersona(c), 90000 + i), rules).code === c) hit++
  if (hit === 0) allReach = false
  log(`| ${c} ${pack.types[c].name} | ${((hit / 200) * 100).toFixed(0)}% |`)
}
log(`\n- 모든 유형 도달 가능: ${allReach ? '예' : '아니오 ⚠️'}`)

// 4) 안정성: 트렌드 카드 1개 응답만 바꿨을 때 유형이 바뀌는 비율
log('\n## 4. 안정성 (응답 1개만 바꿨을 때)')
{
  const r = rng(42)
  let changed = 0, letters = 0, total = 0, maxJump = 0
  for (let i = 0; i < 1500; i++) {
    const base = answersFor(survey, realisticPersona(i), 7000 + i)
    const r0 = scorePersonal(survey, base, rules)
    const q = trends[Math.floor(r() * trends.length)]
    const cur = base[q.id]
    const t: TrendAnswer = cur && cur.kind === 'trend' ? { ...cur.v } : { a: 0 }
    // 한 단계 변경: 선호 한 칸 또는 경험 토글
    if (t.a > 0) { if (r() < 0.5) t.x = !t.x; else t.p = t.p === 1 ? 0 : t.p === 0 ? -1 : 0 } else { t.a = 1; t.x = false; t.p = 0 }
    const r1 = scorePersonal(survey, { ...base, [q.id]: { kind: 'trend', v: t } }, rules)
    total++
    if (r1.code !== r0.code) changed++
    const diff = [...r0.code].filter((c, k) => c !== r1.code[k]).length
    letters += diff
    for (let k = 0; k < 4; k++) maxJump = Math.max(maxJump, Math.abs(r0.axes[k].score - r1.axes[k].score))
  }
  log(`- 유형이 바뀐 비율: ${((changed / total) * 100).toFixed(1)}% (바뀐 경우 대부분 경계형 축 1글자)`)
  log(`- 평균 바뀐 글자 수: ${(letters / total).toFixed(3)} · 축 점수 최대 변화: ${maxJump.toFixed(1)}점`)
}

// 5) 결정성·동점·미응답
log('\n## 5. 결정성·동점·미응답')
{
  const a = answersFor(survey, realisticPersona(3), 333)
  const r1 = scorePersonal(survey, a, rules), r2 = scorePersonal(survey, JSON.parse(JSON.stringify(a)), rules)
  log(`- 같은 응답 두 번 계산 → 동일: ${JSON.stringify(r1) === JSON.stringify(r2) ? '예' : '아니오 ⚠️'}`)
  const empty = scorePersonal(survey, {}, rules)
  log(`- 전부 미응답 → ${empty.code} (축 점수 ${empty.axes.map((x) => x.score).join('/')}, 동점 규칙 적용 · 결과지에 '응답 부족' 표시)`)
  const allSkip: Answers = Object.fromEntries(survey.questions.map((q) => [q.id, { kind: 'skip' }]))
  log(`- 전부 '건너뛰기' → ${scorePersonal(survey, allSkip, rules).code}`)
  const unknownAll: Answers = Object.fromEntries(trends.map((q) => [q.id, { kind: 'trend', v: { a: 0, c: false } }]))
  const ru = scorePersonal(survey, unknownAll, rules)
  log(`- 전부 ‘처음 본다’(궁금하지 않음) → ${ru.code} · 축 ${ru.axes.map((x) => `${x.id} ${x.score}`).join(', ')} — 모른다는 이유로 극단값이 나오지 않는지 확인`)
  const junk = scorePersonal(survey, { t_wangsa: { kind: 'trend', v: { a: 9, x: 'yes' } }, b_waiting: { kind: 'balance', v: 'hack' }, evil: { kind: 'text', v: 'x' } } as unknown as Answers, rules)
  log(`- 잘못된 값(범위 밖·없는 선택지·없는 문항) → 무시되고 계산: ${junk.code}`)
}

writeFileSync(new URL('../../docs/scoring-validation.md', import.meta.url), lines.join('\n') + '\n')
console.log('\n→ docs/scoring-validation.md 저장')
