// Apps Script 용 한 파일 만들기: gas-src/main.ts + 서버·엔진·팩 JSON → ../gas/Code.gs
import { build } from 'esbuild'
import { writeFileSync, copyFileSync } from 'node:fs'

const r = await build({
  entryPoints: ['gas-src/main.ts'], bundle: true, format: 'iife', globalName: 'CDNA',
  target: 'es2019', write: false, charset: 'utf8', legalComments: 'none',
})
const fns = ['doGet', 'doPost', 'setup', 'purgeExpiredDaily', 'adminDeleteRoom']
const code = `/** @OnlyCurrentDoc */
// 2026 CULTURE DNA — Apps Script 백엔드 (자동 생성 파일: app/gas-src 를 고친 뒤 npm run build:gas)
// 이 스크립트는 붙어 있는 스프레드시트 하나만 읽고 씁니다.
${r.outputFiles[0].text}
${fns.map((f) => `function ${f}(a) { return CDNA.${f}(a) }`).join('\n')}
`
writeFileSync('../gas/Code.gs', code)
copyFileSync('gas-src/appsscript.json', '../gas/appsscript.json')
console.log(`../gas/Code.gs ${(code.length / 1024).toFixed(0)}KB`)
