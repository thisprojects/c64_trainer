import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'subroutine',
    title: 'JSR and RTS',
    module: 'Subroutines',
    intro: 'A subroutine is a named block of code you can run again and again.',
    content: [
      { type: 'text', text: 'It saves you writing the same lines twice. You have used `JSR` for ROM routines, and now you write your own. `RTS` goes back to the line after the `JSR`.' },
      { type: 'text', text: '1. Write the block after the `RTS` of your main program, under a label.\n2. End the block with `RTS`.\n3. Run it with `JSR` and the label.' },
      {
        type: 'code',
        code: `        .org $C000
        JSR bang
        JSR bang
        RTS             ; the main program ends here
bang:   LDA #'!'        ; a subroutine
        JSR $FFD2
        RTS             ; back to just after the JSR`,
        prints: '!!',
      },
      { type: 'tip', text: 'Keep subroutines after the main `RTS`, so the main program does not run into them.' },
    ],
    task: ['Write a subroutine `double` that doubles A.', 'Call it three times.'],
    starterCode: startWith('A contains a number up to 31'),
    requires: { call: { label: 'double', min: 3 } },
    hints: hints(
      ['ASL A doubles A.', 'The subroutine ends with its own RTS.'],
      'One subroutine, three calls.',
      `        .org $C000
        JSR double
        JSR double
        JSR double
        RTS
double: ASL A           ; A = A * 2
        RTS`,
    ),
    tests: [[1, 8], [3, 24], [31, 248]].map(([a, out]) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { registers: { A: out } },
    })),
  },
  {
    id: 'parameters',
    title: 'Passing values in and out',
    module: 'Subroutines',
    intro: 'Registers carry values into and out of a subroutine.',
    content: [
      { type: 'text', text: 'You choose which registers hold the inputs and which holds the answer. Write your choice in a comment. A common choice is inputs in A and X, with the answer in A. `ADC` cannot add X, so the subroutine stores X in zero page first.' },
      { type: 'text', text: '1. Choose the registers.\n2. Load the inputs with `LDA` and `LDX`.\n3. Run the subroutine with `JSR`.\n4. Read the answer.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #10
        LDX #3
        JSR add_twice   ; A = 10 + 3 + 3
        RTS

; add_twice: A = A + X + X
add_twice:
        STX $FB
        CLC
        ADC $FB
        CLC
        ADC $FB
        RTS`,
      },
    ],
    task: ['A and X hold numbers that add up to 255 or less.', 'Write `average`, which leaves (A + X) / 2 in A.', 'Call it once.'],
    starterCode: startWith('A and X contain numbers'),
    requires: { call: { label: 'average', min: 1 } },
    hints: hints(
      ['Store X in zero page so that ADC can add it.', 'Halving is a shift to the right.'],
      'Add, then halve.',
      `        .org $C000
        JSR average
        RTS

; average: A = (A + X) / 2
average:
        STX $FB
        CLC
        ADC $FB
        LSR A
        RTS`,
    ),
    tests: [[10, 20, 15], [0, 0, 0], [100, 101, 100], [200, 55, 127]].map(([a, x, out]) => ({
      name: `${a} and ${x}`,
      setup: { registers: { A: a, X: x } },
      expect: { registers: { A: out } },
    })),
  },
  {
    id: 'stack',
    title: 'The stack',
    module: 'Subroutines',
    intro: '`PHA` ("push A") saves A and `PLA` ("pull A") gets it back.',
    content: [
      { type: 'text', text: 'The stack is a pile of bytes in memory. The last value pushed is the first one pulled. Only A can be pushed directly, so X and Y go through A.' },
      { type: 'text', text: '1. Put the value in A.\n2. Save it with `PHA`.\n3. Use A for something else.\n4. Get the value back with `PLA`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #7
        PHA             ; save it
        LDA #0          ; A is free to use
        PLA             ; A is 7 again
        RTS`,
      },
      { type: 'tip', text: 'Pull in the reverse order to pushing. Inside a subroutine, pull everything you push before `RTS`.' },
    ],
    task: ['Make two variables after `RTS`: `left` holding 1 and `right` holding 2.', 'Swap their values, using the stack.'],
    starterCode: startWith('make left and right with .byte after RTS'),
    hints: hints(
      ['Push both values, then pull them back into the other variables.', 'The first value pulled is the last one pushed.'],
      'Push left then right, and pull into left first.',
      `        .org $C000
        LDA left
        PHA
        LDA right
        PHA
        PLA             ; the old right
        STA left
        PLA             ; the old left
        STA right
        RTS
left:   .byte 1
right:  .byte 2`,
    ),
    tests: [
      { name: '1 and 2', expect: { memory: { left: [2], right: [1] } } },
      { name: '40 and 200', setup: { memory: { left: [40], right: [200] } }, expect: { memory: { left: [200], right: [40] } } },
    ],
  },
  {
    id: 'preserving',
    title: 'Keeping registers safe',
    module: 'Subroutines',
    intro: 'A subroutine should not change registers its caller still needs.',
    content: [
      { type: 'text', text: 'The main program and the subroutine share the same registers. A subroutine can save one on the stack and put it back before it returns.' },
      { type: 'text', text: '1. At the start, copy X to A with `TXA` and push it with `PHA`.\n2. Do the work.\n3. Get the value back with `PLA` and `TAX`.\n4. End with `RTS`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #7
        JSR noisy       ; uses X as a counter inside
        LDA #0
        JSR $BDCD       ; still 7, because noisy saved it
        RTS

noisy:  TXA
        PHA             ; save the caller's X
        LDX #3
again:  LDA #'.'
        JSR $FFD2
        DEX
        BNE again
        PLA
        TAX             ; give it back
        RTS`,
        prints: '...7',
      },
    ],
    task: ['Write `stars`, which prints X stars.', 'Call it, then print X as a number.', 'X must come back unchanged.'],
    starterCode: startWith('X contains a number from 1 to 5'),
    requires: { call: { label: 'stars', min: 1 } },
    hints: hints(
      ['Save X at the start of stars and restore it at the end.', 'The number printer needs 0 in A and the number in X.'],
      'Save X, count it down, restore it.',
      `        .org $C000
        JSR stars
        LDA #0
        JSR $BDCD       ; X must still be the count
        RTS

stars:  TXA
        PHA             ; save the caller's X
more:   LDA #'*'
        JSR $FFD2
        DEX             ; this changes X
        BNE more
        PLA
        TAX             ; restore it
        RTS`,
    ),
    tests: [3, 1, 5].map((x) => ({ name: `X = ${x}`, setup: { registers: { X: x } }, expect: { output: `${'*'.repeat(x)}${x}` } })),
  },
]
