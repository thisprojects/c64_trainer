import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Seeing results',
    intro: '`JSR` ("jump to subroutine") runs a ready-made piece of code. The one at `$FFD2` prints a character.',
    content: [
      { type: 'text', text: 'The 6502 has no print instruction. The Commodore 64 keeps printing routines in its ROM, the built-in program that comes with the machine. A routine runs and then your program carries on.' },
      { type: 'text', text: '1. Put the character in A, such as `LDA #\'H\'`.\n2. Print it with `JSR $FFD2`.\n3. Repeat for each character.\n4. To start a new line, print character 13.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #'H'
        JSR $FFD2       ; prints H
        LDA #'I'
        JSR $FFD2       ; prints I
        LDA #13
        JSR $FFD2       ; new line
        LDA #'!'
        JSR $FFD2
        RTS`,
        prints: 'HI\n!',
      },
      { type: 'tip', text: 'Use capital letters. When a C64 starts up, the codes for lower-case letters show graphics symbols, which the trainer draws as `?`.' },
    ],
    task: ['Print `OK` on the first line.', 'Print `GO` on the second line.'],
    starterCode: startWith('JSR $FFD2 prints the character in A'),
    hints: hints(
      ['Each character needs its own LDA and JSR $FFD2.', 'Print character 13 between the two words.'],
      'O, K, a new line, then G, O.',
      `        .org $C000
        LDA #'O'
        JSR $FFD2
        LDA #'K'
        JSR $FFD2
        LDA #13
        JSR $FFD2
        LDA #'G'
        JSR $FFD2
        LDA #'O'
        JSR $FFD2
        RTS`,
    ),
    tests: [{ name: 'OK then GO', expect: { output: 'OK\nGO' } }],
  },
  {
    id: 'print-number',
    title: 'Printing a number',
    module: 'Seeing results',
    intro: 'To show a number as digits, use the ROM routine at `$BDCD`.',
    content: [
      { type: 'text', text: '`JSR $FFD2` treats a byte as a character, so 65 prints `A`. The routine at `$BDCD` prints the digits 6 and 5 instead. It takes a 16-bit number, with the high byte in A and the low byte in X.' },
      { type: 'text', text: '1. Put the low byte in X with `LDX`.\n2. Put the high byte in A with `LDA`. For a number below 256, this is `#0`.\n3. Print it with `JSR $BDCD`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #65         ; low byte
        LDA #0          ; high byte
        JSR $BDCD       ; prints 65
        RTS`,
        prints: '65',
      },
      { type: 'tip', text: 'The routine changes A, X and Y. If you still need a number afterwards, store it in a variable first.' },
    ],
    task: ['Register X holds a number.', 'Print it as a number.'],
    starterCode: startWith('X contains the number'),
    hints: hints(
      ['X already holds the low byte.', 'The high byte in A must be 0.'],
      'Clear A, then call the routine.',
      `        .org $C000
        LDA #0          ; high byte
        JSR $BDCD       ; print the number
        RTS`,
    ),
    tests: [
      { name: '7', setup: { registers: { X: 7 } }, expect: { output: '7' } },
      { name: '200', setup: { registers: { X: 200 } }, expect: { output: '200' } },
    ],
  },
  {
    id: 'print-string',
    title: 'Printing text',
    module: 'Seeing results',
    intro: 'One ROM routine, at `$AB1E`, prints a whole piece of text.',
    content: [
      { type: 'text', text: '`.byte` with double quotes stores text, one byte for each character. A 0 after it marks the end. The routine needs the address of the text: the low byte in A and the high byte in Y.' },
      { type: 'text', text: '1. Store the text after `RTS`, ending with `,0`.\n2. Load the low byte of its address with `LDA #<msg`.\n3. Load the high byte with `LDY #>msg`.\n4. Print it with `JSR $AB1E`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #<msg       ; low byte of the address
        LDY #>msg       ; high byte of the address
        JSR $AB1E       ; prints HELLO
        RTS
msg:    .byte "HELLO",0`,
        prints: 'HELLO',
      },
      { type: 'tip', text: 'The routine changes A, X and Y. It also stops at a `"` inside the text, and the text can be 255 characters at most.' },
    ],
    task: ['Store the word `COMMODORE` after `RTS`.', 'Print it with `JSR $AB1E`.'],
    starterCode: startWith('store the text with .byte after RTS'),
    hints: hints(
      ['Give the text a label, and put ,0 after the closing quote.', 'A takes the low byte of the label and Y the high byte.'],
      'Point A and Y at the text, then call the routine.',
      `        .org $C000
        LDA #<msg
        LDY #>msg
        JSR $AB1E
        RTS
msg:    .byte "COMMODORE",0`,
    ),
    tests: [{ name: 'prints COMMODORE', expect: { output: 'COMMODORE' } }],
  },
]
