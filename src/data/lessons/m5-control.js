import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'compare-branch',
    title: 'Comparing and branching: CMP, BEQ, BNE',
    module: 'Control flow',
    intro: '`CMP` compares A with a value; `BEQ` and `BNE` branch if they were equal or not.',
    content: [
      { type: 'text', text: 'A program makes decisions by comparing and then branching. `CMP` subtracts a value from A without keeping the result, only setting the flags. If the two were equal the zero flag (Z) is set. A branch instruction then jumps to a label if a flag is in the right state: `BEQ` ("branch if equal") jumps when Z is set, and `BNE` ("branch if not equal") jumps when Z is clear.' },
      { type: 'compare', high: 'if a == 5:\n    x = 1', asm: '        CMP #5\n        BNE skip\n        LDX #1\nskip:' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0          ; assume "not five"
        LDA #5
        CMP #5          ; compare A with 5
        BNE done        ; not equal: skip the next line
        LDX #1          ; equal: X = 1
done:   RTS`,
      },
      { type: 'tip', text: 'Most instructions that load or calculate a value also set Z (and N), so after `LDA` you can branch straight away, without a `CMP #0`.' },
    ],
    task: ['A holds a number. If it is exactly 10 set X to 1, otherwise set X to 0.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['Start with X = 0, then change it only if A equals 10.', 'CMP #10 then BNE to a label past the instruction that sets X to 1.'],
      'Assume 0, then skip the LDX #1 unless equal.',
      `        .org $C000
        LDX #0          ; assume not ten
        CMP #10
        BNE done        ; not equal: leave X as 0
        LDX #1          ; equal
done:   RTS`,
    ),
    tests: [
      { name: '10', setup: { registers: { A: 10 } }, expect: { registers: { X: 1 } } },
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { X: 0 } } },
      { name: '11', setup: { registers: { A: 11 } }, expect: { registers: { X: 0 } } },
    ],
  },
  {
    id: 'unsigned-compare',
    title: 'Bigger and smaller: BCS and BCC',
    module: 'Control flow',
    intro: 'After a `CMP` the carry flag says whether A was greater than or equal to the value.',
    content: [
      { type: 'text', text: 'A `CMP` also sets the carry flag: carry is set if A is greater than or equal to the value, and clear if A is smaller. Two branches test it. `BCS` ("branch if carry set") jumps if A >= value, and `BCC` ("branch if carry clear") jumps if A < value. These treat the numbers as unsigned, 0 to 255.' },
      { type: 'compare', high: 'if a >= 100:\n    ...', asm: '        CMP #100\n        BCC skip\n        LDY #1\nskip:' },
      {
        type: 'code',
        code: `        .org $C000
        LDY #0
        LDA #150
        CMP #100
        BCC small       ; A < 100: skip
        LDY #1          ; A >= 100
small:  RTS`,
      },
      { type: 'tip', text: 'For "greater than" rather than "greater than or equal", compare with one more: A > 99 is the same as A >= 100.' },
    ],
    task: ['A holds a number. If it is 100 or more set Y to 1, otherwise set Y to 0.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['Start with Y = 0, then change it only when A is 100 or more.', 'CMP #100 sets the carry when A >= 100, so BCC skips the change.'],
      'Assume 0; BCC past the LDY #1.',
      `        .org $C000
        LDY #0
        CMP #100
        BCC done        ; A < 100
        LDY #1          ; A >= 100
done:   RTS`,
    ),
    tests: [
      { name: '99', setup: { registers: { A: 99 } }, expect: { registers: { Y: 0 } } },
      { name: '100', setup: { registers: { A: 100 } }, expect: { registers: { Y: 1 } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { registers: { Y: 1 } } },
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { Y: 0 } } },
    ],
  },
  {
    id: 'sign-branch',
    title: 'Negative numbers: BMI and BPL',
    module: 'Control flow',
    intro: 'Treat a byte as signed (-128 to 127) and test its top bit with `BMI` and `BPL`.',
    content: [
      { type: 'text', text: 'A byte can also be read as a signed number in "two\'s complement": 0 to 127 are themselves and 128 to 255 stand for -128 to -1. The top bit (bit 7) says which: 1 means negative. The negative flag (N) copies bit 7 of the last result. `BMI` ("branch if minus") jumps when N is set, and `BPL` ("branch if plus") jumps when N is clear.' },
      { type: 'compare', high: 'if a < 0:\n    x = 1', asm: '        BPL skip\n        LDX #1\nskip:' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
        LDA #$F0        ; as a signed byte this is -16
        BPL done        ; BPL: A is 0 to 127
        LDX #1          ; A is negative
done:   RTS`,
      },
      { type: 'tip', text: 'Loads and calculations set N for you, so after an `LDA` you can branch at once. In this exercise A arrives from outside and no instruction has set N for it yet, so run `CMP #0` first to set the flags from A.' },
    ],
    task: ['A holds a signed number. If it is negative set X to 1, otherwise set X to 0.'],
    starterCode: startWith('A already contains a signed value'),
    hints: hints(
      ['Negative means bit 7 is set. The N flag copies bit 7, but only after an instruction sets it.', 'CMP #0 sets the flags from A without changing it. Then BPL skips the change.'],
      'CMP #0 refreshes the flags, then BPL.',
      `        .org $C000
        LDX #0
        CMP #0          ; set N from A
        BPL done        ; positive: leave X as 0
        LDX #1          ; negative
done:   RTS`,
    ),
    tests: [
      { name: 'positive', setup: { registers: { A: 5 } }, expect: { registers: { X: 0 } } },
      { name: '-128', setup: { registers: { A: 0x80 } }, expect: { registers: { X: 1 } } },
      { name: '-1', setup: { registers: { A: 0xff } }, expect: { registers: { X: 1 } } },
      { name: '127', setup: { registers: { A: 0x7f } }, expect: { registers: { X: 0 } } },
    ],
  },
  {
    id: 'signed-overflow',
    title: 'Signed overflow: BVS, BVC and CLV',
    module: 'Control flow',
    intro: 'The carry flag spots unsigned overflow. For signed numbers the overflow flag (V) does the same job.',
    content: [
      { type: 'text', text: 'Add 100 and 100 and you get 200. As an unsigned byte that is fine, but as a signed number (-128 to 127) 200 does not fit: the byte $C8 reads as -56. The carry flag cannot tell you, because it only watches the unsigned range. The overflow flag (V) can: `ADC` and `SBC` set it whenever the signed result is wrong. `BVS` ("branch if overflow set") jumps when V is set, `BVC` when it is clear, and `CLV` clears V.' },
      { type: 'compare', high: 'if a + b overflows:\n    flag = 1', asm: '        CLC\n        ADC $FB\n        BVC skip\n        LDY #1\nskip:' },
      {
        type: 'code',
        code: `        .org $C000
        LDY #0
        LDA #100
        CLC
        ADC #100        ; 200 does not fit as a signed byte
        BVC fine        ; V is clear if it fitted
        LDY #1          ; V was set: signed overflow
fine:   RTS`,
      },
      { type: 'tip', text: 'Only `ADC` and `SBC` change V (and `BIT`, which copies bit 6). `CLV` is the only instruction that clears it directly; there is no instruction to set it.' },
    ],
    task: ['A and X hold two signed numbers (-128 to 127).', 'Set Y to 1 if adding them overflows the signed range, otherwise set Y to 0.'],
    starterCode: startWith('A and X hold the two signed numbers'),
    hints: hints(
      ['ADC needs its second number in memory, so park X in a zero page byte first.', 'Start Y at 0, add, and change Y only when V says the signed result overflowed. BVC skips the change when V is clear.'],
      'Add through memory, then test V.',
      `        .org $C000
        STX $FB         ; ADC needs a memory operand
        LDY #0          ; assume no overflow
        CLC
        ADC $FB
        BVC done        ; V clear: the signed sum fitted
        LDY #1
done:   RTS`,
    ),
    tests: [
      { name: '100 + 100', setup: { registers: { A: 100, X: 100 } }, expect: { registers: { Y: 1 } } },
      { name: '50 + 50', setup: { registers: { A: 50, X: 50 } }, expect: { registers: { Y: 0 } } },
      { name: '-100 + -100', setup: { registers: { A: 0x9c, X: 0x9c } }, expect: { registers: { Y: 1 } } },
      { name: '100 + -100', setup: { registers: { A: 100, X: 0x9c } }, expect: { registers: { Y: 0 } } },
      { name: '127 + 1', setup: { registers: { A: 127, X: 1 } }, expect: { registers: { Y: 1 } } },
    ],
  },
  {
    id: 'signed-compare',
    title: 'Which signed number is smaller?',
    module: 'Control flow',
    intro: '`CMP` and the carry compare unsigned numbers. For signed ones, subtract and use the sign and overflow flags together.',
    content: [
      { type: 'text', text: 'As unsigned numbers $FF (255) is bigger than 1, but as signed numbers $FF is -1, which is smaller. `BCC` and `BCS` always give the unsigned answer. For a signed comparison, subtract with `SEC` and `SBC` and look at the sign of the result: if it is negative, the first number was smaller. `CMP` is no use here, because it does not set the V flag.' },
      { type: 'text', text: 'There is one catch. If the subtraction overflows (V set), the sign of the result is backwards. `EOR #$80` flips bit 7 and puts it right. `EOR` leaves V alone, and sets N from the corrected result.' },
      { type: 'compare', high: 'if a < 10:      # signed\n    ...', asm: '        SEC\n        SBC #10\n        BVC sign_ok\n        EOR #$80        ; overflow: put the sign right\nsign_ok:\n        BPL done        ; plus: a was not less than 10\n        ; the body goes here\ndone:' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #$9C        ; -100
        SEC
        SBC #100        ; -100 - 100 does not fit in a signed byte
        BVC sign_ok
        EOR #$80        ; so flip the sign
sign_ok:
        BPL no
        LDA #'<'
        JSR $FFD2       ; prints <  (-100 is less than 100)
no:     RTS`,
        prints: '<',
      },
    ],
    task: ['A and X hold two signed numbers (-128 to 127).', 'Set Y to 1 if A is less than X, otherwise set Y to 0.'],
    starterCode: startWith('A and X contain signed numbers'),
    hints: hints(
      ['SBC cannot subtract X itself, so put X in a spare zero page byte first.', 'SEC, SBC, then BVC to skip the correction. After that, BPL means A was not less than X.'],
      'Subtract, correct the sign if there was overflow, then test it.',
      `        .org $C000
        STX $FB         ; park X in memory
        LDY #0
        SEC
        SBC $FB         ; A - X
        BVC sign_ok     ; no overflow: the sign is right
        EOR #$80        ; overflow: flip the sign
sign_ok:
        BPL done        ; plus: A was not less than X
        LDY #1
done:   RTS`,
    ),
    tests: [
      { name: '5 < 10', setup: { registers: { A: 5, X: 10, Y: 9 } }, expect: { registers: { Y: 1 } } },
      { name: '-5 < 3', setup: { registers: { A: 0xfb, X: 3 } }, expect: { registers: { Y: 1 } } },
      { name: '3 is not below -5', setup: { registers: { A: 3, X: 0xfb, Y: 9 } }, expect: { registers: { Y: 0 } } },
      { name: '-100 < 100', setup: { registers: { A: 0x9c, X: 100 } }, expect: { registers: { Y: 1 } } },
      { name: '100 is not below -100', setup: { registers: { A: 100, X: 0x9c, Y: 9 } }, expect: { registers: { Y: 0 } } },
      { name: 'equal', setup: { registers: { A: 7, X: 7, Y: 9 } }, expect: { registers: { Y: 0 } } },
    ],
  },
]
