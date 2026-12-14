import { useCallback, useEffect, useState } from 'react'
import { backend } from './backend.ts'
import type { RoomSnapshot } from '../backend/types.ts'
import { getSession, setRoomInfo, setSession } from './session.ts'

/**
 * 방 상태 불러오기. 실시간 연결·주기적 polling 없음:
 * 처음 열 때, 사용자가 '새로고침'을 누를 때, 다른 탭에서 돌아왔을 때(30초 이상 지난 경우)만 서버에 묻는다.
 */
export function useRoom(code: string | undefined) {
  const [snap, setSnap] = useState<RoomSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [at, setAt] = useState(0)
  const reload = useCallback(async () => {
    if (!code) return
    setLoading(true)
    try {
      const s = await backend.snapshot(code)
      setRoomInfo(code, { name: s.room.name, emblem: s.room.emblem, color: s.room.color })
      const sess = getSession(code)
      if (sess && !!sess.submitted !== (s.me.status === 'submitted')) setSession(code, { ...sess, submitted: s.me.status === 'submitted' })
      setSnap(s); setError(null); setAt(Date.now()) } catch (e) { setError((e as Error).message) } finally { setLoading(false) }
  }, [code])
  useEffect(() => { reload() }, [reload])
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'visible' && Date.now() - at > 30_000) reload() }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [reload, at])
  return { snap, error, reload, loading, at }
}

export function usePrefersReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const h = () => setR(m.matches)
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  return r
}
