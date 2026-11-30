// Reference solutions, one per challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// The challenge entries are generated: `npm run make:solutions` strips the comments from each challenge's spoiler
// hint. A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until opened), so lessons
// are added here from lessons.js rather than written out twice.

import lessons from './lessons.js'

export const challengeSolutions = {
  "even-odd": "        * = $C000\n        LDX #1\n        AND #1\n        BEQ done\n        LDX #0\ndone:   RTS\n",
  "max-of-two": "        * = $C000\n        STX $FB\n        CMP $FB\n        BCS done\n        LDA $FB\ndone:   RTS\n",
  "absolute-value": "        * = $C000\n        CMP #0\n        BPL done\n        EOR #$FF\n        CLC\n        ADC #1\ndone:   RTS\n",
  "countdown": "        * = $C000\n        LDX #9\ndigits: TXA\n        CLC\n        ADC #'0'\n        JSR $FFD2\n        DEX\n        BNE digits\n        LDX #0\ntext:   LDA msg,X\n        BEQ done\n        JSR $FFD2\n        INX\n        JMP text\ndone:   RTS\nmsg:    .byte \"LIFTOFF\",13,0\n",
  "sum-to-n": "        * = $C000\n        LDA #0\n        CLC\nloop:   STX $FB\n        ADC $FB\n        DEX\n        BNE loop\n        RTS\n",
  "multiply": "        * = $C000\n        STA $FB\n        LDA #0\n        CPX #0\n        BEQ done\n        CLC\nloop:   ADC $FB\n        DEX\n        BNE loop\ndone:   RTS\n",
  "fill-memory": "        * = $C000\nloop:   STA $C7FF,X\n        DEX\n        BNE loop\n        RTS\n",
  "count-zeros": "        * = $C000\n        LDY #0\nloop:   LDA table-1,X\n        BNE skip\n        INY\nskip:   DEX\n        BNE loop\n        RTS\ntable:  .res 10\n",
  "string-length": "        * = $C000\n        LDX #0\nloop:   LDA msg,X\n        BEQ done\n        INX\n        JMP loop\ndone:   RTS\nmsg:    .byte \"RETRO\",0\n",
  "popcount": "        * = $C000\n        LDX #0\nloop:   LSR A\n        BCC skip\n        INX\nskip:   CMP #0\n        BNE loop\n        RTS\n",
  "big-sum": "        * = $C000\n        LDA #0\n        STA $C900\n        STA $C901\nloop:   LDA table-1,X\n        CLC\n        ADC $C900\n        STA $C900\n        BCC skip\n        INC $C901\nskip:   DEX\n        BNE loop\n        RTS\ntable:  .res 100\n",
  "gcd": "        * = $C000\n        STX $FB\nloop:   CMP $FB\n        BEQ done\n        BCC less\n        SEC\n        SBC $FB\n        JMP loop\nless:   STA $FC\n        LDA $FB\n        SEC\n        SBC $FC\n        STA $FB\n        LDA $FC\n        JMP loop\ndone:   RTS\n",
  "fibonacci": "        * = $C000\n        LDA #0\n        STA $FB\n        LDA #1\n        STA $FC\n        LDA #10\n        STA $FD\nloop:   LDX $FC\n        LDA #0\n        JSR $BDCD\n        LDA #' '\n        JSR $FFD2\n        LDA $FB\n        CLC\n        ADC $FC\n        TAX\n        LDA $FC\n        STA $FB\n        STX $FC\n        DEC $FD\n        BNE loop\n        RTS\n",
  "prime-check": "        * = $C000\n        STA $FB\n        LDX #1\n        LDY #2\ntry:    CPY $FB\n        BEQ done\n        LDA $FB\n        STY $FC\nrem:    CMP $FC\n        BCC remdone\n        SEC\n        SBC $FC\n        JMP rem\nremdone: CMP #0\n        BEQ composite\n        INY\n        JMP try\ncomposite: LDX #0\ndone:   RTS\n",
}

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
