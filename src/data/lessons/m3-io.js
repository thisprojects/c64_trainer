import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Input and output',
    intro: 'The 6502 has no print command. The Commodore 64 has printing routines in its ROM, and `JSR $FFD2` prints a character.',
    content: [
      { type: 'text', text: 'The 6502 itself has no print command, but the computer around it can supply routines for printing. The Commodore 64 keeps a set in its ROM (the "KERNAL"), each at a fixed address. The one at `$FFD2` is called CHROUT: it prints the character whose code is in A.' },
      { type: 'text', text: '`JSR` ("jump to subroutine") calls a routine and comes back when it finishes. So `JSR $FFD2` prints whatever is in A. The routine leaves A, X and Y as they were.' },
      { type: 'compare', high: 'print("H")', asm: "LDA #'H'\nJSR $FFD2" },
      {
        type: 'code',
        code: `        .org $C000
        LDA #'H'
        JSR $FFD2       ; prints H
        LDA #'I'
        JSR $FFD2       ; prints I
        LDA #13
        JSR $FFD2       ; code 13 is a newline
        RTS`,
        prints: 'HI\n',
      },
      { type: 'tip', text: 'Put the character in A first. Each character needs its own load and its own `JSR $FFD2`. A character in quotes, like `\'H\'`, is its code. Use capital letters: in the start-up character set of the C64, the codes for lower-case ASCII letters show graphics symbols, which the trainer draws as `?`.' },
    ],
    task: ['Print the text C64 on the screen (three characters, no spaces).'],
    starterCode: startWith('JSR $FFD2 prints the character in A'),
    hints: hints(
      ['JSR $FFD2 prints the character in A.', "Load each character into A in quotes, for example LDA #'C'."],
      'Three loads and three JSRs.',
      `        .org $C000
        LDA #'C'
        JSR $FFD2
        LDA #'6'
        JSR $FFD2
        LDA #'4'
        JSR $FFD2
        RTS`,
    ),
    tests: [{ name: 'prints C64', expect: { output: 'C64' } }],
  },
  {
    id: 'print-number',
    title: 'Printing a number',
    module: 'Input and output',
    intro: 'A character is not a number: to print 42 as the digits 4 and 2, use the BASIC routine at `$BDCD`.',
    content: [
      { type: 'text', text: 'If A holds 42 and you print it with `JSR $FFD2`, you get the character with code 42, which is `*`, not the digits "42". Turning a number into digits takes some work, so the Commodore 64 provides a routine for it: `JSR $BDCD` prints an unsigned 16-bit number as decimal digits.' },
      { type: 'text', text: 'The 16-bit number goes in two registers: the high byte in A and the low byte in X. For a number below 256 the high byte is 0, so load A with 0 and put the number in X. The routine is free to change A, X and Y, so do not rely on them afterwards.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #42         ; low byte of the number
        LDA #0          ; high byte
        JSR $BDCD       ; prints 42
        RTS`,
        prints: '42',
      },
      { type: 'tip', text: 'For a number above 255, split it: 1000 is $03E8, so A = $03 and X = $E8.' },
    ],
    task: ['X holds a number from 0 to 255. Print it as decimal digits.'],
    starterCode: startWith('X already contains the number'),
    hints: hints(
      ['The routine wants the high byte in A and the low byte in X. X is already set.', 'A must be 0 for a number below 256.'],
      'Clear A, then call the routine.',
      `        .org $C000
        LDA #0          ; high byte
        JSR $BDCD       ; print A:X as a number
        RTS`,
    ),
    tests: [
      { name: '7', setup: { registers: { X: 7 } }, expect: { output: '7' } },
      { name: '200', setup: { registers: { X: 200 } }, expect: { output: '200' } },
    ],
  },
  {
    id: 'building-output',
    title: 'Building up output',
    module: 'Input and output',
    intro: 'Print words and numbers together to make a line of output.',
    content: [
      { type: 'text', text: 'Real programs mix text and numbers. You build the line one piece at a time: print a character, print another, print a number. Because `JSR $BDCD` may change the registers, save the number somewhere first if you need it again.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #'A'
        JSR $FFD2
        LDA #'='
        JSR $FFD2
        LDX #9
        LDA #0
        JSR $BDCD       ; prints 9
        LDA #13
        JSR $FFD2       ; newline
        RTS`,
        prints: 'A=9\n',
      },
    ],
    task: ['X holds a number from 0 to 255.', 'Print SUM=, then the number, then a newline.'],
    starterCode: startWith('X already contains the number'),
    hints: hints(
      ['Print the text first, character by character. X survives the character printing.', 'Then print the number, then the newline.'],
      'Print S, U, M and = (X is untouched by those), then the number, then 13.',
      `        .org $C000
        LDA #'S'
        JSR $FFD2
        LDA #'U'
        JSR $FFD2
        LDA #'M'
        JSR $FFD2
        LDA #'='
        JSR $FFD2
        LDA #0
        JSR $BDCD       ; print X
        LDA #13
        JSR $FFD2
        RTS`,
    ),
    tests: [
      { name: '5', setup: { registers: { X: 5 } }, expect: { output: 'SUM=5\n' } },
      { name: '120', setup: { registers: { X: 120 } }, expect: { output: 'SUM=120\n' } },
    ],
  },
]
