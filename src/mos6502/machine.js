import { Cpu6502, FLAG } from './cpu.js'
import { hex } from './format.js'

// A 6502 with 64K of RAM and three stand-ins for Commodore 64 ROM routines, each trapped here instead of running ROM
// code (there is no ROM). All are real entry points. CHROUT and LINPRT were checked by running the real ROM:
//  - JSR $FFD2 (CHROUT, the KERNAL's "print a character") prints the character whose code is in A, as the C64's
//    screen does (PETSCII, see printChar). A, X and Y come back unchanged. The screen routine ends with PLA, CLC,
//    CLI, so the carry and interrupt-disable flags are clear and N and Z describe A.
//  - JSR $BDCD (LINPRT, in BASIC's ROM) prints the unsigned 16-bit number in A (high byte) and X (low byte) as
//    decimal digits, with no leading space. The real routine leaves junk in the registers, so the trainer zeroes them.
//  - JSR $AB1E (STROUT, in BASIC's ROM) prints the text whose address is in A (low byte) and Y (high byte), up to a 0
//    byte or a double quote. Its length is counted in one byte: with no end in the first 256 bytes the real routine
//    never returns, so the trainer stops with an error. Junk is left in A, X and Y, so the trainer zeroes them. Taken
//    from a disassembly of the ROM, not run against it. The zero page bytes it uses are not modelled.
// Not modelled: the KERNAL and BASIC ROMs, the screen, the VIC-II, SID and CIA chips, the 6510's I/O port at $00/$01
// and interrupts. All 64K is RAM. See docs/assembler.md.
export const ROM = { CHROUT: 0xffd2, LINPRT: 0xbdcd, STROUT: 0xab1e }
export const DEFAULT_MAX_STEPS = 200000
export const MAX_OUTPUT = 20000 // characters kept; a runaway print loop cannot flood the page
export const TRUNCATED_MARK = '\n[output truncated]'

const FLAG_KEYS = { C: FLAG.C, Z: FLAG.Z, I: FLAG.I, D: FLAG.D, V: FLAG.V, N: FLAG.N }
// The ROM areas of a C64 (BASIC at $A000-$BFFF, KERNAL at $E000-$FFFF): calling an address in them that the trainer
// does not emulate is an error, not a silent crash into empty RAM.
const inRom = (addr) => (addr >= 0xa000 && addr < 0xc000) || addr >= 0xe000

export class Machine {
  constructor() {
    this.output = ''
    this.truncated = false
    this.lowercase = false // the character set: false = uppercase/graphics, true = lowercase/uppercase
    this.callCounts = new Map() // JSR target address -> times called
    this.memory = new Uint8Array(0x10000)
    this.cpu = new Cpu6502({
      read: (addr) => this.memory[addr],
      write: (addr, value) => { this.memory[addr] = value },
      onJsr: (target, cpu) => this.romCall(target, cpu),
      onCall: (target) => this.callCounts.set(target, (this.callCounts.get(target) ?? 0) + 1),
    })
    // a BRK ends the program (a real one would jump through the IRQ vector)
    this.cpu.brkHalts = true
  }

  print(text) {
    if (this.truncated) return
    if (this.output.length + text.length > MAX_OUTPUT) {
      this.output = this.output.slice(0, MAX_OUTPUT) + TRUNCATED_MARK
      this.truncated = true
    } else this.output += text
  }

  // JSR $FFD2: what the C64 screen shows for a PETSCII code. A new machine starts in the uppercase/graphics
  // character set, where codes 65-90 are the capital letters. Code 14 switches to the lowercase/uppercase set (65-90
  // become lower case, and 193-218 are the capitals) and 142 switches back. Codes 193-218 and 97-122 are the same
  // letters in the second set and graphics in the first. Graphics characters print as "?" here. 13 is a newline, 147
  // clears the screen, and the other control codes (colours, cursor movement, reverse) print nothing.
  printChar(code) {
    if (code === 13) this.print('\n')
    else if (code === 147) {
      this.output = ''
      this.truncated = false
    } else if (code === 14) this.lowercase = true
    else if (code === 142) this.lowercase = false
    else if (code < 32 || (code >= 128 && code < 160)) return
    else if (code >= 65 && code <= 90) this.print(String.fromCharCode(this.lowercase ? code + 32 : code))
    else if ((code >= 193 && code <= 218) || (code >= 97 && code <= 122)) this.print(this.lowercase ? String.fromCharCode((code & 0x1f) + 64) : '?')
    else if (code < 96) this.print({ 92: '£', 94: '↑', 95: '←' }[code] ?? String.fromCharCode(code))
    else this.print('?')
  }

  // JSR $AB1E: see the notes at the top of the file
  printString(addr) {
    const codes = []
    for (let i = 0; i < 256; i++) {
      const code = this.memory[(addr + i) & 0xffff]
      if (code === 0 || code === 34) {
        codes.forEach((c) => this.printChar(c))
        return
      }
      codes.push(code)
    }
    throw new Error('JSR $AB1E found no 0 byte in the first 256 bytes of the text, so on a real C64 it would never return')
  }

  // A JSR (or a JMP, see run) to a ROM address. Returns true when the routine is emulated (so no real call is made).
  romCall(target, cpu) {
    if (target === ROM.CHROUT) {
      this.printChar(cpu.a)
      cpu.setFlag(FLAG.C | FLAG.I, false)
      cpu.setNZ(cpu.a)
      return true
    }
    if (target === ROM.LINPRT) {
      this.print(String((cpu.a << 8) | cpu.x))
      // the real routine uses the registers freely, so they are not trusted afterwards: zero them so that a
      // program relying on them fails the tests
      cpu.a = 0
      cpu.x = 0
      cpu.y = 0
      return true
    }
    if (target === ROM.STROUT) {
      this.printString(cpu.a | (cpu.y << 8))
      cpu.a = 0
      cpu.x = 0
      cpu.y = 0
      return true
    }
    if (inRom(target)) {
      throw new Error(`${hex(target, 4)} is a C64 ROM routine this trainer does not emulate (print with JSR $FFD2, a number with JSR $BDCD, or text with JSR $AB1E)`)
    }
    return false
  }

  load(program) {
    for (const seg of program.segments) this.memory.set(seg.bytes, seg.addr)
    this.cpu.pc = program.entry
  }

  poke(addr, bytes) {
    this.memory.set(bytes, addr)
  }

  setRegisters(regs = {}) {
    const cpu = this.cpu
    for (const [name, value] of Object.entries(regs)) {
      const key = name.toUpperCase()
      if (key === 'A') cpu.a = value & 0xff
      else if (key === 'X') cpu.x = value & 0xff
      else if (key === 'Y') cpu.y = value & 0xff
      else if (key === 'SP') cpu.sp = value & 0xff
      else if (key in FLAG_KEYS) cpu.setFlag(FLAG_KEYS[key], value)
      else throw new Error(`Unknown register "${name}"`)
    }
  }

  getRegisters() {
    const cpu = this.cpu
    return {
      A: cpu.a, X: cpu.x, Y: cpu.y, SP: cpu.sp, PC: cpu.pc, P: cpu.p,
      N: cpu.n, V: cpu.v, D: cpu.d, I: cpu.i, Z: cpu.z, C: cpu.c,
    }
  }

  // Runs until the program ends or the step limit. The program ends at BRK, or at an RTS with nothing left on
  // the stack (the way a machine-code program returns to BASIC). Returns { halted, steps, cycles, timedOut }.
  run(maxSteps = DEFAULT_MAX_STEPS) {
    const cpu = this.cpu
    const start = cpu.cycles
    let steps = 0
    let halted = false
    while (steps < maxSteps) {
      if (cpu.halted || (this.memory[cpu.pc] === 0x60 && cpu.sp === 0xff)) {
        halted = true
        break
      }
      if (inRom(cpu.pc)) {
        // Reached by a JMP or a branch instead of a JSR: `JMP $FFD2` as a tail call is a common idiom. The routine does
        // its work and its own RTS returns to whoever called the code that jumped to it. An address that is not
        // emulated makes romCall throw.
        this.romCall(cpu.pc, cpu)
        if (cpu.sp === 0xff) {
          halted = true
          break
        }
        cpu.returnFromSubroutine()
      } else cpu.step()
      steps++
    }
    return { halted, steps, cycles: cpu.cycles - start, timedOut: !halted }
  }
}
