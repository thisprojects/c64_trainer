import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'registers-and-lda',
    title: 'Registers and LDA',
    module: 'Values and variables',
    intro: 'A register is a small box inside the processor that holds a number. `LDA` ("load the accumulator") puts one in.',
    content: [
      { type: 'text', text: 'You will use three registers: A, X and Y. A is called the accumulator, and arithmetic happens in it. X and Y are mostly used for counting. Each holds a whole number from 0 to 255.' },
      { type: 'text', text: '1. Choose `LDA`, `LDX` ("load X") or `LDY` ("load Y").\n2. Write `#` and the number, such as `LDA #7`.\n3. End the program with `RTS` ("return from subroutine").' },
      {
        type: 'code',
        code: `        .org $C000      ; where the program is placed in memory
        LDA #7          ; A = 7
        LDX #200        ; X = 200
        LDY #9          ; Y = 9
        RTS             ; back to BASIC: the program ends`,
        caption: 'Anything after a `;` is a comment for humans. `.org` ("origin") says where the program goes in memory.',
      },
      { type: 'tip', text: 'The `#` means "this number itself". Without it, the processor reads the byte at that address instead, which you will meet with variables.' },
    ],
    task: ['Make register A hold 42.', 'Make register X hold 9.'],
    starterCode: START,
    hints: hints(
      ['Each register has its own load instruction.', 'Put # in front of each number.'],
      'One load per register.',
      `        .org $C000
        LDA #42         ; A = 42
        LDX #9          ; X = 9
        RTS`,
    ),
    tests: [{ name: 'A = 42 and X = 9', expect: { registers: { A: 42, X: 9 } } }],
  },
  {
    id: 'copying-registers',
    title: 'Copying between registers',
    module: 'Values and variables',
    intro: '`TAX` ("transfer A to X") and its partners copy a value from one register to another.',
    content: [
      { type: 'text', text: 'A load cannot name a register, so there is no `LDX A`. The 6502 has four transfer instructions instead: `TAX`, `TAY` ("transfer A to Y"), `TXA` ("transfer X to A") and `TYA` ("transfer Y to A").' },
      { type: 'text', text: '1. Load the first register with a number.\n2. Choose the transfer: the second letter is the source, the third the destination.\n3. Write it on its own, such as `TAX`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #10         ; A = 10
        TAX             ; X = 10
        TAY             ; Y = 10
        RTS`,
      },
      { type: 'tip', text: 'It is a copy, not a move: A keeps its value. No instruction copies X to Y, so you go through A with `TXA` then `TAY`.' },
    ],
    task: ['Register X already holds a number.', 'Copy it into A and into Y.'],
    starterCode: startWith('X already contains a value'),
    hints: hints(
      ['No instruction copies X straight to Y.', 'Copy X into A first, then copy A into Y.'],
      'Through A to reach Y.',
      `        .org $C000
        TXA             ; A = X
        TAY             ; Y = A
        RTS`,
    ),
    tests: [
      { name: 'X = 5', setup: { registers: { X: 5 } }, expect: { registers: { A: 5, X: 5, Y: 5 } } },
      { name: 'X = 200', setup: { registers: { X: 200 } }, expect: { registers: { A: 200, X: 200, Y: 200 } } },
    ],
  },
  {
    id: 'number-forms',
    title: 'Ways to write a number',
    module: 'Values and variables',
    intro: 'You can write the same number in four ways.',
    content: [
      { type: 'text', text: 'Pick the form that is clearest to read. The processor stores the same byte each time. On the 6502, hexadecimal is written with `$`.' },
      { type: 'text', text: '1. Write digits alone for decimal: `65`.\n2. Start with `$` for hexadecimal: `$41`.\n3. Start with `%` for binary: `%01000001`.\n4. Use single quotes for a character: `\'A\'`.' },
      {
        type: 'table',
        head: ['Form', 'How to mark it', 'Example: 65'],
        rows: [
          ['Decimal', 'nothing, just the digits', '`65`'],
          ['Hexadecimal', 'start with $', '`$41`'],
          ['Binary', 'start with %', '`%01000001`'],
          ['Character', 'one character in single quotes', "`'A'`"],
        ],
      },
      {
        type: 'code',
        code: `        .org $C000
        LDA #65         ; decimal
        LDX #$41        ; hexadecimal
        LDY #%01000001  ; binary
        LDA #'A'        ; the character code for A
        RTS             ; A, X and Y all hold 65`,
      },
      { type: 'tip', text: 'The `#` goes in front of all four forms.' },
    ],
    task: ['Put the hexadecimal number 7F in register A.', 'Put the binary number 10101010 in register X.', 'Put the character Q in register Y.'],
    starterCode: START,
    hints: hints(
      ['A hexadecimal number starts with $, a binary number with %, and a character goes in quotes.', 'Each load still needs # in front of the number.'],
      'Three loads, each in the form the task used.',
      `        .org $C000
        LDA #$7F        ; hexadecimal
        LDX #%10101010  ; binary
        LDY #'Q'        ; character
        RTS`,
    ),
    tests: [{ name: 'A = $7F, X = %10101010, Y = "Q"', expect: { registers: { A: 0x7f, X: 0xaa, Y: 0x51 } } }],
  },
  {
    id: 'memory-sta',
    title: 'Variables in memory',
    module: 'Values and variables',
    intro: 'A variable is a named byte in memory. `STA` ("store the accumulator") writes A to it.',
    content: [
      { type: 'text', text: 'There are only three registers, so most values live in memory. A label is a name for a place. `.byte` makes a byte with a starting value. `LDA` with a label and no `#` reads that byte.' },
      { type: 'text', text: '1. Make the variable after `RTS`, such as `score: .byte 10`.\n2. Read it with `LDA score`.\n3. Put a new value in A.\n4. Store it with `STA score`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA score       ; A = 10
        STA copy        ; copy now holds 10
        LDA #25
        STA score       ; score now holds 25
        RTS
score:  .byte 10
copy:   .byte 0`,
      },
      { type: 'tip', text: 'Put variables after `RTS`, so the processor never runs them as instructions. `STX` ("store X") and `STY` ("store Y") store the other registers.' },
    ],
    task: ['Make two variables after `RTS`: `lives` holding 3 and `saved` holding 0.', 'Copy `lives` into `saved`.', 'Then store 5 in `lives`.'],
    starterCode: startWith('make lives and saved with .byte after RTS'),
    hints: hints(
      ['Each variable is a label, then .byte, then the starting value.', 'Read lives into A and store it in saved. Then load 5 and store it in lives.'],
      'Copy first, then change lives.',
      `        .org $C000
        LDA lives
        STA saved       ; keep the old value
        LDA #5
        STA lives       ; the new value
        RTS
lives:  .byte 3
saved:  .byte 0`,
    ),
    tests: [
      { name: 'lives 3', expect: { memory: { lives: [5], saved: [3] } } },
      { name: 'lives 9', setup: { memory: { lives: [9] } }, expect: { memory: { lives: [5], saved: [9] } } },
    ],
  },
  {
    id: 'zero-page',
    title: 'Zero page',
    module: 'Values and variables',
    intro: 'The first 256 bytes of memory are the zero page, and the 6502 reaches them faster.',
    content: [
      { type: 'text', text: 'Zero page is `$0000` to `$00FF`. An instruction that uses it is one byte shorter and one cycle faster, so 6502 programs keep their busiest variables there. On a Commodore 64, `$FB` to `$FE` are free for your programs.' },
      { type: 'text', text: '1. Give a free address a name, such as `temp = $FB`.\n2. Store to it with `STA temp`.\n3. Read it with `LDA temp`.\nThe assembler picks the short form for you.' },
      {
        type: 'code',
        code: `temp    = $FB           ; a free zero page byte
        .org $C000
        LDA #99
        STA temp        ; A = 99 goes to $FB
        LDX temp        ; X = 99
        RTS`,
      },
      { type: 'tip', text: 'The rest of zero page belongs to BASIC and the system. Changing it can crash a real machine.' },
    ],
    task: ['Make two variables after `RTS`: `first` holding 11 and `second` holding 22.', 'Copy `first` to zero page address `$FB` and `second` to `$FC`.'],
    starterCode: startWith('make first and second, then copy them to $FB and $FC'),
    hints: hints(
      ['Read each variable into A, then store it in zero page.', 'Do it twice: first to $FB, then second to $FC.'],
      'Load and store, twice.',
      `        .org $C000
        LDA first
        STA $FB
        LDA second
        STA $FC
        RTS
first:  .byte 11
second: .byte 22`,
    ),
    tests: [
      { name: '11 and 22', expect: { memory: { 0xfb: [11, 22] } } },
      { name: '200 and 3', setup: { memory: { first: [200], second: [3] } }, expect: { memory: { 0xfb: [200, 3] } } },
    ],
  },
  {
    id: 'constants',
    title: 'Named constants',
    module: 'Values and variables',
    intro: 'A constant is a name for a number that never changes.',
    content: [
      { type: 'text', text: 'A name such as `LIVES` tells the reader what a number means. The assembler swaps the name for the number before the program runs.' },
      { type: 'text', text: '1. Write the name, then `=`, then the number.\n2. Use the name wherever you would write the number, keeping the `#`.\n3. To change the value, edit that one line.' },
      {
        type: 'code',
        code: `LIVES   = 3
        .org $C000
        LDA #LIVES      ; A = 3
        LDX #LIVES+1    ; X = 4
        RTS`,
      },
      { type: 'tip', text: '`LIVES+1` is a sum that the assembler works out. The next lesson explains these.' },
    ],
    task: ['Make a constant `PRICE` equal to 25 and a constant `FEE` equal to 3.', 'Load A with `PRICE+FEE`.', 'Load X with `PRICE*2`.'],
    starterCode: '        .org $C000\n\n        ; define PRICE and FEE here, then use them\n\n        RTS\n',
    hints: hints(
      ['Write each constant as name = value, before the .org line or just after it.', 'A load can use an expression after the #, such as PRICE*2.'],
      'Two constants and two loads that use them.',
      `PRICE   = 25
FEE     = 3
        .org $C000
        LDA #PRICE+FEE
        LDX #PRICE*2
        RTS`,
    ),
    tests: [{ name: 'A = 28, X = 50', expect: { registers: { A: 28, X: 50 } } }],
  },
  {
    id: 'expressions',
    title: 'Constant expressions',
    module: 'Values and variables',
    intro: 'The assembler can do sums for you, using values it knows before the program runs.',
    content: [
      { type: 'text', text: 'A constant expression is a sum such as `LIVES+1`. The assembler works it out at assembly time, which is when it turns your code into bytes. The program only holds the answer.' },
      { type: 'text', text: 'It knows the numbers you write, `=` names and labels. A label stands for an address, which is fixed before the program runs. It cannot know what a register or a byte in memory will hold, as those change while the program runs.' },
      { type: 'text', text: '1. Check that every part is a number, an `=` name or a label.\n2. Write the sum where the number would go, using `+`, `-` or `*`.\n3. To reach the byte after a label, write `label+1`, as in `LDA scores+1`.' },
      {
        type: 'code',
        code: `STEP    = 10
        .org $C000
        LDA #STEP*3     ; A = 30
        STA total
        LDA scores+1    ; A = 20, the second byte
        RTS
scores: .byte 10,20,30
total:  .byte 0`,
        caption: '`.byte` can take several values, which are stored one after another.',
      },
      { type: 'tip', text: '`scores+1` is the next address. It does not add 1 to the value stored there.' },
      { type: 'tip', text: '`scores+X` is not a constant expression, because X only has a value while the program runs. You will use indexing for that later.' },
    ],
    task: ['After `RTS`, make `prices` holding 4, 6 and 9, and `chosen` holding 0.', 'Copy the third price into `chosen`.', 'Make a constant `FEE` equal to 2, and load X with `FEE*5`.'],
    starterCode: startWith('make prices and chosen with .byte after RTS'),
    hints: hints(
      ['The first price is at prices, so the third is two bytes further on.', 'Read the third price into A and store it in chosen. Then let the assembler work out FEE*5.'],
      'One copy from a label plus an offset, then one load of a sum.',
      `FEE     = 2
        .org $C000
        LDA prices+2    ; the third price
        STA chosen
        LDX #FEE*5      ; X = 10
        RTS
prices: .byte 4,6,9
chosen: .byte 0`,
    ),
    tests: [
      { name: 'third price 9', expect: { registers: { X: 10 }, memory: { chosen: [9] } } },
      { name: 'third price 7', setup: { memory: { prices: [1, 2, 7] } }, expect: { registers: { X: 10 }, memory: { chosen: [7] } } },
    ],
  },
  {
    id: 'sixteen-bit',
    title: '16-bit numbers',
    module: 'Values and variables',
    intro: 'Numbers up to 65535 take two bytes, called the low byte and the high byte.',
    content: [
      { type: 'text', text: 'A register holds one byte, so it stops at 255. A bigger number is split in two. The high byte counts the whole lots of 256, and the low byte holds what is left. So 1000 is 3 lots of 256, with 232 left over.' },
      { type: 'text', text: 'The assembler splits a number for you:\n1. Load the low byte with `LDA #<1000`.\n2. Store it with `STA`.\n3. Load the high byte with `LDA #>1000`.\n4. Store it in the next address.' },
      {
        type: 'table',
        head: ['Number', 'High byte', 'Low byte', 'High x 256 + low'],
        rows: [
          ['`200`', '`0`', '`200`', '`0 + 200`'],
          ['`256`', '`1`', '`0`', '`256 + 0`'],
          ['`1000`', '`3`', '`232`', '`768 + 232`'],
          ['`65535`', '`255`', '`255`', '`65280 + 255`'],
        ],
      },
      {
        type: 'code',
        code: `total   = $FB           ; uses $FB and $FC
        .org $C000
        LDA #<1000      ; low byte: 232
        STA total
        LDA #>1000      ; high byte: 3
        STA total+1
        RTS`,
      },
      { type: 'tip', text: 'The 6502 keeps the low byte first, at the lower address. `total+1` is the address after `total`.' },
    ],
    task: ['Store 5000 in zero page as two bytes: the low byte at `$FB` and the high byte at `$FC`.'],
    starterCode: startWith('store 5000 at $FB (low) and $FC (high)'),
    hints: hints(
      ['< gives the low byte of a number and > gives the high byte.', 'Load and store each half, low byte to $FB and high byte to $FC.'],
      'Two halves, two stores.',
      `        .org $C000
        LDA #<5000
        STA $FB
        LDA #>5000
        STA $FC
        RTS`,
    ),
    tests: [{ name: '5000', expect: { memory: { 0xfb: [0x88, 0x13] } } }],
  },
  {
    id: 'words',
    title: '16-bit variables',
    module: 'Values and variables',
    intro: 'A word is a variable made of two bytes, for numbers up to 65535.',
    content: [
      { type: 'text', text: '`.word` makes a word, with the low byte first. The 6502 moves one byte at a time, so copying a word takes two loads and two stores.' },
      { type: 'text', text: '1. Make the word after `RTS`, such as `score: .word 1000`.\n2. Copy the low byte with `LDA score` and `STA best`.\n3. Copy the high byte with `LDA score+1` and `STA best+1`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA score       ; low byte
        STA best
        LDA score+1     ; high byte
        STA best+1      ; best now holds 1000
        RTS
score:  .word 1000
best:   .word 0`,
      },
    ],
    task: ['Make two words after `RTS`: `count` holding 300 and `total` holding 0.', 'Copy `count` into `total`.'],
    starterCode: startWith('make count and total with .word after RTS'),
    hints: hints(
      ['Each word is a label, then .word, then the starting value.', 'Copy the byte at count, then the byte at count+1.'],
      'Low byte, then high byte.',
      `        .org $C000
        LDA count
        STA total
        LDA count+1
        STA total+1
        RTS
count:  .word 300
total:  .word 0`,
    ),
    tests: [
      { name: '300', expect: { memory: { count: [44, 1], total: [44, 1] } } },
      { name: '$1234', setup: { memory: { count: [0x34, 0x12] } }, expect: { memory: { total: [0x34, 0x12] } } },
    ],
  },
]
