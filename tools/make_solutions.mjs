// Regenerate src/data/solutions.js from the challenges' spoiler hints, with the comments stripped.
//
//   npm run make:solutions
//
// solutions.js has to be a different text from the shipped spoiler code (an e2e test checks that it never reaches
// the bundle), but it should not be kept in step by hand. Run this after changing a challenge's spoiler code, then
// `npm test`: the tests run both texts against the challenge's checks.
import { writeFileSync } from 'node:fs'
import challenges from '../src/data/challenges.js'

const strip = (code) => code.split('\n').map((l) => l.replace(/\s*;.*$/, '').replace(/\s+$/, '')).join('\n').replace(/\n+$/, '\n')
const lines = challenges.map((c) => `  ${JSON.stringify(c.id)}: ${JSON.stringify(strip(c.hints.at(-1).code))},`)

writeFileSync(new URL('../src/data/solutions.js', import.meta.url), `// Reference solutions, one per challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// The challenge entries are generated: \`npm run make:solutions\` strips the comments from each challenge's spoiler
// hint. A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until opened), so lessons
// are added here from lessons.js rather than written out twice.

import lessons from './lessons.js'

export const challengeSolutions = {
${lines.join('\n')}
}

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
`)
console.log(`wrote ${challenges.length} solutions`)
