// 크리스마스 점심 리허설용 가상 참가자 18명 (실존 인물 아님)
// 각자 다른 문화생활 패턴을 의도적으로 설계했다. 공개 동의도 섞어 둠.
import type { Answers, DomainId } from '../engine/types.ts'
import { getPack } from '../packs/index.ts'
import { answersFor, type Persona } from './personas.ts'

type Spec = { nickname: string; avatar: string; note: string; shareProfile: boolean; shareDetails: boolean; p: Omit<Persona, 'interest'> & { interest: Partial<Record<DomainId, number>> }; tmi?: string }

const I = (o: Partial<Record<DomainId, number>>, base = 0.45) => ({ screen: base, music: base, style: base, food: base, net: base, issue: base, life: base, ...o })

const SPECS: Spec[] = [
  { nickname: '오픈런요정', avatar: '🧚', note: '디저트·팝업 현장파', shareProfile: true, shareDetails: true, p: { aw: 0.85, doRate: 0.9, warmth: 0.85, niche: 0.2, interest: I({ food: 0.95, style: 0.8, life: 0.7 }), lean: { act: 0.9, vibe: 0.85, range: 0.7, path: 0.8 } }, tmi: '두쫀쿠 웨이팅 7번' },
  { nickname: '야구장출근러', avatar: '⚾', note: '야구 한 우물, 직관', shareProfile: true, shareDetails: true, p: { aw: 0.5, doRate: 0.75, warmth: 0.7, niche: 0.15, interest: I({ issue: 0.98, food: 0.5 }, 0.2), lean: { act: 0.85, vibe: 0.7, range: 0.15, path: 0.85 } }, tmi: '잠실 마지막 경기 직관' },
  { nickname: '쇼츠박사', avatar: '📱', note: '밈 전부 앎, 직접은 안 함', shareProfile: true, shareDetails: false, p: { aw: 0.95, doRate: 0.15, warmth: 0.75, niche: 0.4, interest: I({ net: 0.98, screen: 0.7, music: 0.7 }, 0.55), lean: { act: 0.15, vibe: 0.75, range: 0.8, path: 0.6 } } },
  { nickname: '별점2.5', avatar: '🧐', note: '다 보고 냉정 평가', shareProfile: true, shareDetails: true, p: { aw: 0.8, doRate: 0.75, warmth: 0.2, niche: 0.35, interest: I({ screen: 0.9, food: 0.6 }, 0.5), lean: { act: 0.75, vibe: 0.15, range: 0.6, path: 0.6 } }, tmi: '올해 인생작 없음(진지)' },
  { nickname: '인디서랍', avatar: '📼', note: '인디 음악 마니아', shareProfile: true, shareDetails: true, p: { aw: 0.45, doRate: 0.35, warmth: 0.8, niche: 0.95, interest: I({ music: 0.98, screen: 0.5 }, 0.2), lean: { act: 0.35, vibe: 0.8, range: 0.2, path: 0.1 } }, tmi: '한로로 공연 3번' },
  { nickname: '퇴근후상하이', avatar: '✈️', note: '여행·취미 현장파', shareProfile: true, shareDetails: true, p: { aw: 0.6, doRate: 0.85, warmth: 0.75, niche: 0.6, interest: I({ life: 0.98, food: 0.75 }, 0.35), lean: { act: 0.9, vibe: 0.7, range: 0.6, path: 0.35 } } },
  { nickname: '고요한사람', avatar: '🌿', note: '유행 거의 모름, 평온', shareProfile: true, shareDetails: false, p: { aw: 0.15, doRate: 0.3, warmth: 0.5, niche: 0.5, interest: I({}, 0.3), lean: { act: 0.4, vibe: 0.5, range: 0.5, path: 0.5 } } },
  { nickname: '딸깍개발자', avatar: '🤖', note: 'AI·게임·테크 몰입', shareProfile: true, shareDetails: true, p: { aw: 0.65, doRate: 0.8, warmth: 0.55, niche: 0.7, interest: I({ issue: 0.98, net: 0.75 }, 0.25), lean: { act: 0.75, vibe: 0.5, range: 0.25, path: 0.3 } }, tmi: '바이브코딩으로 앱 3개' },
  { nickname: '연말정산중', avatar: '🧾', note: '중간값의 화신', shareProfile: false, shareDetails: false, p: { aw: 0.55, doRate: 0.5, warmth: 0.55, niche: 0.4, interest: I({}, 0.5), lean: { act: 0.5, vibe: 0.5, range: 0.5, path: 0.5 } } },
  { nickname: '덕질원정대', avatar: '🎒', note: '아이돌 원정 덕질', shareProfile: true, shareDetails: true, p: { aw: 0.6, doRate: 0.9, warmth: 0.9, niche: 0.75, interest: I({ music: 0.98, style: 0.6 }, 0.25), lean: { act: 0.9, vibe: 0.9, range: 0.2, path: 0.3 } }, tmi: '투어 지방 공연 2회' },
  { nickname: '뷰티연구원', avatar: '🧪', note: '뷰티 성분 검수', shareProfile: true, shareDetails: true, p: { aw: 0.6, doRate: 0.7, warmth: 0.35, niche: 0.7, interest: I({ style: 0.98, food: 0.4 }, 0.3), lean: { act: 0.65, vibe: 0.25, range: 0.25, path: 0.3 } } },
  { nickname: '정주행장인', avatar: '🛋️', note: 'OTT 정주행, 대중작 호감', shareProfile: true, shareDetails: false, p: { aw: 0.55, doRate: 0.35, warmth: 0.85, niche: 0.15, interest: I({ screen: 0.98, music: 0.5 }, 0.25), lean: { act: 0.25, vibe: 0.85, range: 0.2, path: 0.85 } } },
  { nickname: '관찰일지', avatar: '🔭', note: '넓게 알고 덜 참여, 골목 취향', shareProfile: true, shareDetails: true, p: { aw: 0.75, doRate: 0.2, warmth: 0.35, niche: 0.8, interest: I({}, 0.6), lean: { act: 0.2, vibe: 0.3, range: 0.8, path: 0.2 } } },
  { nickname: '하이록스러', avatar: '🏋️', note: '운동 마니아', shareProfile: true, shareDetails: true, p: { aw: 0.45, doRate: 0.85, warmth: 0.6, niche: 0.85, interest: I({ life: 0.95, issue: 0.7 }, 0.25), lean: { act: 0.9, vibe: 0.55, range: 0.3, path: 0.25 } }, tmi: '하이록스 완주 1:28' },
  { nickname: '맛집감별사', avatar: '🍜', note: '먹어보고 냉정 판정', shareProfile: true, shareDetails: true, p: { aw: 0.7, doRate: 0.85, warmth: 0.3, niche: 0.65, interest: I({ food: 0.98, life: 0.6 }, 0.35), lean: { act: 0.85, vibe: 0.2, range: 0.55, path: 0.3 } } },
  { nickname: '트렌드해설', avatar: '🎙️', note: '대중 화제 넓게, 관전 + 분석', shareProfile: true, shareDetails: false, p: { aw: 0.9, doRate: 0.25, warmth: 0.35, niche: 0.15, interest: I({}, 0.65), lean: { act: 0.2, vibe: 0.3, range: 0.8, path: 0.8 } } },
  { nickname: '모든게궁금', avatar: '🐣', note: '잘 모르지만 다 궁금', shareProfile: true, shareDetails: true, p: { aw: 0.3, doRate: 0.4, warmth: 0.95, niche: 0.3, interest: I({}, 0.5), lean: { act: 0.6, vibe: 0.9, range: 0.8, path: 0.7 } } },
  { nickname: '레트로수집가', avatar: '🗝️', note: '좁고 깊고 골목, 깐깐', shareProfile: false, shareDetails: false, p: { aw: 0.35, doRate: 0.55, warmth: 0.3, niche: 0.95, interest: I({ music: 0.8, style: 0.7 }, 0.2), lean: { act: 0.6, vibe: 0.2, range: 0.2, path: 0.1 } } },
]

export interface DemoPerson { nickname: string; avatar: string; note: string; answers: Answers; shareProfile: boolean; shareDetails: boolean }

export const DEMO_PEOPLE: DemoPerson[] = SPECS.map((s, i) => {
  const answers = answersFor(getPack().survey, s.p as Persona, 2026_1224 + i * 31)
  if (s.tmi) answers.x_tmi = { kind: 'text', v: s.tmi }
  return { nickname: s.nickname, avatar: s.avatar, note: s.note, answers, shareProfile: s.shareProfile, shareDetails: s.shareDetails }
})
