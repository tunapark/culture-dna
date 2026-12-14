import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 는 https://아이디.github.io/저장소이름/ 아래에서 열리므로 상대 경로(./)로 빌드한다.
// 라우팅은 해시(#/...) 방식이라 새로고침·공유 링크 직접 접속이 항상 index.html 로 열린다.
export default defineConfig({
  base: './',
  plugins: [react()],
})
