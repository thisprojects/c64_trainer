// Formatting shared by the CPU's error messages, the test runner and the sandbox: 255 -> "$FF".
export const hex = (n, width = 2) => '$' + n.toString(16).toUpperCase().padStart(width, '0')
