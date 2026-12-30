import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'count-up',
    title: 'Counted loops',
    module: 'Loops',
    intro: 'A loop repeats lines by jumping back to them.',
    content: [
      { type: 'text', text: 'A counter records how many times the loop has run. X is a good counter, because `JSR $FFD2` leaves it unchanged. `CPX` ("compare X") is like `CMP`, but for X.' },
      { type: 'text', text: '1. Set the counter with `LDX #0`.\n2. Label the first line to repeat.\n3. Do the work.\n4. Add 1 with `INX`.\n5. Compare with `CPX #5`.\n6. Jump back with `BNE loop`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0          ; counter
loop:   LDA #'*'
        JSR $FFD2       ; the body: print a star
        INX
        CPX #5          ; done five?
        BNE loop        ; no: go round again
        RTS`,
        prints: '*****',
      },
    ],
    task: ['Print `=` ten times.', 'Count in X, starting at 0.'],
    starterCode: startWith('print = ten times, counting in X'),
    hints: hints(
      ['Change the character and the number the counter is compared with.', 'The loop stops when X reaches 10.'],
      'Ten passes of the loop.',
      `        .org $C000
        LDX #0
loop:   LDA #'='
        JSR $FFD2
        INX
        CPX #10
        BNE loop
        RTS`,
    ),
    tests: [{ name: 'ten of them', expect: { output: '==========' } }],
  },
  {
    id: 'loop-counter',
    title: 'Counting down',
    module: 'Loops',
    intro: 'Counting down to zero needs no compare.',
    content: [
      { type: 'text', text: '`DEX` sets the Zero flag when X reaches 0, so `BNE` can follow it directly. This is the most common loop on the 6502.' },
      { type: 'text', text: '1. Put the number of repeats in X.\n2. Label the first line to repeat.\n3. Do the work without changing X.\n4. Take 1 away with `DEX`.\n5. Jump back with `BNE loop`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #5          ; repeat five times
loop:   LDA #'*'
        JSR $FFD2       ; the body
        DEX             ; one fewer to go
        BNE loop        ; repeat while X is not 0
        RTS`,
        prints: '*****',
      },
      { type: 'tip', text: 'Start with X at 1 or more. A start of 0 runs the loop 256 times.' },
    ],
    task: ['Print `#` twelve times, counting down in X.'],
    starterCode: startWith('print # twelve times'),
    hints: hints(
      ['Load X with the number of repeats.', 'DEX and BNE go at the end of the loop.'],
      'Count down from 12.',
      `        .org $C000
        LDX #12
loop:   LDA #'#'
        JSR $FFD2
        DEX
        BNE loop
        RTS`,
    ),
    tests: [{ name: 'twelve of them', expect: { output: '############' } }],
  },
  {
    id: 'while-loops',
    title: 'While loops',
    module: 'Loops',
    intro: 'A while loop tests first, so it can run zero times.',
    content: [
      { type: 'text', text: 'Use one when you do not know how many repeats you need. This example counts how often A can be halved before it is 0.' },
      { type: 'text', text: '1. Label the top of the loop.\n2. Test at the top with `CMP`.\n3. Leave the loop with a branch if the test fails.\n4. Do the work.\n5. Jump back to the top with `JMP`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #20
        LDX #0          ; X counts the halvings
loop:   CMP #0          ; is A zero?
        BEQ done        ; yes: leave the loop
        LSR A           ; A = A / 2
        INX
        JMP loop        ; test again
done:   LDA #0          ; high byte for the printer
        JSR $BDCD       ; prints 5
        RTS`,
        prints: '5',
      },
    ],
    task: ['A holds a number from 1 to 255.', 'Count in X how many times you must double A before it is 100 or more.'],
    starterCode: startWith('A holds a number from 1 to 255', 'count the doublings in X'),
    hints: hints(
      ['Start X at 0. The test at the top and the work inside the loop both change.', 'BCS after CMP #100 leaves when A is 100 or more. ASL A doubles A.'],
      'Test with CMP #100, double, count.',
      `        .org $C000
        LDX #0
loop:   CMP #100
        BCS done        ; 100 or more: stop
        ASL A           ; double
        INX
        JMP loop
done:   RTS`,
    ),
    tests: [[1, 7], [50, 1], [99, 1], [100, 0], [200, 0]].map(([a, x]) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { registers: { X: x } },
    })),
  },
  {
    id: 'accumulate',
    title: 'Building a total',
    module: 'Loops',
    intro: 'A loop can build up one answer, a step at a time.',
    content: [
      { type: 'text', text: 'The example doubles A four times. A is the running answer and X counts the passes.' },
      { type: 'text', text: '1. Set the starting value with `LDA`, such as 0 for a sum or 1 for a product.\n2. Put the number of repeats in X.\n3. Change the answer once in the loop.\n4. Repeat with `DEX` and `BNE`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #1
        LDX #4          ; four passes
loop:   ASL A           ; multiply by 2
        DEX
        BNE loop
        RTS             ; A = 16`,
      },
      { type: 'tip', text: 'To multiply A by 3, store A in a zero page byte, double A, then add the stored copy.' },
    ],
    task: ['X holds a number from 1 to 5.', 'Start A at 1.', 'Multiply A by 3, X times.'],
    starterCode: startWith('X contains a number from 1 to 5'),
    hints: hints(
      ['Each pass needs a copy of the answer so far.', 'STA $FB, ASL A, CLC, then ADC $FB makes three times the answer.'],
      'Three times the answer on each pass.',
      `        .org $C000
        LDA #1
loop:   STA $FB         ; keep a copy
        ASL A           ; x2
        CLC
        ADC $FB         ; x3
        DEX
        BNE loop
        RTS`,
    ),
    tests: [[1, 3], [2, 9], [4, 81], [5, 243]].map(([x, a]) => ({
      name: `3 to the power ${x}`,
      setup: { registers: { X: x } },
      expect: { registers: { A: a } },
    })),
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'A loop can sit inside another loop.',
    content: [
      { type: 'text', text: 'The inner loop finishes all its repeats for each repeat of the outer one. This draws rows of stars, with `DEY` counting the rows.' },
      { type: 'text', text: '1. Put the number of rows in Y.\n2. Label the start of a row and load X with its length.\n3. Print one star and repeat with `DEX` and `BNE`.\n4. Print character 13 to end the row.\n5. Count the row with `DEY` and jump back with `BNE`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDY #2          ; 2 rows
row:    LDX #3          ; 3 stars in each row
col:    LDA #'*'
        JSR $FFD2
        DEX
        BNE col         ; inner loop
        LDA #13
        JSR $FFD2       ; end of the row
        DEY
        BNE row         ; outer loop
        RTS`,
        prints: '***\n***\n',
      },
      { type: 'tip', text: 'Load X inside the outer loop, because the inner loop leaves it at 0.' },
    ],
    task: ['Print five rows of stars: 5 stars on the first row, then one fewer on each row, down to 1.'],
    starterCode: startWith('JSR $FFD2 prints the character in A'),
    hints: hints(
      ['There are five rows, so Y starts at 5. Look at what Y holds on each row.', 'Y holds the number of stars each row needs. Copy it to X through A.'],
      'Y counts the rows and also sets the length of each one.',
      `        .org $C000
        LDY #5          ; rows, and stars in the first row
row:    TYA
        TAX             ; one star fewer on each row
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
    tests: [{ name: 'rows of 5 down to 1', expect: { output: '*****\n****\n***\n**\n*' } }],
  },
]
