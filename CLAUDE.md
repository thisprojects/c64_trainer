# 6502 Trainer

Interactive 6502 assembly trainer: React + Vite + Tailwind, CodeMirror 6 editor, 30% instruction pane and 70% editor. Three tabs in the top bar: **Learn** (lessons: a topic is explained in the left pane, then a coding task is set) and **Challenges** (harder tasks that combine what the lessons taught), each with a dropdown, and **Sandbox** (free-form: cheat sheet on the left, editor on the right, program output in a box beneath it; `SandboxPane.jsx`, `useSandbox` in `useActivity.js`). Code is assembled and run in the browser by a built-in assembler and emulator (no C64 ROM, no external 6502 libraries). `README.md` has the commands and layout; `docs/` has the details. It was started as a copy of the sibling Z80 trainer (`../z80_trainer`), so the UI and workflow match.

## Commands
`npm run dev`, `npm test`, `npm run lint`, `npm run e2e`, `npm run build`, `npm run check:cpu`, `npm run check:roms`, `npm run check:assembler` (see the README). Run `npm test`, `npm run lint` and `npm run e2e` before finishing a change. `check:cpu` downloads the SingleStepTests 6502 data into `tools/6502-tests/` and `check:roms` downloads Klaus Dormann's functional test into `tools/test-roms/` (both gitignored). CI is `.github/workflows/ci.yml` (lint/test/build, CPU and ROM checks, assembler reference, e2e).

## Writing lessons
Readability comes first: a beginner reading a lesson once, top to bottom, must understand it. These rules are for writing and editing lessons; `docs/lessons.md` covers the structure, schema and tests. `src/data/style.test.js` enforces the lengths, punctuation, intros, step lists, hint formatting and code line width. The rest needs a careful read.

**Teaching**
- The Z80 trainer (`../z80_trainer`) sets the topics, order and task style. The code must be idiomatic 6502: never carry over a Z80 habit that 6502 programmers do not use.
- One idea per lesson. If the title needs "and" to join two unrelated things, split it.
- Every lesson breaks its method down step by step, as a numbered list with one step to a line. Name the instruction used in each step, and keep the wording plain.
- Order: what it is for, how it works, a worked example, then any traps (as tips).
- Explain every term, instruction, flag and ROM address before using it. If something is explained later, say so in words ("in the control flow lessons"), never by lesson number.
- Give the long form of every mnemonic and assembler directive at its first occurrence in the course, counting the intro: `LDA` ("load the accumulator"), `BNE` ("branch if not equal"). Every branch counts. An example's code counts as an occurrence. After adding or moving a lesson, check that the long form is still at the first occurrence.
- Say why as well as what. A rule the learner cannot see a reason for gets forgotten.
- Where values change step by step (bits, flags, the stack, a loop), show one worked case with real numbers, in a table if there are several steps.
- Do not repeat an earlier lesson. Refer back to it in a few words.
- Where the trainer behaves differently from a real Commodore 64, tell the learner.
- Limits never justify cutting a reason. If a lesson cannot fit them and still explain why, split it.

**Language**
- Plain British English, speaking to the learner as "you". No contractions.
- Short sentences (30 words at most) and short paragraphs (80 words at most). Aim for under 200 words of text and tips in a lesson, and at most two tips.
- Split a sentence in two rather than joining it with a semicolon.
- Never call anything easy, obvious or simple to do.
- Use one word for one thing throughout (Carry, Zero, Negative, "subroutine", "zero page").
- Three or more steps done in order are a numbered list, one step to a line (`\n` in the string).
- Every lesson has an `intro`: one or two sentences, at most 25 words.

**Formatting**
- Put instructions, labels, numbers in code form and addresses in `backticks` in intros, text, tips, captions, table cells and tasks. A register named on its own ("register A", "in X") needs none. Hints are shown as plain text, so use no backticks there.
- Use straight quotes and apostrophes. Every table column has a heading.

**Code (examples, starter code and spoilers)**
- Upper-case mnemonics and registers, lower-case `snake_case` labels, `$` for hex and `%` for binary (ca65 syntax).
- `.org $C000`, data after the final `RTS`, scratch addresses from `$C800`, free zero page `$FB` to `$FE`.
- Instructions start in column 9, labels in column 1. Comments say what a line achieves or what values result, not what the mnemonic means. Keep lines to 70 characters.
- Examples are complete programs, short enough to take in at once (aim for 20 lines or fewer). Use `fragment: true` only when a whole program would hide the point.

**Task, hints and tests**
- The task is as simple as the example: the same technique with one small change. The learner is a beginner, so add no extra steps and no new topics.
- Tasks must differ slightly from the examples: use different label and variable names, different values and different constants or amounts, not those of the worked example. The technique stays the same.
- The task must not be passed by copying the example. Change something the learner has to think about, and check that the example code fails the tests.
- **Explain the task properly.** The learner must be able to do it from the task points alone, without guessing or opening a hint. Each point says what to make or change, and gives every name and value it needs:
  - every constant: its name, its value and how to define it;
  - every label: its name, what it holds and in what order, and what each value means;
  - every field or variable changed: by name, not only by position ("the second field"), with the amount.
- Examples of task points that had to be rewritten:
  - Records. Before: "Make `player` holding 100, 5 and 20." / "Take 1 from the second field." / "Add 10 to the third field." This named no constants, did not say what the values meant and copied the example's `player`. After: "Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `=`." / "Make `hero` holding 3, 6 and 40: lives, keys and coins." / "Take 1 from the `KEYS` field and add 15 to the `COINS` field."
  - Fields through a pointer. Before: "Make `point` holding 3, 4 and 0." / "Set the third field to the sum of the first two." / "Then double the second field." After: "Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `=`." / "Make `point` holding 3, 4 and 0: x, y and total." / "Through a pointer, set the `TOTAL` field to x plus y. Then double the y field." The solution then uses the names, such as `LDY #XPOS`, not bare numbers.
- At most three task points. State every input, output, limit and label name the tests rely on.
- One to three hints, each more concrete than the last, then the spoiler.
- Tests include the edge cases the lesson warns about (zero, one item, the limit of a comparison).
- Tests must reject likely wrong answers. Try the obvious mistake (a missed empty-list check, a hard-coded result) and confirm it fails.
- **Do not give away a challenge.** No example or spoiler may solve a challenge, or do so with a small change. Teach the idea on a different problem, and check the challenges that list the lesson in `uses`, and any on the same topic.

**After a change**
- Run every number you quote. Tests check `prints`, not values in comments, tables or text.
- After moving, splitting or renaming a lesson, check what pointed at it: phrases such as "the last lesson", challenge `uses` lists and the course list in `docs/lessons.md`.

## Where things are
- `src/mos6502/`: `assembler.js` (two-pass; chooses zero page vs absolute in pass 1), `cpu.js` (the opcode table and core, shared with the assembler through `BY_MNEMONIC`), `machine.js` (64 KB RAM, the trapped C64 ROM routines, how a program ends), `runner.js` (runs a challenge's tests), `mos6502Language.js` (highlighting).
- `src/data/`: `lessons.js` (the course; one file per module in `lessons/`), `lessonSchema.js`, `challenges.js`, `challengeSchema.js` (document and validate the schemas), `solutions.js` (reference solutions for challenges, imported by tests only so they stay out of the bundle; an e2e test enforces this; the spoiler hints in `lessons/` and `challenges.js` do ship, hidden until opened, and a lesson's reference solution is its spoiler code), `cheatsheet.js`.
- `src/components/`, `src/hooks/useActivity.js` (selection, code, completion ticks and tab, saved in localStorage), `src/App.jsx`: the UI. `e2e/`: Playwright tests. `tools/`: reference checks. `docs/`: documentation.

## Rules for changes
- **Lessons:** teach one idea, then set a task that needs only what has been taught so far (a test checks the instructions, including indexed and indirect addressing forms). Guide: `docs/lessons.md`. Every worked example must run, and the last hint is a `spoiler: true` hint with the full solution.
- **Challenges:** every challenge lists the lessons it builds on in `uses`. The instruction pane says what to do, never how; method help goes in `hints`. Full guide: `docs/challenges.md`. Every challenge needs several test cases, a solution in `solutions.js` (generated by `npm run make:solutions` from the spoiler hint, comments stripped), and progressive hints ending in a `spoiler: true` hint with the commented full solution.
- **Assembler/CPU:** keep the CPU identical to the SingleStepTests 6502 data (`npm run check:cpu`) and the functional test (`npm run check:roms`). Update `docs/assembler.md` when behaviour or the supported instruction set changes. Keep the assembler's output byte-identical to `ca65` (`npm run check:assembler`, needs `cc65`), in ca65's syntax: lessons and examples must assemble in ca65 as written (programs start `.org $C000`).
- **Match the real machine (Commodore 64):** never invent mnemonics, addressing modes, ROM routines, addresses or other machine behaviour. Only use what works on a real 6502 / C64, and only teach code that is commonly and idiomatically used there. The output routines the trainer stands in for are real KERNAL/BASIC entry points: `JSR $FFD2` (CHROUT) and `JSR $BDCD` (print the 16-bit number in A:X), both checked against the real ROM source, which is how the carry-clear return and PETSCII output were found. `JSR $AB1E` (print the 0-terminated text at A:Y, low byte in A) was taken from a ROM disassembly. The original 6502 has no `INC A`, `PHX`, `BRA`, `STZ` or `(zp)` indirect without an index: those are 65C02. Free zero page on a C64 is `$FB`-`$FE`. If you are unsure that something exists or behaves that way on a real machine, say so and check rather than guess.
- **Docs:** don't hard-code test counts or dates in prose; point at the command that prints them.
- Don't import `solutions.js` from app code. Don't install packages outside the project without asking.
- **Git:** never run `git commit` or `git push` (or otherwise publish to the remote). Leave changes uncommitted in the working tree; the owner commits and pushes.
