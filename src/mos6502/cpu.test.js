import { describe, it, expect } from 'vitest'
import { Cpu6502, FLAG, OPCODES, BY_MNEMONIC } from './cpu.js'

// A CPU over a flat 64K, with `bytes` placed at `at` and the program counter there.
function cpuWith(bytes, at = 0x0200, setup = {}) {
  const mem = new Uint8Array(0x10000)
  mem.set(bytes, at)
  const cpu = new Cpu6502({ read: (a) => mem[a], write: (a, v) => { mem[a] = v } })
  cpu.pc = at
  Object.assign(cpu, setup)
  return { cpu, mem }
}
const run = (bytes, setup, steps = 1) => {
  const r = cpuWith(bytes, 0x0200, setup)
  let cycles = 0
  for (let i = 0; i < steps; i++) cycles += r.cpu.step()
  return { ...r, cycles }
}

describe('opcode table', () => {
  it('has exactly the 151 documented opcodes', () => {
    expect(OPCODES.filter(Boolean)).toHaveLength(151)
  })
  it('indexes opcodes by mnemonic and mode', () => {
    expect(BY_MNEMONIC.LDA.imm).toBe(0xa9)
    expect(BY_MNEMONIC.JMP.ind).toBe(0x6c)
    expect(BY_MNEMONIC.STA.imm).toBeUndefined()
  })
})

describe('loads, stores and flags', () => {
  it('LDA sets N and Z', () => {
    expect(run([0xa9, 0x00]).cpu.p & FLAG.Z).toBeTruthy()
    expect(run([0xa9, 0x80]).cpu.p & FLAG.N).toBeTruthy()
    expect(run([0xa9, 0x05]).cpu.p & (FLAG.N | FLAG.Z)).toBe(0)
  })
  it('STA writes and indexes without wrapping out of zero page for ,X', () => {
    const { mem } = run([0x95, 0xf0], { a: 7, x: 0x20 }) // STA $F0,X wraps to $10
    expect(mem[0x10]).toBe(7)
  })
  it('(zp),Y reads through a pointer and counts a page cross', () => {
    const r = cpuWith([0xb1, 0x10], 0x200, { y: 0x10 })
    r.mem[0x10] = 0xf8
    r.mem[0x11] = 0x30
    r.mem[0x3108] = 0x99
    expect(r.cpu.step()).toBe(6)
    expect(r.cpu.a).toBe(0x99)
  })
})

describe('arithmetic', () => {
  it('ADC adds with carry in and out', () => {
    const r = run([0x69, 0x10], { a: 0xf8, p: FLAG.U | FLAG.C })
    expect(r.cpu.a).toBe(0x09)
    expect(r.cpu.c).toBe(1)
  })
  it('ADC sets V on signed overflow', () => {
    expect(run([0x69, 0x01], { a: 0x7f }).cpu.v).toBe(1)
    expect(run([0x69, 0x01], { a: 0x10 }).cpu.v).toBe(0)
  })
  it('SBC borrows when the carry is clear', () => {
    expect(run([0xe9, 0x05], { a: 0x0a, p: FLAG.U }).cpu.a).toBe(4)
    const r = run([0xe9, 0x05], { a: 0x03, p: FLAG.U | FLAG.C })
    expect(r.cpu.a).toBe(0xfe)
    expect(r.cpu.c).toBe(0)
  })
  it('decimal mode adds and subtracts BCD', () => {
    expect(run([0x69, 0x28], { a: 0x19, p: FLAG.U | FLAG.D }).cpu.a).toBe(0x47)
    const carry = run([0x69, 0x01], { a: 0x99, p: FLAG.U | FLAG.D })
    expect([carry.cpu.a, carry.cpu.c]).toEqual([0, 1])
    expect(run([0xe9, 0x19], { a: 0x47, p: FLAG.U | FLAG.D | FLAG.C }).cpu.a).toBe(0x28)
  })
  it('CMP sets the carry when A >= the value', () => {
    expect(run([0xc9, 0x05], { a: 5 }).cpu.c).toBe(1)
    expect(run([0xc9, 0x06], { a: 5 }).cpu.c).toBe(0)
    expect(run([0xc9, 0x05], { a: 5 }).cpu.z).toBe(1)
  })
  it('shifts and rotates move the edge bit through the carry', () => {
    const asl = run([0x0a], { a: 0x81 })
    expect([asl.cpu.a, asl.cpu.c]).toEqual([0x02, 1])
    const ror = run([0x6a], { a: 0x01, p: FLAG.U | FLAG.C })
    expect([ror.cpu.a, ror.cpu.c]).toEqual([0x80, 1])
  })
  it('INC and DEC work on memory and wrap', () => {
    expect(run([0xee, 0x00, 0x30]).mem[0x3000]).toBe(1)
    const r = cpuWith([0xce, 0x00, 0x30])
    r.cpu.step()
    expect(r.mem[0x3000]).toBe(0xff)
  })
})

describe('control flow', () => {
  it('branches, with extra cycles when taken and across a page', () => {
    expect(run([0xd0, 0x05], { p: FLAG.U }).cycles).toBe(3) // BNE taken
    expect(run([0xf0, 0x05], { p: FLAG.U }).cycles).toBe(2) // BEQ not taken
    const cross = cpuWith([0xd0, 0x7f], 0x02f0, { p: FLAG.U })
    expect(cross.cpu.step()).toBe(4)
  })
  it('JSR and RTS use the stack', () => {
    const r = cpuWith([0x20, 0x10, 0x02, 0xea], 0x0200)
    r.mem[0x0210] = 0x60
    r.cpu.step()
    expect(r.cpu.pc).toBe(0x0210)
    expect(r.cpu.sp).toBe(0xfd)
    r.cpu.step()
    expect(r.cpu.pc).toBe(0x0203)
    expect(r.cpu.sp).toBe(0xff)
  })
  it('JSR calls onJsr first and skips the call when it answers', () => {
    const calls = []
    const mem = new Uint8Array(0x10000)
    mem.set([0x20, 0xd2, 0xff, 0xea], 0x200)
    const cpu = new Cpu6502({ read: (a) => mem[a], write: (a, v) => { mem[a] = v }, onJsr: (t) => { calls.push(t); return true } })
    cpu.pc = 0x200
    cpu.step()
    expect(calls).toEqual([0xffd2])
    expect(cpu.pc).toBe(0x203)
    expect(cpu.sp).toBe(0xff)
  })
  it('JMP (addr) has the page-wrap bug', () => {
    const r = cpuWith([0x6c, 0xff, 0x30])
    r.mem[0x30ff] = 0x34
    r.mem[0x3000] = 0x12
    r.mem[0x3100] = 0x99
    r.cpu.step()
    expect(r.cpu.pc).toBe(0x1234)
  })
  it('BRK stops when brkHalts is on, and vectors through $FFFE otherwise', () => {
    const halting = cpuWith([0x00])
    halting.cpu.brkHalts = true
    halting.cpu.step()
    expect(halting.cpu.halted).toBe(true)
    const real = cpuWith([0x00])
    real.mem[0xfffe] = 0x00
    real.mem[0xffff] = 0x90
    real.cpu.step()
    expect(real.cpu.pc).toBe(0x9000)
    expect(real.mem[0x01ff]).toBe(0x02)
    expect(real.mem[0x01fe]).toBe(0x02)
  })
  it('PHP pushes the B flag and PLP drops it', () => {
    const r = cpuWith([0x08, 0x28], 0x200, { p: FLAG.U | FLAG.C })
    r.cpu.step()
    expect(r.mem[0x01ff] & FLAG.B).toBeTruthy()
    r.cpu.step()
    expect(r.cpu.p & FLAG.B).toBe(0)
    expect(r.cpu.c).toBe(1)
  })
})

describe('undocumented opcodes', () => {
  it('stop the program with a clear message', () => {
    expect(() => run([0x02])).toThrow(/Opcode \$02 at \$0200 is not a documented 6502 instruction/)
  })
})
