import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'guard-loops',
    title: 'Guarding against bad input',
    module: 'Errors and debugging',
    intro: 'Check for the awkward cases before the code can go wrong. The classic one: a counting-down loop with a count of 0.',
    content: [
      { type: 'text', text: 'Most bugs live at the edges: an empty list, a count of zero, a value at its maximum. A `DEX` and `BNE` loop subtracts first, so entering it with X = 0 wraps to 255 and repeats 256 times instead of not at all. Test for the awkward case before the loop starts.' },
      { type: 'compare', high: 'for i in range(n):\n    show("*")', asm: "        CPX #0\n        BEQ done\nloop:   LDA #'*'\n        JSR $FFD2\n        DEX\n        BNE loop\ndone:" },
      {
        type: 'code',
        code: `        .org $C000
        LDX #3          ; try 0 here: nothing is printed
        CPX #0          ; set the flags from X
        BEQ done        ; nothing to do
loop:   LDA #'*'
        JSR $FFD2
        DEX
        BNE loop
done:   RTS`,
        prints: '***',
      },
    ],
    task: ['X holds a count, which may be 0.', 'Print that many stars. A count of 0 must print nothing.'],
    starterCode: startWith('X holds the count, possibly 0'),
    hints: hints(
      ['Before the loop, check whether X is 0 and skip everything if it is.', 'CPX #0 then BEQ to the end.'],
      'The loop from before, with a guard in front.',
      `        .org $C000
        CPX #0          ; guard: nothing to print?
        BEQ done
loop:   LDA #'*'
        JSR $FFD2
        DEX
        BNE loop
done:   RTS`,
    ),
    tests: [
      { name: '0', setup: { registers: { X: 0 } }, expect: { output: '' } },
      { name: '1', setup: { registers: { X: 1 } }, expect: { output: '*' } },
      { name: '4', setup: { registers: { X: 4 } }, expect: { output: '****' } },
    ],
  },
  {
    id: 'carry-bug',
    title: 'Debugging: the forgotten carry',
    module: 'Errors and debugging',
    intro: 'A program that works sometimes and fails other times: the carry flag left over from earlier.',
    content: [
      { type: 'text', text: 'The most common 6502 bug is forgetting the carry. `ADC` adds the carry flag and `SBC` borrows from it, so if you do not set it up first, the answer depends on whatever the last instruction happened to leave there. The program works on one run and is wrong the next: the worst kind of bug to find.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #200
        CMP #100        ; a compare leaves the carry set (200 >= 100)...
        CLC             ; ...so clear it before adding
        LDA #10
        ADC #3
        RTS             ; A = 13, not 14`,
      },
      { type: 'tip', text: 'Make it a habit: `CLC` before the first `ADC` of a sum, `SEC` before the first `SBC` of a subtraction. Only skip it when you are deliberately carrying from the step before, as in 16-bit arithmetic.' },
    ],
    task: ['This program should add 3 to A, but it gives the wrong answer when the carry is already set when it starts.', 'Fix it so it always adds exactly 3.'],
    starterCode: '        .org $C000\n\n        ; A holds a number; add 3 to it\n        ADC #3\n\n        RTS\n',
    hints: hints(
      ['ADC adds the carry flag as well as the number.', 'Clear the carry just before the ADC.'],
      'Add a CLC before the ADC.',
      `        .org $C000
        CLC             ; make sure no stray carry is added
        ADC #3
        RTS`,
    ),
    tests: [
      { name: 'carry clear', setup: { registers: { A: 10, C: 0 } }, expect: { registers: { A: 13 } } },
      { name: 'carry set', setup: { registers: { A: 10, C: 1 } }, expect: { registers: { A: 13 } } },
      { name: 'wraps', setup: { registers: { A: 254, C: 1 } }, expect: { registers: { A: 1, C: 1 } } },
    ],
  },
  {
    id: 'branch-range',
    title: 'Branches that reach too far',
    module: 'Errors and debugging',
    intro: 'A branch can only jump about 127 bytes forward or 128 back. For a longer jump, branch the other way over a `JMP`.',
    content: [
      { type: 'text', text: 'A branch instruction stores its target as a single signed byte: how far to move from here. So it can only reach 128 bytes back or 127 bytes forward. If the label is further away, the assembler stops with "Branch target is out of range". `JMP` takes a full address and reaches anywhere, but it has no condition.' },
      { type: 'text', text: 'The fix is to turn the test round: branch on the opposite condition over a `JMP` to the far place.' },
      { type: 'compare', high: 'if a == 0: goto far_away', asm: '        BNE skip\n        JMP $D000\nskip:' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #0
        BNE skip        ; not zero: carry on normally
        JMP far         ; zero: jump the long way
skip:   LDX #1
        .res 200,$EA    ; 200 bytes of NOP stand in for lots of code
far:    RTS`,
      },
    ],
    task: ['If A is 0 the program should jump to done, otherwise set X to 1 first. As written the branch is too far for the assembler.', 'Fix it so it assembles and works: X must be 1 unless A is 0 (when X stays 0).'],
    starterCode: '        .org $C000\n\n        LDX #0\n        CMP #0\n        BEQ done        ; too far away!\n        LDX #1\n        .res 200,$EA    ; 200 NOPs stand in for a lot of code\ndone:   RTS\n',
    hints: hints(
      ['A branch cannot reach done. JMP can, but it has no condition.', 'Branch on the opposite condition (BNE) over a JMP done.'],
      'BNE skips the JMP when A is not 0.',
      `        .org $C000
        LDX #0
        CMP #0
        BNE more        ; not zero: carry on
        JMP done        ; zero: jump the long way
more:   LDX #1
        .res 200,$EA
done:   RTS`,
    ),
    tests: [
      { name: 'A is 0', setup: { registers: { A: 0 } }, expect: { registers: { X: 0 } } },
      { name: 'A is not 0', setup: { registers: { A: 5 } }, expect: { registers: { X: 1 } } },
    ],
  },
]
