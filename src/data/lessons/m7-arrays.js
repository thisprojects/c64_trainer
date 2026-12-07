import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'strings',
    title: 'Strings: text that ends in zero',
    module: 'Arrays and strings',
    intro: 'Store text as bytes ending in a zero, and print it with an indexed loop.',
    content: [
      { type: 'text', text: 'Text is just bytes. `.byte "HELLO",0` stores the character codes of the letters followed by a zero, which marks the end. To print it, step X along the bytes: load `msg,X`, stop if it is zero, otherwise print it and move on. The load itself sets the zero flag, so `BEQ` can test it right away.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
next:   LDA msg,X       ; get a character
        BEQ done        ; zero: that is the end
        JSR $FFD2       ; print it
        INX
        JMP next
done:   RTS
msg:    .byte "HELLO",0`,
        prints: 'HELLO',
      },
      { type: 'tip', text: '`JMP` jumps to an address with no condition. The loop uses it because a branch to `next` would need a condition to test.' },
    ],
    task: ['The zero-terminated text at label msg is in your starter code.', 'Print it, followed by a newline.'],
    starterCode: '        .org $C000\n\n        ; print the text at msg, then a newline\n\n        RTS\nmsg:    .byte "COMMODORE 64",0\n',
    hints: hints(
      ['Index through msg with X, starting at 0.', 'The load sets the zero flag, so BEQ ends the loop at the terminating zero. Print the newline after the loop.'],
      'Loop with LDA msg,X, then print 13.',
      `        .org $C000
        LDX #0
next:   LDA msg,X
        BEQ done
        JSR $FFD2
        INX
        JMP next
done:   LDA #13
        JSR $FFD2
        RTS
msg:    .byte "COMMODORE 64",0`,
    ),
    tests: [
      { name: 'the text in the program', expect: { output: 'COMMODORE 64\n' } },
      { name: 'different text', setup: { memory: { msg: [72, 73, 0] } }, expect: { output: 'HI\n' } },
    ],
  },
  {
    id: 'array-sum',
    title: 'Looping over an array',
    module: 'Arrays and strings',
    intro: 'Walk through a table of bytes with an index register to add them up.',
    content: [
      { type: 'text', text: 'To process every byte of an array, use an index that steps from the first element to the last. Count X down from the length and read `table-1,X`: the first pass reads the last element, and the loop ends when X reaches zero. Counting down avoids a `CPX` and works for any length of at least one.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #4          ; the length
        LDA #0          ; the running total
        CLC
loop:   ADC table-1,X   ; add the element (carry stays clear if it never overflows)
        DEX
        BNE loop
        RTS             ; A = 1 + 2 + 3 + 4 = 10
table:  .byte 1,2,3,4`,
      },
      { type: 'tip', text: 'One `CLC` at the start is enough because nothing in the loop sets the carry: `DEX` and `BNE` leave it alone, and the total never overflows. If the total could pass 255, you would need the 16-bit methods from a later lesson.' },
    ],
    task: ['X holds the number of bytes (at least 1) in the table at label table.', 'Leave the sum of all the bytes in A. The total never exceeds 255.'],
    starterCode: '        .org $C000\n\n        ; X holds the length of the table\n\n        RTS\ntable:  .res 8\n',
    hints: hints(
      ['Start A at 0 and clear the carry once. Then add each element in a loop.', 'LDA table-1,X reads the elements from the last to the first as X counts down.'],
      'Clear the total, then ADC table-1,X in a counting-down loop.',
      `        .org $C000
        LDA #0
        CLC
loop:   ADC table-1,X
        DEX
        BNE loop
        RTS
table:  .res 8`,
    ),
    tests: [
      { name: 'three bytes', setup: { registers: { X: 3 }, memory: { table: [10, 20, 30] } }, expect: { registers: { A: 60 } } },
      { name: 'one byte', setup: { registers: { X: 1 }, memory: { table: [99] } }, expect: { registers: { A: 99 } } },
      { name: 'eight bytes', setup: { registers: { X: 8 }, memory: { table: [1, 2, 3, 4, 5, 6, 7, 8] } }, expect: { registers: { A: 36 } } },
    ],
  },
  {
    id: 'indirect-y',
    title: 'Pointers: (zp),Y',
    module: 'Arrays and strings',
    intro: 'A pointer in zero page lets one routine work on any array. `LDA (zp),Y` reads through it.',
    content: [
      { type: 'text', text: 'So far every array has had a fixed label. To work on any array you need a pointer: a 16-bit address stored in two zero page bytes. `LDA ($FB),Y` reads the two bytes at `$FB` and `$FC` as an address, adds Y to it, and loads the byte found there. Change the pointer and the same code works on a different array.' },
      { type: 'compare', high: 'a = p[i]', asm: 'LDA ($FB),Y' },
      { type: 'text', text: 'To point at a label, store its low byte and high byte separately. `<table` is the low byte of the address and `>table` is the high byte.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #<table     ; low byte of table's address
        STA $FB
        LDA #>table     ; high byte
        STA $FC
        LDY #2
        LDA ($FB),Y     ; the third byte: 30
        RTS
table:  .byte 10,20,30,40`,
      },
      { type: 'tip', text: 'Only `(zp),Y` is flexible like this: the pointer must be in zero page and the register must be Y. There is a different form, `(zp,X)`, that is rarely needed.' },
    ],
    task: ['Zero page $FB and $FC hold a pointer to an array, and X holds its length (at least 1).', 'Leave the sum of the bytes in A. The total never exceeds 255.'],
    starterCode: startWith('$FB/$FC point to the array, X holds the length'),
    hints: hints(
      ['Count Y up from 0 as the index, and X down for how many are left.', 'ADC ($FB),Y adds the element straight into A, so no other register is needed. Start A at 0 and clear the carry first.'],
      'ADC takes the same (zp),Y form as LDA.',
      `        .org $C000
        LDY #0
        LDA #0
        CLC
loop:   ADC ($FB),Y     ; add the element
        INY
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'four bytes', setup: { registers: { X: 4 }, memory: { 0xfb: [0x00, 0xc8], 0xc800: [5, 10, 15, 20] } }, expect: { registers: { A: 50 } } },
      { name: 'another place', setup: { registers: { X: 2 }, memory: { 0xfb: [0x10, 0xc9], 0xc910: [100, 100] } }, expect: { registers: { A: 200 } } },
    ],
  },
]
