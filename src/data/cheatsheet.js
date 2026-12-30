// Content for the Cheat sheet page. Every instruction listed here is supported by the
// built-in assembler (docs/assembler.md), and every example is assembled and run by
// src/data/cheatsheet.test.js, so the page cannot drift from what the trainer accepts.

export const REGISTERS = [
  ['A', 'Accumulator. All arithmetic and logic works on A.'],
  ['X, Y', 'Index registers. They count loops and step through tables, and can be loaded, stored and compared.'],
  ['SP', 'Stack pointer: the low byte of an address in page 1 ($0100-$01FF). The stack grows downwards.'],
  ['PC', 'Program counter: the address of the next instruction.'],
  ['P', 'The flags (below), packed into one byte.'],
  ['$00-$FF', 'Zero page. Shorter, faster instructions, and the only place for (zp),Y pointers. $FB-$FE are free on a C64.'],
  ['$C000', 'Where this trainer loads your program. Use $C800 and above for data.'],
]

export const FLAGS = [
  ['Z', 'Zero. Set when the last result was 0 (or a CMP found the values equal).'],
  ['C', 'Carry. Set on unsigned overflow. After CMP: set if A >= the value. For subtraction it means "no borrow".'],
  ['N', 'Negative. A copy of bit 7 of the last result.'],
  ['V', 'Overflow. Signed overflow from ADC and SBC.'],
  ['D', 'Decimal mode. Set by SED: ADC and SBC then work in BCD.'],
  ['I', 'Interrupt disable. Not used in this course.'],
]

export const CONDITIONS = [
  ['BEQ / BNE', 'Branch if Z set (equal) / Z clear (not equal).'],
  ['BCS / BCC', 'Branch if C set (A >= value, unsigned) / C clear (A < value).'],
  ['BMI / BPL', 'Branch if N set (negative) / N clear (positive or zero).'],
  ['BVS / BVC', 'Branch if V set / V clear (signed overflow).'],
]

// Each group: title, rows of [instruction, meaning].
export const MNEMONICS = [
  {
    title: 'Load and store',
    rows: [
      ['LDA #n / LDX #n / LDY #n', 'Load a constant into a register.'],
      ['LDA addr / LDX addr / LDY addr', 'Load the byte at an address. Zero page addresses use the short form.'],
      ['LDA addr,X / LDA addr,Y', 'Load the byte at the address plus X or Y (LDX uses ,Y and LDY uses ,X).'],
      ['LDA (zp),Y', 'Load through a zero page pointer, plus Y.'],
      ['LDA (zp,X)', 'Load through the pointer found at zero page address plus X.'],
      ['STA addr / STX addr / STY addr', 'Store a register at an address.'],
      ['STA addr,X / STA addr,Y / STA (zp),Y', 'Store at an indexed address, or through a pointer.'],
    ],
  },
  {
    title: 'Copy between registers',
    rows: [
      ['TAX / TAY', 'Copy A into X or Y.'],
      ['TXA / TYA', 'Copy X or Y into A.'],
      ['TSX / TXS', 'Copy the stack pointer into X, or X into the stack pointer.'],
    ],
  },
  {
    title: 'Arithmetic',
    rows: [
      ['CLC / SEC', 'Clear or set the carry flag. CLC before ADC, SEC before SBC.'],
      ['ADC #n / ADC addr', 'A = A + value + carry.'],
      ['SBC #n / SBC addr', 'A = A - value - (1 - carry).'],
      ['INX / INY / DEX / DEY', 'Add or subtract 1 from X or Y.'],
      ['INC addr / DEC addr', 'Add or subtract 1 at a memory address.'],
      ['SED / CLD', 'Switch decimal (BCD) mode on or off.'],
    ],
  },
  {
    title: 'Logic and shifts',
    rows: [
      ['AND #n / ORA #n / EOR #n', 'Bitwise AND, OR and exclusive OR with A. They take an address too.'],
      ['ASL A / LSR A', 'Shift A left (x2) or right (/2). The bit shifted out lands in the carry.'],
      ['ROL A / ROR A', 'Rotate A left or right through the carry.'],
      ['ASL addr / LSR addr / ROL addr / ROR addr', 'The same, on a byte in memory.'],
      ['BIT addr', 'Z = (A AND byte) is 0. N and V copy bits 7 and 6 of the byte. A is unchanged.'],
    ],
  },
  {
    title: 'Compare',
    rows: [
      ['CMP #n / CMP addr', 'Compare A with a value: sets Z (equal), C (A >= value) and N.'],
      ['CPX #n / CPX addr', 'The same for X.'],
      ['CPY #n / CPY addr', 'The same for Y.'],
    ],
  },
  {
    title: 'Jumps and branches',
    rows: [
      ['JMP addr', 'Jump to an address.'],
      ['JMP (addr)', 'Jump to the address stored at addr. (The chip has a famous bug at a page boundary.)'],
      ['BEQ / BNE / BCS / BCC / BMI / BPL / BVS / BVC label', 'Branch if a flag is in the right state. Reaches -128 to +127 bytes.'],
      ['JSR addr', 'Call a subroutine.'],
      ['RTS', 'Return from a subroutine. At the top level, it ends the program.'],
      ['BRK', 'Stops the program here.'],
      ['NOP', 'Do nothing.'],
    ],
  },
  {
    title: 'Stack and flags',
    rows: [
      ['PHA / PLA', 'Push A on the stack / pull it back.'],
      ['PHP / PLP', 'Push the flags / pull them back.'],
      ['CLV', 'Clear the overflow flag.'],
      ['CLI / SEI', 'Clear or set the interrupt disable flag.'],
      ['RTI', 'Return from an interrupt.'],
    ],
  },
  {
    title: 'Assembler directives',
    rows: [
      ['.org $C000', 'Set the address of the code that follows.'],
      ['name = value', 'Give a number a name.'],
      ['.byte 1,2,"AB",0', 'Store bytes and text.'],
      ['.word $1234', 'Store 16-bit numbers, low byte first.'],
      ['.res n  or  .res n,value', 'Reserve n bytes, filled with zero or with the value.'],
      ['<label / >label', 'The low byte / high byte of an address.'],
      ['JSR $FFD2', 'Print the character in A. 13 is a newline. A, X and Y are kept.'],
      ['JSR $BDCD', 'Print the number in A (high byte) and X (low byte). Changes every register.'],
      ['JSR $AB1E', 'Print the text at the address in A (low byte) and Y (high byte), up to a 0. Changes every register.'],
    ],
  },
]

// Patterns: each is a complete program (code) that the tests run. Keys are checked in cheatsheet.test.js.
export const PARADIGMS = [
  {
    id: 'counted-loop',
    title: 'Counted loop (down)',
    blurb: 'Count X down and branch back until it reaches zero. The body runs X times.',
    code: `        .org $C000
        LDX #5
loop:   TXA
        CLC
        ADC #'0'        ; the count as a digit
        JSR $FFD2
        DEX
        BNE loop
        RTS`,
  },
  {
    id: 'count-up',
    title: 'Counted loop (up)',
    blurb: 'Count up and stop when CPX says the end value is reached.',
    code: `        .org $C000
        LDX #1
loop:   TXA
        CLC
        ADC #'0'
        JSR $FFD2
        INX
        CPX #6          ; stop at 6
        BNE loop
        RTS`,
  },
  {
    id: 'nested',
    title: 'Nested loops',
    blurb: 'Y counts rows, X counts columns. Reload X on every row.',
    code: `        .org $C000
        LDY #3
row:    LDX #4
col:    LDA #'*'
        JSR $FFD2
        DEX
        BNE col
        LDA #13
        JSR $FFD2
        DEY
        BNE row
        RTS`,
  },
  {
    id: 'if-else',
    title: 'If / else',
    blurb: 'Branch to one of two blocks, then jump over the other.',
    code: `        .org $C000
        LDA #7
        CMP #10
        BCS big         ; A >= 10
        LDA #'S'        ; small
        JMP show
big:    LDA #'B'
show:   JSR $FFD2
        RTS`,
  },
  {
    id: 'equal',
    title: 'Test for equality',
    blurb: 'CMP then BEQ or BNE.',
    code: `        .org $C000
        LDA #5
        CMP #5
        BNE other
        LDA #'='
        JSR $FFD2
other:  RTS`,
  },
  {
    id: 'max',
    title: 'Larger of two',
    blurb: 'Park one value in memory, compare, and keep the bigger one in A.',
    code: `        .org $C000
        LDA #4
        LDX #9
        STX $FB
        CMP $FB
        BCS done        ; A >= X
        LDA $FB
done:   CLC
        ADC #'0'
        JSR $FFD2
        RTS`,
  },
  {
    id: 'bit-test',
    title: 'Test a bit',
    blurb: 'AND with a mask, then test Z. Z is set if the bit is clear.',
    code: `        .org $C000
        LDA #%00001000
        AND #%00001000  ; bit 3
        BEQ clear
        LDA #'1'
        JSR $FFD2
clear:  RTS`,
  },
  {
    id: 'array',
    title: 'Sum an array',
    blurb: 'Count X down and read table-1,X; ADC adds each element.',
    code: `        .org $C000
        LDX #4
        LDA #0
        CLC
loop:   ADC table-1,X
        DEX
        BNE loop
        TAX
        LDA #0
        JSR $BDCD       ; print A:X as a number
        RTS
table:  .byte 1,2,3,4`,
  },
  {
    id: 'string',
    title: 'Print a string',
    blurb: 'Index through zero-terminated text until the load finds the zero.',
    code: `        .org $C000
        LDX #0
next:   LDA msg,X
        BEQ done
        JSR $FFD2
        INX
        JMP next
done:   RTS
msg:    .byte "HELLO",0`,
  },
  {
    id: 'subroutine',
    title: 'Subroutine',
    blurb: 'JSR calls it, RTS returns. Put it after the main RTS.',
    code: `        .org $C000
        LDA #3
        JSR double
        TAX
        LDA #0
        JSR $BDCD       ; prints 6
        RTS
double: ASL A
        RTS`,
  },
  {
    id: 'stack',
    title: 'Save and restore registers',
    blurb: 'Push A, X and Y before a routine that destroys them, and pull them back in reverse.',
    code: `        .org $C000
        LDA #1
        LDX #2
        LDY #3
        PHA
        TXA
        PHA
        TYA
        PHA
        LDA #0
        LDX #0
        LDY #0          ; ...the registers are now free to use...
        PLA
        TAY
        PLA
        TAX
        PLA             ; A=1, X=2, Y=3 again
        RTS`,
  },
  {
    id: 'copy',
    title: 'Copy a block',
    blurb: 'Read src,Y and write dst,Y with Y counting up.',
    code: `        .org $C000
        LDY #0
loop:   LDA src,Y
        STA dst,Y
        INY
        CPY #3
        BNE loop
        LDY #0
show:   LDA dst,Y
        JSR $FFD2
        INY
        CPY #3
        BNE show
        RTS
src:    .byte "ABC"
dst:    .res 3`,
  },
  {
    id: 'sixteen-bit',
    title: '16-bit addition',
    blurb: 'Add the low bytes, then the high bytes. The carry flows between them.',
    code: `        .org $C000
        CLC
        LDA first
        ADC second
        STA total
        LDA first+1
        ADC second+1
        STA total+1
        LDX total
        LDA total+1
        JSR $BDCD       ; prints 800
        RTS
first:  .word 500
second: .word 300
total:  .res 2`,
  },
  {
    id: 'pointer',
    title: 'Pointer in zero page',
    blurb: 'Store a label\'s address in two zero page bytes, then read through them with (zp),Y.',
    code: `        .org $C000
        LDA #<msg
        STA $FB
        LDA #>msg
        STA $FC
        LDY #0
next:   LDA ($FB),Y
        BEQ done
        JSR $FFD2
        INY
        JMP next
done:   RTS
msg:    .byte "HI",0`,
  },
  {
    id: 'bcd',
    title: 'Decimal (BCD) addition',
    blurb: 'SED makes ADC and SBC work in decimal. Always CLD afterwards.',
    code: `        .org $C000
        SED
        CLC
        LDA #$19
        ADC #$28
        CLD
        RTS             ; A = $47`,
  },
]
