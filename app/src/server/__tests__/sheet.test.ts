import { describe, expect, it } from 'vitest'
import { safeCell } from '../../../gas-src/main.ts'

describe('수식 삽입 방지', () => {
  it('= + - @ 탭 CR 로 시작하면 글자로 저장되게 앞에 \' 를 붙인다', () => {
    for (const v of ['=1+1', '+SUM(A1)', '-2', '@x', '\t=1', '\r=1']) expect(safeCell(v).startsWith("'")).toBe(true)
    for (const v of ['철수', '{"a":1}', '[1]', '🎄']) expect(safeCell(v)).toBe(v)
  })
})
