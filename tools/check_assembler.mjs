// Assemble every reference solution, lesson and cheat sheet program, every opcode in every addressing mode, and
// every file in tools/samples with our assembler and with ca65/ld65 (from the cc65 package), and report any byte
// difference.
//
//   npm run check:assembler        (needs ca65 and ld65 on the PATH: `brew install cc65` / `apt install cc65`,
//                                    or set CC65_BIN to the folder that holds them)
//
// Exit codes: 0 = all identical, 1 = a difference, 2 = cc65 is not installed.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import solutions from '../src/data/solutions.js'
import lessons from '../src/data/lessons.js'
import { PARADIGMS } from '../src/data/cheatsheet.js'
import { OPCODES } from '../src/mos6502/cpu.js'
import { assemble } from '../src/mos6502/assembler.js'

const bin = (name) => (process.env.CC65_BIN ? join(process.env.CC65_BIN, name) : name)
if (spawnSync(bin('ca65'), ['--version']).error || spawnSync(bin('ld65'), ['--version']).error) {
  console.error('ca65/ld65 are not installed (try `brew install cc65` or `apt install cc65`, or set CC65_BIN).')
  process.exit(2)
}

// the directives ca65 spells differently
const CA65_DIRECTIVE = { '.fill': '.res', '.ds': '.res', '.db': '.byte', '.dw': '.word' }

// What the app shows is handed to ca65 exactly as written. Only the files in tools/samples, which exercise spellings
// the trainer accepts and ca65 does not, are translated first. One origin per program: ld65 writes a single block.
function toCa65(name, src) {
  if (src.split('\n').filter((line) => /^\s*(\.org\b|\*\s*=)/i.test(line)).length > 1) return null
  if (!name.startsWith('sample:')) return src
  const translated = src.replace(/(^|\s)(\.fill|\.ds|\.db|\.dw)\b/gim, (_, space, dir) => space + CA65_DIRECTIVE[dir.toLowerCase()])
  return `.feature labels_without_colons\n.feature pc_assignment\n${translated}`
}

const operand = { imp: '', acc: 'A', imm: '#$12', zp: '$12', zpx: '$12,X', zpy: '$12,Y', abs: '$1234', abx: '$1234,X', aby: '$1234,Y', ind: '($1234)', izx: '($12,X)', izy: '($12),Y', rel: '*+2' }
const sources = []
for (const [id, src] of Object.entries(solutions)) sources.push([`solution:${id}`, src])
for (const l of lessons) {
  l.content.filter((b) => b.type === 'code' && !b.fragment).forEach((b, i) => sources.push([`lesson:${l.id}#${i + 1}`, b.code]))
}
for (const p of PARADIGMS) sources.push([`cheatsheet:${p.id}`, p.code])
sources.push(['all opcodes and modes', ['        .org $C000', ...OPCODES.flatMap((o) => (o ? [`        ${o.mn} ${operand[o.mode]}`] : []))].join('\n') + '\n'])
const samplesDir = new URL('./samples/', import.meta.url)
for (const f of readdirSync(samplesDir).filter((n) => n.endsWith('.asm'))) sources.push([`sample:${f}`, readFileSync(new URL(f, samplesDir), 'utf8')])

const dir = mkdtempSync(join(tmpdir(), '6502-asm-'))
const cfg = join(dir, 'x.cfg')
writeFileSync(cfg, 'MEMORY { M: start = $C000, size = $3000, file = %O; }\nSEGMENTS { CODE: load = M, type = rw; }\n')
let bad = 0
try {
  for (const [name, src] of sources) {
    const theirSrc = toCa65(name, src)
    if (theirSrc === null) { console.log(`SKIP      ${name}: more than one origin`); continue }
    writeFileSync(join(dir, 'x.s'), theirSrc)
    const asm = spawnSync(bin('ca65'), ['-o', join(dir, 'x.o'), join(dir, 'x.s')], { encoding: 'utf8' })
    const link = asm.status === 0 ? spawnSync(bin('ld65'), ['-C', cfg, '-o', join(dir, 'x.bin'), join(dir, 'x.o')], { encoding: 'utf8' }) : asm
    if (link.status !== 0) {
      console.log(`REJECTED  ${name}: ca65 said ${(link.stderr || link.stdout).trim().split('\n')[0]}`)
      bad++
      continue
    }
    const segments = assemble(src).segments
    const ours = Buffer.from(segments.flatMap((s) => s.bytes))
    if (segments.length === 1 && ours.equals(readFileSync(join(dir, 'x.bin')))) console.log(`identical ${name} (${ours.length} bytes)`)
    else { console.log(`DIFFERENT ${name}`); bad++ }
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(bad ? `${bad} difference(s)` : `all ${sources.length} programs are byte-identical to ca65`)
process.exit(bad ? 1 : 0)
