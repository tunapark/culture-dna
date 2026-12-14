// ─────────────────────────────────────────────────────────────
// CULTURE DNA 엔진 공용 타입
// 이 폴더(engine/)는 npm 의존성이 없는 순수 TS 입니다.
// 브라우저(즉시 결과)와 Apps Script(서버 재검증)이
// 같은 코드를 사용합니다. (npm run sync:engine 으로 복사)
// ─────────────────────────────────────────────────────────────

export type DomainId = 'screen' | 'music' | 'style' | 'food' | 'net' | 'issue' | 'life'

/** 트렌드 인지도 티어: 전국구 / 특정 세대 / 마니아 */
export type ReachTier = 'national' | 'generation' | 'niche'

export interface Domain {
  id: DomainId
  label: string
  short: string
  emoji: string
}

// ── 문항 ──────────────────────────────────────────────────────

/** 트렌드 카드: 인지도 → (알면) 경험·선호 [+ 시기/의견] / (모르면) 궁금함 */
export interface TrendQuestion {
  kind: 'trend'
  id: string
  domain: DomainId
  title: string
  /** 한 줄 설명 (모르는 사람도 판단할 수 있게) */
  blurb: string
  emoji: string
  reach: ReachTier
  /** 경험 동사: "봤다", "먹어봤다", "가봤다" ... */
  verb: string
  /** 추가로 물을 차원 (선택) */
  extra?: 'timing' | 'opinion'
  /** 리서치 문서 id 참조 */
  sourceId?: string
  /** '알고 있었어?' 카드: 숫자로 보는 한 줄 사실 + 출처 (답한 뒤에 보여 줌) */
  fact?: { stat: string; text: string; source: string; url?: string }
  /** 밈·유행어가 처음 뜬 곳 (예: '유튜브 ‘KBO PLAYLIST’ 개사 영상') */
  origin?: string
}

export interface ChoiceOption {
  id: string
  label: string
  emoji?: string
  /** 축 점수: 축 id → -1..+1 (양수 = 축의 첫 번째 글자 쪽) */
  axis?: Partial<Record<string, number>>
  /** 분야 관심 가산 (탭형 선택에서) */
  domain?: DomainId
}

/** 밸런스 게임 (2지선다) */
export interface BalanceQuestion {
  kind: 'balance'
  id: string
  prompt: string
  options: [ChoiceOption, ChoiceOption]
}

/** 이모지 타일 선택 (1개 또는 최대 N개) */
export interface PickQuestion {
  kind: 'pick'
  id: string
  prompt: string
  max: number
  options: ChoiceOption[]
}

/** 선택형 TMI (점수 없음, 공개 동의 시에만 노출) */
export interface TextQuestion {
  kind: 'text'
  id: string
  prompt: string
  placeholder: string
  maxLength: number
}

export type Question = TrendQuestion | BalanceQuestion | PickQuestion | TextQuestion

export interface SurveyPack {
  id: string // 예: "culture-2026"
  version: number
  title: string
  year: number
  domains: Domain[]
  questions: Question[]
}

// ── 응답 ──────────────────────────────────────────────────────

export type Awareness = 0 | 1 | 2 // 처음 본다 / 들어봤다 / 잘 안다
export type Preference = 1 | 0 | -1 // 좋아한다 / 관심 없다 / 취향 아님
export type Timing = 'early' | 'late' | 'never'
export type Opinion = 'worthy' | 'why'

export interface TrendAnswer {
  a: Awareness
  /** 직접 경험 (알 때만) */
  x?: boolean
  /** 선호 (알 때만) */
  p?: Preference
  /** 모를 때: 궁금해졌다 */
  c?: boolean
  t?: Timing
  o?: Opinion
}

export type AnswerValue =
  | { kind: 'trend'; v: TrendAnswer }
  | { kind: 'balance'; v: string }
  | { kind: 'pick'; v: string[] }
  | { kind: 'text'; v: string }
  | { kind: 'skip' }

export type Answers = Record<string, AnswerValue>

// ── 스코어링 설정 ────────────────────────────────────────────

export interface AxisDef {
  id: string
  /** 양수 쪽 글자 / 음수 쪽 글자 */
  pos: { letter: string; label: string; desc: string }
  neg: { letter: string; label: string; desc: string }
  /** 동점(정확히 50)일 때 기본 글자 */
  tieBreak: 'pos' | 'neg'
}

export interface ScoringConfig {
  axes: AxisDef[]
  /** 문항 신호 vs 밸런스 신호 기본 비중 */
  itemWeight: number
  /** 베이지안 평활: 비율 계산 시 50%로 끌어당기는 가상 표본 수 */
  prior: number
  /** 이 이하 차이면 '경계형' 표시 */
  borderline: number
}

// ── 계산 결과 ────────────────────────────────────────────────

export interface DomainStat {
  domain: DomainId
  asked: number
  answered: number
  /** 0..1: 인지도 평균 (잘 안다=1, 들어봤다=0.5) */
  awareness: number
  /** 0..1: 아는 항목 중 경험 비율 */
  experience: number
  /** 0..1: 전체 문항 대비 경험 비율 */
  experienceAll: number
  /** -1..1: 아는 항목 선호 평균 */
  preference: number | null
  /** 0..1: 관여도 (인지·경험·선호 합성) */
  engagement: number
}

export interface AxisResult {
  id: string
  /** 0..100, 양수 글자 쪽 비율 */
  score: number
  letter: string
  borderline: boolean
  /** 문항 기반 신호의 신뢰도 0..1 */
  confidence: number
}

export interface ItemHighlight {
  qid: string
  tag:
    | 'known_disliked' // 알지만 취향 아님
    | 'unknown_curious' // 몰랐지만 궁금
    | 'known_not_tried' // 잘 알지만 안 해봄
    | 'early_adopter' // 유행 전부터
    | 'loved_niche' // 마니아 항목을 좋아함
    | 'skipped_mainstream' // 전국구인데 관심 없음/모름
    | 'loved' // 경험+좋아함
    | 'why_trend' // 왜 유행했는지 모르겠다
}

export interface PersonalMetrics {
  packId: string
  packVersion: number
  answeredCount: number
  trendCount: number
  /** 0..1 */
  awareness: number
  experience: number // 아는 것 중 경험률
  experienceAll: number
  likeRate: number | null // 아는 것 중 좋아함 비율
  curiosityRate: number | null // 모르는 것 중 궁금 비율
  earlyRate: number | null
  whyRate: number | null
  /** 0..1 관심 분포의 고르기 (정규화 엔트로피) */
  evenness: number
  /** 0..1 마니아/세대 항목 비중 (관여 항목 기준) */
  nicheShare: number
  domains: DomainStat[]
  topDomain: DomainId | null
  lowDomain: DomainId | null
  highlights: ItemHighlight[]
}

export interface PersonalResult {
  code: string
  axes: AxisResult[]
  metrics: PersonalMetrics
  /** 결정적 해시: 같은 응답 → 같은 값 */
  answerHash: string
}
