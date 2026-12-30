// Reference solutions, one per challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// The challenge entries are generated: `npm run make:solutions` strips the comments from each challenge's spoiler
// hint. A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until opened), so lessons
// are added here from lessons.js rather than written out twice.

import lessons from './lessons.js'

export const challengeSolutions = {
  "countdown": "        .org $C000\n        LDA #10\n        STA $FB\nloop:   LDX $FB\n        LDA #0\n        JSR $BDCD\n        LDA #13\n        JSR $FFD2\n        DEC $FB\n        BNE loop\n        LDA #<msg\n        LDY #>msg\n        JSR $AB1E\n        RTS\nmsg:    .byte \"LIFTOFF!\",0\n",
  "sum-to-n": "        .org $C000\n        LDA #0\n        CLC\nloop:   STX $FB\n        ADC $FB\n        DEX\n        BNE loop\n        RTS\n",
  "multiply": "        .org $C000\n        STA $FB\n        LDA #0\n        CPX #0\n        BEQ done\n        CLC\nloop:   ADC $FB\n        DEX\n        BNE loop\ndone:   RTS\n",
  "max-of-two": "        .org $C000\n        STX $FB\n        CMP $FB\n        BCS done\n        LDA $FB\ndone:   RTS\n",
  "even-odd": "        .org $C000\n        LDX #1\n        AND #1\n        BEQ done\n        LDX #0\ndone:   RTS\n",
  "fizzbuzz": "        .org $C000\n        STX $FC\n        LDA #1\n        STA $FB\n        LDA #3\n        STA $FD\n        LDA #5\n        STA $FE\nloop:   DEC $FD\n        BNE not3\n        LDA #<fizz\n        LDY #>fizz\n        JSR $AB1E\nnot3:   DEC $FE\n        BNE not5\n        LDA #5\n        STA $FE\n        LDA #<buzz\n        LDY #>buzz\n        JSR $AB1E\n        JMP eol\nnot5:   LDA $FD\n        BEQ eol\n        LDX $FB\n        LDA #0\n        JSR $BDCD\neol:    LDA $FD\n        BNE line\n        LDA #3\n        STA $FD\nline:   LDA #13\n        JSR $FFD2\n        LDA $FB\n        CMP $FC\n        BEQ done\n        INC $FB\n        JMP loop\ndone:   RTS\nfizz:   .byte \"FIZZ\",0\nbuzz:   .byte \"BUZZ\",0\n",
  "fill-memory": "        .org $C000\n        LDY #0\nloop:   STA ($FB),Y\n        INY\n        DEX\n        BNE loop\n        RTS\n",
  "sum-array": "        .org $C000\n        LDY #0\n        LDA #0\nloop:   CLC\n        ADC ($FB),Y\n        INY\n        DEX\n        BNE loop\n        RTS\n",
  "largest-in-array": "        .org $C000\n        LDY #0\n        LDA #0\nloop:   CMP ($FB),Y\n        BCS keep\n        LDA ($FB),Y\nkeep:   INY\n        DEX\n        BNE loop\n        RTS\n",
  "count-zeros": "        .org $C000\n        LDY #0\n        STY $FD\nloop:   LDA ($FB),Y\n        BNE skip\n        INC $FD\nskip:   INY\n        DEX\n        BNE loop\n        LDY $FD\n        RTS\n",
  "string-length": "        .org $C000\n        LDY #0\nloop:   LDA ($FB),Y\n        BEQ done\n        INY\n        JMP loop\ndone:   RTS\n",
  "swap-registers": "        .org $C000\n        TXA\n        STY $FB\n        LDX $FB\n        TAY\n        RTS\n",
  "reverse-string": "        .org $C000\n        STX $FD\n        LDY #0\nsave:   LDA ($FB),Y\n        PHA\n        INY\n        DEX\n        BNE save\n        LDY #0\n        LDX $FD\nback:   PLA\n        STA ($FB),Y\n        INY\n        DEX\n        BNE back\n        RTS\n",
  "gcd": "        .org $C000\n        STX $FB\nloop:   CMP $FB\n        BEQ done\n        BCC less\n        SEC\n        SBC $FB\n        JMP loop\nless:   STA $FC\n        LDA $FB\n        SEC\n        SBC $FC\n        STA $FB\n        LDA $FC\n        JMP loop\ndone:   RTS\n",
  "big-multiply": "        .org $C000\n        STX $FB\n        LDA #0\n        STA $C800\n        STA $C801\n        TYA\n        BEQ done\nloop:   CLC\n        LDA $C800\n        ADC $FB\n        STA $C800\n        BCC next\n        INC $C801\nnext:   DEY\n        BNE loop\ndone:   RTS\n",
  "fibonacci": "        .org $C000\n        LDA #0\n        STA $FB\n        LDA #1\n        STA $FC\n        LDA #10\n        STA $FD\nloop:   LDX $FC\n        LDA #0\n        JSR $BDCD\n        LDA #' '\n        JSR $FFD2\n        LDA $FB\n        CLC\n        ADC $FC\n        TAX\n        LDA $FC\n        STA $FB\n        STX $FC\n        DEC $FD\n        BNE loop\n        RTS\n",
  "prime-check": "        .org $C000\n        STA $FB\n        LDX #2\ntry:    CPX $FB\n        BEQ prime\n        STX $FC\n        LDA $FB\nrem:    CMP $FC\n        BCC remdone\n        SEC\n        SBC $FC\n        JMP rem\nremdone: CMP #0\n        BEQ composite\n        INX\n        JMP try\nprime:  LDX #1\n        RTS\ncomposite:\n        LDX #0\n        RTS\n",
  "record-total": "        .org $C000\n        LDX #0\n        LDA #0\nloop:   CLC\n        ADC stock+1,X\n        INX\n        INX\n        INX\n        CPX #9\n        BNE loop\n        RTS\nstock:  .byte 1,5,100\n        .byte 2,7,50\n        .byte 3,0,10\n",
  "direction-table": "        .org $C000\n        ASL A\n        TAX\n        LDA table,X\n        STA $FB\n        LDA table+1,X\n        STA $FC\n        JMP ($FB)\ntable:  .word up,down,left,right\nup:     DEC $C801\n        RTS\ndown:   INC $C801\n        RTS\nleft:   DEC $C800\n        RTS\nright:  INC $C800\n        RTS\n",
}

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
