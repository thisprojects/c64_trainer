// The challenges: harder tasks that combine what the lessons taught. Each follows the schema in challengeSchema.js
// (guide: docs/challenges.md); every one needs a solution in solutions.js.
import { startWith, hints } from './lessons/helpers.js'

const challenges = [
  {
    id: 'even-odd',
    title: 'Even or odd',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Programs often need to know whether a number is even or odd: alternating colours, pairing items, spotting a bad count.',
    task: ['A holds a number.', 'Set X to 1 if the number is even, or to 0 if it is odd.'],
    explanation: 'In binary the lowest bit of a number says whether it is odd (1) or even (0).',
    starterCode: startWith('A already contains a number'),
    uses: ['bit-logic', 'compare-branch'],
    hints: hints(
      ['Only one bit of the number matters.', 'Isolate that bit with a mask, then test whether what is left is zero.'],
      'AND #1 leaves just the lowest bit and sets Z when it is 0, so BEQ can test it.',
      `        .org $C000
        LDX #1          ; assume even
        AND #1          ; keep only bit 0 (sets Z if it is 0)
        BEQ done        ; bit 0 clear: even
        LDX #0          ; odd
done:   RTS`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { X: 1 } } },
      { name: '7', setup: { registers: { A: 7 } }, expect: { registers: { X: 0 } } },
      { name: '200', setup: { registers: { A: 200 } }, expect: { registers: { X: 1 } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { registers: { X: 0 } } },
    ],
  },
  {
    id: 'max-of-two',
    title: 'The larger of two',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Picking the bigger of two values is the heart of sorting, scoring and clamping.',
    task: ['A and X hold two numbers (0 to 255, unsigned).', 'Leave the larger of the two in A.'],
    explanation: 'The compare instructions need a number or a memory address, not another register, so one of the values has to go to memory first.',
    starterCode: startWith('A and X contain the two numbers'),
    uses: ['unsigned-compare', 'zero-page'],
    hints: hints(
      ['CMP compares A with memory, so put X in a spare zero page byte.', 'After CMP the carry flag is set when A is greater than or equal to the value.'],
      'Store X, compare, and load X\'s value only if A was smaller.',
      `        .org $C000
        STX $FB         ; park X in memory
        CMP $FB         ; compare A with it
        BCS done        ; A >= X: A is already the larger
        LDA $FB         ; otherwise take X's value
done:   RTS`,
    ),
    tests: [
      { name: 'A larger', setup: { registers: { A: 9, X: 4 } }, expect: { registers: { A: 9 } } },
      { name: 'X larger', setup: { registers: { A: 4, X: 9 } }, expect: { registers: { A: 9 } } },
      { name: 'equal', setup: { registers: { A: 7, X: 7 } }, expect: { registers: { A: 7 } } },
      { name: 'beyond 127', setup: { registers: { A: 200, X: 100 } }, expect: { registers: { A: 200 } } },
    ],
  },
  {
    id: 'absolute-value',
    title: 'Absolute value',
    difficulty: 'beginner',
    category: 'arithmetic',
    description: 'The absolute value of a number is how far it is from zero, ignoring its sign.',
    task: ['A holds a signed number from -128 to 127 (two\'s complement).', 'Leave its absolute value in A. Treat -128 as 128 ($80).'],
    explanation: 'To negate a two\'s complement number, flip every bit and add one.',
    starterCode: startWith('A already contains a signed number'),
    uses: ['sign-branch', 'bit-logic', 'adding'],
    hints: hints(
      ['Positive numbers are already right. Only negative ones need work.', 'Negating means flipping all the bits and adding 1. Remember CLC before the ADC.'],
      'Test the sign; for negatives, EOR #$FF then add 1.',
      `        .org $C000
        CMP #0          ; set N from A
        BPL done        ; positive: nothing to do
        EOR #$FF        ; flip every bit
        CLC
        ADC #1          ; ...and add one
done:   RTS`,
    ),
    tests: [
      { name: '5', setup: { registers: { A: 5 } }, expect: { registers: { A: 5 } } },
      { name: '-5', setup: { registers: { A: 0xfb } }, expect: { registers: { A: 5 } } },
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
      { name: '-128', setup: { registers: { A: 0x80 } }, expect: { registers: { A: 0x80 } } },
      { name: '-1', setup: { registers: { A: 0xff } }, expect: { registers: { A: 1 } } },
    ],
  },
  {
    id: 'countdown',
    title: 'Liftoff',
    difficulty: 'beginner',
    category: 'output',
    description: 'A countdown mixes a counting loop with text output.',
    task: ['Print the digits 9 down to 1 on one line, then the word LIFTOFF, then a newline.', 'The output must be exactly 987654321LIFTOFF followed by a newline.'],
    explanation: 'The digits are the numbers 9 to 1 turned into characters; the word is a string that ends in zero.',
    starterCode: '        .org $C000\n\n        ; print 987654321LIFTOFF and a newline\n\n        RTS\nmsg:    .byte "LIFTOFF",13,0\n',
    uses: ['loop-counter', 'strings', 'inc-dec'],
    hints: hints(
      ['Count X down from 9. The counter is a number; the screen needs a character.', 'Add the code for \'0\' to the number to get its digit. Then print the message with a second loop; its newline is already in the data.'],
      'One loop for the digits, one for the text.',
      `        .org $C000
        LDX #9
digits: TXA
        CLC
        ADC #'0'        ; turn the count into its digit
        JSR $FFD2       ; (X is not changed)
        DEX
        BNE digits
        LDX #0
text:   LDA msg,X
        BEQ done
        JSR $FFD2
        INX
        JMP text
done:   RTS
msg:    .byte "LIFTOFF",13,0`,
    ),
    tests: [{ name: 'the full countdown', expect: { output: '987654321LIFTOFF\n' } }],
  },
  {
    id: 'sum-to-n',
    title: 'Sum to N',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'Adding up a run of numbers is a classic first loop: 1 + 2 + ... + N.',
    task: ['X holds N, from 1 to 20.', 'Leave the sum 1 + 2 + ... + N in A.'],
    explanation: 'ADC can only add a number or a memory byte, not a register, so the counter has to be written to memory to be added.',
    starterCode: startWith('X holds N'),
    uses: ['loop-counter', 'adding', 'zero-page'],
    hints: hints(
      ['Count X down to 1, adding each value on the way.', 'Put X in a zero page byte so that ADC can add it. Clear the carry once, before the loop; the sum never overflows.'],
      'Store X, add it, count down.',
      `        .org $C000
        LDA #0          ; running total
        CLC
loop:   STX $FB         ; park the counter where ADC can reach it
        ADC $FB         ; total += X
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'N = 1', setup: { registers: { X: 1 } }, expect: { registers: { A: 1 } } },
      { name: 'N = 5', setup: { registers: { X: 5 } }, expect: { registers: { A: 15 } } },
      { name: 'N = 20', setup: { registers: { X: 20 } }, expect: { registers: { A: 210 } } },
    ],
  },
  {
    id: 'multiply',
    title: 'Multiplying by repeated addition',
    difficulty: 'intermediate',
    category: 'arithmetic',
    description: 'The 6502 has no multiply instruction. One way to get the answer is to add the same number over and over.',
    task: ['A and X hold two numbers whose product is at most 255.', 'Leave A times X in A. Either number may be 0.'],
    explanation: 'Multiplying by 3 is adding three times. Watch out for multiplying by 0: a loop that counts down from 0 does not do nothing.',
    starterCode: startWith('A and X hold the numbers to multiply'),
    uses: ['loop-counter', 'adding', 'guard-loops'],
    hints: hints(
      ['Keep one number in memory, and add it to a total as many times as the other number says.', 'The count in X may be 0: check for that before the loop.'],
      'Store A, clear the total, then add it X times.',
      `        .org $C000
        STA $FB         ; the number to add
        LDA #0          ; the total
        CPX #0
        BEQ done        ; multiplying by 0
        CLC
loop:   ADC $FB
        DEX
        BNE loop
done:   RTS`,
    ),
    tests: [
      { name: '6 x 7', setup: { registers: { A: 6, X: 7 } }, expect: { registers: { A: 42 } } },
      { name: '15 x 17', setup: { registers: { A: 15, X: 17 } }, expect: { registers: { A: 255 } } },
      { name: 'times zero', setup: { registers: { A: 9, X: 0 } }, expect: { registers: { A: 0 } } },
      { name: 'zero times', setup: { registers: { A: 0, X: 9 } }, expect: { registers: { A: 0 } } },
      { name: 'times one', setup: { registers: { A: 77, X: 1 } }, expect: { registers: { A: 77 } } },
    ],
  },
  {
    id: 'fill-memory',
    title: 'Fill a block of memory',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Filling memory with one value clears buffers and draws solid areas.',
    task: ['A holds a value and X holds a count of at least 1.', 'Write the value to X consecutive bytes starting at address $C800.'],
    explanation: 'An indexed store writes to an address plus a register, so counting the register down from the length walks backwards through the block.',
    starterCode: startWith('A holds the value, X holds the count'),
    uses: ['indexing', 'loop-counter'],
    hints: hints(
      ['Use an indexed store with X, and count X down to 1.', 'STA base,X with X = 1 writes the first byte, so use an address one below $C800.'],
      'STA $C7FF,X writes $C800 when X is 1.',
      `        .org $C000
loop:   STA $C7FF,X     ; X = 1 writes the first byte
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: '3 bytes', setup: { registers: { A: 0xaa, X: 3 } }, expect: { memory: { 0xc800: [0xaa, 0xaa, 0xaa, 0] } } },
      { name: '1 byte', setup: { registers: { A: 7, X: 1 } }, expect: { memory: { 0xc800: [7, 0] } } },
      { name: '10 bytes', setup: { registers: { A: 1, X: 10 } }, expect: { memory: { 0xc800: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] } } },
    ],
  },
  {
    id: 'count-zeros',
    title: 'Count the zeros',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Counting how many array elements meet a condition is one of the most common array jobs.',
    task: ['The array at label table has X bytes (at least 1).', 'Leave the number of bytes equal to zero in Y.'],
    explanation: 'The load instructions set the zero flag from the byte they fetch, so you can test each element as you read it.',
    starterCode: '        .org $C000\n\n        ; X holds the length of the table\n\n        RTS\ntable:  .res 10\n',
    uses: ['array-sum', 'compare-branch', 'inc-dec'],
    hints: hints(
      ['Walk the table with X. Count the zeros in Y.', 'LDA sets Z when the byte is 0, so BNE can skip the INY for non-zero bytes.'],
      'Load, BNE past INY, count down.',
      `        .org $C000
        LDY #0          ; zeros found
loop:   LDA table-1,X
        BNE skip        ; not zero
        INY
skip:   DEX
        BNE loop
        RTS
table:  .res 10`,
    ),
    tests: [
      { name: 'some zeros', setup: { registers: { X: 6 }, memory: { table: [0, 5, 0, 0, 9, 1] } }, expect: { registers: { Y: 3 } } },
      { name: 'no zeros', setup: { registers: { X: 3 }, memory: { table: [1, 2, 3] } }, expect: { registers: { Y: 0 } } },
      { name: 'all zeros', setup: { registers: { X: 4 }, memory: { table: [0, 0, 0, 0] } }, expect: { registers: { Y: 4 } } },
    ],
  },
  {
    id: 'string-length',
    title: 'String length',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Strings that end in a zero have no stored length. To find it you have to count.',
    task: ['The zero-terminated string at label msg is up to 100 characters.', 'Leave its length (not counting the zero) in X.'],
    explanation: 'Step along the string until you meet the zero; the number of steps taken is the length.',
    starterCode: '        .org $C000\n\n        ; leave the length of msg in X\n\n        RTS\nmsg:    .byte "RETRO",0\n',
    uses: ['strings', 'inc-dec'],
    hints: hints(
      ['Use X as both the index and the answer.', 'LDA msg,X reads the byte; stop when it is zero, otherwise INX and look again.'],
      'X counts up until the load finds a 0.',
      `        .org $C000
        LDX #0
loop:   LDA msg,X
        BEQ done        ; found the end
        INX
        JMP loop
done:   RTS
msg:    .byte "RETRO",0`,
    ),
    tests: [
      { name: 'RETRO', expect: { registers: { X: 5 } } },
      { name: 'empty string', setup: { memory: { msg: [0] } }, expect: { registers: { X: 0 } } },
      { name: 'two letters', setup: { memory: { msg: [72, 73, 0] } }, expect: { registers: { X: 2 } } },
    ],
  },
  {
    id: 'popcount',
    title: 'Count the set bits',
    difficulty: 'intermediate',
    category: 'arithmetic',
    description: 'Counting the 1 bits in a byte (its "population count") is used in checksums and bitmaps.',
    task: ['A holds a byte.', 'Leave the number of bits that are 1 in X.'],
    explanation: 'A shift moves the lowest bit into the carry flag, where a branch can test it. Stop when nothing is left.',
    starterCode: startWith('A already contains a byte'),
    uses: ['shifts', 'unsigned-compare', 'inc-dec'],
    hints: hints(
      ['Shift A right one bit at a time. The bit that falls out goes into the carry.', 'Add 1 to X when the carry is set. Stop when A is 0: but INX also changes the zero flag, so compare A with 0 after it.'],
      'LSR, BCC past INX, CMP #0, repeat while not zero.',
      `        .org $C000
        LDX #0
loop:   LSR A           ; lowest bit into the carry
        BCC skip
        INX             ; it was a 1
skip:   CMP #0          ; anything left? (INX changed Z, so ask again)
        BNE loop
        RTS`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { X: 0 } } },
      { name: '$FF', setup: { registers: { A: 0xff } }, expect: { registers: { X: 8 } } },
      { name: '%10110100', setup: { registers: { A: 0xb4 } }, expect: { registers: { X: 4 } } },
      { name: '$80', setup: { registers: { A: 0x80 } }, expect: { registers: { X: 1 } } },
    ],
  },
  {
    id: 'big-sum',
    title: 'A sum that does not fit in a byte',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Totals quickly outgrow 255. Adding many bytes needs a 16-bit total.',
    task: ['The array at label table has X bytes (at least 1, at most 100).', 'Store the sum of all the bytes as a 16-bit number at $C900 (low byte) and $C901 (high byte).'],
    explanation: 'When a byte-sized addition overflows, the carry flag is set. Carry it into the high byte of the total.',
    starterCode: '        .org $C000\n\n        ; X holds the length of the table\n\n        RTS\ntable:  .res 100\n',
    uses: ['sixteen-bit', 'array-sum', 'inc-dec-memory'],
    hints: hints(
      ['Keep the 16-bit total in memory at $C900/$C901 and clear it first.', 'For each element: add it to the low byte; if that sets the carry, add 1 to the high byte.'],
      'ADC into the low byte, and INC the high byte when the carry is set.',
      `        .org $C000
        LDA #0
        STA $C900       ; low byte of the total
        STA $C901       ; high byte
loop:   LDA table-1,X
        CLC
        ADC $C900
        STA $C900
        BCC skip        ; no overflow
        INC $C901       ; carry into the high byte
skip:   DEX
        BNE loop
        RTS
table:  .res 100`,
    ),
    tests: [
      { name: 'small total', setup: { registers: { X: 3 }, memory: { table: [1, 2, 3] } }, expect: { memory: { 0xc900: [6, 0] } } },
      { name: 'overflows a byte', setup: { registers: { X: 4 }, memory: { table: [200, 200, 100, 55] } }, expect: { memory: { 0xc900: [0x2b, 0x02] } } },
      { name: 'ten bytes of 200', setup: { registers: { X: 10 }, memory: { table: [200, 200, 200, 200, 200, 200, 200, 200, 200, 200] } }, expect: { memory: { 0xc900: [0xd0, 0x07] } } },
    ],
  },
  {
    id: 'gcd',
    title: 'Greatest common divisor',
    difficulty: 'advanced',
    category: 'loops',
    description: 'Euclid\'s algorithm finds the largest number that divides two others, and it is one of the oldest algorithms there is.',
    task: ['A and X hold two numbers, both at least 1.', 'Leave their greatest common divisor in A.'],
    explanation: 'Repeatedly subtract the smaller number from the larger. When they become equal, that value is the answer.',
    starterCode: startWith('A and X hold the two numbers'),
    uses: ['unsigned-compare', 'subtracting', 'zero-page', 'strings'],
    hints: hints(
      ['Keep one number in A and the other in a zero page byte. Compare them.', 'If A is bigger subtract the byte from A. If it is smaller subtract A from the byte. Stop when they are equal.'],
      'Compare, subtract the smaller from the larger, repeat until equal.',
      `        .org $C000
        STX $FB         ; B lives in memory
loop:   CMP $FB
        BEQ done        ; equal: A is the answer
        BCC less        ; A < B
        SEC
        SBC $FB         ; A = A - B
        JMP loop
less:   STA $FC         ; keep A safe
        LDA $FB
        SEC
        SBC $FC
        STA $FB         ; B = B - A
        LDA $FC         ; get A back
        JMP loop
done:   RTS`,
    ),
    tests: [
      { name: 'gcd(12, 18)', setup: { registers: { A: 12, X: 18 } }, expect: { registers: { A: 6 } } },
      { name: 'coprime', setup: { registers: { A: 17, X: 5 } }, expect: { registers: { A: 1 } } },
      { name: 'one divides the other', setup: { registers: { A: 100, X: 25 } }, expect: { registers: { A: 25 } } },
      { name: 'equal', setup: { registers: { A: 9, X: 9 } }, expect: { registers: { A: 9 } } },
    ],
  },
  {
    id: 'fibonacci',
    title: 'Fibonacci numbers',
    difficulty: 'advanced',
    category: 'output',
    description: 'Each Fibonacci number is the sum of the two before it. It makes a good test of keeping state in memory.',
    task: ['Print the first 10 Fibonacci numbers (1 1 2 3 5 8 13 21 34 55), each followed by a space.'],
    explanation: 'The routine that prints a number is free to change every register, so any value you still need, including the loop counter, has to live in memory.',
    starterCode: startWith('print the first ten Fibonacci numbers'),
    uses: ['building-output', 'inc-dec-memory', 'stack'],
    hints: hints(
      ['Keep the two latest numbers and the loop counter in zero page bytes: printing a number changes A, X and Y.', 'Each time round: print the newer number, then work out the next from the two.'],
      'Two zero page bytes for the pair, one for the counter.',
      `        .org $C000
        LDA #0
        STA $FB         ; the older number
        LDA #1
        STA $FC         ; the newer number
        LDA #10
        STA $FD         ; how many are left
loop:   LDX $FC
        LDA #0
        JSR $BDCD       ; print the newer number (changes A, X, Y)
        LDA #' '
        JSR $FFD2
        LDA $FB
        CLC
        ADC $FC         ; the next number
        TAX
        LDA $FC
        STA $FB         ; older = newer
        STX $FC         ; newer = the sum
        DEC $FD
        BNE loop
        RTS`,
    ),
    tests: [{ name: 'ten numbers', expect: { output: '1 1 2 3 5 8 13 21 34 55 ' } }],
  },
  {
    id: 'prime-check',
    title: 'Is it prime?',
    difficulty: 'advanced',
    category: 'conditionals',
    description: 'A prime number has no divisors other than 1 and itself. Testing for one means trying divisors.',
    task: ['A holds a number from 2 to 100.', 'Set X to 1 if it is prime, or to 0 if it is not.'],
    explanation: 'There is no divide instruction, so find a remainder by subtracting the divisor until what is left is smaller than it.',
    starterCode: startWith('A already contains a number from 2 to 100'),
    uses: ['unsigned-compare', 'subtracting', 'zero-page', 'count-up', 'strings'],
    hints: hints(
      ['Try every divisor from 2 up to one less than the number. If one divides exactly, the number is not prime.', 'To test a divisor, subtract it from the number over and over until the number is smaller than the divisor. A remainder of 0 means it divides exactly.'],
      'Trial division, with the remainder found by repeated subtraction.',
      `        .org $C000
        STA $FB         ; the number being tested
        LDX #1          ; assume prime
        LDY #2          ; the divisor to try
try:    CPY $FB
        BEQ done        ; tried everything below the number: prime
        LDA $FB
        STY $FC
rem:    CMP $FC
        BCC remdone     ; A < divisor: A is the remainder
        SEC
        SBC $FC
        JMP rem
remdone: CMP #0
        BEQ composite   ; divides exactly
        INY
        JMP try
composite: LDX #0
done:   RTS`,
    ),
    tests: [
      { name: '2', setup: { registers: { A: 2 } }, expect: { registers: { X: 1 } } },
      { name: '7', setup: { registers: { A: 7 } }, expect: { registers: { X: 1 } } },
      { name: '9', setup: { registers: { A: 9 } }, expect: { registers: { X: 0 } } },
      { name: '97', setup: { registers: { A: 97 } }, expect: { registers: { X: 1 } } },
      { name: '100', setup: { registers: { A: 100 } }, expect: { registers: { X: 0 } } },
    ],
  },
  {
    id: 'xor-checksum',
    title: 'Has it changed?',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A checksum boils a block of bytes down to a single byte, so a program can tell later whether the block has changed.',
    task: ['Zero page $FB and $FC hold a pointer to a block, and X holds its length (1 to 255).', 'Leave in A the exclusive OR of all the bytes in the block.'],
    explanation: 'If any one byte of the block changes, the result changes too.',
    starterCode: startWith('$FB/$FC point to the block, X holds its length'),
    uses: ['indirect-y', 'bit-logic'],
    hints: hints(
      ['Keep a running value in A, starting at 0.', 'EOR works through a pointer too: EOR ($FB),Y.'],
      'EOR each byte into A.',
      `        .org $C000
        LDY #0
        LDA #0          ; start from 0
next:   EOR ($FB),Y
        INY
        DEX
        BNE next
        RTS`,
    ),
    tests: [
      { name: 'five bytes', setup: { registers: { X: 5, A: 0xa9, Y: 0x5a }, memory: { 0xfb: [0x00, 0xc8], 0xc800: [23, 4, 91, 17, 60] } }, expect: { registers: { A: 101 } } },
      { name: 'one byte', setup: { registers: { X: 1 }, memory: { 0xfb: [0x00, 0xc8], 0xc800: [200, 99] } }, expect: { registers: { A: 200 } } },
      { name: 'pairs cancel', setup: { registers: { X: 4 }, memory: { 0xfb: [0x10, 0xc9], 0xc910: [7, 7, 255, 255, 3] } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'digit-value',
    title: 'Is that a digit?',
    difficulty: 'intermediate',
    category: 'subroutines',
    description: 'Typed text arrives as characters. Before doing sums with it, a program must turn digit characters into numbers and reject everything else.',
    task: ['Complete the subroutine to_digit. It is given a character in A.', 'For a digit, 0 to 9, return its value in A with the carry clear.', 'For anything else, return with the carry set. A may then hold anything.', 'Leave the main program as it is: it puts 1 in X when the carry is set.'],
    explanation: 'The character for a digit is not the number it stands for. A flag is a convenient way for a subroutine to say that its input was no good.',
    starterCode: `        .org $C000
        JSR to_digit
        LDX #0          ; LDX leaves the carry alone
        BCC done
        LDX #1          ; carry was set: not a digit
done:   RTS
to_digit:
        ; your code here
        RTS
`,
    uses: ['subroutine', 'unsigned-compare', 'subtracting'],
    hints: hints(
      ['The digit characters are in a row, starting at \'0\'. Subtracting that code turns them into 0 to 9.', 'A character below \'0\' wraps round to a large number, so a single test can reject everything that is not a digit.', 'CMP #10 leaves the carry clear below 10 and set from 10 upwards, which is the way round you need.'],
      'Subtract the code for \'0\', then let CMP #10 set the carry.',
      `        .org $C000
        JSR to_digit
        LDX #0
        BCC done
        LDX #1
done:   RTS

to_digit:
        SEC
        SBC #'0'        ; '0' to '9' become 0 to 9
        CMP #10         ; carry set unless 0 to 9 (below '0' wrapped round)
        RTS`,
    ),
    tests: [
      { name: 'the character 7', setup: { registers: { A: 55 } }, expect: { registers: { A: 7, X: 0 } } },
      { name: 'the character 0', setup: { registers: { A: 48 } }, expect: { registers: { A: 0, X: 0 } } },
      { name: 'the character 9', setup: { registers: { A: 57 } }, expect: { registers: { A: 9, X: 0 } } },
      { name: '/ is just below', setup: { registers: { A: 47 } }, expect: { registers: { X: 1 } } },
      { name: ': is just above', setup: { registers: { A: 58 } }, expect: { registers: { X: 1 } } },
      { name: 'the letter X', setup: { registers: { A: 88 } }, expect: { registers: { X: 1 } } },
    ],
  },
  {
    id: 'divide-16',
    title: 'Long division',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Divide a 16-bit number by an 8-bit one.',
    task: ['A number is at $C800 (low byte) and $C801 (high byte), and a divisor from 1 to 255 is at $C802.', 'Leave the whole-number answer at $C800/$C801 and the remainder in A.'],
    explanation: 'The 6502 has no divide instruction. The answer can need all sixteen bits.',
    starterCode: startWith('the number is at $C800/$C801, the divisor at $C802'),
    uses: ['shift-multiply', 'unsigned-compare'],
    hints: hints(
      ['Subtracting the divisor over and over and counting works. A much faster way is long division in binary, one bit at a time, sixteen times.', 'ASL and ROL push the top bit of the number into the carry, and another ROL takes it into the remainder in A. The empty bottom bit of the number is where the next bit of the answer goes.', 'If the remainder passed 255 (carry set after ROL A) or is at least the divisor, subtract the divisor and set the bottom bit with INC.'],
      'Sixteen steps of binary long division. The answer builds up where the number was.',
      `        .org $C000
        LDA #0          ; the remainder
        LDX #16         ; one step for each bit
step:   ASL $C800       ; top bit of the number into carry...
        ROL $C801
        ROL A           ; ...and into the remainder
        BCS take        ; past 255: the divisor fits
        CMP $C802
        BCC next        ; too small: this answer bit is 0
take:   SBC $C802       ; the carry is set either way
        INC $C800       ; this answer bit is 1
next:   DEX
        BNE step
        RTS`,
    ),
    tests: [
      { name: '1000 / 7', setup: { registers: { A: 0xa9, X: 0x5a }, memory: { 0xc800: [0xe8, 0x03, 7] } }, expect: { registers: { A: 6 }, memory: { 0xc800: [142, 0] } } },
      { name: '65535 / 255', setup: { memory: { 0xc800: [0xff, 0xff, 255] } }, expect: { registers: { A: 0 }, memory: { 0xc800: [0x01, 0x01] } } },
      { name: 'smaller than the divisor', setup: { memory: { 0xc800: [5, 0, 9] } }, expect: { registers: { A: 5 }, memory: { 0xc800: [0, 0] } } },
      { name: '65000 / 254', setup: { memory: { 0xc800: [0xe8, 0xfd, 254] } }, expect: { registers: { A: 230 }, memory: { 0xc800: [255, 0] } } },
      { name: '999 / 200', setup: { memory: { 0xc800: [0xe7, 0x03, 200] } }, expect: { registers: { A: 199 }, memory: { 0xc800: [4, 0] } } },
      { name: '40000 / 4', setup: { memory: { 0xc800: [0x40, 0x9c, 4] } }, expect: { registers: { A: 0 }, memory: { 0xc800: [0x10, 0x27] } } },
    ],
  },
  {
    id: 'add-unique',
    title: 'No duplicates',
    difficulty: 'advanced',
    category: 'memory',
    description: 'Keep a list in which every value appears only once.',
    task: ['The byte at $C800 is the length of a list, and the entries start at $C801. The list holds at most 8.', 'If the value in A is not in the list, add it to the end and update the length.', 'Put 1 in X if the value is new but the list is full. Otherwise put 0 in X.'],
    explanation: 'A list that grows needs both a length and a limit, and an empty list is worth thinking about on its own.',
    starterCode: startWith('A = value, length at $C800, entries from $C801'),
    uses: ['indexing', 'inc-dec-memory', 'unsigned-compare', 'guard-loops'],
    hints: hints(
      ['Search the list first, and only add if the value is missing.', 'With the length in X, CMP $C800,X looks at the last entry, and counting X down reaches the first. Skip the search when the list is empty.', 'The first free slot is at $C801 plus the length. Check the length against 8 before you write there.'],
      'Search unless empty, then check for room and append.',
      `        .org $C000
        LDX $C800       ; the length
        BEQ append      ; empty: nothing to search
look:   CMP $C800,X
        BEQ there       ; already in the list
        DEX
        BNE look
append: LDX $C800
        CPX #8
        BCS full
        STA $C801,X     ; the first free slot
        INC $C800       ; one more entry
there:  LDX #0
        RTS
full:   LDX #1
        RTS`,
    ),
    tests: [
      { name: 'new value, with the same byte left just past the list', setup: { registers: { A: 7 }, memory: { 0xc800: [2, 4, 9, 7, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [3, 4, 9, 7, 0] } } },
      { name: 'first entry', setup: { registers: { A: 5 }, memory: { 0xc800: [0, 0, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [1, 5, 0] } } },
      { name: 'empty list with an old value left behind', setup: { registers: { A: 5 }, memory: { 0xc800: [0, 5, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [1, 5, 0] } } },
      { name: 'new value', setup: { registers: { A: 7 }, memory: { 0xc800: [2, 4, 9, 0, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [3, 4, 9, 7, 0] } } },
      { name: 'already there, at the front', setup: { registers: { A: 4 }, memory: { 0xc800: [2, 4, 9, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [2, 4, 9, 0] } } },
      { name: 'already there', setup: { registers: { A: 9 }, memory: { 0xc800: [2, 4, 9, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [2, 4, 9, 0] } } },
      { name: 'full', setup: { registers: { A: 20 }, memory: { 0xc800: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { X: 1 }, memory: { 0xc800: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } } },
      { name: 'full, but already there', setup: { registers: { A: 8 }, memory: { 0xc800: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { X: 0 }, memory: { 0xc800: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } } },
    ],
  },
  {
    id: 'bcd-add',
    title: 'The high score',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Game scores are often kept as decimal digits, two to a byte, so they can be shown without any division.',
    task: ['Two decimal numbers are stored two digits per byte, lowest byte first: a total at $C800 and an amount at $C810. X holds the number of bytes in each.', 'Add the amount to the total, leaving the result at $C800. Do not change the amount. Leave decimal mode off.'],
    explanation: '1234 is stored as the bytes $34 and $12. A carry out of the last byte is thrown away.',
    starterCode: startWith('total at $C800, amount at $C810, X = bytes in each'),
    uses: ['bcd', 'indexing', 'flag-rules'],
    hints: hints(
      ['Add one byte at a time, lowest first, taking the carry with you.', 'Turn decimal mode on, and clear the carry once, before the loop.', 'INY and DEX leave the carry alone.'],
      'SED, then ADC each byte with the carry passed along, then CLD.',
      `        .org $C000
        SED
        CLC             ; before the first byte only
        LDY #0
next:   LDA $C800,Y
        ADC $C810,Y
        STA $C800,Y
        INY             ; neither of these touches the carry
        DEX
        BNE next
        CLD
        RTS`,
    ),
    tests: [
      { name: '089995 + 001238', setup: { registers: { X: 3, Y: 0x5a, C: 1 }, memory: { 0xc800: [0x95, 0x99, 0x08, 0], 0xc810: [0x38, 0x12, 0] } }, expect: { registers: { D: 0 }, memory: { 0xc800: [0x33, 0x12, 0x09, 0], 0xc810: [0x38, 0x12, 0] } } },
      { name: 'one byte', setup: { registers: { X: 1 }, memory: { 0xc800: [0x15, 0x77], 0xc810: [0x27, 0x13] } }, expect: { registers: { D: 0 }, memory: { 0xc800: [0x42, 0x77] } } },
      { name: 'carry all the way up', setup: { registers: { X: 3 }, memory: { 0xc800: [0x99, 0x99, 0], 0xc810: [0x01, 0, 0] } }, expect: { registers: { D: 0 }, memory: { 0xc800: [0, 0, 1] } } },
    ],
  },
  {
    id: 'bug-days',
    title: 'Bug hunt: days in the month',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'This program should look up the number of days in a month, in a year that is not a leap year. It gives wrong answers.',
    task: ['A holds a month number from 1 (January) to 12 (December).', 'Fix the program so that A ends up holding the number of days in that month.'],
    explanation: 'A wrong answer from a table can come from the code that reads it or from the table itself. Try every month before you believe a fix.',
    starterCode: `        .org $C000
        ; A = month number, 1 to 12
        TAX
        LDA days,X      ; A = days in that month
        RTS
days:   .byte 31,28,31,30,31,30     ; January to June
        .byte 31,31,31,31,30,31     ; July to December
        .byte 0
`,
    uses: ['indexing', 'array-sum'],
    hints: hints(
      ['Work out by hand which byte is read when A is 1.', 'Fixing the code may not be enough. Compare each entry in the table with a calendar.'],
      'Month 1 is at offset 0, so read from days-1. September also needs to be 30.',
      `        .org $C000
        TAX
        LDA days-1,X    ; month 1 is the first entry
        RTS
days:   .byte 31,28,31,30,31,30
        .byte 31,31,30,31,30,31     ; September has 30`,
    ),
    tests: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map((days, i) => (
      { name: `month ${i + 1}`, setup: { registers: { A: i + 1 } }, expect: { registers: { A: days } } }
    )),
  },
]

export default challenges
