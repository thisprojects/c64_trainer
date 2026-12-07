import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'memory-sta',
    title: 'Memory: LDA, STA and addresses',
    module: 'Memory and data types',
    intro: 'Memory is a long row of bytes, each with an address. `STA` writes A to an address; `LDA` with no `#` reads one.',
    content: [
      { type: 'text', text: 'Three registers are not much room. The rest of your data lives in memory: 65,536 bytes, each with an address from `$0000` to `$FFFF`. `STA` ("store accumulator") writes A to an address, and `LDA` with an address and no `#` reads the byte there into A. `STX` and `STY` store the other registers.' },
      { type: 'compare', high: 'mem[0xC800] = 7', asm: 'LDA #7\nSTA $C800' },
      { type: 'text', text: 'The trainer starts your program at `$C000`. Use `$C800` and above for data, clear of your code. You can give an address a name with `name = value`, which makes programs easier to read.' },
      {
        type: 'code',
        code: `        .org $C000
score   = $C800         ; a name for an address
        LDA #7
        STA score       ; the byte at $C800 becomes 7
        LDA #0          ; A = 0
        LDA score       ; A = the byte at $C800, so A = 7
        RTS`,
      },
      { type: 'tip', text: 'Without the `#`, `LDA $C800` reads memory. With it, `LDA #$C8` is just the number $C8. Forgetting the `#` is a very common mistake.' },
    ],
    task: ['Store the number 7 at address $C800 and the number 9 at address $C801.'],
    starterCode: startWith('store 7 at $C800 and 9 at $C801'),
    hints: hints(
      ['Load each number into A, then STA to its address.', '$C801 is the next byte after $C800.'],
      'Two loads and two stores.',
      `        .org $C000
        LDA #7
        STA $C800
        LDA #9
        STA $C801
        RTS`,
    ),
    tests: [{ name: 'bytes stored', expect: { memory: { 0xc800: [7, 9] } } }],
  },
  {
    id: 'zero-page',
    title: 'Zero page',
    module: 'Memory and data types',
    intro: 'Addresses $00 to $FF are special: instructions that use them are shorter and faster.',
    content: [
      { type: 'text', text: 'The first 256 bytes of memory, `$0000` to `$00FF`, are called the zero page. An instruction that names a zero page address needs only a one-byte address, so it is a byte shorter and a cycle faster than the same instruction with a full address. Zero page is also where the 6502 keeps pointers, as you will see. Think of it as a set of extra registers.' },
      { type: 'text', text: 'You write the address the same way. The assembler notices that it fits in one byte and picks the short form for you. On a real Commodore 64 the system uses most of zero page, but `$FB` to `$FE` are free for your programs, so the course uses those.' },
      {
        type: 'code',
        code: `        .org $C000
temp    = $FB           ; a free zero page byte
        LDA #99
        STA temp        ; short form: one-byte address
        STA $C800       ; full form: two-byte address
        LDX temp        ; X = 99
        RTS`,
      },
    ],
    task: ['The bytes at $C800 and $C801 hold two numbers.', 'Copy the first into zero page address $FB and the second into $FC.'],
    starterCode: startWith('the numbers are at $C800 and $C801; copy them to $FB and $FC'),
    hints: hints(
      ['Read each byte into A with LDA, then store it with STA.', 'Do it twice: $C800 to $FB, then $C801 to $FC.'],
      'Load and store, twice.',
      `        .org $C000
        LDA $C800
        STA $FB
        LDA $C801
        STA $FC
        RTS`,
    ),
    tests: [
      { name: '11 and 22', setup: { memory: { 0xc800: [11, 22] } }, expect: { memory: { 0xfb: [11, 22] } } },
      { name: '200 and 3', setup: { memory: { 0xc800: [200, 3] } }, expect: { memory: { 0xfb: [200, 3] } } },
    ],
  },
  {
    id: 'data-labels',
    title: 'Data and labels: .byte and .word',
    module: 'Memory and data types',
    intro: 'Put constant data in your program with `.byte` and `.word`, and refer to it by a label.',
    content: [
      { type: 'text', text: '`.byte` puts bytes straight into your program, and `.word` puts 16-bit numbers. A label before the data gives it a name, and the name stands for the address. Put data after the `RTS`, where the processor will not try to run it as instructions. `table+1` is the address one byte past `table`.' },
      { type: 'compare', high: 'scores = [10, 20, 30]', asm: 'scores: .byte 10,20,30' },
      {
        type: 'code',
        code: `        .org $C000
        LDA table       ; first byte: 10
        LDA table+1     ; second byte: 20
        RTS
table:  .byte 10,20,30
word:   .word $1234     ; stored low byte first: $34, $12`,
        caption: 'The 6502 stores 16-bit values "little-endian": the low byte at the lower address.',
      },
      { type: 'tip', text: 'The program starts at its first instruction, not at the data that comes before it, so data can go anywhere. Putting it at the end is just tidy.' },
    ],
    task: ['Define a table called scores holding the bytes 10, 20 and 30.', 'Load its second byte into A.'],
    starterCode: startWith('define a table called scores, then load its second byte'),
    hints: hints(
      ['Data goes after the RTS, with a label in front: scores: .byte ...', 'LDA scores+1 reads the byte after the first.'],
      'The label names the table; +1 picks the second byte.',
      `        .org $C000
        LDA scores+1    ; second byte
        RTS
scores: .byte 10,20,30`,
    ),
    tests: [{ name: 'A = 20 and the table exists', expect: { registers: { A: 20 }, memory: { scores: [10, 20, 30] } } }],
  },
  {
    id: 'indexing',
    title: 'Indexing: LDA table,X',
    module: 'Memory and data types',
    intro: 'Add X or Y to an address to step through a table.',
    content: [
      { type: 'text', text: 'The real power of X and Y is indexing. `LDA table,X` loads the byte at the address `table` plus X. If X is 0 you get the first byte, if X is 3 you get the fourth. `STA buffer,Y` stores to `buffer` plus Y the same way. This is how you read and write arrays.' },
      { type: 'compare', high: 'a = table[x]', asm: 'LDA $C800,X' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #2
        LDA table,X     ; the third byte: 30
        LDY #0
        STA buf,Y       ; buf[0] = 30
        RTS
table:  .byte 10,20,30,40
buf:    .res 4          ; four empty bytes`,
      },
      { type: 'tip', text: 'X and Y are not interchangeable everywhere: `LDX table,Y` and `LDA table,Y` exist, but `LDY table,Y` does not. The cheat sheet lists the forms.' },
    ],
    task: ['X holds an index from 0 to 4.', 'Load the table entry at that index into A. The table is in your starter code.'],
    starterCode: '        .org $C000\n\n        ; X already contains an index\n\n        RTS\ntable:  .byte 5,10,20,40,80\n',
    hints: hints(
      ['The table label is the address of the first byte.', 'Add X to it by writing ,X after the label.'],
      'One indexed load.',
      `        .org $C000
        LDA table,X     ; the entry at index X
        RTS
table:  .byte 5,10,20,40,80`,
    ),
    tests: [
      { name: 'index 0', setup: { registers: { X: 0 } }, expect: { registers: { A: 5 } } },
      { name: 'index 3', setup: { registers: { X: 3 } }, expect: { registers: { A: 40 } } },
      { name: 'index 4', setup: { registers: { X: 4 } }, expect: { registers: { A: 80 } } },
    ],
  },
  {
    id: 'inc-dec-memory',
    title: 'INC and DEC on memory',
    module: 'Memory and data types',
    intro: '`INC` and `DEC` change a byte in memory directly, without loading it into a register.',
    content: [
      { type: 'text', text: 'To add 1 to a byte in memory you could load it, add, and store it back. The 6502 does it in one instruction: `INC address` adds 1 to the byte there, and `DEC address` subtracts 1. They work on memory only (`INX` and `DEX` are for the registers), and they leave the registers alone.' },
      { type: 'compare', high: 'count += 1', asm: 'INC $C800' },
      {
        type: 'code',
        code: `        .org $C000
        INC count       ; 5 becomes 6
        INC count       ; 7
        DEC count       ; 6
        RTS
count:  .byte 5`,
      },
    ],
    task: ['Add 5 to the byte at $C800 without changing any register.'],
    starterCode: startWith('the byte at $C800 holds a number'),
    hints: hints(
      ['INC adds 1 to a byte in memory.', 'Repeat it five times.'],
      'Five INCs.',
      `        .org $C000
        INC $C800
        INC $C800
        INC $C800
        INC $C800
        INC $C800
        RTS`,
    ),
    tests: [
      { name: '10', setup: { memory: { 0xc800: [10] }, registers: { A: 1, X: 2, Y: 3 } }, expect: { memory: { 0xc800: [15] }, registers: { A: 1, X: 2, Y: 3 } } },
      { name: 'wraps', setup: { memory: { 0xc800: [253] } }, expect: { memory: { 0xc800: [2] } } },
    ],
  },
]
