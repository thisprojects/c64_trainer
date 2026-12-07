# Writing lessons

The trainer has two groups of tasks. **Lessons** (the Learn tab) form a course: each explains one idea in the left pane, then sets a small coding task in the editor. **Challenges** (see [`challenges.md`](challenges.md)) are harder and combine ideas from the course. Lessons live in `src/data/lessons/`, one file per module, gathered in order by `src/data/lessons.js`. The schema is documented, and enforced, in `src/data/lessonSchema.js`.

## The course

The modules run in this order, and a lesson may use anything taught before it:

1. Values and registers: `LDA`/`LDX`/`LDY`, number forms, the transfer instructions.
2. Arithmetic and bits: `INX`/`DEX`, `CLC`/`ADC`, `SEC`/`SBC` and the carry, `AND`/`ORA`/`EOR`, shifts.
3. Input and output: `JSR $FFD2` for characters and newlines, `JSR $BDCD` for numbers, building a line of output.
4. Memory and data types: `STA`, addresses and named constants, zero page, `.byte`/`.word` and labels, indexing (`,X`), `INC`/`DEC` on memory.
5. Control flow: `CMP` with `BEQ`/`BNE`, `BCS`/`BCC` for bigger and smaller, `BMI`/`BPL` for the sign, `BVS`/`BVC`/`CLV` for signed overflow, signed comparison.
6. Loops: counting down with `DEX`/`BNE`, counting up with `CPX`, nested loops, which instructions set flags (and 16-bit counters), shift-and-add multiplication.
7. Arrays and strings: zero-terminated strings, looping over an array, pointers with `(zp),Y`.
8. Subroutines: `JSR`/`RTS`, the stack (`PHA`/`PLA`), saving and restoring registers, data written after a `JSR`, and a note on `TSX`/`TXS`, `SEI`/`CLI` and `RTI`.
9. Data structures: 16-bit arithmetic, decimal mode (`SED`/`CLD`), records with a fixed stride, a queue as a linked list.
10. Errors and debugging: guarding loops, the forgotten carry, branches that reach too far.

Not taught yet: interrupts (only named), `BIT`, `JMP (addr)`, `ROL`/`ROR` in depth, and any hardware (screen memory, sprites, sound).

## A lesson's shape

- `content` is a list of blocks shown in order: `text` (with `` `inline code` ``), `code` (a worked example), `compare` (a high-level language beside the 6502 version: "in Python you would write this, in 6502 you write that"; the `asm` field holds the 6502 code), `tip` and `table`.
- `task` and `starterCode` set the exercise. The task should use the idea just taught but be *slightly different* from the worked example, so it cannot be answered by copying. Say what to do; the lesson text and hints are where the how belongs.
- `tests` are checked exactly as for challenges. Use several cases including edge cases, and set up the registers or memory the task describes.
- **Data-type lessons make the learner create the data.** When a lesson teaches a variable, array, word, record and so on, the task says what to define ("create an array called `scores` holding 10, 20, 30, 40") and the tests look at it by label. A memory key in `setup` or `expect` can be an address (`0xC800`) or the name of a label the learner's program defines (`scores`). In `setup` a label key overwrites the learner's data before the run, so one task can be tested with several data sets; in `expect` it checks the bytes at that label. A missing label fails the test with "no such label". Pick label names that are not register names.
- `hints` go from a pointer, to a more concrete pointer, to a final hint that is a **spoiler** (`spoiler: true`, with `body` and the full commented `code`). Every lesson has one so nobody is stuck.

## What the tests enforce

- Every `code` block is a complete program that runs to its final `RTS` (and prints what its `prints` says), unless it has `fragment: true`, in which case it must at least assemble. `compare` blocks must assemble.
- The lesson's reference solution is its spoiler code, so the spoiler is proven to pass the tests, and the starter code is proven to fail them.
- Every instruction form the solution needs has been shown in the lesson's own text or examples or an earlier lesson's. A form is the instruction plus the operands that change what it is: `LDA table,X` is a different form from `LDA table`, and `LDA (zp),Y` is a third. If it fails, teach the instruction first (a sentence or a worked example is enough).
- Ids are unique across lessons and challenges; modules stay together in order.

`npm run e2e` types every solution into the real editor.

## Adding one

1. Add the lesson object to the right module file in `src/data/lessons/` (or start a new module file and add it to `src/data/lessons.js`). Use the helpers in `lessons/helpers.js` for starter code and hints.
2. Run `npm test`, `npm run lint` and `npm run e2e`.
3. If a challenge should now build on it, add its id to that challenge's `uses`.

The spoiler code ships in the app (it is hidden until the learner opens it); `solutions.js` is still tests-only and takes its lesson entries from the spoilers.
