import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'registers-and-lda',
    title: 'Registers and LDA',
    module: 'Values and registers',
    intro: 'The 6502 has just three working registers. `LDA`, `LDX` and `LDY` put a number in each.',
    content: [
      { type: 'text', text: 'In a high-level language you make a variable and give it a value. The 6502 does the same job with a few tiny, very fast storage boxes called registers. It has only three you will use for data: `A` (the accumulator), `X` and `Y`. Each holds a whole number from 0 to 255.' },
      { type: 'compare', high: 'a = 7', asm: 'LDA #7' },
      { type: 'text', text: '`LDA` means "load the accumulator", and `LDX` and `LDY` do the same for X and Y. The `#` sign means "this number itself". Read `LDA #7` as "A becomes 7". Numbers are decimal unless they start with `$` (hexadecimal) or `%` (binary).' },
      {
        type: 'code',
        code: `        .org $C000      ; where the program is placed in memory
        LDA #7          ; A = 7
        LDX #200        ; X = 200
        LDY #$FF        ; Y = 255 ($ means hexadecimal)
        RTS             ; return: the program ends`,
        caption: 'Anything after a `;` is a comment for humans. Every program starts with `.org $C000` and ends with `RTS`.',
      },
      { type: 'tip', text: 'The processor runs one instruction after another from the top. `RTS` ("return from subroutine") is how a machine-code program hands control back to BASIC, so it is how every program here ends. `BRK` also ends a program here; on a real machine it is a software interrupt.' },
    ],
    task: ['Make register A hold 42 and register X hold 9 when the program ends.'],
    starterCode: START,
    hints: hints(
      ['Each register needs its own load instruction: LDA, LDX or LDY, then # and the number.', 'The order of the two instructions does not matter.'],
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
    module: 'Values and registers',
    intro: '`TAX`, `TAY`, `TXA` and `TYA` copy a value from one register to another.',
    content: [
      { type: 'text', text: 'You cannot write `LDX A` on the 6502: a load needs a number or a memory address. To copy between registers there is a family of "transfer" instructions. The name says where the value goes: `TAX` is "transfer A to X", `TAY` is "A to Y", `TXA` is "X to A" and `TYA` is "Y to A".' },
      { type: 'compare', high: 'x = a', asm: 'TAX' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #10         ; A = 10
        TAX             ; X = A, so X = 10
        TAY             ; Y = A, so Y = 10
        RTS`,
      },
      { type: 'tip', text: 'It is a copy, not a move: after `TAX`, register A still holds its value. There is no direct X-to-Y copy: go through A (`TXA` then `TAY`).' },
    ],
    task: ['Register A already holds a number. Copy it into both X and Y.', 'A must still hold its original value at the end.'],
    starterCode: startWith('A already contains a value'),
    hints: hints(
      ['You need two copies, so two transfer instructions.', 'Both copies come from A, and A is not changed by being copied.'],
      'Two transfers, both from A.',
      `        .org $C000
        TAX             ; X = A
        TAY             ; Y = A
        RTS`,
    ),
    tests: [
      { name: 'A = 5', setup: { registers: { A: 5 } }, expect: { registers: { A: 5, X: 5, Y: 5 } } },
      { name: 'A = 200', setup: { registers: { A: 200 } }, expect: { registers: { A: 200, X: 200, Y: 200 } } },
    ],
  },
]
