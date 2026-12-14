// 백엔드 선택: VITE_API_URL(Apps Script 웹 앱 주소)이 있으면 원격, 없으면 로컬 데모 모드
import type { Backend } from '../backend/types.ts'
import { localBackend } from '../backend/local.ts'
import { createBackend } from '../backend/client.ts'
import { remoteTransport } from '../backend/remote.ts'

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || ''
export const backend: Backend = API_URL ? createBackend('remote', remoteTransport(API_URL)) : localBackend
export const isLocal = backend.mode === 'local'
