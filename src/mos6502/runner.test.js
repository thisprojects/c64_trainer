import { describe, it, expect } from 'vitest'
import { runProgram, runChallenge } from './runner.js'

const src = (...lines) => ['        * = $C000', ...lines.map((l) => `        ${l}`), '        RTS'].join('\n')

describe('runProgram', () => {
  it('applies registers and memory from the setup, by address or label', () => {
    const run = runProgram('        * = $C000\n        LDA data\n        RTS\ndata:   .byte 0\n', { registers: { X: 4 }, memory: { data: [9] } })
    expect(run.machine.getRegisters().A).toBe(9)
    expect(run.machine.getRegisters().X).toBe(4)
    const byAddress = runProgram(src('LDA $C800'), { memory: { 0xc800: [5] } })
    expect(byAddress.machine.getRegisters().A).toBe(5)
  })
  it('complains when a test needs a label the program lacks', () => {
    expect(() => runProgram(src('NOP'), { memory: { nope: [1] } })).toThrow(/needs a label called "nope"/)
  })
  it('keeps the output when the program dies part-way', () => {
    try {
      runProgram("        * = $C000\n        LDA #'H'\n        JSR $FFD2\n        JSR $E544\n        RTS\n")
      expect.unreachable()
    } catch (err) {
      expect(err.output).toBe('H')
      expect(err.message).toMatch(/does not emulate/)
    }
  })
})

const challenge = (tests, extra = {}) => ({ tests, ...extra })

describe('runChallenge', () => {
  it('passes when registers, memory and output match', () => {
    const c = challenge([{ name: 't', setup: { registers: { A: 2 } }, expect: { registers: { A: 3, C: 0 }, memory: { 0xc800: [3] }, output: '' } }])
    const r = runChallenge(c, src('CLC', 'ADC #1', 'STA $C800'))
    expect(r.passed).toBe(true)
  })
  it('reports each failure with expected and actual values', () => {
    const c = challenge([{ name: 't', expect: { registers: { A: 9 }, memory: { 0xc800: [1, 2] }, output: 'X' } }])
    const r = runChallenge(c, src('LDA #1'))
    expect(r.passed).toBe(false)
    const [res] = r.results
    expect(res.failures.map((f) => f.what)).toEqual(['output', 'register A', 'memory at $C800'])
    expect(res.failures[2]).toMatchObject({ expected: '1, 2', actual: '0, 0' })
  })
  it('ignores trailing whitespace in the output', () => {
    const c = challenge([{ name: 't', expect: { output: 'A' } }])
    expect(runChallenge(c, "        * = $C000\n        LDA #'A'\n        JSR $FFD2\n        LDA #13\n        JSR $FFD2\n        RTS\n").passed).toBe(true)
  })
  it('reports an assembly error without running anything', () => {
    const r = runChallenge(challenge([{ name: 't', expect: { registers: { A: 1 } } }]), '        BOGUS\n')
    expect(r.ok).toBe(false)
    expect(r.error).toMatch(/Unknown instruction/)
  })
  it('reports a runtime error, and a program that never ends', () => {
    const c = challenge([{ name: 't', expect: { registers: { A: 1 } } }])
    expect(runChallenge(c, '        * = $C000\n        JSR $FFE4\n        RTS\n').results[0].error).toMatch(/does not emulate/)
    const loop = runChallenge(c, '        * = $C000\nloop:   JMP loop\n').results[0]
    expect(loop.passed).toBe(false)
    expect(loop.error).toMatch(/did not finish/)
  })
  it('checks that a required subroutine is defined and called often enough', () => {
    const c = challenge([{ name: 't', expect: { registers: { A: 4 } } }], { requires: { call: { label: 'twice', min: 2 } } })
    const good = '        * = $C000\n        LDA #1\n        JSR twice\n        JSR twice\n        RTS\ntwice:  ASL A\n        RTS\n'
    expect(runChallenge(c, good).passed).toBe(true)
    const once = good.replace('        JSR twice\n        JSR twice\n', '        JSR twice\n        ASL A\n')
    expect(runChallenge(c, once).results[0].failures[0].what).toBe('subroutine "twice"')
    const none = '        * = $C000\n        LDA #4\n        RTS\n'
    expect(runChallenge(c, none).results[0].failures[0].actual).toBe('no such label')
  })
  it('names a missing label that a memory check relies on', () => {
    const c = challenge([{ name: 't', expect: { memory: { table: [1] } } }])
    expect(runChallenge(c, src('NOP')).results[0].failures[0]).toMatchObject({ what: 'label "table"', actual: 'no such label' })
  })
})

describe('long failures', () => {
  const one = (expect, source) => runChallenge({ tests: [{ name: 't', expect }] }, source).results[0].failures[0]
  it('report only the first wrong byte of a long memory check', () => {
    const failure = one({ memory: { 0xc800: Array(20).fill(0) } }, src('LDA #1', 'STA $C803'))
    expect(failure).toEqual({ what: 'memory at $C803 (byte 4 of 20 checked from $C800)', expected: '0', actual: '1' })
  })
  it('show the part of a long output around the first difference', () => {
    const failure = one({ output: '*'.repeat(600) }, src("LDA #'*'", 'JSR $FFD2'))
    expect(failure.what).toBe('output (first difference at character 2)')
    expect(failure.expected).toBe(`${'*'.repeat(60)}… (600 characters)`)
    expect(failure.actual).toBe('* (1 characters)')
  })
})
