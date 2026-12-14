// tsx 없이 쓰려고 demo18 을 esbuild 로 즉석 변환
import { buildSync } from 'esbuild'
import { fileURLToPath } from 'node:url'
const out = buildSync({ entryPoints: [fileURLToPath(new URL('../src/sim/demo18.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node' })
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
export const DEMO = mod.DEMO_PEOPLE
