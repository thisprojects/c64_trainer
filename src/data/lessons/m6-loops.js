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
        code: `        * = $C000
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
      `        * = $C000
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
        code: `        * = $C000
        LDX #1
loop:   TXA             ; the digit as a number...
        CLC
        ADC #'0'        ; ...plus the code for "0" gives the digit character
        JSR $FFD2
        INX
        CPX #6          ; stop when X reaches 6
        BNE loop
        RTS`,
        prints: '12345',
        caption: 'The character codes for "0" to "9" are consecutive, so adding a digit to the code for "0" gives its character.',
      },
    ],
    task: ['Print the digits 1 to 9 on one line, in order.'],
    starterCode: startWith('print 123456789'),
    hints: hints(
      ['Count X from 1 upwards. Turn each count into its digit character by adding the code for 0.', 'Stop when X reaches 10 (one past 9).'],
      'Like the example, but ending at 10.',
      `        * = $C000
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
        code: `        * = $C000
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
      `        * = $C000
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
]
