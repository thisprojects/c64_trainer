// The reminder box about printing and the editor, shared by the lesson and challenge panes.
export default function ConsolePorts() {
  return (
    <section aria-label="Screen routines" className="rounded bg-slate-800 p-3 text-xs text-slate-300">
      <h3 className="mb-1 font-semibold text-slate-200">Screen routines</h3>
      <code className="block">JSR $FFD2         prints the character in A</code>
      <code className="block">LDA #13 / JSR $FFD2  prints a newline</code>
      <code className="block">JSR $BDCD         prints A (high) and X (low) as a number</code>
      <code className="block">JSR $AB1E         prints the text at A (low) and Y (high)</code>
      <p className="mt-1">End your program with RTS (or BRK). Ctrl/Cmd+Enter runs it.</p>
      <p className="mt-1">Tab adds space inside the editor; press Esc, then Tab, to move focus out of it.</p>
      <p className="mt-1">Numbers: 42, $2A, %101010. Text: 'A' or "text" after .byte.</p>
    </section>
  )
}
