# Writing lessons

The trainer has two groups of tasks. **Lessons** (the Learn tab) form a course: each explains one idea in the left pane, then sets a small coding task in the editor. **Challenges** (see [`challenges.md`](challenges.md)) are harder and combine ideas from the course. Lessons live in `src/data/lessons/`, one file per module, gathered in order by `src/data/lessons.js`. The schema is documented, and enforced, in `src/data/lessonSchema.js`.

## The course

The topics and their order follow the Z80 trainer, which is the source of truth. The code is idiomatic 6502, not a translation. The modules run in this order, and a lesson may use anything taught before it:

1. Values and variables: loading and copying registers, number forms, variables, zero page, constants, constant expressions, 16-bit numbers and words.
2. Changing values: adding, subtracting, adding and taking away one, doubling and halving, masks, setting and flipping bits.
3. Seeing results: printing a character (`JSR $FFD2`), a number (`JSR $BDCD`) and text (`JSR $AB1E`).
4. Conditional logic: jumps, `CMP` and branches, if/else, combined conditions, single bits.
5. Loops: counting up, counting down with `DEX`/`BNE`, while loops, building a total, nesting.
6. Subroutines: `JSR`/`RTS`, parameters, the stack, preserving registers.
7. Data structures: pointers with `($FB),Y`, indexed arrays, end markers, strings, searching, maximum and minimum, lists, block copies, records, lookup and jump tables, linked lists (reading, adding and removing).

Every lesson has the same order: what it is for, numbered steps, one worked example, then any tips. The style rules are in `CLAUDE.md` and `src/data/style.test.js`.

## A lesson's shape

- `content` is a list of blocks shown in order: `text` (with `` `inline code` ``), `code` (a worked example), `compare` (a high-level language beside the 6502 version: "in Python you would write this, in 6502 you write that"; the `asm` field holds the 6502 code), `tip` and `table`.
- `task` and `starterCode` set the exercise. The task should be as simple as the worked example: the same technique with one small change, so that it cannot be answered by copying. Say what to do; the lesson text and hints are where the how belongs.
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
