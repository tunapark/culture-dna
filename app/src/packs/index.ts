// 테마 팩 레지스트리: 설문·스코어링·캐릭터·문구를 분리해 두어
// 2027년 버전이나 다른 테마 테스트를 폴더 하나 추가로 확장할 수 있다.
import type { SurveyPack } from '../engine/types.ts'
import type { ScoringRules } from '../engine/score.ts'
import type { PhraseLibrary } from '../engine/interpret.ts'
import survey from './culture-2026/survey.json'
import scoring from './culture-2026/scoring.json'
import types from './culture-2026/types.json'
import phrases from './culture-2026/phrases.json'
import groupPhrases from './culture-2026/group.json'
import type { GroupPhraseLib } from '../engine/groupText.ts'

export interface CharacterType {
  name: string
  symbol: string
  emoji: string
  color: string
  oneLiner: string
  detail: string
  behaviors: string[]
  quirks: string[]
  shareCopy: string
}

export interface Pack {
  survey: SurveyPack
  rules: ScoringRules
  types: Record<string, CharacterType>
  phrases: PhraseLibrary
  group: GroupPhraseLib
}

const PACKS: Record<string, Pack> = {
  'culture-2026': {
    survey: survey as SurveyPack,
    rules: scoring as ScoringRules,
    types: (types as { types: Record<string, CharacterType> }).types,
    phrases: phrases as PhraseLibrary,
    group: groupPhrases as unknown as GroupPhraseLib,
  },
}

export const ACTIVE_PACK = 'culture-2026'
export function getPack(id = ACTIVE_PACK): Pack {
  const p = PACKS[id]
  if (!p) throw new Error(`알 수 없는 설문 팩: ${id}`)
  return p
}
