// ../gas/Code.gs 를 Node 에서 가짜 구글 서비스(SpreadsheetApp·LockService·CacheService·Utilities)로 실행.
// 시트 읽기·쓰기 횟수를 세고, 수식이 실제로 들어가면 표시한다.
import { readFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import vm from 'node:vm'

export function loadGas() {
  const counters = { reads: 0, writes: 0, formulas: 0, lockWaits: 0, lockedReads: 0, lockedWrites: 0 }
  class Sheet {
    constructor(name) { this.name = name; this.data = [] }
    getLastRow() { let n = this.data.length; while (n && this.data[n - 1].every((v) => v === '' || v === undefined)) n--; return n }
    getMaxRows() { return Math.max(1000, this.data.length) }
    setFrozenRows() {}
    insertRowsAfter() {}
    appendRow(row) { const n = this.getLastRow(); this.getRange(n + 1, 1, 1, row.length).setValues([row]) }
    getRange(r, c, nr = 1, nc = 1) {
      const sh = this
      return {
        getValues() { counters.reads++; if (locked) counters.lockedReads++; return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => sh.data[r - 1 + i]?.[c - 1 + j] ?? '')) },
        setValues(vals) {
          counters.writes++; if (locked) counters.lockedWrites++
          vals.forEach((row, i) => row.forEach((v, j) => {
            let x = v
            if (typeof x === 'string' && x.startsWith("'")) x = x.slice(1) // 따옴표 접두 = 글자
            else if (typeof x === 'string' && x.startsWith('=')) counters.formulas++ // 수식으로 해석될 값
            ;(sh.data[r - 1 + i] ??= [])[c - 1 + j] = typeof x === 'number' ? x : String(x)
          }))
          return this
        },
        clearContent() { counters.writes++; if (locked) counters.lockedWrites++; for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (sh.data[r - 1 + i]) sh.data[r - 1 + i][c - 1 + j] = ''; return this },
        setNumberFormat() { return this }, setFontWeight() { return this },
      }
    }
  }
  const sheets = new Map()
  const ss = {
    getSheetByName: (n) => sheets.get(n) ?? null,
    insertSheet: (n) => { const s = new Sheet(n); sheets.set(n, s); return s },
    getSheets: () => [...sheets.values()], deleteSheet: (s) => sheets.delete(s.name),
  }
  let locked = false
  const cache = new Map()
  const g = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
    LockService: { getScriptLock: () => ({ tryLock() { if (locked) { counters.lockWaits++; return false } locked = true; return true }, releaseLock() { locked = false } }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => { const e = cache.get(k); return e && e.exp > Date.now() ? e.v : null },
      put: (k, v, ttl) => { if (String(v).length > 100 * 1024) throw new Error('cache value too large'); cache.set(k, { v: String(v), exp: Date.now() + ttl * 1000 }) },
      remove: (k) => cache.delete(k),
    }) },
    Utilities: {
      getUuid: () => randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(createHash('sha256').update(s, 'utf8').digest(), (b) => (b > 127 ? b - 256 : b)),
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return this }, getContent: () => t }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyDays: () => ({ atHour: () => ({ create() {} }) }) }) }) },
    console: { warn() {}, log() {}, error() {} },
    Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Intl, parseInt, parseFloat, isFinite, Symbol, Promise, TypeError, RangeError, Uint8Array, Uint32Array, Float64Array,
  }
  const ctx = vm.createContext(g)
  vm.runInContext(readFileSync(new URL('../../gas/Code.gs', import.meta.url), 'utf8'), ctx)
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).getContent())
  return { ctx, post, setup: () => ctx.setup(), purge: () => ctx.purgeExpiredDaily(), sheets, counters, setLocked: (v) => (locked = v) }
}
