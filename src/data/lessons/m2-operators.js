import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'inc-dec',
    title: 'Counting with INX, INY, DEX and DEY',
    module: 'Arithmetic and bits',
    intro: 'Add or subtract one from X or Y with a single instruction.',
    content: [
      { type: 'text', text: '`INX` and `INY` add 1 to X or Y, and `DEX` and `DEY` subtract 1. They are the 6502\'s counting instructions, and you will use them constantly for loops. A register holds 0 to 255, so it wraps around: 255 plus 1 is 0, and 0 minus 1 is 255.' },
      { type: 'compare', high: 'x += 1', asm: 'INX' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #254
        INX             ; X = 255
        INX             ; X wraps around to 0
        LDY #1
        DEY             ; Y = 0
        DEY             ; Y wraps around to 255
        RTS`,
      },
      { type: 'tip', text: 'The original 6502 has no `INA` or `DEA` for the accumulator. To add to A you use `ADC`, which is the next lesson.' },
    ],
    task: ['X and Y already hold numbers. Add 3 to X and subtract 2 from Y.'],
    starterCode: startWith('X and Y already contain values'),
    hints: hints(
      ['There is no "add 3" instruction here: repeat INX three times.', 'DEY does the same for Y, twice.'],
      'Three INX and two DEY. Wrap-around happens by itself.',
      `        .org $C000
        INX
        INX
        INX             ; X = X + 3
        DEY
        DEY             ; Y = Y - 2
        RTS`,
    ),
    tests: [
      { name: 'ordinary values', setup: { registers: { X: 10, Y: 10 } }, expect: { registers: { X: 13, Y: 8 } } },
      { name: 'wrap-around', setup: { registers: { X: 254, Y: 1 } }, expect: { registers: { X: 1, Y: 255 } } },
    ],
  },
  {
    id: 'adding',
    title: 'Adding with CLC and ADC',
    module: 'Arithmetic and bits',
    intro: '`ADC` adds to A. It also adds the carry flag, so clear the carry first with `CLC`.',
    content: [
      { type: 'text', text: '`ADC` ("add with carry") adds a number to the accumulator. The 6502 has no plain add: `ADC` always adds the carry flag as well. The carry is a one-bit flag that remembers an overflow from the last calculation. So before the first add you must clear it with `CLC`, or a stray carry adds an extra 1.' },
      { type: 'compare', high: 'a = a + 5', asm: 'CLC\nADC #5' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #250
        CLC             ; clear the carry before an addition
        ADC #10         ; 250 + 10 = 260, which does not fit in a byte
        RTS             ; A = 4 and the carry flag = 1`,
        caption: 'The result wraps to 260 - 256 = 4, and the carry flag is set to say "there was an overflow".',
      },
      { type: 'tip', text: 'The carry is how you add numbers bigger than 255: the carry out of one byte goes into the next. You will use that for 16-bit sums later.' },
    ],
    task: ['A already holds a number. Add 25 to it and leave the result in A.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['ADC adds the carry too, so clear the carry first.', 'CLC, then ADC with a # and the number.'],
      'CLC then ADC #25.',
      `        .org $C000
        CLC             ; no carry in
        ADC #25         ; A = A + 25
        RTS`,
    ),
    tests: [
      { name: 'no overflow', setup: { registers: { A: 10 } }, expect: { registers: { A: 35, C: 0 } } },
      { name: 'overflow sets the carry', setup: { registers: { A: 240 } }, expect: { registers: { A: 9, C: 1 } } },
    ],
  },
  {
    id: 'subtracting',
    title: 'Subtracting with SEC and SBC',
    module: 'Arithmetic and bits',
    intro: '`SBC` subtracts from A. Set the carry first with `SEC`: for subtraction, carry means "no borrow".',
    content: [
      { type: 'text', text: '`SBC` ("subtract with carry") subtracts a number from A, and it works the other way round from `ADC`. The carry flag acts as a "no borrow" flag: `SBC` subtracts one extra if the carry is clear. So you start a subtraction with `SEC`, which sets the carry. Afterwards the carry is still set if the result did not go below 0, and clear if it did.' },
      { type: 'compare', high: 'a = a - 5', asm: 'SEC\nSBC #5' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #3
        SEC             ; set the carry before a subtraction
        SBC #5          ; 3 - 5 goes below zero
        RTS             ; A = 254 and the carry flag = 0 (a borrow happened)`,
      },
      { type: 'tip', text: 'Remember the pair: `CLC` before `ADC`, `SEC` before `SBC`.' },
    ],
    task: ['A already holds a number. Subtract 30 from it and leave the result in A.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['SBC subtracts one extra if the carry is clear, so set the carry first.', 'SEC, then SBC with a # and the number.'],
      'SEC then SBC #30.',
      `        .org $C000
        SEC             ; no borrow in
        SBC #30         ; A = A - 30
        RTS`,
    ),
    tests: [
      { name: 'no borrow', setup: { registers: { A: 50 } }, expect: { registers: { A: 20, C: 1 } } },
      { name: 'borrow clears the carry', setup: { registers: { A: 10 } }, expect: { registers: { A: 236, C: 0 } } },
    ],
  },
  {
    id: 'bit-logic',
    title: 'Bits: AND, ORA and EOR',
    module: 'Arithmetic and bits',
    intro: 'Clear, set and flip individual bits with `AND`, `ORA` and `EOR`.',
    content: [
      { type: 'text', text: 'These work on all eight bits of A at once, using a "mask". `AND` keeps only the bits that are 1 in the mask and clears the rest. `ORA` ("OR with accumulator") sets every bit that is 1 in the mask. `EOR` ("exclusive OR") flips every bit that is 1 in the mask.' },
      { type: 'compare', high: 'a = a & 0x0F', asm: 'AND #$0F' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #%10110110
        AND #%00001111  ; keep the low four bits:   %00000110
        ORA #%10000000  ; set bit 7:                %10000110
        EOR #%11111111  ; flip every bit:           %01111001
        RTS`,
        caption: '`%` starts a binary number, so each digit is one bit.',
      },
      { type: 'tip', text: '`EOR #$FF` flips all eight bits. You will use it for negative numbers.' },
    ],
    task: ['A holds a byte. Clear its top four bits, keeping the low four, then set bit 7.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['Two steps, in order: first the AND, then the ORA.', 'Keeping the low four bits means a mask with just the low four bits set. Bit 7 has the value $80.'],
      'AND with $0F, then ORA with $80.',
      `        .org $C000
        AND #$0F        ; keep the low four bits
        ORA #$80        ; set bit 7
        RTS`,
    ),
    tests: [
      { name: '$3C', setup: { registers: { A: 0x3c } }, expect: { registers: { A: 0x8c } } },
      { name: '$FF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0x8f } } },
    ],
  },
  {
    id: 'shifts',
    title: 'Shifting: ASL, LSR, ROL and ROR',
    module: 'Arithmetic and bits',
    intro: 'Shift the bits of A left or right. A shift left doubles the number; a shift right halves it.',
    content: [
      { type: 'text', text: '`ASL` ("arithmetic shift left") moves every bit of A one place left, so the number doubles. The top bit falls out into the carry flag. `LSR` ("logical shift right") moves the bits right, so the number halves (rounded down) and the bottom bit lands in the carry. These are the cheap way to multiply and divide by 2, 4, 8 and so on.' },
      { type: 'compare', high: 'a = a * 4', asm: 'ASL A\nASL A' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #5
        ASL A           ; 10
        ASL A           ; 20
        LSR A           ; 10
        RTS`,
        caption: 'Writing `A` after the instruction is optional: `ASL` and `ASL A` mean the same.',
      },
      { type: 'text', text: '`ROL` and `ROR` ("rotate") are the same, but the carry flag goes in at the empty end instead of a zero. They let you shift a number that is wider than one byte.' },
    ],
    task: ['A holds a number below 32. Multiply it by 8.'],
    starterCode: startWith('A already contains a value below 32'),
    hints: hints(
      ['Each shift left multiplies by 2.', 'Three doublings make a multiplication by 8.'],
      'ASL three times.',
      `        .org $C000
        ASL A           ; x2
        ASL A           ; x4
        ASL A           ; x8
        RTS`,
    ),
    tests: [
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { A: 24 } } },
      { name: '31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248 } } },
    ],
  },
]
