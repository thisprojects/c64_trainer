import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'jumps',
    title: 'Labels and jumps',
    module: 'Conditional logic',
    intro: '`JMP` ("jump") moves to another place in your program.',
    content: [
      { type: 'text', text: 'Instructions normally run one after another. A label names a line, and a jump carries on from there instead. Every decision and loop is built on this.' },
      { type: 'text', text: '1. Put a label with a colon on the line to go to, such as `skip:`.\n2. Before the lines to miss out, write `JMP skip`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #1
        JMP skip        ; miss out the next line
        LDA #99         ; never runs
skip:   LDX #2
        RTS`,
      },
    ],
    task: ['Add one jump so that `LDA #99` never runs.'],
    starterCode: '        .org $C000\n        LDA #5\n        LDA #99\n        RTS\n',
    hints: hints(
      ['Put a label on the RTS line.', 'Jump to that label just before LDA #99.'],
      'Jump over the unwanted load.',
      `        .org $C000
        LDA #5
        JMP done        ; miss out the next line
        LDA #99
done:   RTS`,
    ),
    tests: [{ name: 'A stays 5', expect: { registers: { A: 5 } } }],
  },
  {
    id: 'compare-branch',
    title: 'If',
    module: 'Conditional logic',
    intro: 'An "if" runs some lines only when a test is true.',
    content: [
      { type: 'text', text: '`CMP` ("compare") compares A with a value without changing A. It records the result in flags, which are yes or no bits. The Zero flag means "equal". A branch is a jump that happens only if a flag allows it.' },
      { type: 'text', text: '1. Compare with `CMP #5`.\n2. Jump past the block with `BNE skip` ("branch if not equal").\n3. Write the lines to run when A is 5.\n4. Put `skip:` after them.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #5
        CMP #5          ; is A equal to 5?
        BNE skip        ; no: miss out the body
        LDA #'='
        JSR $FFD2       ; the body: prints =
skip:   RTS`,
        prints: '=',
      },
      { type: 'tip', text: 'A branch can only reach about 128 bytes away. `JMP` can reach anywhere.' },
    ],
    task: ['Register X starts at 0.', 'If A equals 10, set X to 1.'],
    starterCode: startWith('A contains a number, X is 0'),
    hints: hints(
      ['Compare A with 10, then branch past the load if they differ.', 'BNE jumps when the two are not equal.'],
      'Skip the load unless A is 10.',
      `        .org $C000
        CMP #10         ; is A equal to 10?
        BNE done        ; no: leave X alone
        LDX #1
done:   RTS`,
    ),
    tests: [10, 11, 0, 255].map((a) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a, X: 0 } },
      expect: { registers: { X: a === 10 ? 1 : 0 } },
    })),
  },
  {
    id: 'unsigned-compare',
    title: 'If / else and less than',
    module: 'Conditional logic',
    intro: 'An "if / else" runs one of two blocks.',
    content: [
      { type: 'text', text: 'After `CMP`, the Carry flag is set when A is the same as the value or bigger. `BCS` ("branch if carry set") jumps then. `BCC` ("branch if carry clear") jumps when A is smaller.' },
      { type: 'text', text: '1. Compare with `CMP #50`.\n2. If A is 50 or more, `BCS big` jumps to the second block.\n3. Otherwise, do the first block.\n4. Jump past the second block with `JMP show`.\n5. Write the second block at `big:`.\n6. Carry on at `show:`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #20
        CMP #50
        BCS big         ; 50 or more
        LDA #'S'        ; smaller than 50
        JMP show
big:    LDA #'B'
show:   JSR $FFD2       ; prints S
        RTS`,
        prints: 'S',
      },
    ],
    task: ['If A is less than 100, put 1 in X.', 'Otherwise put 2 in X.'],
    starterCode: startWith('A contains a number'),
    hints: hints(
      ['Carry is clear after CMP #100 when A is below 100.', 'Use BCC or BCS to pick a block, and JMP to skip the other one.'],
      'Two blocks, one jump between them.',
      `        .org $C000
        CMP #100
        BCC less        ; A < 100
        LDX #2
        JMP done
less:   LDX #1
done:   RTS`,
    ),
    tests: [5, 99, 100, 255].map((a) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { registers: { X: a < 100 ? 1 : 2 } },
    })),
  },
  {
    id: 'ranges',
    title: 'And, or',
    module: 'Conditional logic',
    intro: 'You can join two tests with "and" or "or".',
    content: [
      { type: 'text', text: '`CMP` leaves A unchanged, so you can test A again straight away. `BEQ` ("branch if equal") jumps when the two values match. This example prints Y when A is 3 or 5.' },
      { type: 'text', text: '1. For "or", jump to the block with `BEQ yes` as soon as one test passes.\n2. If the last test fails too, jump past the block.\n3. For "and", jump past the block as soon as one test fails.\n4. The block runs only if every test passes.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #5
        CMP #3
        BEQ yes         ; 3 is good enough
        CMP #5
        BNE no          ; neither 3 nor 5
yes:    LDA #'Y'
        JSR $FFD2       ; prints Y
no:     RTS`,
        prints: 'Y',
      },
      { type: 'tip', text: 'To test "20 or less", compare with 21 and jump past with `BCS`.' },
    ],
    task: ['Register X starts at 0.', 'If A is from 10 to 20, including both, put 1 in X.'],
    starterCode: startWith('A contains a number, X is 0'),
    hints: hints(
      ['This is an "and": jump past as soon as one test fails.', 'BCC leaves when A is below 10. BCS after CMP #21 leaves when A is above 20.'],
      'Two tests, each able to leave.',
      `        .org $C000
        CMP #10
        BCC done        ; A < 10
        CMP #21
        BCS done        ; A >= 21
        LDX #1
done:   RTS`,
    ),
    tests: [9, 10, 15, 20, 21].map((a) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a, X: 0 } },
      expect: { registers: { X: a >= 10 && a <= 20 ? 1 : 0 } },
    })),
  },
  {
    id: 'testing-bits',
    title: 'Single bits as true or false',
    module: 'Conditional logic',
    intro: 'One bit can record a yes or no answer.',
    content: [
      { type: 'text', text: 'The bits of a byte are numbered 0 on the right to 7 on the left, so one byte can hold eight answers. To test a bit, mask out the others with `AND`. The result is zero if the bit is off.' },
      { type: 'text', text: '1. Load the byte with `LDA`.\n2. Keep one bit with `AND`, such as `AND #%00000001` for bit 0.\n3. Jump with `BEQ` if the bit is 0, or `BNE` if it is 1.\n4. To turn a bit on, use `ORA` and store the byte.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA flags
        AND #%00000001  ; keep bit 0
        BEQ done        ; it is off: skip
        LDA #'*'
        JSR $FFD2       ; prints *
done:   RTS
flags:  .byte %00000001`,
        prints: '*',
      },
    ],
    task: ['If bit 7 of A is 1, set bit 0 of the variable `flags`.', 'Make `flags` after `RTS`, starting at 0.'],
    starterCode: startWith('A contains a byte', 'make flags with .byte after RTS'),
    hints: hints(
      ['AND with %10000000 keeps only bit 7.', 'If the result is not zero, load flags, ORA with 1 and store it.'],
      'Test bit 7, then turn on bit 0 of flags.',
      `        .org $C000
        AND #%10000000  ; keep bit 7
        BEQ done        ; it is 0
        LDA flags
        ORA #%00000001
        STA flags
done:   RTS
flags:  .byte 0`,
    ),
    tests: [0x80, 0x7f, 0xff, 0].map((a) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { memory: { flags: [a >> 7] } },
    })),
  },
]
