import { describe, it, expect } from 'vitest'
import { mos6502Parser } from './mos6502Language.js'

// Runs the stream parser over one line and returns [token text, style] pairs.
function tokens(line) {
  const out = []
  const stream = {
    pos: 0, string: line,
    eatSpace() { const s = this.pos; while (this.pos < line.length && /\s/.test(line[this.pos])) this.pos++; return this.pos > s },
    match(re) {
      if (typeof re === 'string') { if (line.startsWith(re, this.pos)) { this.pos += re.length; this.start = this.pos - re.length; return true } return false }
      const m = re.exec(line.slice(this.pos))
      if (!m) return false
      this.start = this.pos
      this.pos += m[0].length
      return true
    },
    skipToEnd() { this.pos = line.length },
    next() { return line[this.pos++] },
    peek() { return line[this.pos] },
    current() { return line.slice(this.start, this.pos) },
  }
  const state = mos6502Parser.startState()
  while (stream.pos < line.length) {
    stream.start = stream.pos
    const style = mos6502Parser.token(stream, state)
    if (style) out.push([stream.current(), style])
  }
  return out
}

describe('6502 highlighter', () => {
  it('styles mnemonics, registers, numbers and comments', () => {
    expect(tokens("loop:   LDA #$FF,X ; go")).toEqual([
      ['loop:', 'labelName'], ['LDA', 'keyword'], ['$FF', 'number'], ['X', 'atom'], ['; go', 'comment'],
    ])
  })
  it('styles directives, strings, binary and decimal numbers', () => {
    expect(tokens('.byte "HI",%101,12')).toEqual([['.byte', 'meta'], ['"HI"', 'string'], ['%101', 'number'], ['12', 'number']])
    expect(tokens('.bogus')).toEqual([['.bogus', 'variableName']])
  })
  it('treats other words as names', () => {
    expect(tokens('BNE done')).toEqual([['BNE', 'keyword'], ['done', 'variableName']])
  })
})
