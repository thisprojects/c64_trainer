import { StreamLanguage } from '@codemirror/language'

const MNEMONICS = new Set((
  'lda ldx ldy sta stx sty tax tay txa tya tsx txs pha php pla plp adc sbc and ora eor cmp cpx cpy bit ' +
  'inc dec inx iny dex dey asl lsr rol ror jmp jsr rts rti brk bcc bcs beq bmi bne bpl bvc bvs ' +
  'clc cld cli clv sec sed sei nop'
).split(' '))
const DIRECTIVES = new Set('.org .byte .db .word .dw .res .fill .ds'.split(' '))
const REGISTERS = new Set('a x y'.split(' '))

// Tokeniser for the CodeMirror stream language.
export const mos6502Parser = {
  name: '6502',
  startState: () => ({}),
  token(stream) {
    if (stream.eatSpace()) return null
    if (stream.match(';')) {
      stream.skipToEnd()
      return 'comment'
    }
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/) || stream.match(/^'(?:[^'\\]|\\.)'?/)) return 'string'
    if (stream.match(/^(?:\$[0-9a-f]+|%[01]+|[0-9]+)/i)) return 'number'
    if (stream.match(/^\.[A-Za-z]+/)) return DIRECTIVES.has(stream.current().toLowerCase()) ? 'meta' : 'variableName'
    if (stream.match(/^[A-Za-z_]\w*:?/)) {
      const word = stream.current().toLowerCase()
      if (word.endsWith(':')) return 'labelName'
      if (MNEMONICS.has(word)) return 'keyword'
      if (REGISTERS.has(word)) return 'atom'
      return 'variableName'
    }
    stream.next()
    return null
  },
}

export const mos6502Language = StreamLanguage.define(mos6502Parser)
