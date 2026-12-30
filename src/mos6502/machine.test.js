import { describe, it, expect } from 'vitest'
import { Machine, MAX_OUTPUT, TRUNCATED_MARK, ROM } from './machine.js'
import { assemble } from './assembler.js'

const run = (src, regs, maxSteps) => {
  const m = new Machine()
  m.load(assemble(src))
  m.setRegisters(regs)
  const result = m.run(maxSteps)
  return { m, ...result }
}

describe('ending a program', () => {
  it('ends at a top-level RTS', () => {
    const r = run('        * = $C000\n        LDA #1\n        RTS\n')
    expect(r.halted).toBe(true)
    expect(r.m.cpu.a).toBe(1)
    expect(r.steps).toBe(1)
  })
  it('ends at BRK', () => {
    expect(run('        * = $C000\n        LDX #2\n        BRK\n').halted).toBe(true)
  })
  it('does not end at an RTS that returns from a subroutine', () => {
    const r = run('        * = $C000\n        JSR sub\n        LDX #9\n        RTS\nsub:    LDA #1\n        RTS\n')
    expect(r.halted).toBe(true)
    expect(r.m.cpu.x).toBe(9)
  })
  it('times out on an endless loop', () => {
    const r = run('        * = $C000\nloop:   JMP loop\n', {}, 500)
    expect(r.timedOut).toBe(true)
    expect(r.steps).toBe(500)
  })
  it('counts cycles', () => {
    expect(run('        * = $C000\n        LDA #1\n        RTS\n').cycles).toBe(2)
  })
})

describe('JSR $FFD2 (CHROUT)', () => {
  it('prints the character in A, keeping the registers', () => {
    const r = run("        * = $C000\n        LDX #7\n        LDY #8\n        LDA #'H'\n        JSR $FFD2\n        RTS\n")
    expect(r.m.output).toBe('H')
    expect([r.m.cpu.a, r.m.cpu.x, r.m.cpu.y]).toEqual([72, 7, 8])
  })
  it('treats 13 as a newline, 147 as clear screen, and ignores colour and cursor codes', () => {
    const r = run('        * = $C000\n        LDA #65\n        JSR $FFD2\n        LDA #13\n        JSR $FFD2\n        LDA #5\n        JSR $FFD2\n        LDA #17\n        JSR $FFD2\n        RTS\n')
    expect(r.m.output).toBe('A\n')
    const cleared = run('        * = $C000\n        LDA #65\n        JSR $FFD2\n        LDA #147\n        JSR $FFD2\n        LDA #66\n        JSR $FFD2\n        RTS\n')
    expect(cleared.m.output).toBe('B')
  })
  it('leaves the carry and interrupt flag clear, and N and Z from A, as the real routine does', () => {
    const r = run('        * = $C000\n        LDA #0\n        SEC\n        SEI\n        JSR $FFD2\n        RTS\n')
    expect(r.m.cpu.c).toBe(0)
    expect(r.m.cpu.p & 4).toBe(0)
    expect(r.m.cpu.z).toBe(1)
    const negative = run('        * = $C000\n        LDA #$C1\n        JSR $FFD2\n        RTS\n')
    expect(negative.m.cpu.n).toBe(1)
  })
})

describe('the C64 character set', () => {
  const show = (...codes) => {
    const m = new Machine()
    codes.forEach((c) => m.printChar(c))
    return m.output
  }
  it('prints capitals, digits and punctuation as ASCII', () => {
    expect(show(72, 69, 76, 76, 79, 32, 54, 52, 33, 63)).toBe('HELLO 64!?')
  })
  it('shows lower-case ASCII codes as graphics until the lowercase set is selected', () => {
    expect(show(104, 105)).toBe('??')
  })
  it('switches to lowercase with 14 and back with 142', () => {
    expect(show(14, 72, 69, 193, 142, 72)).toBe('heAH')
    expect(show(14, 97, 122)).toBe('AZ') // $61-$7A are the capitals in the lowercase set too
  })
  it('shows the pound sign, up arrow and left arrow where ASCII has backslash, caret and underscore', () => {
    expect(show(92, 94, 95)).toBe('£↑←')
  })
  it('prints a question mark for other graphics', () => {
    expect(show(96, 200, 255)).toBe('???')
  })
})

describe('JSR $FFD2 (CHROUT) output cap', () => {
  it('caps the output', () => {
    const m = new Machine()
    for (let i = 0; i < MAX_OUTPUT + 5; i++) m.print('x')
    expect(m.output.endsWith(TRUNCATED_MARK)).toBe(true)
    expect(m.truncated).toBe(true)
    m.print('more')
    expect(m.output.length).toBe(MAX_OUTPUT + TRUNCATED_MARK.length)
  })
})

describe('JSR $BDCD (LINPRT)', () => {
  it('prints A:X as an unsigned decimal number and scrambles the registers', () => {
    const r = run('        * = $C000\n        LDA #$04\n        LDX #$D2\n        LDY #5\n        JSR $BDCD\n        RTS\n')
    expect(r.m.output).toBe('1234')
    expect([r.m.cpu.a, r.m.cpu.x, r.m.cpu.y]).toEqual([0, 0, 0])
  })
})

describe('other ROM calls', () => {
  it('stops the program with a clear error', () => {
    expect(() => run('        * = $C000\n        JSR $FFE4\n        RTS\n')).toThrow(/\$FFE4 is a C64 ROM routine this trainer does not emulate/)
    expect(() => run('        * = $C000\n        JSR $A000\n        RTS\n')).toThrow(/does not emulate/)
  })
  it('treats a JMP to CHROUT as a tail call that returns to the caller', () => {
    const r = run("        * = $C000\n        JSR show\n        LDX #7\n        RTS\nshow:   LDA #'X'\n        JMP $FFD2\n")
    expect(r.m.output).toBe('X')
    expect(r.m.cpu.x).toBe(7) // the RTS inside the routine came back to the code after JSR show
  })
  it('ends the program when a top-level JMP to CHROUT finishes', () => {
    const r = run("        * = $C000\n        LDA #'Y'\n        JMP $FFD2\n")
    expect(r.m.output).toBe('Y')
    expect(r.halted).toBe(true)
  })
  it('stops with an error when the program jumps into ROM that is not emulated', () => {
    expect(() => run('        * = $C000\n        JMP $FFE4\n')).toThrow(/\$FFE4 is a C64 ROM routine this trainer does not emulate/)
  })
  it('lets JSR to your own code through and counts the calls', () => {
    const r = run('        * = $C000\n        JSR f\n        JSR f\n        RTS\nf:      RTS\n')
    const f = assemble('        * = $C000\n        JSR f\n        JSR f\n        RTS\nf:      RTS\n').symbols.get('f')
    expect(r.m.callCounts.get(f)).toBe(2)
  })
  it('exports the real routine addresses', () => {
    expect(ROM).toEqual({ CHROUT: 0xffd2, LINPRT: 0xbdcd, STROUT: 0xab1e })
  })
})

describe('registers', () => {
  it('can be set and read, including the flags', () => {
    const m = new Machine()
    m.setRegisters({ A: 1, X: 2, Y: 3, SP: 0xf0, C: 1, Z: 1, D: 1 })
    const r = m.getRegisters()
    expect([r.A, r.X, r.Y, r.SP, r.C, r.Z, r.D, r.N, r.V]).toEqual([1, 2, 3, 0xf0, 1, 1, 1, 0, 0])
    m.setRegisters({ C: 0 })
    expect(m.getRegisters().C).toBe(0)
  })
  it('rejects an unknown register', () => {
    expect(() => new Machine().setRegisters({ Q: 1 })).toThrow(/Unknown register "Q"/)
  })
  it('pokes memory', () => {
    const m = new Machine()
    m.poke(0xc800, [1, 2, 3])
    expect(Array.from(m.memory.slice(0xc800, 0xc803))).toEqual([1, 2, 3])
  })
})

describe('JSR $AB1E (STROUT)', () => {
  const show = (text) => run(`        * = $C000\n        LDA #<msg\n        LDY #>msg\n        JSR $AB1E\n        RTS\nmsg:    .byte ${text}\n`)

  it('prints up to the 0 byte, and does not preserve the registers', () => {
    const r = show('"HI",13,"YOU",0,"NOT THIS"')
    expect(r.m.output).toBe('HI\nYOU')
    expect(r.m.getRegisters()).toMatchObject({ A: 0, X: 0, Y: 0 })
  })

  it('also stops at a double quote, as the real routine does', () => {
    expect(show("'A','B',34,'C',0").m.output).toBe('AB')
  })

  it('reports text with no end instead of running on', () => {
    expect(() => show('.res 300, 65').output).toThrow()
  })
})
