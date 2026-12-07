// Small helpers so the lesson files stay readable.

export const START = '        .org $C000\n\n        ; your code here\n\n        RTS\n'

// Starter code with a comment saying what the registers hold.
export const startWith = (...comments) => `        .org $C000\n\n${comments.map((c) => `        ; ${c}\n`).join('')}\n        RTS\n`

// Hints "Hint 1", "Hint 2", ... followed by the closing spoiler with the full solution.
export function hints(pointers, spoilerBody, code) {
  return [
    ...pointers.map((body, i) => ({ title: `Hint ${i + 1}`, body })),
    { title: 'Spoiler: full solution', spoiler: true, body: spoilerBody, code: `${code}\n` },
  ]
}
