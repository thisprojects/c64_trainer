// Run Klaus Dormann's 6502 functional test (every documented opcode and flag, a 64K image that reports success by
// jumping to a known address) on the CPU core.
//
//   npm run check:roms     (downloads the image into tools/test-roms/ the first time; needs network access)
//
// Exit codes: 0 = passed, 1 = failed, 2 = the image could not be downloaded.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Cpu6502 } from '../src/mos6502/cpu.js'

const DIR = new URL('./test-roms/', import.meta.url)
const URL_BIN = 'https://raw.githubusercontent.com/Klaus2m5/6502_65C02_functional_tests/master/bin_files/6502_functional_test.bin'
const SUCCESS = 0x3469 // where the image loops forever when every test passed (see its listing)
mkdirSync(DIR, { recursive: true })
const file = new URL('6502_functional_test.bin', DIR)
if (!existsSync(file)) {
  const res = await fetch(URL_BIN).catch(() => null)
  if (!res?.ok) { console.error('could not download the functional test image'); process.exit(2) }
  writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}
const mem = new Uint8Array(0x10000)
mem.set(readFileSync(file))
const cpu = new Cpu6502({ read: (a) => mem[a], write: (a, v) => { mem[a] = v } })
cpu.pc = 0x0400
let steps = 0
for (;;) {
  const before = cpu.pc
  cpu.step()
  steps++
  if (cpu.pc === before) break // a jump to itself: the test has finished, one way or the other
  if (steps > 200_000_000) { console.log('gave up'); process.exit(1) }
}
const ok = cpu.pc === SUCCESS
console.log(ok ? `functional test passed (${steps} instructions)` : `functional test FAILED: stuck at $${cpu.pc.toString(16).toUpperCase()}`)
process.exit(ok ? 0 : 1)
