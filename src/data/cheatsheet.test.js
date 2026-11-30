import { describe, it, expect } from 'vitest'
import { PARADIGMS, MNEMONICS } from './cheatsheet.js'
import { runProgram } from '../mos6502/runner.js'

// What each example prints, so the comments on the page are checked too.
const OUTPUT = {
  'counted-loop': '54321', 'count-up': '12345', nested: '****\n****\n****\n', 'if-else': 'S', equal: '=', max: '9',
  'bit-test': '1', array: '10', string: 'HELLO', subroutine: '6', stack: '', copy: 'ABC', 'sixteen-bit': '800',
  pointer: 'HI', bcd: '',
}

describe('cheat sheet data', () => {
  it('has an expected output for every example', () => {
    expect(Object.keys(OUTPUT).sort()).toEqual(PARADIGMS.map((p) => p.id).sort())
  })

  it.each(PARADIGMS.map((p) => [p.title, p]))('example "%s" runs to its end with the documented output', (_t, p) => {
    const run = runProgram(p.code)
    expect(run.halted).toBe(true)
    expect(run.output).toBe(OUTPUT[p.id])
  })

  it('leaves the registers the comments promise', () => {
    const regs = runProgram(PARADIGMS.find((p) => p.id === 'stack').code).machine.getRegisters()
    expect([regs.A, regs.X, regs.Y]).toEqual([1, 2, 3])
  })

  it('leaves BCD addition corrected', () => {
    expect(runProgram(PARADIGMS.find((p) => p.id === 'bcd').code).machine.getRegisters().A).toBe(0x47)
  })

  it('has non-empty mnemonic groups', () => {
    for (const g of MNEMONICS) expect(g.rows.length).toBeGreaterThan(0)
  })
})
