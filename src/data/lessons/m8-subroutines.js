import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'subroutine',
    title: 'Subroutines: JSR and RTS',
    module: 'Subroutines',
    intro: 'Name a piece of code and call it from several places with `JSR`; `RTS` returns.',
    content: [
      { type: 'text', text: 'You have already been calling `JSR $FFD2`. You can write your own the same way. A subroutine is code with a label that ends in `RTS`. `JSR label` jumps to it, and `RTS` comes back to the instruction after the `JSR`. Put subroutines after the main program\'s own `RTS`.' },
      { type: 'compare', high: 'def double():\n    a = a * 2\n\ndouble()', asm: '        JSR double\ndouble: ASL A\n        RTS' },
      {
        type: 'code',
        code: `        * = $C000
        LDA #3
        JSR double      ; 6
        JSR double      ; 12
        RTS             ; this one ends the program
double: ASL A
        RTS             ; this one returns to the caller`,
      },
      { type: 'tip', text: 'How does `RTS` know where to go back? `JSR` pushes the return address on the stack (page 1, from `$01FF` down) and `RTS` pulls it back off. The next lesson looks at the stack.' },
    ],
    task: ['Write a subroutine called double that doubles A, and call it three times, so A ends up 8 times as large.'],
    starterCode: startWith('A already contains a value below 32'),
    requires: { call: { label: 'double', min: 3 } },
    hints: hints(
      ['The subroutine is a label, then the instruction that doubles, then RTS. Put it after your main RTS.', 'Call it with JSR double, three times.'],
      'ASL doubles A.',
      `        * = $C000
        JSR double
        JSR double
        JSR double
        RTS
double: ASL A
        RTS`,
    ),
    tests: [
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { A: 24 } } },
      { name: '10', setup: { registers: { A: 10 } }, expect: { registers: { A: 80 } } },
    ],
  },
  {
    id: 'stack',
    title: 'The stack: PHA, PLA, PHP and PLP',
    module: 'Subroutines',
    intro: 'Save a register on the stack and get it back later.',
    content: [
      { type: 'text', text: 'The stack is a pile of bytes you can push onto and pull off, the last one pushed being the first one pulled ("last in, first out"). `PHA` pushes A and `PLA` pulls it back into A. `PHP` and `PLP` do the same for the flags. The stack lives in page 1 of memory and grows downwards from `$01FF`; the 6502 has no push or pull for X and Y, so you go through A.' },
      { type: 'text', text: 'Its main use: a subroutine often needs to change a register that its caller is still using. Push the register at the start and pull it at the end, and the caller never notices.' },
      {
        type: 'code',
        code: `        * = $C000
        LDX #7
        TXA
        PHA             ; save X (through A)
        LDX #0          ; use X for something else
        PLA
        TAX             ; X = 7 again
        RTS`,
      },
      { type: 'tip', text: 'Every push needs a matching pull, in the opposite order. A routine that pushes more than it pulls will make `RTS` return to the wrong place.' },
      { type: 'text', text: 'The stack pointer itself is a register, SP. `TSX` copies it into X and `TXS` sets it from X, which is how a program starts with a clean stack or looks at how much is on it. Interrupt handlers also use the stack: `SEI` and `CLI` set and clear the interrupt-disable flag, and `RTI` returns from a handler. This trainer does not model interrupts, so you will not need those yet.' },
    ],
    task: ['The subroutine clobber (in your starter code) sets A, X and Y to 0.', 'Call it, but use the stack so that A, X and Y have their original values again afterwards.'],
    starterCode: '        * = $C000\n\n        ; A, X and Y hold values that must survive the call\n        JSR clobber\n\n        RTS\nclobber: LDA #0\n        LDX #0\n        LDY #0\n        RTS\n',
    hints: hints(
      ['Push all three registers before the call and pull them after, in the opposite order.', 'X and Y have no push instruction: move them through A with TXA/TYA, and back with TAX/TAY.'],
      'Push A, X, Y; call; pull Y, X, A.',
      `        * = $C000
        PHA             ; save A
        TXA
        PHA             ; save X
        TYA
        PHA             ; save Y
        JSR clobber
        PLA
        TAY             ; restore Y
        PLA
        TAX             ; restore X
        PLA             ; restore A
        RTS
clobber: LDA #0
        LDX #0
        LDY #0
        RTS`,
    ),
    tests: [
      { name: '1, 2, 3', setup: { registers: { A: 1, X: 2, Y: 3 } }, expect: { registers: { A: 1, X: 2, Y: 3 } } },
      { name: '200, 100, 50', setup: { registers: { A: 200, X: 100, Y: 50 } }, expect: { registers: { A: 200, X: 100, Y: 50 } } },
    ],
  },
]
