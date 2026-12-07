import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'loop-counter',
    title: 'Loops: counting down with DEX and BNE',
    module: 'Loops',
    intro: 'Repeat code by counting a register down to zero and branching back while it is not zero.',
    content: [
      { type: 'text', text: 'A loop is a branch that goes backwards. The classic 6502 loop counts X down: `DEX` subtracts 1 and sets the zero flag when X reaches 0, and `BNE` jumps back to the top while Z is clear (X is not zero). So the body runs once for every value from the starting count down to 1.' },
      { type: 'compare', high: 'for i in range(3):\n    show("*")', asm: "        LDX #3\nloop:   LDA #'*'\n        JSR $FFD2\n        DEX\n        BNE loop" },
      {
        type: 'code',
        code: `        .org $C000
        LDX #3          ; repeat three times
loop:   LDA #'*'
        JSR $FFD2       ; prints a star (X is not changed)
        DEX             ; one fewer to go
        BNE loop        ; back to the top until X is 0
        RTS`,
        prints: '***',
      },
      { type: 'tip', text: 'The body always runs at least once, because `DEX` comes after it. A count of 0 would wrap to 255 and run 256 times, so make sure the count is at least 1 (a later lesson shows how to guard against 0).' },
    ],
    task: ['X holds a count of at least 1.', 'Print that many stars (`*`).'],
    starterCode: startWith('X already contains the count (at least 1)'),
    hints: hints(
      ['Print one star, then count down and go round again.', 'JSR $FFD2 does not change X. DEX then BNE back to a label at the top of the loop.'],
      'Print, DEX, BNE.',
      `        .org $C000
loop:   LDA #'*'
        JSR $FFD2
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: '1', setup: { registers: { X: 1 } }, expect: { output: '*' } },
      { name: '3', setup: { registers: { X: 3 } }, expect: { output: '***' } },
      { name: '8', setup: { registers: { X: 8 } }, expect: { output: '********' } },
    ],
  },
  {
    id: 'count-up',
    title: 'Counting up with CPX',
    module: 'Loops',
    intro: 'To count upwards, compare the counter with the end value using `CPX` or `CPY`.',
    content: [
      { type: 'text', text: 'Sometimes you want the counter itself, going 1, 2, 3, not counting down. `CPX` compares X with a number, just as `CMP` compares A, and sets the same flags; `CPY` does it for Y. Count up with `INX`, then use `CPX` to loop until the end value is reached.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #1
loop:   TXA             ; the digit as a number...
        CLC
        ADC #'0'        ; ...plus the code for '0' gives the digit character
        JSR $FFD2
        INX
        CPX #6          ; stop when X reaches 6
        BNE loop
        RTS`,
        prints: '12345',
        caption: 'The character codes for \'0\' to \'9\' are consecutive, so adding a digit to the code for \'0\' gives its character.',
      },
    ],
    task: ['Print the digits 1 to 9 on one line, in order.'],
    starterCode: startWith('print 123456789'),
    hints: hints(
      ['Count X from 1 upwards. Turn each count into its digit character by adding the code for 0.', 'Stop when X reaches 10 (one past 9).'],
      'Like the example, but ending at 10.',
      `        .org $C000
        LDX #1
loop:   TXA
        CLC
        ADC #'0'        ; digit character
        JSR $FFD2
        INX
        CPX #10         ; one past 9
        BNE loop
        RTS`,
    ),
    tests: [{ name: 'prints 123456789', expect: { output: '123456789' } }],
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'Use X for one loop and Y for another to make a grid.',
    content: [
      { type: 'text', text: 'Put one loop inside another and the inner one runs completely for every step of the outer one. The 6502 has two index registers, so use Y for the outer count and X for the inner. Be careful to reload X each time round the outer loop, because the inner loop has counted it down to zero.' },
      { type: 'compare', high: 'for row in range(2):\n    for col in range(3):\n        show("#")\n    show("\\n")', asm: "        LDY #2\nrow:    LDX #3\ncol:    DEX\n        BNE col\n        DEY\n        BNE row" },
      {
        type: 'code',
        code: `        .org $C000
        LDY #2          ; two rows
row:    LDX #3          ; three columns: reloaded every row
col:    LDA #'#'
        JSR $FFD2
        DEX
        BNE col
        LDA #13
        JSR $FFD2       ; end of the row
        DEY
        BNE row
        RTS`,
        prints: '###\n###\n',
      },
    ],
    task: ['Print a block of stars, 3 rows of 4 stars each. End every row with a newline.'],
    starterCode: startWith('print three rows of four stars'),
    hints: hints(
      ['Outer loop counts rows in Y; inner loop counts columns in X.', 'Reload X with 4 at the start of every row, and print the newline after the inner loop.'],
      'Y counts rows from 3, X counts columns from 4.',
      `        .org $C000
        LDY #3          ; rows
row:    LDX #4          ; columns
col:    LDA #'*'
        JSR $FFD2
        DEX
        BNE col
        LDA #13
        JSR $FFD2
        DEY
        BNE row
        RTS`,
    ),
    tests: [{ name: '3 by 4', expect: { output: '****\n****\n****\n' } }],
  },
  {
    id: 'flag-rules',
    title: 'Which instructions set flags',
    module: 'Loops',
    intro: 'A branch acts on the last instruction that changed the flag, which is not always the last instruction.',
    content: [
      { type: 'text', text: 'Not every instruction touches the flags. Knowing which do is what lets a loop test the right thing:' },
      {
        type: 'table',
        head: ['Instruction', 'Z and N', 'Carry'],
        rows: [
          ['LDA, LDX, LDY, TAX, TAY, TXA, TYA, PLA', 'set by the value', 'unchanged'],
          ['STA, STX, STY', 'unchanged', 'unchanged'],
          ['INC, DEC, INX, DEX, INY, DEY', 'set by the result', 'unchanged'],
          ['AND, ORA, EOR', 'set by the result', 'unchanged'],
          ['ADC, SBC, CMP, CPX, CPY', 'set by the result', 'set by the result'],
        ],
      },
      { type: 'text', text: 'A loop that runs more than 255 times needs a 16-bit counter in two bytes of memory, and no single instruction tests both. In the example `#<300` and `#>300` ask the assembler for the low byte and the high byte of 300. To take 1 away, first look at the low byte: if it is 0 it is about to wrap to $FF, so take 1 from the high byte too. To ask whether the whole count has reached 0, load one byte and `ORA` the other onto it: the result is 0 only when both are.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #<300       ; low byte of 300
        STA $FB
        LDA #>300       ; high byte
        STA $FC
        LDA #0
        STA $FD         ; $FD/$FE count the passes
        STA $FE
loop:   INC $FD         ; INC sets Z when it wraps to 0...
        BNE count
        INC $FE         ; ...so carry the 1 upwards
count:  LDA $FB         ; is the low byte 0?
        BNE low
        DEC $FC         ; yes: borrow from the high byte
low:    DEC $FB
        LDA $FB
        ORA $FC         ; 0 only when both bytes are 0
        BNE loop
        LDX $FD
        LDA $FE
        JSR $BDCD       ; prints 300
        RTS`,
        prints: '300',
      },
      { type: 'tip', text: '`INC` and `DEC` never change the carry, so they can sit in the middle of a multi-byte addition without spoiling it.' },
    ],
    task: ['The bytes at $C800 (low) and $C801 (high) hold a count from 1 to 1000.', 'Print that many stars (`*`).'],
    starterCode: startWith('the 16-bit count is at $C800 (low byte) and $C801 (high byte)'),
    hints: hints(
      ['Print one star, take 1 from the 16-bit count, and go round again until both bytes are 0.', 'Before DEC on the low byte, check whether it is already 0. If it is, DEC the high byte first.', 'JSR $FFD2 keeps A, X and Y, but you do not need any of them here.'],
      'Print, count the two bytes down, and test them together with ORA.',
      `        .org $C000
loop:   LDA #'*'
        JSR $FFD2
        LDA $C800       ; is the low byte 0?
        BNE low
        DEC $C801       ; borrow from the high byte
low:    DEC $C800
        LDA $C800
        ORA $C801       ; 0 only when both are 0
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'one', setup: { memory: { 0xc800: [1, 0] } }, expect: { output: '*' } },
      { name: '256', setup: { memory: { 0xc800: [0, 1] } }, expect: { output: '*'.repeat(256) } },
      { name: '600', setup: { memory: { 0xc800: [0x58, 0x02] } }, expect: { output: '*'.repeat(600) } },
    ],
  },
  {
    id: 'shift-multiply',
    title: 'Multiplying with shift and add',
    module: 'Loops',
    intro: 'Repeated addition can take 255 passes. Working through the bits of one number takes eight.',
    content: [
      { type: 'text', text: 'Long multiplication in binary is easy, because each digit of the multiplier is 0 or 1. Start with a total of 0. For each bit of the multiplier, top bit first: double the total, then add the other number if the bit is 1. The total needs 16 bits: `ASL` on its low byte pushes the top bit into the carry, and `ROL` ("rotate left") on its high byte brings it in at the bottom.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #23         ; the multiplier
        STA $FD
        LDA #19         ; the other number
        STA $FE
        LDA #0
        STA $FB         ; the total, low byte
        STA $FC         ; and high byte
        LDX #8          ; one pass for each bit
step:   ASL $FB         ; total = total * 2
        ROL $FC
        ASL $FD         ; next bit of the multiplier into carry
        BCC skip        ; a 0 bit adds nothing
        CLC
        LDA $FB
        ADC $FE
        STA $FB
        BCC skip
        INC $FC         ; carry into the high byte
skip:   DEX
        BNE step
        LDX $FB
        LDA $FC
        JSR $BDCD       ; 23 * 19 = 437
        RTS`,
        prints: '437',
      },
      { type: 'tip', text: 'When one number is fixed you need no loop at all. Times 10 is: double, double, add the original, double.' },
    ],
    task: ['A holds a number from 0 to 255.', 'Store A multiplied by 100 as a 16-bit number at $C800 (low byte) and $C801 (high byte).'],
    starterCode: startWith('A already contains a number; put A x 100 at $C800/$C801'),
    hints: hints(
      ['The answer needs 16 bits. Build it in two bytes, starting at 0, and double it with ASL then ROL.', 'Follow the example with 100 as the multiplier: park it in one zero page byte and the number from A in another.'],
      'The eight-pass loop, with 100 as the multiplier and the total at $C800.',
      `        .org $C000
        STA $FB         ; the number
        LDA #100
        STA $FC         ; the multiplier
        LDA #0
        STA $C800
        STA $C801
        LDX #8
step:   ASL $C800       ; total * 2
        ROL $C801
        ASL $FC         ; next bit of 100
        BCC skip
        CLC
        LDA $C800
        ADC $FB
        STA $C800
        BCC skip
        INC $C801
skip:   DEX
        BNE step
        RTS`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 }, memory: { 0xc800: [0xa9, 0xa9] } }, expect: { memory: { 0xc800: [0, 0] } } },
      { name: '1', setup: { registers: { A: 1 }, memory: { 0xc800: [0xa9, 0xa9] } }, expect: { memory: { 0xc800: [100, 0] } } },
      { name: '37', setup: { registers: { A: 37 } }, expect: { memory: { 0xc800: [0x74, 0x0e] } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { memory: { 0xc800: [0x9c, 0x63] } } },
    ],
  },
]
