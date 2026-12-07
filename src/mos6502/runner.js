import { assemble } from './assembler.js'
import { Machine } from './machine.js'
import { hex } from './format.js'


// A memory key in a test is either an address (49408, $C100) or the name of a label the
// learner's program defines, so a task can say "make an array called scores" and check it.
function resolveAddress(key, program) {
  if (/^\d+$/.test(String(key))) return Number(key)
  return program.symbols.get(String(key).toLowerCase())
}

// Assemble and run source once with an optional setup ({ registers, memory }).
export function runProgram(source, setup = {}, maxSteps) {
  const program = assemble(source)
  const machine = new Machine()
  machine.load(program)
  machine.setRegisters(setup.registers)
  for (const [where, bytes] of Object.entries(setup.memory || {})) {
    const addr = resolveAddress(where, program)
    if (addr === undefined) throw new Error(`The test needs a label called "${where}", but your program does not define one`)
    machine.poke(addr, bytes)
  }
  let result
  try {
    result = machine.run(maxSteps)
  } catch (err) {
    // the program died part-way (e.g. a call to a ROM routine that is not emulated): keep what it had already printed
    err.output = machine.output
    throw err
  }
  return { machine, program, ...result, output: machine.output }
}

const normalise = (s) => s.replace(/\s+$/, '')

const LIST_BYTES = 16 // longer memory checks report only the first wrong byte
const LIST_CHARS = 200 // longer output is reported as the part around the first difference

function outputFailure(expected, actual) {
  if (Math.max(expected.length, actual.length) <= LIST_CHARS) return { what: 'output', expected, actual }
  const want = normalise(expected)
  const got = normalise(actual)
  let at = 0
  while (at < want.length && want[at] === got[at]) at++
  const from = Math.max(0, at - 20)
  const part = (s) => `${from > 0 ? '…' : ''}${s.slice(from, from + 60)}${s.length > from + 60 ? '…' : ''} (${s.length} characters)`
  return { what: `output (first difference at character ${at + 1})`, expected: part(want), actual: part(got) }
}

function checkTest(challenge, source, test) {
  const failures = []
  let run
  try {
    run = runProgram(source, test.setup)
  } catch (err) {
    return { name: test.name, passed: false, error: err.message, failures: [] }
  }
  if (run.timedOut) {
    return {
      name: test.name, passed: false, output: run.output,
      error: 'Program did not finish (it never reached BRK or a final RTS, or it loops forever)', failures: [],
    }
  }
  const { expect = {} } = test
  if (expect.output !== undefined && normalise(run.output) !== normalise(expect.output)) {
    failures.push(outputFailure(expect.output, run.output))
  }
  const call = challenge.requires?.call
  if (call) {
    const target = run.program.symbols.get(call.label.toLowerCase())
    const made = target === undefined ? 0 : run.machine.callCounts.get(target) ?? 0
    if (made < call.min) {
      failures.push({
        what: `subroutine "${call.label}"`,
        expected: `defined, and called at least ${call.min} time${call.min === 1 ? '' : 's'}`,
        actual: target === undefined ? 'no such label' : `called ${made} time${made === 1 ? '' : 's'}`,
      })
    }
  }
  const regs = run.machine.getRegisters()
  for (const [name, want] of Object.entries(expect.registers || {})) {
    const got = regs[name.toUpperCase()]
    if (got !== want) failures.push({ what: `register ${name.toUpperCase()}`, expected: String(want), actual: String(got) })
  }
  for (const [where, bytes] of Object.entries(expect.memory || {})) {
    const addr = resolveAddress(where, run.program)
    if (addr === undefined) {
      failures.push({ what: `label "${where}"`, expected: 'defined in your program', actual: 'no such label' })
      continue
    }
    const got = Array.from(run.machine.memory.slice(addr, addr + bytes.length))
    if (got.some((v, i) => v !== bytes[i])) {
      const named = /^\d+$/.test(String(where)) ? hex(addr, 4) : `${where} (${hex(addr, 4)})`
      if (bytes.length <= LIST_BYTES) {
        failures.push({ what: `memory at ${named}`, expected: bytes.join(', '), actual: got.join(', ') })
      } else {
        // too many to list: report the first byte that is wrong
        const i = got.findIndex((v, n) => v !== bytes[n])
        failures.push({ what: `memory at ${hex(addr + i, 4)} (byte ${i + 1} of ${bytes.length} checked from ${named})`, expected: String(bytes[i]), actual: String(got[i]) })
      }
    }
  }
  return { name: test.name, passed: failures.length === 0, output: run.output, failures }
}

// Run every test case of a challenge against the user's source.
export function runChallenge(challenge, source) {
  try {
    assemble(source)
  } catch (err) {
    return { ok: false, error: err.message, results: [], passed: false }
  }
  const results = challenge.tests.map((t) => checkTest(challenge, source, t))
  return { ok: true, results, passed: results.every((r) => r.passed) }
}
