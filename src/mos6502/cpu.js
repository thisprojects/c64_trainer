// The MOS 6502 (NMOS, as in the Commodore 64's 6510 apart from its I/O port): all 151 documented opcodes, with
// the real cycle counts, decimal mode and the JMP ($xxFF) page-wrap bug. Undocumented opcodes stop the program.
//
// Flags live in the P byte: bit 7 N, 6 V, 5 (always 1), 4 B, 3 D, 2 I, 1 Z, 0 C. B is not a real flag: it only
// exists in the copy of P that PHP and BRK push.

import { hex } from './format.js'

export const FLAG = { C: 0x01, Z: 0x02, I: 0x04, D: 0x08, B: 0x10, U: 0x20, V: 0x40, N: 0x80 }

// ---------- the opcode table ----------
// { mn, mode, bytes, cycles, penalty }  (penalty: +1 cycle when indexing crosses a page)
const OPS = new Array(256).fill(null)
const MODE_BYTES = { imp: 1, acc: 1, imm: 2, zp: 2, zpx: 2, zpy: 2, abs: 3, abx: 3, aby: 3, ind: 3, izx: 2, izy: 2, rel: 2 }
const def = (op, mn, mode, cycles, penalty = false) => { OPS[op] = { mn, mode, bytes: MODE_BYTES[mode], cycles, penalty } }

// The regular group: izx +0, zp +4, imm +8, abs +C, izy +10, zpx +14, aby +18, abx +1C from the base opcode.
const ALU = { ORA: 0x01, AND: 0x21, EOR: 0x41, ADC: 0x61, STA: 0x81, LDA: 0xa1, CMP: 0xc1, SBC: 0xe1 }
for (const [mn, base] of Object.entries(ALU)) {
  const store = mn === 'STA'
  def(base, mn, 'izx', 6)
  def(base + 0x04, mn, 'zp', 3)
  if (!store) def(base + 0x08, mn, 'imm', 2)
  def(base + 0x0c, mn, 'abs', 4)
  def(base + 0x10, mn, 'izy', store ? 6 : 5, !store)
  def(base + 0x14, mn, 'zpx', 4)
  def(base + 0x18, mn, 'aby', store ? 5 : 4, !store)
  def(base + 0x1c, mn, 'abx', store ? 5 : 4, !store)
}
// Shifts and increments: zp +4, acc +8, abs +C, zpx +14, abx +1C.
const RMW = { ASL: 0x02, ROL: 0x22, LSR: 0x42, ROR: 0x62, DEC: 0xc2, INC: 0xe2 }
for (const [mn, base] of Object.entries(RMW)) {
  def(base + 0x04, mn, 'zp', 5)
  if (mn !== 'DEC' && mn !== 'INC') def(base + 0x08, mn, 'acc', 2)
  def(base + 0x0c, mn, 'abs', 6)
  def(base + 0x14, mn, 'zpx', 6)
  def(base + 0x1c, mn, 'abx', 7)
}
def(0xa2, 'LDX', 'imm', 2); def(0xa6, 'LDX', 'zp', 3); def(0xb6, 'LDX', 'zpy', 4); def(0xae, 'LDX', 'abs', 4); def(0xbe, 'LDX', 'aby', 4, true)
def(0xa0, 'LDY', 'imm', 2); def(0xa4, 'LDY', 'zp', 3); def(0xb4, 'LDY', 'zpx', 4); def(0xac, 'LDY', 'abs', 4); def(0xbc, 'LDY', 'abx', 4, true)
def(0x86, 'STX', 'zp', 3); def(0x96, 'STX', 'zpy', 4); def(0x8e, 'STX', 'abs', 4)
def(0x84, 'STY', 'zp', 3); def(0x94, 'STY', 'zpx', 4); def(0x8c, 'STY', 'abs', 4)
def(0xe0, 'CPX', 'imm', 2); def(0xe4, 'CPX', 'zp', 3); def(0xec, 'CPX', 'abs', 4)
def(0xc0, 'CPY', 'imm', 2); def(0xc4, 'CPY', 'zp', 3); def(0xcc, 'CPY', 'abs', 4)
def(0x24, 'BIT', 'zp', 3); def(0x2c, 'BIT', 'abs', 4)
def(0x4c, 'JMP', 'abs', 3); def(0x6c, 'JMP', 'ind', 5)
def(0x20, 'JSR', 'abs', 6); def(0x60, 'RTS', 'imp', 6); def(0x40, 'RTI', 'imp', 6); def(0x00, 'BRK', 'imp', 7)
for (const [mn, op] of Object.entries({ BPL: 0x10, BMI: 0x30, BVC: 0x50, BVS: 0x70, BCC: 0x90, BCS: 0xb0, BNE: 0xd0, BEQ: 0xf0 })) def(op, mn, 'rel', 2)
const IMPLIED = {
  CLC: 0x18, SEC: 0x38, CLI: 0x58, SEI: 0x78, CLV: 0xb8, CLD: 0xd8, SED: 0xf8, NOP: 0xea,
  TAX: 0xaa, TXA: 0x8a, TAY: 0xa8, TYA: 0x98, TSX: 0xba, TXS: 0x9a, INX: 0xe8, INY: 0xc8, DEX: 0xca, DEY: 0x88,
}
for (const [mn, op] of Object.entries(IMPLIED)) def(op, mn, 'imp', 2)
def(0x48, 'PHA', 'imp', 3); def(0x08, 'PHP', 'imp', 3); def(0x68, 'PLA', 'imp', 4); def(0x28, 'PLP', 'imp', 4)

export const OPCODES = OPS
// mnemonic -> { mode -> opcode }, for the assembler
export const BY_MNEMONIC = {}
OPS.forEach((o, op) => {
  if (!o) return
  BY_MNEMONIC[o.mn] ??= {}
  BY_MNEMONIC[o.mn][o.mode] = op
})

// Each conditional branch: the flag it tests and the value of that flag that makes it jump.
const BRANCH = {
  BPL: [FLAG.N, false], BMI: [FLAG.N, true], BVC: [FLAG.V, false], BVS: [FLAG.V, true],
  BCC: [FLAG.C, false], BCS: [FLAG.C, true], BNE: [FLAG.Z, false], BEQ: [FLAG.Z, true],
}

export class Cpu6502 {
  // read(addr) and write(addr, value) reach the machine's memory. onJsr(target, cpu) may answer a call to a
  // ROM routine itself (return true) instead of running it.
  constructor({ read, write, onJsr = null, onCall = null } = {}) {
    this.read = read
    this.write = write
    this.onJsr = onJsr
    this.onCall = onCall
    this.a = 0
    this.x = 0
    this.y = 0
    this.sp = 0xff
    this.pc = 0
    this.p = FLAG.U | FLAG.I
    this.halted = false // set by BRK when brkHalts is on
    this.brkHalts = false
    this.cycles = 0
    this.crossed = false // whether the last indexed address carried into the high byte (set by address())
  }

  get c() { return this.p & FLAG.C }
  get z() { return (this.p & FLAG.Z) >> 1 }
  get i() { return (this.p & FLAG.I) >> 2 }
  get d() { return (this.p & FLAG.D) >> 3 }
  get v() { return (this.p & FLAG.V) >> 6 }
  get n() { return (this.p & FLAG.N) >> 7 }

  setFlag(mask, on) { this.p = on ? this.p | mask : this.p & ~mask }
  setNZ(v) { this.p = (this.p & ~(FLAG.N | FLAG.Z)) | (v & 0x80) | (v === 0 ? FLAG.Z : 0); return v }

  push(v) { this.write(0x100 | this.sp, v & 0xff); this.sp = (this.sp - 1) & 0xff }
  pull() { this.sp = (this.sp + 1) & 0xff; return this.read(0x100 | this.sp) }
  fetch() { const v = this.read(this.pc); this.pc = (this.pc + 1) & 0xffff; return v }
  fetchWord() { const lo = this.fetch(); return lo | (this.fetch() << 8) }
  readWord(addr) { return this.read(addr) | (this.read((addr + 1) & 0xffff) << 8) }

  // The effective address of an operand. Sets this.crossed when indexing carried into the high byte.
  address(mode) {
    this.crossed = false
    switch (mode) {
      case 'imm': { const a = this.pc; this.pc = (this.pc + 1) & 0xffff; return a }
      case 'zp': return this.fetch()
      case 'zpx': return (this.fetch() + this.x) & 0xff
      case 'zpy': return (this.fetch() + this.y) & 0xff
      case 'abs': return this.fetchWord()
      case 'abx': case 'aby': {
        const base = this.fetchWord()
        const addr = (base + (mode === 'abx' ? this.x : this.y)) & 0xffff
        this.crossed = (base & 0xff00) !== (addr & 0xff00)
        return addr
      }
      case 'izx': {
        const zp = (this.fetch() + this.x) & 0xff
        return this.read(zp) | (this.read((zp + 1) & 0xff) << 8)
      }
      case 'izy': {
        const zp = this.fetch()
        const base = this.read(zp) | (this.read((zp + 1) & 0xff) << 8)
        const addr = (base + this.y) & 0xffff
        this.crossed = (base & 0xff00) !== (addr & 0xff00)
        return addr
      }
      default: throw new Error(`no address for mode ${mode}`)
    }
  }

  adc(m) {
    const a = this.a
    const carry = this.c
    const binary = a + m + carry
    if (this.p & FLAG.D) {
      // NMOS decimal mode. Z comes from the binary sum; N and V from the sum before the high digit is corrected.
      let lo = (a & 0x0f) + (m & 0x0f) + carry
      if (lo >= 0x0a) lo = ((lo + 0x06) & 0x0f) + 0x10
      const signed = (x) => (x & 0x80 ? (x & 0xf0) - 0x100 : x & 0xf0)
      const mid = signed(a) + signed(m) + lo
      this.setFlag(FLAG.N, mid & 0x80)
      this.setFlag(FLAG.V, mid < -128 || mid > 127)
      this.setFlag(FLAG.Z, (binary & 0xff) === 0)
      let sum = (a & 0xf0) + (m & 0xf0) + lo
      if (sum >= 0xa0) sum += 0x60
      this.setFlag(FLAG.C, sum >= 0x100)
      this.a = sum & 0xff
      return
    }
    this.setFlag(FLAG.V, (~(a ^ m) & (a ^ binary) & 0x80) !== 0)
    this.setFlag(FLAG.C, binary > 0xff)
    this.a = this.setNZ(binary & 0xff)
  }

  sbc(m) {
    const a = this.a
    const carry = this.c
    const binary = a - m - (1 - carry)
    this.setFlag(FLAG.V, ((a ^ m) & (a ^ binary) & 0x80) !== 0)
    this.setFlag(FLAG.C, binary >= 0)
    this.setNZ(binary & 0xff)
    if (this.p & FLAG.D) {
      let lo = (a & 0x0f) - (m & 0x0f) + carry - 1
      if (lo < 0) lo = ((lo - 0x06) & 0x0f) - 0x10
      let r = (a & 0xf0) - (m & 0xf0) + lo
      if (r < 0) r -= 0x60
      this.a = r & 0xff
    } else this.a = binary & 0xff
  }

  compare(reg, m) {
    this.setFlag(FLAG.C, reg >= m)
    this.setNZ((reg - m) & 0xff)
  }

  shift(mn, v) {
    let r
    if (mn === 'ASL') { this.setFlag(FLAG.C, v & 0x80); r = (v << 1) & 0xff }
    else if (mn === 'LSR') { this.setFlag(FLAG.C, v & 1); r = v >> 1 }
    else if (mn === 'ROL') { const c = this.c; this.setFlag(FLAG.C, v & 0x80); r = ((v << 1) | c) & 0xff }
    else { const c = this.c; this.setFlag(FLAG.C, v & 1); r = (v >> 1) | (c << 7) }
    return this.setNZ(r)
  }

  // What RTS does: pull the return address and continue after it.
  returnFromSubroutine() {
    const lo = this.pull()
    this.pc = ((lo | (this.pull() << 8)) + 1) & 0xffff
  }

  // Runs one instruction and returns the cycles it took.
  step() {
    const at = this.pc
    const op = this.fetch()
    const info = OPS[op]
    if (!info) throw new Error(`Opcode ${hex(op, 2)} at ${hex(at, 4)} is not a documented 6502 instruction`)
    const { mn, mode } = info
    let cycles = info.cycles

    switch (mn) {
      case 'LDA': case 'LDX': case 'LDY': {
        const m = this.read(this.address(mode))
        if (mn === 'LDA') this.a = this.setNZ(m)
        else if (mn === 'LDX') this.x = this.setNZ(m)
        else this.y = this.setNZ(m)
        break
      }
      case 'STA': this.write(this.address(mode), this.a); break
      case 'STX': this.write(this.address(mode), this.x); break
      case 'STY': this.write(this.address(mode), this.y); break
      case 'ADC': this.adc(this.read(this.address(mode))); break
      case 'SBC': this.sbc(this.read(this.address(mode))); break
      case 'AND': this.a = this.setNZ(this.a & this.read(this.address(mode))); break
      case 'ORA': this.a = this.setNZ(this.a | this.read(this.address(mode))); break
      case 'EOR': this.a = this.setNZ(this.a ^ this.read(this.address(mode))); break
      case 'CMP': this.compare(this.a, this.read(this.address(mode))); break
      case 'CPX': this.compare(this.x, this.read(this.address(mode))); break
      case 'CPY': this.compare(this.y, this.read(this.address(mode))); break
      case 'BIT': {
        const m = this.read(this.address(mode))
        this.setFlag(FLAG.Z, (this.a & m) === 0)
        this.p = (this.p & ~(FLAG.N | FLAG.V)) | (m & (FLAG.N | FLAG.V))
        break
      }
      case 'ASL': case 'LSR': case 'ROL': case 'ROR':
        if (mode === 'acc') this.a = this.shift(mn, this.a)
        else { const addr = this.address(mode); this.write(addr, this.shift(mn, this.read(addr))) }
        break
      case 'INC': case 'DEC': {
        const addr = this.address(mode)
        this.write(addr, this.setNZ((this.read(addr) + (mn === 'INC' ? 1 : -1)) & 0xff))
        break
      }
      case 'INX': this.x = this.setNZ((this.x + 1) & 0xff); break
      case 'INY': this.y = this.setNZ((this.y + 1) & 0xff); break
      case 'DEX': this.x = this.setNZ((this.x - 1) & 0xff); break
      case 'DEY': this.y = this.setNZ((this.y - 1) & 0xff); break
      case 'TAX': this.x = this.setNZ(this.a); break
      case 'TAY': this.y = this.setNZ(this.a); break
      case 'TXA': this.a = this.setNZ(this.x); break
      case 'TYA': this.a = this.setNZ(this.y); break
      case 'TSX': this.x = this.setNZ(this.sp); break
      case 'TXS': this.sp = this.x; break
      case 'PHA': this.push(this.a); break
      case 'PLA': this.a = this.setNZ(this.pull()); break
      case 'PHP': this.push(this.p | FLAG.B | FLAG.U); break
      case 'PLP': this.p = (this.pull() & ~FLAG.B) | FLAG.U; break
      case 'CLC': this.setFlag(FLAG.C, false); break
      case 'SEC': this.setFlag(FLAG.C, true); break
      case 'CLI': this.setFlag(FLAG.I, false); break
      case 'SEI': this.setFlag(FLAG.I, true); break
      case 'CLD': this.setFlag(FLAG.D, false); break
      case 'SED': this.setFlag(FLAG.D, true); break
      case 'CLV': this.setFlag(FLAG.V, false); break
      case 'NOP': break
      case 'JMP':
        if (mode === 'abs') this.pc = this.fetchWord()
        else {
          const ptr = this.fetchWord()
          // the real chip never carries into the pointer's high byte: JMP ($10FF) reads $10FF and $1000
          this.pc = this.read(ptr) | (this.read((ptr & 0xff00) | ((ptr + 1) & 0xff)) << 8)
        }
        break
      case 'JSR': {
        const target = this.readWord(this.pc)
        this.onCall?.(target)
        if (this.onJsr?.(target, this)) { this.pc = (this.pc + 2) & 0xffff; break }
        // Like the chip: read the low byte, push the return address, then read the high byte. The order only shows
        // when the JSR itself sits in the stack page, where the push overwrites its own operand.
        const lo = this.fetch()
        this.push(this.pc >> 8)
        this.push(this.pc & 0xff)
        this.pc = lo | (this.fetch() << 8)
        break
      }
      case 'RTS': this.returnFromSubroutine(); break
      case 'RTI': {
        this.p = (this.pull() & ~FLAG.B) | FLAG.U
        const lo = this.pull()
        this.pc = lo | (this.pull() << 8)
        break
      }
      case 'BRK':
        if (this.brkHalts) { this.halted = true; break }
        this.fetch() // BRK has a padding byte after it
        this.push(this.pc >> 8)
        this.push(this.pc & 0xff)
        this.push(this.p | FLAG.B | FLAG.U)
        this.setFlag(FLAG.I, true)
        this.pc = this.readWord(0xfffe)
        break
      case 'BPL': case 'BMI': case 'BVC': case 'BVS': case 'BCC': case 'BCS': case 'BNE': case 'BEQ': {
        const [flag, jumpIf] = BRANCH[mn]
        const offset = this.fetch()
        if (((this.p & flag) !== 0) === jumpIf) {
          const target = (this.pc + (offset < 0x80 ? offset : offset - 0x100)) & 0xffff
          cycles += (this.pc & 0xff00) === (target & 0xff00) ? 1 : 2
          this.pc = target
        }
        break
      }
      default: throw new Error(`the CPU has no code for ${mn}`)
    }
    if (info.penalty && this.crossed) cycles++
    this.cycles += cycles
    return cycles
  }
}
