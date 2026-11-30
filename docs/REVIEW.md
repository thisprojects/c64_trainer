# Verification and review notes

How the project's correctness is checked, and how to re-run each check. Numbers are deliberately not recorded here; the commands print current ones.

| What | How to re-run | Notes |
| --- | --- | --- |
| Unit and component tests | `npm test` | Includes every lesson's and challenge's reference solution, every worked example (with its stated output), every cheat sheet pattern, and the check that no lesson asks for an instruction it has not yet taught. |
| Lint | `npm run lint` | |
| Browser tests | `npm run e2e` | Headless Playwright Chromium. Types every reference solution into the real editor; also checks layout (including phone sizes), keyboard use, accessibility names, contrast, console health, hints, saving, errors and that no solution ships in the bundle. |
| CPU against real-chip data | `npm run check:cpu` | The SingleStepTests 6502 data: 10,000 random cases per documented opcode, comparing registers, RAM and the cycle count, in binary and decimal mode. Needs network access the first time. |
| Assembler against `ca65` | `npm run check:assembler` | Needs `cc65` (`brew install cc65`, or set `CC65_BIN`). Assembles every reference solution, lesson example, cheat sheet pattern, all 151 opcodes in every addressing mode and `tools/samples/*.asm` with both assemblers and compares the bytes. Differences by design: `"A"` as a character is accepted by us but not by `ca65`, and escapes in strings, so they are only in unit tests. |
| CPU against the functional test | `npm run check:roms` | Klaus Dormann's 6502 functional test: every documented opcode and flag behaviour in a 64 KB image that jumps to a known address when everything passed. |

The two trapped ROM routines were checked against the real C64 ROM: the source from `mist64/c64rom` was built with `ca65`/`ld65`, and BASIC's real `LINPRT` was run on this CPU (about 2,000 instructions of its floating-point code for a number). It prints A:X as an unsigned decimal with no leading space, and its caller treats a set carry after `CHROUT` as an error, which is why `CHROUT` returns with the carry clear. The ROM source also shows the screen routine keeps A, X and Y and ends with `PLA`, `CLC`, `CLI`. That check is not part of CI.

CI (`.github/workflows/ci.yml`) runs the tests, lint, build, e2e, and the CPU, functional-test and assembler checks.

## Known limits

- Programs run on the main thread. Runaway loops stop at the step limit within milliseconds and sizes are capped.
- The machine is a flat 64 KB of RAM plus two trapped ROM routines. The KERNAL, BASIC, the screen, VIC-II, SID, CIA, the 6510's I/O port at `$00`/`$01` and interrupts are not modelled. Read-modify-write instructions do not perform the real chip's extra "dummy" write, which only matters for hardware registers.
- Only documented opcodes exist. Undocumented ones stop the program.
- Characters are PETSCII as on a C64's start-up screen, but graphics symbols all show as `?`, and the screen itself (cursor position, colours, the 40-column width) is not modelled.
- Completion ticks are per browser (local storage); there are no accounts or sync.
