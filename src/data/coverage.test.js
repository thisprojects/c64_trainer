import { describe, it, expect } from 'vitest'
import lessons from './lessons.js'
import challenges from './challenges.js'
import solutions from './solutions.js'
import { MNEMONICS } from '../mos6502/assembler.js'

// A learner can only be asked to use an instruction a lesson has already shown. This reads the
// instruction "forms" out of every lesson's worked examples and text, and checks that each
// lesson's task and each challenge only needs forms taught by then. A form is a mnemonic
// (LD, ADD ...) plus, where the operands change what it is, a tag for them: ADD IX is not ADD A,
// and LD A,(IX+d) is not LD A,(HL).

const DIRECTIVES = new Set(['.ORG', '.BYTE', '.DB', '.WORD', '.DW', '.RES', '.FILL', '.DS'])
// instructions whose operand is a place to go, not a byte to read or write
const CONTROL = new Set(['BCC', 'BCS', 'BEQ', 'BMI', 'BNE', 'BPL', 'BVC', 'BVS', 'JMP', 'JSR'])
const word = (s) => /^[A-Za-z]{2,4}$/.test(s)

function formsFor(mnemonic, operands) {
  const forms = [mnemonic]
  const ops = operands.trim().toUpperCase()
  // the addressing forms that are new things to learn: indexed, the two indirect ones, and a plain memory operand
  // (a constant is `#n`, and jumps, calls and branches take a label, so none of those count as memory)
  if (/^\(.*\)\s*,\s*Y$/.test(ops)) forms.push('(ZP),Y')
  else if (/^\(.*,\s*X\)$/.test(ops)) forms.push('(ZP,X)')
  else if (/,\s*X$/.test(ops)) forms.push(',X')
  else if (/,\s*Y$/.test(ops)) forms.push(',Y')
  else if (ops && ops !== 'A' && !ops.startsWith('#') && !ops.startsWith('(') && !CONTROL.has(mnemonic)) forms.push('MEM')
  return forms
}

function formsOfCode(code) {
  const found = new Set()
  for (const raw of code.split('\n')) {
    let line = raw.replace(/;.*$/, '').trim()
    if (!line) continue
    line = line.replace(/^[A-Za-z_]\w*:\s*/, '')
    const tokens = line.split(/\s+/).filter(Boolean)
    if (!tokens.length) continue
    // a label written without a colon, such as `WIDTH EQU 4` or `loop LD A,1`
    if (!MNEMONICS.has(tokens[0].toLowerCase()) && !DIRECTIVES.has(tokens[0].toUpperCase())) tokens.shift()
    const first = tokens[0]?.toUpperCase()
    if (!first || !word(first) || DIRECTIVES.has(first)) continue
    formsFor(first, tokens.slice(1).join(' ')).forEach((f) => found.add(f))
  }
  return found
}

// instruction names written in `backticks`, and the forms they show
function formsOfText(text) {
  const found = new Set()
  for (const span of text.match(/`[^`]+`/g) ?? []) {
    const body = span.slice(1, -1)
    for (const part of body.split(/[\s,()]+/)) if (word(part) && part === part.toUpperCase()) found.add(part)
    const [first, ...rest] = body.split(/\s+/)
    if (word(first) && first === first.toUpperCase()) formsFor(first, rest.join(' ')).forEach((f) => found.add(f))
  }
  return found
}

function taughtBy(lesson) {
  const found = new Set()
  const add = (set) => set.forEach((m) => found.add(m))
  add(formsOfText(lesson.intro ?? ''))
  for (const b of lesson.content) {
    if (b.type === 'code') add(formsOfCode(b.code))
    if (b.type === 'compare') add(formsOfCode(b.asm))
    if (b.type === 'text' || b.type === 'tip') add(formsOfText(b.text))
    if (b.type === 'table') {
      for (const cell of b.rows.flat()) {
        add(formsOfText(cell))
        const [first, ...rest] = cell.split(/\s+/)
        if (word(first) && first === first.toUpperCase()) formsFor(first, rest.join(' ')).forEach((f) => found.add(f))
      }
    }
  }
  return found
}

const taughtUpTo = (index) => {
  const all = new Set()
  lessons.slice(0, index + 1).forEach((l) => taughtBy(l).forEach((m) => all.add(m)))
  return all
}
const missing = (code, taught) => [...formsOfCode(code)].filter((m) => !taught.has(m))

describe('instruction coverage', () => {
  it('finds instruction forms in code, ignoring labels, directives and comments', () => {
    expect([...formsOfCode("start:  LDA #5 ; comment\nsize = 4\n        .byte 1,2\nloop: DEX\ndata .byte 1\nagain LDX #2\n   ")].sort()).toEqual(['DEX', 'LDA', 'LDX'])
  })

  it('tells operand forms apart', () => {
    expect([...formsOfCode('LDA table,X\nLDA table,Y\nLDA ($FB),Y\nLDA ($FB,X)\nSTA $C800\nASL A\nBNE loop\nJSR $FFD2\nLDA #1')].sort()).toEqual(
      ['(ZP),Y', '(ZP,X)', ',X', ',Y', 'ASL', 'BNE', 'JSR', 'LDA', 'MEM', 'STA'].sort(),
    )
  })

  it('notices an instruction or a form that has not been taught yet', () => {
    expect(missing('        SED', taughtUpTo(0))).toEqual(['SED'])
    expect(missing('        LDA #1\n        SED', taughtUpTo(lessons.length - 1))).toEqual([])
    expect(missing('        STA $C800', taughtUpTo(0))).toContain('MEM')
    const indexing = lessons.findIndex((l) => l.id === 'indexing')
    expect(missing('        LDA table,X', taughtUpTo(indexing - 1))).toContain(',X')
    expect(missing('        LDA table,X', taughtUpTo(indexing))).toEqual([])
  })

  it.each(lessons.map((l, i) => [l.id, i]))('lesson %s only asks for instructions taught so far', (id, index) => {
    expect(missing(solutions[id], taughtUpTo(index)), `${id} needs instructions that no earlier lesson shows`).toEqual([])
  })

  it.each(challenges.map((c) => [c.id, c]))('challenge %s only needs instructions from the lessons it builds on', (id, challenge) => {
    const ids = lessons.map((l) => l.id)
    const last = Math.max(...challenge.uses.map((u) => ids.indexOf(u)))
    expect(last, `${id} lists a lesson that does not exist`).toBeGreaterThanOrEqual(0)
    expect(challenge.uses.every((u) => ids.includes(u))).toBe(true)
    expect(missing(solutions[id], taughtUpTo(last)), `${id} needs instructions not taught by "${ids[last]}" or earlier`).toEqual([])
  })
})
