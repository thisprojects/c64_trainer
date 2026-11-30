// Compare the CPU core with the SingleStepTests 6502 data (real-chip behaviour: registers, RAM and cycle counts
// after every documented opcode, 10,000 random cases each, decimal mode included).
//
//   npm run check:cpu                 (downloads the data into tools/6502-tests/ the first time; needs network access)
//   npm run check:cpu -- --cases 500  (only the first 500 of the 10,000 cases per opcode: quicker, once it is downloaded)
//
// Exit codes: 0 = all identical, 1 = a difference, 2 = the data could not be downloaded.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Cpu6502, OPCODES } from '../src/mos6502/cpu.js'

const DIR = new URL('./6502-tests/', import.meta.url)
const BASE = 'https://raw.githubusercontent.com/SingleStepTests/65x02/main/6502/v1/'
mkdirSync(DIR, { recursive: true })
const limit = Number(process.argv[process.argv.indexOf('--cases') + 1]) || Infinity

const ops = OPCODES.map((o, i) => (o ? i : null)).filter((i) => i !== null)
// download what is missing, eight files at a time
const fileOf = (op) => op.toString(16).padStart(2, '0') + '.json'
const missing = ops.filter((op) => !existsSync(new URL(fileOf(op), DIR)))
for (let i = 0; i < missing.length; i += 8) {
  await Promise.all(missing.slice(i, i + 8).map(async (op) => {
    const res = await fetch(BASE + fileOf(op)).catch(() => null)
    if (!res?.ok) { console.error(`could not download ${fileOf(op)}`); process.exit(2) }
    writeFileSync(new URL(fileOf(op), DIR), Buffer.from(await res.arrayBuffer()))
  }))
}

let bad = 0
let cases = 0
for (const op of ops) {
  const name = fileOf(op)
  const tests = JSON.parse(readFileSync(new URL(name, DIR), 'utf8')).slice(0, limit)
  let failed = 0
  for (const t of tests) {
    const mem = new Uint8Array(0x10000)
    for (const [a, v] of t.initial.ram) mem[a] = v
    const cpu = new Cpu6502({ read: (a) => mem[a], write: (a, v) => { mem[a] = v } })
    Object.assign(cpu, { pc: t.initial.pc, sp: t.initial.s, a: t.initial.a, x: t.initial.x, y: t.initial.y, p: t.initial.p })
    let cycles
    try { cycles = cpu.step() } catch (e) { cycles = e.message }
    const f = t.final
    const same = cpu.pc === f.pc && cpu.sp === f.s && cpu.a === f.a && cpu.x === f.x && cpu.y === f.y &&
      (cpu.p & 0xef) === (f.p & 0xef) && cycles === t.cycles.length && f.ram.every(([a, v]) => mem[a] === v)
    cases++
    if (!same) {
      if (failed++ === 0) {
        console.log(`DIFFERENT ${name} ${t.name}`)
        console.log('  got     ', { pc: cpu.pc, sp: cpu.sp, a: cpu.a, x: cpu.x, y: cpu.y, p: cpu.p, cycles })
        console.log('  expected', { pc: f.pc, sp: f.s, a: f.a, x: f.x, y: f.y, p: f.p, cycles: t.cycles.length })
      }
    }
  }
  if (failed) { bad++; console.log(`  ${failed} of ${tests.length} cases differ in ${name}`) }
}
console.log(bad ? `${bad} opcode(s) differ` : `all ${ops.length} documented opcodes match (${cases} cases)`)
process.exit(bad ? 1 : 0)
