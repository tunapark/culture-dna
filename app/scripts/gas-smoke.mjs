// 실제 Code.gs 로 전체 흐름 확인 (가짜 시트)
import { loadGas } from './gas-sim.mjs'
import { DEMO } from './demo-answers.mjs'
const g = loadGas()
console.log('setup:', g.setup(), [...g.sheets.keys()].join(','))
const ok = (r, label) => { if (!r.ok) { console.error('FAIL', label, r.error); process.exit(1) } return r.data }
const c = ok(g.post({ action: 'createRoom', consent: true, room: { name: '=HYPERLINK("x")', color: '#ff4a1c', emblem: '🎄', revealMode: 'host', retentionDays: 7 }, host: { nickname: '+방장', avatar: '🦊' } }), 'create')
const code = c.room.code
const people = []
for (const p of DEMO) {
  const j = ok(g.post({ action: 'joinRoom', code, nickname: p.nickname, avatar: p.avatar, consent: true, shareProfile: p.shareProfile, shareDetails: p.shareDetails }), 'join')
  ok(g.post({ action: 'submit', code, mid: j.member.id, tok: j.token, answers: p.answers, submissionId: 's' + j.member.id.slice(0, 12) }), 'submit')
  people.push(j)
}
const dup = ok(g.post({ action: 'submit', code, mid: people[0].member.id, tok: people[0].token, answers: {}, submissionId: 's' + people[0].member.id.slice(0, 12) }), 'dup')
console.log('duplicate submit detected:', dup.duplicate)
const locked = ok(g.post({ action: 'room', code, mid: people[1].member.id, tok: people[1].token }), 'room-locked')
console.log('before reveal (participant) group:', locked.group, '| reason:', locked.lockedReason)
ok(g.post({ action: 'reveal', code, htok: c.hostToken, revealed: true }), 'reveal')
const snap = ok(g.post({ action: 'room', code, mid: people[1].member.id, tok: people[1].token }), 'room')
console.log('after reveal: members', snap.members.length, '| public people', snap.group.people.length, '| anonymous', snap.group.anonymousCount, '| types', Object.keys(snap.group.stats.typeCounts).length)
const r0 = g.counters.reads
ok(g.post({ action: 'room', code, mid: people[2].member.id, tok: people[2].token }), 'room2')
console.log('2nd snapshot sheet reads (cache):', g.counters.reads - r0)
console.log('forbidden w/o token:', g.post({ action: 'room', code }).error.code, '| host op with member token:', g.post({ action: 'deleteRoom', code, htok: people[0].token }).error.code)
g.setLocked(true)
console.log('busy when lock held:', g.post({ action: 'submit', code, mid: people[3].member.id, tok: people[3].token, answers: {}, submissionId: 'zzzzzzzzzz' }).error.code)
g.setLocked(false)
console.log('ROOMS row name cell:', JSON.stringify(g.sheets.get('ROOMS').data[1][2]), '| formulas written:', g.counters.formulas)
console.log('RESULTS header:', g.sheets.get('RESULTS').data[0].join(','))
ok(g.post({ action: 'deleteRoom', code, htok: c.hostToken }), 'delete')
const left = ['ROOMS', 'MEMBERS', 'RESPONSES', 'RESULTS', 'ROOM_STATS'].map((n) => g.sheets.get(n).getLastRow() - 1)
console.log('rows left after delete:', left.join(','))
// 재응답: 새 제출 ID → 최신 행이 쓰인다 (추가 저장)
{
  const g2 = loadGas(); g2.setup()
  const c2 = g2.post({ action: 'createRoom', consent: true, room: { name: 'r', revealMode: 'instant', retentionDays: 7 }, host: { nickname: 'h', avatar: '🦊' } }).data
  const j = g2.post({ action: 'joinRoom', code: c2.room.code, nickname: 'a', avatar: '🐻', consent: true }).data
  const base = { code: c2.room.code, mid: j.member.id, tok: j.token }
  const a1 = g2.post({ action: 'submit', ...base, answers: DEMO[0].answers, submissionId: 'first00001' }).data
  const a2 = g2.post({ action: 'submit', ...base, answers: DEMO[5].answers, submissionId: 'second0002' }).data
  const mine = g2.post({ action: 'myResult', ...base }).data
  const snap2 = g2.post({ action: 'room', ...base }).data
  console.log('revision:', a1.revision, '→', a2.revision, '| myResult uses latest:', mine.code === a2.result.code, '| RESPONSES rows:', g2.sheets.get('RESPONSES').getLastRow() - 1, '| room counts 1 person:', snap2.group.stats.memberCount === 1)
}
