import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Changing values',
    intro: '`ADC` ("add with carry") adds a number or a variable to A.',
    content: [
      { type: 'text', text: 'Sums happen in register A. The Carry flag is a single bit that records whether the last sum went past 255.' },
      { type: 'text', text: 'The 6502 has no plain add. `ADC` always adds Carry as well, so you clear it first with `CLC` ("clear carry").' },
      { type: 'text', text: '1. Put the first number in A with `LDA`.\n2. Clear Carry with `CLC`.\n3. Add the second with `ADC`, such as `ADC #8` or `ADC bonus`.\n4. Read the answer from A.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #20
        CLC
        ADC bonus       ; A = 20 + 22 = 42
        CLC
        ADC #8          ; A = 42 + 8 = 50
        RTS
bonus:  .byte 22`,
      },
      { type: 'tip', text: 'Use `CLC` before each new sum. A Carry left over from earlier work adds an extra 1.' },
    ],
    task: ['Register A holds a number.', 'Add the variable `bonus` to it, then add 10 more.', 'Make `bonus` after `RTS`, starting at 5.'],
    starterCode: startWith('A contains a number', 'make bonus with .byte after RTS'),
    hints: hints(
      ['Clear Carry, then ADC with the variable name.', 'A second CLC and ADC adds the plain number 10.'],
      'One sum with the variable, one with a number.',
      `        .org $C000
        CLC
        ADC bonus       ; A = A + bonus
        CLC
        ADC #10         ; A = A + 10
        RTS
bonus:  .byte 5`,
    ),
    tests: [
      { name: '3 + 5 + 10', setup: { registers: { A: 3 } }, expect: { registers: { A: 18 } } },
      { name: '100 + 55 + 10', setup: { registers: { A: 100 }, memory: { bonus: [55] } }, expect: { registers: { A: 165 } } },
      { name: '0 + 0 + 10', setup: { registers: { A: 0 }, memory: { bonus: [0] } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'subtracting',
    title: 'Subtracting numbers',
    module: 'Changing values',
    intro: '`SBC` ("subtract with carry") takes a number or a variable away from A.',
    content: [
      { type: 'text', text: 'For subtraction, Carry works the other way round. `SBC` takes away one extra if Carry is clear, so you set it first with `SEC` ("set carry").' },
      { type: 'text', text: '1. Put the starting number in A with `LDA`.\n2. Set Carry with `SEC`.\n3. Take away with `SBC`, such as `SBC #2` or `SBC cost`.\n4. Read the answer from A.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #50
        SEC
        SBC cost        ; A = 50 - 8 = 42
        SEC
        SBC #2          ; A = 42 - 2 = 40
        RTS
cost:   .byte 8`,
      },
      { type: 'tip', text: 'If the answer would be below 0, the byte wraps round to the top, and Carry ends clear. For example, 0 minus 1 gives 255.' },
    ],
    task: ['Register A holds a number.', 'Take the variable `cost` away from it, then take away 1 more.', 'Make `cost` after `RTS`, starting at 3.'],
    starterCode: startWith('A contains a number bigger than cost', 'make cost with .byte after RTS'),
    hints: hints(
      ['Set Carry, then SBC with the variable name.', 'A second SEC and SBC takes away the extra 1.'],
      'One subtraction with the variable, one with a number.',
      `        .org $C000
        SEC
        SBC cost        ; A = A - cost
        SEC
        SBC #1          ; A = A - 1
        RTS
cost:   .byte 3`,
    ),
    tests: [
      { name: '10 - 3 - 1', setup: { registers: { A: 10 } }, expect: { registers: { A: 6 } } },
      { name: '50 - 49 - 1', setup: { registers: { A: 50 }, memory: { cost: [49] } }, expect: { registers: { A: 0 } } },
      { name: '200 - 100 - 1', setup: { registers: { A: 200 }, memory: { cost: [100] } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'inc-dec',
    title: 'Adding and taking away one',
    module: 'Changing values',
    intro: '`INC` ("increment") adds one to a variable and `DEC` ("decrement") takes one away.',
    content: [
      { type: 'text', text: 'Counting by one is so common that it needs no Carry. `INC` and `DEC` work straight on memory. X and Y have their own forms: `INX` ("increment X"), `DEX` ("decrement X"), `INY` ("increment Y") and `DEY` ("decrement Y").' },
      { type: 'text', text: '1. Choose a register or a variable.\n2. For X or Y, use `INX`, `DEX`, `INY` or `DEY`.\n3. For a variable, use `INC score` or `DEC score`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #5
        INX             ; X = 6
        DEX             ; X = 5
        STX score       ; score = 5
        INC score       ; score = 6
        DEC score       ; score = 5
        RTS
score:  .byte 0`,
      },
      { type: 'tip', text: 'There is no instruction to add one to A. Use `CLC` and `ADC #1`.' },
    ],
    task: ['Register X holds a number from 1 to 254.', 'Put X + 1 in a variable `above` and X - 1 in a variable `below`.', 'Keep X unchanged.'],
    starterCode: startWith('X contains a number from 1 to 254', 'make above and below with .byte after RTS'),
    hints: hints(
      ['Store X in both variables first.', 'INC and DEC can then change the variables without touching X.'],
      'Store first, then adjust each variable.',
      `        .org $C000
        STX above
        INC above       ; X + 1
        STX below
        DEC below       ; X - 1
        RTS
above:  .byte 0
below:  .byte 0`,
    ),
    tests: [
      { name: 'X = 5', setup: { registers: { X: 5 } }, expect: { registers: { X: 5 }, memory: { above: [6], below: [4] } } },
      { name: 'X = 100', setup: { registers: { X: 100 } }, expect: { registers: { X: 100 }, memory: { above: [101], below: [99] } } },
    ],
  },
  {
    id: 'shifts',
    title: 'Doubling and halving',
    module: 'Changing values',
    intro: 'Shifting the bits of A doubles or halves it.',
    content: [
      { type: 'text', text: 'The 6502 has no multiply or divide instruction. In binary, moving every bit one place left doubles a number.' },
      { type: 'text', text: '1. Put the number in A.\n2. Double it with `ASL A` ("arithmetic shift left").\n3. Halve it with `LSR A` ("logical shift right"), which drops any remainder.\n4. Repeat to double or halve again.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #5
        ASL A           ; 10
        ASL A           ; 20
        LSR A           ; 10
        RTS`,
      },
    ],
    task: ['Register A holds a number from 0 to 31.', 'Multiply it by 8.'],
    starterCode: startWith('A contains a number from 0 to 31'),
    hints: hints(
      ['Each ASL doubles the number.', '8 is 2 x 2 x 2, so you need three shifts.'],
      'Three left shifts.',
      `        .org $C000
        ASL A           ; x2
        ASL A           ; x4
        ASL A           ; x8
        RTS`,
    ),
    tests: [
      { name: 'A = 5', setup: { registers: { A: 5 } }, expect: { registers: { A: 40 } } },
      { name: 'A = 31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'bit-logic',
    title: 'Keeping bits with a mask',
    module: 'Changing values',
    intro: '`AND` ("logical AND") compares the bits of A with a mask, and keeps only the bits you want.',
    content: [
      { type: 'text', text: 'A byte is 8 bits, numbered 7 on the left down to 0 on the right. A bit that is 1 is on, and a bit that is 0 is off.' },
      { type: 'text', text: 'A mask says which bits to keep. A 1 in the mask means keep, and a 0 means switch off. A result bit is 1 only if both bits are 1.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`1 1 0 0 1 0 1 0`', '`202`'],
          ['Mask', '`0 0 0 0 1 1 1 1`', '`15`'],
          ['New A', '`0 0 0 0 1 0 1 0`', '`10`'],
        ],
      },
      { type: 'text', text: 'To use a mask:\n1. Put the byte in A.\n2. Write the mask in binary, with a 1 under each bit you want to keep.\n3. Run `AND` with the mask.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #%11001010  ; the byte to change
        AND #%00001111  ; A = %00001010
        RTS`,
        caption: 'The same sum as the table above.',
      },
    ],
    task: ['Register A holds a byte.', 'Keep its high four bits (bits 7 to 4) and switch off the rest.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['Write a mask with a 1 under each bit you want to keep.', 'The mask has four ones on the left and four zeros on the right.'],
      'One AND with the right mask.',
      `        .org $C000
        AND #%11110000  ; keep bits 7 to 4
        RTS`,
    ),
    tests: [
      { name: 'A = $A5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0xa0 } } },
      { name: 'A = $FF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0xf0 } } },
      { name: 'A = $0F', setup: { registers: { A: 0x0f } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'setting-flipping-bits',
    title: 'Setting and flipping bits',
    module: 'Changing values',
    intro: '`ORA` ("OR with accumulator") switches chosen bits on. `EOR` ("exclusive OR") flips them.',
    content: [
      { type: 'text', text: '`AND` can only switch bits off. To flip a bit means to turn 0 into 1, or 1 into 0.' },
      { type: 'text', text: '`ORA` and `EOR` leave a bit alone where the mask has 0. They differ when the mask has 1 and the bit is already on: `ORA` keeps it on and `EOR` turns it off.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [
          ['A', '`0 0 0 0 1 0 1 0`', '`10`'],
          ['Mask', '`1 0 0 0 0 0 1 0`', '`130`'],
          ['After `ORA`', '`1 0 0 0 1 0 1 0`', '`138`'],
          ['After `EOR`', '`1 0 0 0 1 0 0 0`', '`136`'],
        ],
      },
      { type: 'text', text: 'To change bits:\n1. Put the byte in A.\n2. Write a mask with a 1 under each bit to change.\n3. Use `ORA` to switch those bits on, or `EOR` to flip them.\n4. To flip every bit, use `EOR #$FF`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #%00001010
        ORA #%10000010  ; A = %10001010
        LDA #%00001010  ; start again
        EOR #%10000010  ; A = %10001000
        EOR #$FF        ; A = %01110111
        RTS`,
        caption: 'The same steps as the table above, then every bit flipped.',
      },
    ],
    task: ['Use `AND` to keep the low four bits of A.', 'Then turn bit 7 on.', 'Then flip every bit.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['A mask of %00001111 with AND keeps the low four bits.', 'ORA with %10000000 switches bit 7 on. EOR with $FF flips all the bits.'],
      'AND, then ORA, then EOR.',
      `        .org $C000
        AND #%00001111  ; keep the low four bits
        ORA #%10000000  ; bit 7 on
        EOR #$FF        ; flip every bit
        RTS`,
    ),
    tests: [
      { name: 'A = $A5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0x7a } } },
      { name: 'A = $FF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0x70 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x7f } } },
    ],
  },
]
