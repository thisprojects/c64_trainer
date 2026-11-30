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
      `        * = $C000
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
      `        * = $C000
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
      `        * = $C000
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
    starterCode: '        * = $C000\n\n        ; print 987654321LIFTOFF and a newline\n\n        RTS\nmsg:    .byte "LIFTOFF",13,0\n',
    uses: ['loop-counter', 'strings', 'inc-dec'],
    hints: hints(
      ['Count X down from 9. The counter is a number; the screen needs a character.', 'Add the code for "0" to the number to get its digit. Then print the message with a second loop; its newline is already in the data.'],
      'One loop for the digits, one for the text.',
      `        * = $C000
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
      `        * = $C000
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
      `        * = $C000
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
      `        * = $C000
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
    starterCode: '        * = $C000\n\n        ; X holds the length of the table\n\n        RTS\ntable:  .res 10\n',
    uses: ['array-sum', 'compare-branch', 'inc-dec'],
    hints: hints(
      ['Walk the table with X. Count the zeros in Y.', 'LDA sets Z when the byte is 0, so BNE can skip the INY for non-zero bytes.'],
      'Load, BNE past INY, count down.',
      `        * = $C000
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
    starterCode: '        * = $C000\n\n        ; leave the length of msg in X\n\n        RTS\nmsg:    .byte "RETRO",0\n',
    uses: ['strings', 'inc-dec'],
    hints: hints(
      ['Use X as both the index and the answer.', 'LDA msg,X reads the byte; stop when it is zero, otherwise INX and look again.'],
      'X counts up until the load finds a 0.',
      `        * = $C000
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
      `        * = $C000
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
    starterCode: '        * = $C000\n\n        ; X holds the length of the table\n\n        RTS\ntable:  .res 100\n',
    uses: ['sixteen-bit', 'array-sum', 'inc-dec-memory'],
    hints: hints(
      ['Keep the 16-bit total in memory at $C900/$C901 and clear it first.', 'For each element: add it to the low byte; if that sets the carry, add 1 to the high byte.'],
      'ADC into the low byte, and INC the high byte when the carry is set.',
      `        * = $C000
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
      `        * = $C000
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
      `        * = $C000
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
      `        * = $C000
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
]

export default challenges
