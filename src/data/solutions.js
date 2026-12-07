// Reference solutions, one per challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// The challenge entries are generated: `npm run make:solutions` strips the comments from each challenge's spoiler
// hint. A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until opened), so lessons
// are added here from lessons.js rather than written out twice.

import lessons from './lessons.js'

export const challengeSolutions = {
  "even-odd": "        .org $C000\n        LDX #1\n        AND #1\n        BEQ done\n        LDX #0\ndone:   RTS\n",
  "max-of-two": "        .org $C000\n        STX $FB\n        CMP $FB\n        BCS done\n        LDA $FB\ndone:   RTS\n",
  "absolute-value": "        .org $C000\n        CMP #0\n        BPL done\n        EOR #$FF\n        CLC\n        ADC #1\ndone:   RTS\n",
  "countdown": "        .org $C000\n        LDX #9\ndigits: TXA\n        CLC\n        ADC #'0'\n        JSR $FFD2\n        DEX\n        BNE digits\n        LDX #0\ntext:   LDA msg,X\n        BEQ done\n        JSR $FFD2\n        INX\n        JMP text\ndone:   RTS\nmsg:    .byte \"LIFTOFF\",13,0\n",
  "sum-to-n": "        .org $C000\n        LDA #0\n        CLC\nloop:   STX $FB\n        ADC $FB\n        DEX\n        BNE loop\n        RTS\n",
  "multiply": "        .org $C000\n        STA $FB\n        LDA #0\n        CPX #0\n        BEQ done\n        CLC\nloop:   ADC $FB\n        DEX\n        BNE loop\ndone:   RTS\n",
  "fill-memory": "        .org $C000\nloop:   STA $C7FF,X\n        DEX\n        BNE loop\n        RTS\n",
  "count-zeros": "        .org $C000\n        LDY #0\nloop:   LDA table-1,X\n        BNE skip\n        INY\nskip:   DEX\n        BNE loop\n        RTS\ntable:  .res 10\n",
  "string-length": "        .org $C000\n        LDX #0\nloop:   LDA msg,X\n        BEQ done\n        INX\n        JMP loop\ndone:   RTS\nmsg:    .byte \"RETRO\",0\n",
  "popcount": "        .org $C000\n        LDX #0\nloop:   LSR A\n        BCC skip\n        INX\nskip:   CMP #0\n        BNE loop\n        RTS\n",
  "big-sum": "        .org $C000\n        LDA #0\n        STA $C900\n        STA $C901\nloop:   LDA table-1,X\n        CLC\n        ADC $C900\n        STA $C900\n        BCC skip\n        INC $C901\nskip:   DEX\n        BNE loop\n        RTS\ntable:  .res 100\n",
  "gcd": "        .org $C000\n        STX $FB\nloop:   CMP $FB\n        BEQ done\n        BCC less\n        SEC\n        SBC $FB\n        JMP loop\nless:   STA $FC\n        LDA $FB\n        SEC\n        SBC $FC\n        STA $FB\n        LDA $FC\n        JMP loop\ndone:   RTS\n",
  "fibonacci": "        .org $C000\n        LDA #0\n        STA $FB\n        LDA #1\n        STA $FC\n        LDA #10\n        STA $FD\nloop:   LDX $FC\n        LDA #0\n        JSR $BDCD\n        LDA #' '\n        JSR $FFD2\n        LDA $FB\n        CLC\n        ADC $FC\n        TAX\n        LDA $FC\n        STA $FB\n        STX $FC\n        DEC $FD\n        BNE loop\n        RTS\n",
  "prime-check": "        .org $C000\n        STA $FB\n        LDX #1\n        LDY #2\ntry:    CPY $FB\n        BEQ done\n        LDA $FB\n        STY $FC\nrem:    CMP $FC\n        BCC remdone\n        SEC\n        SBC $FC\n        JMP rem\nremdone: CMP #0\n        BEQ composite\n        INY\n        JMP try\ncomposite: LDX #0\ndone:   RTS\n",
  "xor-checksum": "        .org $C000\n        LDY #0\n        LDA #0\nnext:   EOR ($FB),Y\n        INY\n        DEX\n        BNE next\n        RTS\n",
  "digit-value": "        .org $C000\n        JSR to_digit\n        LDX #0\n        BCC done\n        LDX #1\ndone:   RTS\n\nto_digit:\n        SEC\n        SBC #'0'\n        CMP #10\n        RTS\n",
  "divide-16": "        .org $C000\n        LDA #0\n        LDX #16\nstep:   ASL $C800\n        ROL $C801\n        ROL A\n        BCS take\n        CMP $C802\n        BCC next\ntake:   SBC $C802\n        INC $C800\nnext:   DEX\n        BNE step\n        RTS\n",
  "add-unique": "        .org $C000\n        LDX $C800\n        BEQ append\nlook:   CMP $C800,X\n        BEQ there\n        DEX\n        BNE look\nappend: LDX $C800\n        CPX #8\n        BCS full\n        STA $C801,X\n        INC $C800\nthere:  LDX #0\n        RTS\nfull:   LDX #1\n        RTS\n",
  "bcd-add": "        .org $C000\n        SED\n        CLC\n        LDY #0\nnext:   LDA $C800,Y\n        ADC $C810,Y\n        STA $C800,Y\n        INY\n        DEX\n        BNE next\n        CLD\n        RTS\n",
  "bug-days": "        .org $C000\n        TAX\n        LDA days-1,X\n        RTS\ndays:   .byte 31,28,31,30,31,30\n        .byte 31,31,30,31,30,31\n",
}

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
