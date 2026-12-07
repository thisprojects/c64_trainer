// Two-pass 6502 assembler for the trainer's subset (see docs/assembler.md). Emits real 6502 machine code, with
// ca65's syntax: `LDA #$05`, `LDA $10,X`, `LDA ($FB),Y`. It also takes `* = $C000` and a few other
// spellings that ca65 does not (docs/assembler.md lists them).
import { BY_MNEMONIC, OPCODES } from './cpu.js'

export class AsmError extends Error {
  constructor(message, line) {
    super(line ? `Line ${line}: ${message}` : message)
    this.name = 'AsmError'
    this.line = line
  }
}

// Programs load at $C000, a block of free RAM on the Commodore 64 that BASIC leaves alone.
export const DEFAULT_ORIGIN = 0xc000
const MAX_ADDRESS = 0x10000

const BRANCHES = new Set(['BPL', 'BMI', 'BVC', 'BVS', 'BCC', 'BCS', 'BNE', 'BEQ'])
const ACCUMULATOR_OPS = new Set(['ASL', 'LSR', 'ROL', 'ROR'])
// Real instructions that are not in the documented set. Naming them stops an un-indented one from being read as a label.
const UNDOCUMENTED = new Set([
  'LAX', 'SAX', 'DCP', 'ISC', 'ISB', 'SLO', 'SRE', 'RLA', 'RRA', 'ANC', 'ALR', 'ARR', 'XAA', 'AXS', 'SBX',
  'SHA', 'SHX', 'SHY', 'TAS', 'LAS', 'KIL', 'JAM',
])
const DIRECTIVES = new Set(['.org', '.byte', '.db', '.word', '.dw', '.res', '.fill', '.ds'])
export const MNEMONICS = new Set(Object.keys(BY_MNEMONIC).map((m) => m.toLowerCase()))
const RESERVED_LABELS = new Set(['a', 'x', 'y'])

// ---------- expression evaluation ----------

function tokenizeExpr(text, line) {
  const tokens = []
  const re = /\s*(?:(\$[0-9a-f]+|%[01]+|[0-9]+)|('(?:[^'\\]|\\.)')|("(?:[^"\\]|\\.)")|([a-z_][\w]*)|(<<|>>|[-+*/&|^~()<>]))/iy
  let pos = 0
  while (pos < text.length) {
    re.lastIndex = pos
    const m = re.exec(text)
    if (!m) {
      if (text.slice(pos).trim() === '') break
      throw new AsmError(`Cannot parse expression "${text.trim()}"`, line)
    }
    pos = re.lastIndex
    if (m[1] !== undefined) tokens.push({ t: 'num', v: parseNumber(m[1]) })
    else if (m[2] !== undefined || m[3] !== undefined) {
      const body = (m[2] || m[3]).slice(1, -1)
      tokens.push({ t: 'num', v: unescape(body).charCodeAt(0) })
    } else if (m[4] !== undefined) tokens.push({ t: 'id', v: m[4].toLowerCase() })
    else tokens.push({ t: 'op', v: m[5] })
  }
  return tokens
}

function parseNumber(s) {
  if (s[0] === '$') return parseInt(s.slice(1), 16)
  if (s[0] === '%') return parseInt(s.slice(1), 2)
  return parseInt(s, 10)
}

function unescape(s) {
  if (s[0] !== '\\') return s
  return { n: '\n', r: '\r', t: '\t', 0: '\0', '\\': '\\', "'": "'", '"': '"' }[s[1]] ?? s[1]
}

// Evaluates an expression. `symbols` is a Map; `here` is the current address (the `*` in an expression).
// Returns undefined when a symbol is not (yet) defined and `allowUndefined` is set.
export function evaluate(text, symbols, here, line, allowUndefined = false) {
  const tokens = tokenizeExpr(text, line)
  if (tokens.length === 0) throw new AsmError('Missing expression', line)
  let i = 0
  let undef = false

  const primary = () => {
    const tok = tokens[i++]
    if (!tok) throw new AsmError(`Unexpected end of expression "${text.trim()}"`, line)
    if (tok.t === 'num') return tok.v
    if (tok.t === 'id') {
      if (symbols.has(tok.v)) return symbols.get(tok.v)
      if (allowUndefined) { undef = true; return 0 }
      throw new AsmError(`Unknown symbol "${tok.v}"`, line)
    }
    if (tok.v === '*') return here
    if (tok.v === '(') {
      const v = sum()
      if (tokens[i++]?.v !== ')') throw new AsmError('Missing ")"', line)
      return v
    }
    if (tok.v === '-') return -primary()
    if (tok.v === '+') return primary()
    if (tok.v === '~') return ~primary()
    if (tok.v === '<') return primary() & 0xff // low byte
    if (tok.v === '>') return (primary() >> 8) & 0xff // high byte
    throw new AsmError(`Unexpected "${tok.v}" in expression`, line)
  }
  const binary = (next, ops) => () => {
    let v = next()
    while (tokens[i]?.t === 'op' && ops[tokens[i].v]) {
      const f = ops[tokens[i++].v]
      v = f(v, next())
    }
    return v
  }
  const divide = (a, b) => {
    if (b === 0) throw new AsmError('Division by zero', line)
    return Math.trunc(a / b)
  }
  const shiftBy = (f) => (a, b) => {
    if (b < 0 || b > 31) throw new AsmError(`Shift count ${b} must be between 0 and 31`, line)
    return f(a, b)
  }
  // Two binary levels, as in ca65: `* / & ^ << >>` bind tighter than `+ - |`, so 1+2<<3 is 1+(2<<3) and 6&3+1 is (6&3)+1.
  // This is not the order C uses, so use parentheses when mixing them.
  const product = binary(primary, {
    '*': (a, b) => a * b, '/': divide, '&': (a, b) => a & b, '^': (a, b) => a ^ b,
    '<<': shiftBy((a, b) => a << b), '>>': shiftBy((a, b) => a >> b),
  })
  const sum = binary(product, { '+': (a, b) => a + b, '-': (a, b) => a - b, '|': (a, b) => a | b })

  const value = sum()
  if (i < tokens.length) throw new AsmError(`Unexpected "${tokens[i].v ?? '?'}" in expression`, line)
  return undef ? undefined : value
}

// ---------- line parsing ----------

function stripComment(line) {
  let quote = null
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === ';') return line.slice(0, i)
  }
  return line
}

function splitOperands(text) {
  const out = []
  let depth = 0
  let quote = null
  let cur = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      cur += ch
      if (ch === '\\') cur += text[++i] ?? ''
      else if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") { quote = ch; cur += ch }
    else if (ch === '(') { depth++; cur += ch }
    else if (ch === ')') { depth--; cur += ch }
    else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  if (cur.trim() !== '' || out.length) out.push(cur.trim())
  return out
}

const isOpWord = (w) => MNEMONICS.has(w) || DIRECTIVES.has(w)

// A real instruction that is not in the documented set: an error, so it is never silently read as a label.
const rejectUndocumented = (word, lineNo) => {
  if (UNDOCUMENTED.has(word.toUpperCase())) {
    throw new AsmError(`${word.toUpperCase()} is an undocumented 6502 instruction; this trainer only supports the documented ones`, lineNo)
  }
}

function parseLine(raw, lineNo) {
  const text = stripComment(raw).replace(/\s+$/, '')
  if (text.trim() === '') return null

  // `* = $C000` sets the address, `name = value` defines a constant
  const star = /^\s*\*\s*=\s*(.+)$/.exec(text)
  if (star) return { label: null, mnemonic: '.org', operands: [star[1].trim()], lineNo }
  const equ = /^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(text)
  if (equ) return { label: equ[1].toLowerCase(), mnemonic: 'equ', operands: [equ[2].trim()], lineNo }

  let rest = text
  let label = null
  const m = /^([A-Za-z_.][\w.]*)(:?)/.exec(text)
  if (m && text[0] !== ' ' && text[0] !== '\t') {
    const word = m[1].toLowerCase()
    if (!m[2]) rejectUndocumented(word, lineNo)
    if (!(isOpWord(word) && !m[2])) {
      if (word.startsWith('.')) throw new AsmError(`Unknown directive "${m[1]}"`, lineNo)
      label = word
      rest = text.slice(m[0].length)
    }
  } else if (/^\s*[A-Za-z_]\w*:/.test(text)) {
    const mm = /^\s*([A-Za-z_]\w*):/.exec(text)
    label = mm[1].toLowerCase()
    rest = text.slice(mm[0].length)
  }
  rest = rest.trim()
  if (rest === '') return { label, lineNo }
  const sp = /^(\S+)\s*(.*)$/.exec(rest)
  const mnemonic = sp[1].toLowerCase()
  rejectUndocumented(mnemonic, lineNo)
  if (!isOpWord(mnemonic)) {
    throw new AsmError(mnemonic.startsWith('.') ? `Unknown directive "${sp[1]}"` : `Unknown instruction "${sp[1]}"`, lineNo)
  }
  return { label, mnemonic, operands: DIRECTIVES.has(mnemonic) ? splitOperands(sp[2]) : [sp[2].trim()], lineNo }
}

function wrapsWhole(s) {
  if (!s.startsWith('(') || !s.endsWith(')')) return false
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++
    else if (s[i] === ')' && --depth === 0 && i < s.length - 1) return false
  }
  return depth === 0
}

// Splits an operand into { kind, expr }: imp, acc, imm, ind, izx, izy, x (indexed by X), y (indexed by Y) or plain.
function parseOperand(op, mn, lineNo) {
  const t = op.trim()
  if (t === '') return { kind: ACCUMULATOR_OPS.has(mn) ? 'acc' : 'imp' }
  if (/^a$/i.test(t)) {
    if (!ACCUMULATOR_OPS.has(mn)) throw new AsmError(`${mn} does not work on the accumulator`, lineNo)
    return { kind: 'acc' }
  }
  if (t[0] === '#') return { kind: 'imm', expr: t.slice(1).trim() }
  let m = /^\(\s*(.+?)\s*,\s*x\s*\)$/i.exec(t)
  if (m) return { kind: 'izx', expr: m[1] }
  m = /^(\(.+\))\s*,\s*y$/i.exec(t)
  if (m && wrapsWhole(m[1])) return { kind: 'izy', expr: m[1].slice(1, -1).trim() }
  if (wrapsWhole(t)) return { kind: 'ind', expr: t.slice(1, -1).trim() }
  m = /^(.+?)\s*,\s*([xy])$/i.exec(t)
  if (m) return { kind: m[2].toLowerCase(), expr: m[1] }
  return { kind: 'plain', expr: t }
}

const KIND_MODES = {
  imp: ['imp'], acc: ['acc'], imm: ['imm'], ind: ['ind'], izx: ['izx'], izy: ['izy'],
  plain: ['zp', 'abs'], x: ['zpx', 'abx'], y: ['zpy', 'aby'],
}
const KIND_SYNTAX = {
  imp: '', acc: 'A', imm: '#value', ind: '(address)', izx: '(zp,X)', izy: '(zp),Y', plain: 'address', x: 'address,X', y: 'address,Y',
}
const MODE_SYNTAX = {
  imp: 'no operand', acc: 'A', imm: '#value', zp: 'zeropage', zpx: 'zeropage,X', zpy: 'zeropage,Y', abs: 'address',
  abx: 'address,X', aby: 'address,Y', ind: '(address)', izx: '(zp,X)', izy: '(zp),Y', rel: 'a label',
}

// Chooses the addressing mode of an instruction from its operand. Zero page is used when the address is known to
// be $00-$FF on the first pass; an address that is not known yet (a label defined later) gets the absolute form,
// as other assemblers do. The choice is made once, in pass 1, so both passes agree on the instruction's size.
function chooseMode(mn, opText, eval1, lineNo) {
  const table = BY_MNEMONIC[mn]
  if (BRANCHES.has(mn)) {
    if (!opText.trim()) throw new AsmError(`${mn} needs a label to branch to`, lineNo)
    return { mode: 'rel', expr: opText.trim() }
  }
  const operand = parseOperand(opText, mn, lineNo)
  const supported = Object.keys(table).map((k) => MODE_SYNTAX[k]).join(', ')
  const reject = () => {
    const given = KIND_SYNTAX[operand.kind]
    throw new AsmError(`${mn} cannot use ${given ? `"${given}"` : 'no operand'} here; it supports: ${supported}`, lineNo)
  }
  if (operand.kind === 'ind' && mn !== 'JMP') {
    throw new AsmError(`${mn} has no plain indirect mode: use (zp),Y or (zp,X) (only JMP can use (address))`, lineNo)
  }
  const modes = KIND_MODES[operand.kind].filter((m) => table[m] !== undefined)
  if (modes.length === 0) reject()
  if (modes.length === 1) return { mode: modes[0], expr: operand.expr }
  // both the zero page and the absolute form exist: zero page when the address is known to fit
  const [zp, abs] = modes
  const v = eval1(operand.expr)
  return { mode: v !== undefined && v >= 0 && v <= 0xff ? zp : abs, expr: operand.expr }
}

function encode(ins, ctx) {
  const { mnemonic, lineNo, mode, expr } = ins
  const mn = mnemonic.toUpperCase()
  const op = BY_MNEMONIC[mn][mode]
  const fail = (msg) => { throw new AsmError(msg, lineNo) }
  const val = (e) => ctx.eval(e)
  switch (mode) {
    case 'imp': case 'acc': return [op]
    case 'imm': {
      const v = val(expr)
      if (v === undefined) return [op, 0]
      if (v < -128 || v > 255) fail(`Value ${v} does not fit in 8 bits`)
      return [op, v & 0xff]
    }
    case 'zp': case 'zpx': case 'zpy': case 'izx': case 'izy': {
      const v = val(expr)
      if (v === undefined) return [op, 0]
      if (v < 0 || v > 0xff) fail(`Address ${v} is not in zero page ($00-$FF), which ${MODE_SYNTAX[mode]} needs`)
      return [op, v]
    }
    case 'abs': case 'abx': case 'aby': case 'ind': {
      const v = val(expr)
      if (v === undefined) return [op, 0, 0]
      if (v < 0 || v > 0xffff) fail(`Address ${v} does not fit in 16 bits`)
      return [op, v & 0xff, v >> 8]
    }
    case 'rel': {
      const target = val(expr)
      if (target === undefined) return [op, 0]
      const d = target - (ctx.pc + 2)
      if (d < -128 || d > 127) fail(`Branch target is out of range (${d} bytes; a branch reaches -128 to 127). Use the opposite branch over a JMP`)
      return [op, d & 0xff]
    }
    default: return fail(`Unsupported addressing mode ${mode}`)
  }
}

// The bytes of a "string" operand: its characters as ASCII codes, with the usual escapes.
function stringBytes(op, lineNo) {
  if (!/^"(?:[^"\\]|\\.)*"$/.test(op)) throw new AsmError(`Bad string ${op}`, lineNo)
  const out = []
  const body = op.slice(1, -1)
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\') { out.push(unescape(body.slice(i, i + 2)).charCodeAt(0)); i++ }
    else out.push(body.charCodeAt(i))
  }
  return out
}

// Assemble source text. Returns { segments: [{addr, bytes}], entry, symbols, size }.
export function assemble(source) {
  const lines = source.split(/\r?\n/)
  const parsed = []
  const symbols = new Map()
  let pc = DEFAULT_ORIGIN
  const pendingEqu = []

  // Evaluate during pass 1, where the value is needed at once (.org, .res). An constant that depends on a later
  // definition is still unresolved here, so say that, not "unknown".
  const evalNow = (expr, here, lineNo) => {
    try {
      return evaluate(expr, symbols, here, lineNo)
    } catch (err) {
      const name = /^.*Unknown symbol "(.+)"$/.exec(err.message)?.[1]
      if (name && pendingEqu.some((e) => e.label === name)) {
        throw new AsmError(`"${name}" is a constant that depends on a later definition, so it cannot be used here; define it after the symbols it uses`, lineNo)
      }
      throw err
    }
  }

  // pass 1: parse, assign addresses, collect labels
  lines.forEach((raw, idx) => {
    const lineNo = idx + 1
    const ins = parseLine(raw, lineNo)
    if (!ins) return
    if (ins.label) {
      if (RESERVED_LABELS.has(ins.label)) {
        throw new AsmError(`"${ins.label.toUpperCase()}" is a register name and cannot be used as a label`, lineNo)
      }
      if (symbols.has(ins.label) || pendingEqu.some((e) => e.label === ins.label)) {
        throw new AsmError(`Label "${ins.label}" is defined twice`, lineNo)
      }
    }
    if (ins.mnemonic === 'equ') {
      // resolve now when possible so later .org/.res can use it; else wait for forward references
      const known = evaluate(ins.operands[0] ?? '', symbols, pc, lineNo, true)
      if (known === undefined) pendingEqu.push({ label: ins.label, expr: ins.operands[0], lineNo })
      else symbols.set(ins.label, known)
      return
    }
    if (ins.label) symbols.set(ins.label, pc)
    if (!ins.mnemonic) return
    ins.pc = pc
    const mn = ins.mnemonic
    if (mn === '.org') {
      const v = evalNow(ins.operands[0] ?? '', pc, lineNo)
      if (!Number.isInteger(v) || v < 0 || v >= MAX_ADDRESS) throw new AsmError(`Address ${v} is outside memory ($0000-$FFFF)`, lineNo)
      pc = v
      ins.pc = pc
      if (ins.label) symbols.set(ins.label, pc)
    } else if (mn === '.res' || mn === '.fill' || mn === '.ds') {
      const v = evalNow(ins.operands[0] ?? '', pc, lineNo)
      if (!Number.isInteger(v) || v < 0 || v > MAX_ADDRESS) throw new AsmError(`Size ${v} is not between 0 and 65536`, lineNo)
      ins.count = v
      pc += v
    } else if (mn === '.byte' || mn === '.db') {
      let n = 0
      for (const o of ins.operands) n += /^"/.test(o) ? stringBytes(o, lineNo).length : 1
      pc += n
    } else if (mn === '.word' || mn === '.dw') {
      pc += ins.operands.length * 2
    } else {
      const chosen = chooseMode(mn.toUpperCase(), ins.operands[0], (e) => evaluate(e, symbols, pc, lineNo, true), lineNo)
      ins.mode = chosen.mode
      ins.expr = chosen.expr
      ins.size = OPCODES[BY_MNEMONIC[mn.toUpperCase()][chosen.mode]].bytes
      pc += ins.size
    }
    if (pc > MAX_ADDRESS) throw new AsmError('Program runs past the end of memory ($FFFF)', lineNo)
    parsed.push(ins)
  })

  // resolve constants (may reference labels defined later)
  let remaining = pendingEqu
  while (remaining.length) {
    const next = []
    for (const e of remaining) {
      const v = evaluate(e.expr, symbols, 0, e.lineNo, true)
      if (v === undefined) next.push(e)
      else symbols.set(e.label, v)
    }
    if (next.length === remaining.length) throw new AsmError(`Cannot resolve "${next[0].label}"`, next[0].lineNo)
    remaining = next
  }

  // pass 2: emit bytes
  const segments = []
  let current = null
  let entry = null
  let firstByte = null
  const used = new Uint8Array(MAX_ADDRESS)
  const emit = (addr, bytes, lineNo) => {
    if (!bytes.length) return
    for (let i = 0; i < bytes.length; i++) {
      if (used[addr + i]) {
        throw new AsmError(`Bytes at address $${(addr + i).toString(16).toUpperCase()} overlap earlier code or data (check your .org lines)`, lineNo)
      }
      used[addr + i] = 1
    }
    if (!current || current.addr + current.bytes.length !== addr) {
      current = { addr, bytes: [] }
      segments.push(current)
    }
    for (const b of bytes) current.bytes.push(b) // not push(...bytes): huge .res blocks overflow the argument limit in some engines
    if (firstByte === null) firstByte = addr
  }

  for (const ins of parsed) {
    const { mnemonic: mn, lineNo, pc: at } = ins
    const ev = (e) => evaluate(e, symbols, at, lineNo)
    if (mn === '.org') continue
    if (mn === '.byte' || mn === '.db') {
      const bytes = []
      for (const o of ins.operands) {
        if (/^"/.test(o)) bytes.push(...stringBytes(o, lineNo))
        else {
          const v = ev(o)
          if (v < -128 || v > 255) throw new AsmError(`Value ${v} does not fit in a byte`, lineNo)
          bytes.push(v & 0xff)
        }
      }
      emit(at, bytes, lineNo)
    } else if (mn === '.word' || mn === '.dw') {
      const bytes = []
      for (const o of ins.operands) {
        const v = ev(o)
        if (v < -32768 || v > 65535) throw new AsmError(`Value ${v} does not fit in a word`, lineNo)
        bytes.push(v & 0xff, (v >> 8) & 0xff)
      }
      emit(at, bytes, lineNo)
    } else if (mn === '.res' || mn === '.fill' || mn === '.ds') {
      const fill = ins.operands[1] !== undefined ? ev(ins.operands[1]) & 0xff : 0
      emit(at, new Array(ins.count).fill(fill), lineNo)
    } else {
      const bytes = encode(ins, { pc: at, eval: ev })
      if (entry === null) entry = at // the program starts at its first instruction, not at data that comes before it
      emit(at, bytes, lineNo)
    }
  }

  if (entry === null) entry = firstByte // data-only program: start at the first byte
  if (entry === null) throw new AsmError('Program is empty')
  const size = segments.reduce((n, s) => n + s.bytes.length, 0)
  return { segments, entry, symbols, size }
}
