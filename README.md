# 6502 Trainer

An interactive trainer for 6502 assembly, in two parts. **Learn** is a course: each lesson explains one idea (registers, arithmetic, memory and zero page, control flow, loops, strings, pointers, subroutines and the stack, 16-bit and decimal arithmetic, debugging) and sets a small coding task, and **Next** moves to the following lesson. **Challenges** are harder tasks that combine what the lessons taught. In both, write assembly in the editor and press **Run**: your code is assembled and executed in the browser by a built-in assembler and 6502 emulator, then checked against hidden test cases. Every task has hints that stay hidden until you open them, ending in a clearly labelled spoiler with the full solution. Press Ctrl/Cmd+Enter to run. Progress (your code, the tab you were on and a tick for each finished lesson and challenge) is kept in your browser's local storage. A **Cheat sheet** page lists every supported instruction and common patterns. **Sandbox** is a free-form mode: the cheat sheet sits on the left, and you write and run any program in the editor on the right, with its screen output (`JSR $FFD2`, `JSR $BDCD`) shown in an output box beneath it.

The course is about the CPU. It uses the Commodore 64's two best-known ROM routines for output, and models nothing else of that machine (no screen memory, VIC-II, SID or interrupts yet).

Built with React, Vite, Tailwind and CodeMirror 6. No server, no ROM and no external 6502 libraries.

## Getting started

Requires Node 22.12 or newer (see `.nvmrc`).

```
npm install
npm run dev        # http://localhost:5173
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm test` | Unit and component tests (Vitest) with coverage. |
| `npm run lint` | ESLint. |
| `npm run e2e` | Browser tests (Playwright). Builds the app and serves it on port 4176. Runs Playwright's own headless Chromium (not your installed Chrome). First time on a machine: `npx playwright install chromium`. |
| `npm run build` | Production build into `dist/`. |
| `npm run check:cpu` | Compare the CPU with the SingleStepTests 6502 data: registers, memory and cycle counts for every documented opcode. Downloads about 500 MB into `tools/6502-tests/` the first time; `-- --cases 500` runs a quicker subset afterwards. |
| `npm run check:assembler` | Compare our assembler's bytes with `ca65` for every solution, example and opcode (needs `cc65` installed). |
| `npm run check:roms` | Run Klaus Dormann's 6502 functional test on the CPU. Downloads the 64 KB image into `tools/test-roms/` the first time. |

## Documentation

- [`docs/assembler.md`](docs/assembler.md): the assembler syntax, supported instructions, the two ROM routines and limits.
- [`docs/lessons.md`](docs/lessons.md): how to write a lesson, and how the course is organised.
- [`docs/challenges.md`](docs/challenges.md): how to write a challenge.
- [`docs/REVIEW.md`](docs/REVIEW.md): how correctness is verified and how to re-run each check.
- [`CLAUDE.md`](CLAUDE.md): notes for AI coding assistants working in this repo.

## Project layout

```
src/mos6502/     assembler.js, cpu.js, machine.js, runner.js, mos6502Language.js (editor highlighting)
src/data/        lessons.js + lessons/, challenges.js, the two schemas, cheatsheet.js, solutions.js (tests only, never shipped)
src/components/  UI components      src/hooks/useActivity.js  selection, code, ticks and tab, saved in the browser
e2e/             Playwright tests   tools/  reference checks   docs/  documentation
.github/         CI workflow
```
