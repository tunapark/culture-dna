// Google Apps Script 웹 앱과 통신.
// - Content-Type: text/plain 으로 보내 브라우저 사전 요청(OPTIONS)을 피한다 (Apps Script 는 OPTIONS 를 못 받음)
// - Apps Script 는 응답을 script.googleusercontent.com 으로 리디렉션한다 → fetch 가 따라가서 JSON 을 읽는다
// - no-cors 는 쓰지 않는다: 응답 JSON 의 ok:true 를 확인한 경우에만 성공으로 처리
import type { ApiResponse } from '../server/api.ts'
import type { Transport } from './client.ts'

export function remoteTransport(url: string, timeoutMs = 30_000): Transport {
  return async (body) => {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), timeoutMs)
    let res: Response
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl.signal })
    } catch {
      return { ok: false, error: { code: 'NETWORK', message: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.' } }
    } finally { clearTimeout(t) }
    const text = await res.text().catch(() => '')
    let data: ApiResponse | null = null
    try { data = JSON.parse(text) } catch { /* HTML(로그인 화면 등)이 온 경우 */ }
    if (!data || typeof data !== 'object' || !('ok' in data)) {
      // 429·5xx = 구글 쪽 일시 과부하(동시 실행 한도 등) → 재시도 대상. 200인데 JSON 이 아니면 배포 설정 문제(로그인 화면 등)
      if (res.status === 429 || res.status >= 500) return { ok: false, error: { code: 'BUSY', message: '지금 접속이 몰려 있어요. 잠시 뒤 다시 시도할게요.' } }
      return { ok: false, error: { code: 'SERVER', message: '서버 응답을 확인할 수 없어요. (Apps Script 배포의 액세스 권한이 "모든 사용자"인지 확인해 주세요)' } }
    }
    return data
  }
}
