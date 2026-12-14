export const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${Math.round(n * 100)}%`)
export const issueNo = (code: string) => {
  // 유형 코드 → 1..16 (D/W, Y/Q, O/M, L/A 이진수)
  const bits = [code[0] === 'W', code[1] === 'Q', code[2] === 'M', code[3] === 'A']
  return bits.reduce((n, b) => n * 2 + (b ? 1 : 0), 0) + 1
}
// GitHub Pages 는 서버 라우팅이 없어서 해시(#/...) 주소를 쓴다 → 새로고침·링크 직접 접속이 항상 index.html 로 열림
const base = () => `${location.origin}${location.pathname.replace(/index\.html$/, '')}`
export const roomUrl = (code: string, path = '') => `${base()}#/r/${code}${path}`
export const joinUrl = (code: string) => `${base()}#/j/${code}`
export const personalUrl = (code: string, key: string) => `${base()}#/r/${code}/k/${key}`
