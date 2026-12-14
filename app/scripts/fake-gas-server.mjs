// 로컬 검증용: Apps Script 웹 앱처럼 동작하는 가짜 서버 (실제 Code.gs + 가짜 시트)
// POST /exec → 302 로 /echo?id=... 리디렉션 → GET 으로 JSON (구글처럼 Access-Control-Allow-Origin: *)
// OPTIONS(사전 요청)는 구글처럼 받지 않는다(405) → 앱이 사전 요청 없이 보내는지 확인
import http from 'node:http'
import { loadGas } from './gas-sim.mjs'
const g = loadGas(); g.setup()
const store = new Map(); let n = 0
const port = Number(process.env.PORT || 5190)
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (req.method === 'OPTIONS') { res.writeHead(405); return res.end() }
  if (u.pathname === '/exec' && req.method === 'POST') {
    let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
      const id = String(++n); store.set(id, g.ctx.doPost({ postData: { contents: body } }).getContent())
      res.writeHead(302, { Location: `/echo?id=${id}`, 'Access-Control-Allow-Origin': '*' }); res.end()
    }); return
  }
  if (u.pathname === '/exec' && req.method === 'GET') { res.writeHead(302, { Location: '/echo?id=get', 'Access-Control-Allow-Origin': '*' }); store.set('get', g.ctx.doGet().getContent()); return res.end() }
  if (u.pathname === '/echo') { const t = store.get(u.searchParams.get('id')); store.delete(u.searchParams.get('id')); res.writeHead(t ? 200 : 404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end(t ?? '') }
  res.writeHead(404); res.end()
}).listen(port, () => console.log('fake GAS on', port))
