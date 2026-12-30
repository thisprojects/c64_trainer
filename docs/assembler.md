# Assembler and emulator reference

The trainer assembles your code in the browser (`src/mos6502/assembler.js`) and runs it on a built-in 6502 core (`src/mos6502/cpu.js`). The output is real 6502 machine code. The CPU matches the SingleStepTests 6502 data (registers, memory and cycle counts, decimal mode included) and passes Klaus Dormann's functional test (`npm run check:cpu`, `npm run check:roms`). The assembler's output is byte-identical to `ca65` for every solution, lesson example, cheat sheet pattern, opcode and addressing mode (`npm run check:assembler`, which needs `cc65`).

## Source format

```
        .org $C000          ; where the code goes (default $C000); comments start with a semicolon
start:  LDA #5              ; a label ends with ':' (the colon is optional in column 0)
        CLC
        ADC #3
        BNE start
        RTS
msg:    .byte "HI",0
```

- The syntax follows `ca65`: mnemonics, operands, `.byte`, `.word` and `.res` are written as they are there. Mnemonics, registers, labels and directives are not case-sensitive.
- Code written as in the lessons assembles in `ca65` as it stands. The trainer also accepts some things `ca65` does not: `* = $C000` in place of `.org $C000` (`ca65` needs `.feature pc_assignment` for it), a label without a colon (`.feature labels_without_colons`), `.db`, `.dw`, `.fill`, `.ds`, `"A"` as a character, and backslash escapes (`ca65` by default rejects them in a character and keeps them as written in a string).
- One instruction per line. Indented lines need a colon on any label. An un-indented word that is not an instruction is read as a label; the name of an undocumented instruction on its own (`LAX`, `SLO`...) is an error so it is never silently ignored.
- Labels cannot be named `A`, `X` or `Y`. A label can only be defined once, and constants (`name = value`) share the same namespace.

## Numbers, characters and expressions

| Form | Examples |
| --- | --- |
| Decimal | `42` |
| Hexadecimal | `$2A` |
| Binary | `%101010` |
| Character | `'A'`, `"A"` (one character; escapes `\n \r \t \0 \\ \' \"`) |
| Current address | `*` |

Operators, lowest to highest precedence: `+ - |`, then `* / & ^ << >>`, then the unary operators `- + ~ < >` and parentheses. This is `ca65`'s order, not C's: `1+2<<3` is 17 (not 24) and `6&3+1` is 3 (not 4). Use parentheses when you mix them. Division truncates. Shift counts must be 0-31 and dividing by zero is an error. `<expr` is the low byte of a value and `>expr` the high byte, binding tightly like the other unary operators (`<table+1` is `(<table)+1`). There is no modulo operator (`%` introduces a binary number).

## Addressing modes

| Mode | Syntax | Example |
| --- | --- | --- |
| Implied | | `INX`, `RTS` |
| Accumulator | `A` (or nothing) | `ASL A` |
| Immediate | `#value` | `LDA #5` |
| Zero page | `address` | `LDA $10` |
| Zero page,X / ,Y | `address,X` | `LDA $10,X`, `LDX $10,Y` |
| Absolute | `address` | `LDA $1234` |
| Absolute,X / ,Y | `address,X` | `LDA table,X` |
| Indirect | `(address)` | `JMP ($1234)` (only JMP) |
| (zp,X) | `(zp,X)` | `LDA ($FB,X)` |
| (zp),Y | `(zp),Y` | `LDA ($FB),Y` |
| Relative | `label` | `BNE loop` (branches reach -128 to +127 bytes) |

An address in `$00-$FF` that is known on the first pass gets the short zero page form. An address that is not known yet (a label or constant defined later) gets the absolute form, as other assemblers do, even if it turns out to be in zero page. An instruction that only has an absolute form for an indexed mode (`LDA $10,Y`) uses it. Plain `(address)` indirection exists only for `JMP`: `LDA ($10)` is an error that points you to `(zp),Y` and `(zp,X)`.

## Directives

| Directive | Meaning |
| --- | --- |
| `.org n` or `* = n` | Set the address of the following bytes (0-65535). The default is `$C000`. |
| `name = expr` | Define a constant. Resolved immediately when possible. |
| `.byte a,b,...` / `.db` | Bytes (-128..255) and `"strings"` (ASCII). |
| `.word a,b,...` / `.dw` | 16-bit words (-32768..65535), stored low byte first. |
| `.res n[,fill]` / `.fill` / `.ds` | `n` bytes (0-65536) of `fill` (default 0). |

Rules worth knowing:
- The program starts at its **first instruction**, not at data that comes before it.
- Blocks that overlap in memory (for example two `.org` ranges) are an error, as is running past address 65535.
- `.org` and `.res` need their value straight away, so they can use a constant only if it was defined earlier and does not depend on a later definition (the error message says so).

## Supported instructions

All 56 documented mnemonics (151 opcodes): `ADC AND ASL BCC BCS BEQ BIT BMI BNE BPL BRK BVC BVS CLC CLD CLI CLV CMP CPX CPY DEC DEX DEY EOR INC INX INY JMP JSR LDA LDX LDY LSR NOP ORA PHA PHP PLA PLP ROL ROR RTI RTS SBC SEC SED SEI STA STX STY TAX TAY TSX TXA TXS TYA`.

The undocumented opcodes (`LAX`, `SLO`, `DCP` and so on) are not supported: assembling one is an error, and executing one stops the program.

## Running a program

The machine is a 6502 with 64 KB of RAM, loaded at `$C000` by default. A program runs from its first instruction until it ends:

- `RTS` with nothing on the stack ends the program, the way a machine-code program returns to BASIC. An `RTS` that returns from your own `JSR` works as normal.
- `BRK` also ends it.
- A run stops after 200,000 instructions, so a runaway loop is reported rather than freezing the page.

Tests start with the stack pointer at `$FF`, the registers at 0 and the flags clear except the interrupt-disable flag; a test can set A, X, Y, SP and the flags C, Z, I, D, V and N, and expect them afterwards.

## Output: two Commodore 64 ROM routines

The trainer has no ROM. Two real C64 entry points are trapped and emulated:

| Call | Does |
| --- | --- |
| `JSR $FFD2` (CHROUT) | Prints the character whose code is in A (see below). A, X and Y are unchanged. Like the real screen routine, it returns with the carry and interrupt-disable flags clear and N and Z describing A. |
| `JSR $BDCD` (LINPRT) | Prints the unsigned 16-bit number in A (high byte) and X (low byte) as decimal digits, with no leading space. The registers are undefined afterwards (the real routine leaves the last digit in A and the digit count in Y; the trainer zeroes them so nothing relies on that). |
| `JSR $AB1E` (STROUT) | Prints the text whose address is in A (low byte) and Y (high byte), up to a 0 byte or a `"`. 255 characters at most: with no end in the first 256 bytes the trainer stops with an error, where the real routine never returns. The registers are undefined afterwards. |

### The character set

The codes are PETSCII, as on the real screen, which starts in the uppercase/graphics character set:

| Codes | Shown as |
| --- | --- |
| 32-64 | The same as ASCII: space, punctuation, digits, `@`. |
| 65-90 | The capital letters. |
| 91, 93 | `[` and `]`. 92, 94 and 95 are `£`, `↑` and `←`, where ASCII has `\`, `^` and `_`. |
| 97-122 and 193-218 | Graphics symbols, shown as `?`. |
| 13 | A newline. 147 clears the screen. |
| 14 and 142 | Switch to the lowercase/uppercase set and back. In the lowercase set, 65-90 are lower-case letters and 193-218 (and 97-122) are capitals. |
| 0-31 and 128-159 | Colour, cursor and reverse codes: they print nothing here. |
| Anything else | A graphics symbol, shown as `?`. |

The assembler writes `.byte "text"` as ASCII, as `ca65` does, so lower-case text in a string shows as `?` unless the program first prints 14 and converts the letters itself.

`JMP $FFD2`, `JMP $BDCD` and `JMP $AB1E` work as tail calls: the routine runs and then returns to whoever called the code that jumped to it (or ends the program if nothing is on the stack). A `JSR` or `JMP` to any other address in the C64's BASIC or KERNAL ROM areas (`$A000`-`$BFFF`, `$E000`-`$FFFF`) stops the program with an error naming the address, rather than silently running empty RAM.

## What is not modelled

The KERNAL and BASIC ROMs, the screen and its memory, the VIC-II, SID and CIA chips, the 6510's I/O port at `$00`/`$01`, interrupts and the memory banking of a real C64. Read-modify-write instructions (`INC`, `ASL` and so on) do not do the real chip's extra write of the unmodified value. Zero page is entirely free, but on a real C64 the system uses most of it; only `$FB`-`$FE` are free for your own programs.
