// 설문 진행 중 응답은 서버로 보내지 않고 이 브라우저에만 임시 저장 (최종 제출 때 한 번에 전송)
import type { Answers } from '../engine/types.ts'
export interface Draft { answers: Answers; progress: number; submissionId: string; updatedAt: number }
const key = (memberId: string) => `cdna.draft.${memberId}`
export function loadDraft(memberId: string): Draft | null {
  try { const d = JSON.parse(localStorage.getItem(key(memberId)) || 'null'); return d && typeof d === 'object' && d.answers ? d : null } catch { return null }
}
export function saveDraft(memberId: string, d: Draft) { try { localStorage.setItem(key(memberId), JSON.stringify(d)) } catch { /* 저장 공간 부족 */ } }
export function clearDraft(memberId: string) { localStorage.removeItem(key(memberId)) }
export const newSubmissionId = () => crypto.randomUUID().replace(/-/g, '')
