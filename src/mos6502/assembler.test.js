import { describe, it, expect } from 'vitest'
import { assemble, evaluate, MNEMONICS, AsmError } from './assembler.js'

const bytes = (src) => assemble(src).segments.flatMap((s) => s.bytes)
const prog = (...lines) => bytes(['        * = $C000', ...lines.map((l) => `        ${l}`)].join('\n'))

describe('addressing modes', () => {
  it('encodes each mode of LDA', () => {
    expect(prog('LDA #$05')).toEqual([0xa9, 0x05])
    expect(prog('LDA $10')).toEqual([0xa5, 0x10])
    expect(prog('LDA $10,X')).toEqual([0xb5, 0x10])
    expect(prog('LDA $1234')).toEqual([0xad, 0x34, 0x12])
    expect(prog('LDA $1234,X')).toEqual([0xbd, 0x34, 0x12])
    expect(prog('LDA $1234,Y')).toEqual([0xb9, 0x34, 0x12])
    expect(prog('LDA ($FB,X)')).toEqual([0xa1, 0xfb])
    expect(prog('LDA ($FB),Y')).toEqual([0xb1, 0xfb])
  })
  it('handles accumulator, implied, indirect jump and zero page,Y', () => {
    expect(prog('ASL A')).toEqual([0x0a])
    expect(prog('ASL')).toEqual([0x0a])
    expect(prog('ASL $10')).toEqual([0x06, 0x10])
    expect(prog('RTS')).toEqual([0x60])
    expect(prog('JMP ($1234)')).toEqual([0x6c, 0x34, 0x12])
    expect(prog('LDX $10,Y')).toEqual([0xb6, 0x10])
    expect(prog('LDX $1234,Y')).toEqual([0xbe, 0x34, 0x12])
  })
  it('uses absolute when a zero-page-only form is missing', () => {
    expect(prog('LDA $10,Y')).toEqual([0xb9, 0x10, 0x00])
  })
  it('is case-insensitive', () => {
    expect(prog('lda #$ff')).toEqual([0xa9, 0xff])
  })
  it('keeps the size from pass 1 when a label is defined later', () => {
    // `later` is unknown at the first use, so it gets the absolute form, even though it ends up in zero page
    const src = '        * = $C000\n        LDA later\n        RTS\nlater = $10\n'
    expect(bytes(src)).toEqual([0xad, 0x10, 0x00, 0x60])
    expect(bytes('        * = $C000\nlater = $10\n        LDA later\n        RTS\n')).toEqual([0xa5, 0x10, 0x60])
  })
  it('explains modes an instruction does not have', () => {
    expect(() => prog('STA #1')).toThrow(/STA cannot use "#value"/)
    expect(() => prog('LDA ($10)')).toThrow(/no plain indirect mode/)
    expect(() => prog('LDX $10,X')).toThrow(/LDX cannot use "address,X"/)
    expect(() => prog('ASL #1')).toThrow(/ASL cannot use/)
    expect(() => prog('LDA A')).toThrow(/does not work on the accumulator/)
  })
})

describe('branches', () => {
  it('encodes forward and backward offsets', () => {
    expect(bytes('        * = $C000\nloop:   DEX\n        BNE loop\n')).toEqual([0xca, 0xd0, 0xfd])
    expect(bytes('        * = $C000\n        BEQ skip\n        NOP\nskip:   RTS\n')).toEqual([0xf0, 0x01, 0xea, 0x60])
  })
  it('reports a branch that is out of range', () => {
    expect(() => bytes('        * = $C000\n        BEQ far\n        .fill 200,$EA\nfar:    RTS\n')).toThrow(/out of range/)
  })
})

describe('expressions', () => {
  const sym = new Map([['foo', 10]])
  it('evaluates numbers in decimal, hex, binary and as characters', () => {
    expect(evaluate('$FF', sym, 0, 1)).toBe(255)
    expect(evaluate('%1010', sym, 0, 1)).toBe(10)
    expect(evaluate("'A'", sym, 0, 1)).toBe(65)
    expect(evaluate('42', sym, 0, 1)).toBe(42)
  })
  it('follows operator precedence and supports symbols', () => {
    expect(evaluate('1+2*3', sym, 0, 1)).toBe(7)
    expect(evaluate('(1+2)*3', sym, 0, 1)).toBe(9)
    expect(evaluate('foo<<2', sym, 0, 1)).toBe(40)
    expect(evaluate('$F0|$0F', sym, 0, 1)).toBe(255)
    expect(evaluate('-foo', sym, 0, 1)).toBe(-10)
  })
  it('binds * / & ^ << >> tighter than + - |, as ca65 does (not as C does)', () => {
    expect(evaluate('1+2<<3', sym, 0, 1)).toBe(17)
    expect(evaluate('8>>1+1', sym, 0, 1)).toBe(5)
    expect(evaluate('6&3+1', sym, 0, 1)).toBe(3)
    expect(evaluate('1|2&3', sym, 0, 1)).toBe(3)
    expect(evaluate('$F0^$FF&$0F', sym, 0, 1)).toBe(0x0f) // ^ and & share a level and go left to right
    expect(evaluate('(1+2)<<3', sym, 0, 1)).toBe(24)
    expect(evaluate('10-2-3', sym, 0, 1)).toBe(5)
  })
  it('has * for the current address, and < and > for the low and high byte', () => {
    expect(evaluate('*', sym, 0xc000, 1)).toBe(0xc000)
    expect(evaluate('*+2', sym, 0xc000, 1)).toBe(0xc002)
    expect(evaluate('<$1234', sym, 0, 1)).toBe(0x34)
    expect(evaluate('>$1234', sym, 0, 1)).toBe(0x12)
  })
  it('reports unknown symbols and division by zero', () => {
    expect(() => evaluate('nope', sym, 0, 3)).toThrow(/Line 3: Unknown symbol "nope"/)
    expect(() => evaluate('1/0', sym, 0, 1)).toThrow(/Division by zero/)
    expect(evaluate('nope+1', sym, 0, 1, true)).toBeUndefined()
  })
  it('splits an address with < and >', () => {
    const out = bytes('        * = $C000\n        LDA #<data\n        LDA #>data\n        RTS\ndata:   .byte 0\n')
    expect(out.slice(0, 4)).toEqual([0xa9, 0x05, 0xa9, 0xc0])
  })
})

describe('directives', () => {
  it('sets the origin with * = and .org', () => {
    expect(assemble('        * = $1000\n        NOP\n').segments[0].addr).toBe(0x1000)
    expect(assemble('        .org $2000\n        NOP\n').segments[0].addr).toBe(0x2000)
  })
  it('defaults to $C000', () => {
    expect(assemble('        NOP\n').segments[0].addr).toBe(0xc000)
  })
  it('stores bytes, strings and words (little-endian)', () => {
    expect(bytes('        .byte 1,2,"AB",0\n        .word $1234,5\n')).toEqual([1, 2, 65, 66, 0, 0x34, 0x12, 5, 0])
  })
  it('reserves space with .res and .fill', () => {
    expect(bytes('        .res 3\n        .fill 2,$EA\n')).toEqual([0, 0, 0, 0xea, 0xea])
  })
  it('defines constants with name = value, including forward references', () => {
    expect(bytes('        * = $C000\n        LDA #five\nfive = 5\n')).toEqual([0xa9, 0x05])
  })
  it('starts at the first instruction, not at leading data', () => {
    const p = assemble('        * = $C000\n        .byte 1,2,3\nstart:  NOP\n')
    expect(p.entry).toBe(0xc003)
    expect(assemble('        .byte 1\n').entry).toBe(0xc000)
  })
  it('accepts a label with a colon on an indented line', () => {
    expect(bytes('        * = $C000\n        loop: DEX\n        BNE loop\n')).toEqual([0xca, 0xd0, 0xfd])
  })
  it('supports labels with and without a colon, and on their own line', () => {
    expect(bytes('        * = $C000\nloop\n        DEX\n        BNE loop\n')).toEqual([0xca, 0xd0, 0xfd])
    expect(bytes('        * = $C000\nloop:   DEX\n        BNE loop\n')).toEqual([0xca, 0xd0, 0xfd])
  })
  it('leaves comments and quoted semicolons alone', () => {
    expect(bytes('        .byte ";" ; a comment\n')).toEqual([59])
    expect(bytes("        LDA #';' ; x\n")).toEqual([0xa9, 59])
  })
})

describe('errors', () => {
  it('reports the line of a problem', () => {
    expect(() => assemble('        NOP\n        BOGUS\n')).toThrow(/Line 2: Unknown instruction "BOGUS"/)
    expect(() => assemble('        .bogus 1\n')).toThrow(/Unknown directive/)
    expect(() => assemble('        LDA #256\n')).toThrow(/does not fit in 8 bits/)
    expect(() => assemble('        STA $10000\n')).toThrow(/does not fit in 16 bits/)
    expect(() => assemble('        LDA $FFFF,X,Y\n')).toThrow(AsmError)
  })
  it('rejects register names and duplicate labels', () => {
    expect(() => assemble('x: NOP\n')).toThrow(/register name/)
    expect(() => assemble('a: NOP\n')).toThrow(/register name/)
    expect(() => assemble('foo: NOP\nfoo: NOP\n')).toThrow(/defined twice/)
  })
  it('names undocumented instructions instead of reading them as labels', () => {
    expect(() => assemble('LAX $10\n')).toThrow(/undocumented 6502 instruction/)
    expect(() => assemble('        SLO $10\n')).toThrow(/undocumented/)
  })
  it('catches overlapping code, an empty program and running off memory', () => {
    expect(() => assemble('        * = $C000\n        NOP\n        * = $C000\n        NOP\n')).toThrow(/overlap/)
    expect(() => assemble('; nothing\n')).toThrow(/Program is empty/)
    expect(() => assemble('        * = $FFFF\n        LDA #1\n')).toThrow(/past the end of memory/)
    expect(() => assemble('        * = $10000\n        NOP\n')).toThrow(/outside memory/)
  })
  it('explains a constant that depends on a later definition', () => {
    expect(() => assemble('a1 = b1\nb1 = 4\n        * = a1\n        NOP\n')).toThrow(/depends on a later definition/)
  })
})

describe('instruction set', () => {
  it('knows all 56 documented mnemonics', () => {
    expect(MNEMONICS.size).toBe(56)
  })
})
