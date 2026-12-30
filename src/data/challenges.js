// The challenges: harder tasks that combine what the lessons taught. Each follows the schema in challengeSchema.js
// (guide: docs/challenges.md); every one needs a solution in solutions.js.
import { startWith, hints } from './lessons/helpers.js'

const challenges = [
  {
    id: 'countdown',
    title: 'Liftoff',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'A launch sequence counts down to zero and then makes an announcement.',
    task: ['Print the numbers 10 down to 1, one per line.', 'Then print the word LIFTOFF! on its own line.'],
    explanation: 'A counting loop and a piece of text are two separate jobs that run one after the other.',
    starterCode: startWith('print 10 down to 1, one per line, then LIFTOFF!'),
    uses: ['loop-counter', 'print-string', 'print-number', 'print-char', 'zero-page'],
    hints: hints(
      ['JSR $BDCD changes X, so keep the counter somewhere it cannot reach.', 'Count down in zero page with DEC and BNE.'],
      'Keep the counter in $FB, print it, and end with the word.',
      `        .org $C000
        LDA #10
        STA $FB         ; the counter: printing changes X
loop:   LDX $FB         ; low byte of the number
        LDA #0          ; high byte
        JSR $BDCD
        LDA #13
        JSR $FFD2       ; newline
        DEC $FB
        BNE loop
        LDA #<msg
        LDY #>msg
        JSR $AB1E       ; print the word
        RTS
msg:    .byte "LIFTOFF!",0`,
    ),
    tests: [{ name: 'counts down and launches', expect: { output: '10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nLIFTOFF!' } }],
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
    uses: ['loop-counter', 'accumulate'],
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
    uses: ['loop-counter', 'accumulate', 'compare-branch'],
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
    id: 'even-odd',
    title: 'Even or odd',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Programs often need to know whether a number is even or odd: alternating colours, pairing items, spotting a bad count.',
    task: ['A holds a number.', 'Set X to 1 if the number is even, or to 0 if it is odd.'],
    explanation: 'In binary the lowest bit of a number says whether it is odd (1) or even (0).',
    starterCode: startWith('A already contains a number'),
    uses: ['testing-bits', 'unsigned-compare'],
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
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    difficulty: 'advanced',
    category: 'loops',
    description: 'The classic interview question. X holds the number N to count up to.',
    task: ['For every number from 1 to N (inclusive), print one line.', 'If the number is divisible by 3, print FIZZ.', 'If it is divisible by 5, print BUZZ.', 'If both, print FIZZBUZZ.', 'Otherwise print the number itself.'],
    explanation: 'FizzBuzz combines loops, conditionals and output. The 6502 has no divide instruction, which makes spotting multiples an interesting puzzle.',
    starterCode: startWith('X = N', 'JSR $FFD2 prints A (13 = newline), JSR $AB1E prints text', 'JSR $BDCD prints a number: A = high byte, X = low byte'),
    uses: ['loop-counter', 'compare-branch', 'subroutine', 'print-string', 'print-number', 'zero-page'],
    hints: hints(
      ['A counter that runs down from 3 and starts again tells you when you reach a multiple of 3.', 'The ROM routines change A, X and Y, so keep your counters in $FB to $FE.', 'Print FIZZ and BUZZ separately, so that 15 gets both.'],
      'Two down-counters, one for 3 and one for 5.',
      `        .org $C000
        STX $FC         ; N
        LDA #1
        STA $FB         ; the current number
        LDA #3
        STA $FD         ; counts down to each multiple of 3
        LDA #5
        STA $FE         ; and of 5
loop:   DEC $FD
        BNE not3
        LDA #<fizz
        LDY #>fizz
        JSR $AB1E
not3:   DEC $FE
        BNE not5
        LDA #5
        STA $FE
        LDA #<buzz
        LDY #>buzz
        JSR $AB1E
        JMP eol
not5:   LDA $FD
        BEQ eol         ; FIZZ is already printed
        LDX $FB
        LDA #0
        JSR $BDCD       ; neither: the number
eol:    LDA $FD
        BNE line
        LDA #3
        STA $FD         ; start the next three
line:   LDA #13
        JSR $FFD2
        LDA $FB
        CMP $FC         ; was that N?
        BEQ done
        INC $FB
        JMP loop
done:   RTS
fizz:   .byte "FIZZ",0
buzz:   .byte "BUZZ",0`,
    ),
    tests: [1, 3, 5, 15, 20, 21].map((n) => ({
      name: `N = ${n}`,
      setup: { registers: { X: n } },
      expect: { output: Array.from({ length: n }, (_, i) => ((i + 1) % 3 ? '' : 'FIZZ') + ((i + 1) % 5 ? '' : 'BUZZ') || String(i + 1)).join('\n') },
    })),
  },
  {
    id: 'fill-memory',
    title: 'Paint the Memory',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Clearing a screen or preparing a buffer means writing one value over a run of bytes.',
    task: ['$FB and $FC hold an address, X holds a count (at least 1) and A holds a value.', 'Write the value into X consecutive bytes of memory, starting at that address.', 'Do not touch any byte beyond those.'],
    explanation: 'A 6502 passes an address to code as a pointer: two bytes in zero page, low byte first.',
    starterCode: startWith('$FB/$FC = address, X = count, A = value'),
    uses: ['indirect-y', 'array-sum', 'field-pointers'],
    hints: hints(
      ['Y can index from the pointer while X counts.', 'STA ($FB),Y writes through the pointer.'],
      'Store, move on, count down.',
      `        .org $C000
        LDY #0
loop:   STA ($FB),Y     ; write through the pointer
        INY
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'fill 5 bytes', setup: { registers: { A: 7, X: 5 }, memory: { 0xfb: [0, 200], 0xc800: [0, 0, 0, 0, 0, 9] } }, expect: { memory: { 0xc800: [7, 7, 7, 7, 7, 9] } } },
      { name: 'fill 1 byte', setup: { registers: { A: 3, X: 1 }, memory: { 0xfb: [0, 201], 0xc900: [0, 8] } }, expect: { memory: { 0xc900: [3, 8] } } },
    ],
  },
  {
    id: 'sum-array',
    title: 'Array Total',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'An array of bytes is stored in memory.',
    task: ['$FB and $FC hold the address of the first element and X holds the number of elements (at least 1).', 'Leave the sum of all the elements in A.', 'The total never exceeds 255.'],
    explanation: 'Arrays are just consecutive bytes in memory, and a program reaches them through addresses.',
    starterCode: startWith('$FB/$FC = array address, X = length'),
    uses: ['indirect-y', 'array-sum', 'accumulate'],
    hints: hints(
      ['Start the total at 0 and add one element on each pass.', 'ADC ($FB),Y adds the byte at the pointer plus Y.'],
      'Add through the pointer, counting down in X.',
      `        .org $C000
        LDY #0
        LDA #0
loop:   CLC
        ADC ($FB),Y
        INY
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'five numbers', setup: { registers: { X: 5 }, memory: { 0xfb: [0, 200], 0xc800: [1, 2, 3, 4, 5] } }, expect: { registers: { A: 15 } } },
      { name: 'three numbers', setup: { registers: { X: 3 }, memory: { 0xfb: [0, 200], 0xc800: [10, 20, 30] } }, expect: { registers: { A: 60 } } },
      { name: 'one number', setup: { registers: { X: 1 }, memory: { 0xfb: [0, 200], 0xc800: [99] } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'largest-in-array',
    title: 'King of the Array',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'An array of unsigned bytes is stored in memory.',
    task: ['$FB and $FC hold the address of the first element and X holds the number of elements (at least 1).', 'Leave the largest element in A.'],
    explanation: 'Searching an array for an extreme value combines a loop over memory with a comparison on every element.',
    starterCode: startWith('$FB/$FC = array address, X = length'),
    uses: ['indirect-y', 'max-min'],
    hints: hints(
      ['Keep the largest so far in A, starting at 0.', 'CMP ($FB),Y compares it with an element without moving either.'],
      'Replace A whenever an element is bigger.',
      `        .org $C000
        LDY #0
        LDA #0          ; the best so far
loop:   CMP ($FB),Y
        BCS keep        ; not bigger
        LDA ($FB),Y
keep:   INY
        DEX
        BNE loop
        RTS`,
    ),
    tests: [
      { name: 'mixed values', setup: { registers: { X: 4 }, memory: { 0xfb: [0, 200], 0xc800: [3, 9, 2, 7] } }, expect: { registers: { A: 9 } } },
      { name: 'single value', setup: { registers: { X: 1 }, memory: { 0xfb: [0, 200], 0xc800: [5] } }, expect: { registers: { A: 5 } } },
      { name: 'large value', setup: { registers: { X: 3 }, memory: { 0xfb: [0, 200], 0xc800: [1, 200, 3] } }, expect: { registers: { A: 200 } } },
      { name: 'largest last', setup: { registers: { X: 3 }, memory: { 0xfb: [0, 200], 0xc800: [1, 2, 250] } }, expect: { registers: { A: 250 } } },
    ],
  },
  {
    id: 'count-zeros',
    title: 'Zero Hunt',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Counting how often something appears is a common job on a block of data.',
    task: ['$FB and $FC hold the address of the first element and X holds the number of elements (at least 1).', 'Leave the number of elements equal to zero in Y.'],
    explanation: 'A count starts at nothing and grows each time the thing you want is found.',
    starterCode: startWith('$FB/$FC = array address, X = length'),
    uses: ['indirect-y', 'array-sum', 'compare-branch'],
    hints: hints(
      ['Y is needed for the answer at the end, so keep the count in zero page while Y indexes.', 'LDA sets Z, so no compare is needed to spot a zero.'],
      'Index with Y, count in $FD, and load the count at the end.',
      `        .org $C000
        LDY #0
        STY $FD         ; zeros found
loop:   LDA ($FB),Y
        BNE skip        ; not zero
        INC $FD
skip:   INY
        DEX
        BNE loop
        LDY $FD         ; the answer
        RTS`,
    ),
    tests: [
      { name: 'three zeros', setup: { registers: { X: 5 }, memory: { 0xfb: [0, 200], 0xc800: [0, 5, 0, 7, 0] } }, expect: { registers: { Y: 3 } } },
      { name: 'no zeros', setup: { registers: { X: 3 }, memory: { 0xfb: [0, 200], 0xc800: [1, 2, 3] } }, expect: { registers: { Y: 0 } } },
      { name: 'all zeros', setup: { registers: { X: 4 }, memory: { 0xfb: [0, 200], 0xc800: [0, 0, 0, 0] } }, expect: { registers: { Y: 4 } } },
      { name: 'one element', setup: { registers: { X: 1 }, memory: { 0xfb: [0, 200], 0xc800: [0] } }, expect: { registers: { Y: 1 } } },
    ],
  },
  {
    id: 'string-length',
    title: 'How Long Is a String?',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Text is usually stored with a zero byte to mark where it ends, so its length has to be counted.',
    task: ['$FB and $FC hold the address of the first character.', 'Leave the length of the string (not counting the zero byte) in Y.', 'The string is shorter than 256 characters.'],
    explanation: 'Nothing records the length of such a string. Only the zero shows where it stops.',
    starterCode: startWith('$FB/$FC = string address, terminated by a 0 byte'),
    uses: ['indirect-y', 'strings'],
    hints: hints(
      ['Walk along the string until you read a 0.', 'Y can be both the index and the length.'],
      'Step Y until the byte at the pointer plus Y is 0.',
      `        .org $C000
        LDY #0
loop:   LDA ($FB),Y
        BEQ done        ; reached the 0
        INY
        JMP loop
done:   RTS`,
    ),
    tests: [
      { name: 'HELLO', setup: { memory: { 0xfb: [0, 200], 0xc800: [72, 69, 76, 76, 79, 0] } }, expect: { registers: { Y: 5 } } },
      { name: 'empty', setup: { memory: { 0xfb: [0, 200], 0xc800: [0] } }, expect: { registers: { Y: 0 } } },
      { name: 'another address', setup: { memory: { 0xfb: [16, 201], 0xc910: [65, 66, 0] } }, expect: { registers: { Y: 2 } } },
    ],
  },
  {
    id: 'swap-registers',
    title: 'Switcheroo',
    difficulty: 'beginner',
    category: 'basics',
    description: 'X and Y hold different values.',
    task: ['Swap the values of X and Y.', 'You may use A and $FB as scratch space.'],
    explanation: 'Overwriting a register destroys what it held, so the order of your copies matters. The 6502 has no instruction that copies X to Y directly.',
    starterCode: startWith('X and Y contain values'),
    uses: ['copying-registers', 'zero-page'],
    hints: hints(
      ['A value must wait somewhere safe while the other one moves.', 'TXA and STY keep both values, one in A and one in memory.'],
      'One value waits in A and the other in $FB.',
      `        .org $C000
        TXA             ; A = old X
        STY $FB         ; $FB = old Y
        LDX $FB         ; X = old Y
        TAY             ; Y = old X
        RTS`,
    ),
    tests: [[1, 2], [255, 0]].map(([x, y]) => ({
      name: `${x} and ${y}`,
      setup: { registers: { X: x, Y: y } },
      expect: { registers: { X: y, Y: x } },
    })),
  },
  {
    id: 'reverse-string',
    title: 'Mirror, Mirror',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A row of bytes is stored in memory. Turn it back to front.',
    task: ['$FB and $FC hold the address of the first byte and X holds the number of bytes (1 to 100).', 'Reverse the order of those bytes in memory.', 'Do not touch any byte outside them.'],
    explanation: 'Memory can be read and written in any order.',
    starterCode: startWith('$FB/$FC = address of the bytes, X = how many'),
    uses: ['indirect-y', 'array-sum', 'stack', 'field-pointers'],
    hints: hints(
      ['The last value pushed on the stack is the first one pulled.', 'Push every byte, then pull them back from the start.'],
      'The stack reverses the order for you.',
      `        .org $C000
        STX $FD         ; keep the count
        LDY #0
save:   LDA ($FB),Y
        PHA             ; push each byte
        INY
        DEX
        BNE save
        LDY #0
        LDX $FD
back:   PLA             ; the last one comes out first
        STA ($FB),Y
        INY
        DEX
        BNE back
        RTS`,
    ),
    tests: [[[72, 69, 76, 76, 79], 200], [[1, 2, 3, 4], 201], [[7], 202]].map(([data, page]) => ({
      name: `${data.length} byte(s)`,
      setup: { registers: { X: data.length }, memory: { 0xfb: [0, page], [page * 256]: [...data, 238] } },
      expect: { memory: { [page * 256]: [...[...data].reverse(), 238] } },
    })),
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
    uses: ['unsigned-compare', 'subtracting', 'zero-page', 'while-loops'],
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
    id: 'big-multiply',
    title: 'Big Multiply',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Multiplying two bytes can give an answer that needs sixteen bits.',
    task: ['X and Y each hold a number from 0 to 255.', 'Store X multiplied by Y as a 16-bit number at $C800 (low byte) and $C801 (high byte).'],
    explanation: 'The largest answer is 255 * 255 = 65025, which does not fit in a byte. The 6502 has no multiply instruction.',
    starterCode: startWith('X and Y contain numbers from 0 to 255'),
    uses: ['sixteen-bit', 'loop-counter', 'compare-branch'],
    hints: hints(
      ['Add one number to a 16-bit total, as many times as the other says.', 'A carry out of the low byte must go into the high byte. Either number may be 0.'],
      'Repeated addition into a 16-bit total.',
      `        .org $C000
        STX $FB         ; the number to add
        LDA #0
        STA $C800       ; total = 0
        STA $C801
        TYA
        BEQ done        ; nothing to add
loop:   CLC
        LDA $C800
        ADC $FB
        STA $C800
        BCC next
        INC $C801       ; carry into the high byte
next:   DEY
        BNE loop
done:   RTS`,
    ),
    tests: [[3, 4], [200, 200], [255, 255], [0, 77], [9, 0], [1, 255]].map(([x, y]) => ({
      name: `${x} * ${y}`,
      setup: { registers: { X: x, Y: y }, memory: { 0xc800: [170, 170] } },
      expect: { memory: { 0xc800: [(x * y) & 255, (x * y) >> 8] } },
    })),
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
    uses: ['loop-counter', 'accumulate', 'print-number', 'print-char', 'zero-page'],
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
    uses: ['while-loops', 'nested-loops', 'compare-branch', 'unsigned-compare'],
    hints: hints(
      ['Try every divisor from 2 up to one less than the number. If one divides exactly, the number is not prime.', 'To test a divisor, subtract it from the number over and over until the number is smaller than the divisor. A remainder of 0 means it divides exactly.'],
      'Trial division, with the remainder found by repeated subtraction.',
      `        .org $C000
        STA $FB         ; the number being tested
        LDX #2          ; the divisor to try
try:    CPX $FB
        BEQ prime       ; tried everything below the number
        STX $FC
        LDA $FB
rem:    CMP $FC
        BCC remdone     ; A < divisor: A is the remainder
        SEC
        SBC $FC
        JMP rem
remdone: CMP #0
        BEQ composite   ; divides exactly
        INX
        JMP try
prime:  LDX #1
        RTS
composite:
        LDX #0
        RTS`,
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
    id: 'record-total',
    title: 'Stock Take',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'How many items are on the shelves altogether?',
    task: ['Create a block called stock holding three records, each three bytes: an id, a quantity and a price. The records are (1, 5, 100), (2, 7, 50) and (3, 0, 10).', 'Put the sum of all the quantities (the second byte of each record) into A. The total fits in a byte.'],
    explanation: 'Records follow one another in memory with no gaps between them.',
    starterCode: startWith('define the block stock (id, quantity, price) after RTS'),
    uses: ['records', 'record-lists'],
    hints: hints(
      ['X can hold the offset of the current record.', 'stock+1,X is the quantity of the record that starts at X.'],
      'Add the quantity of each record, three bytes apart.',
      `        .org $C000
        LDX #0
        LDA #0
loop:   CLC
        ADC stock+1,X   ; this record's quantity
        INX
        INX
        INX             ; the next record
        CPX #9
        BNE loop
        RTS
stock:  .byte 1,5,100
        .byte 2,7,50
        .byte 3,0,10`,
    ),
    tests: [
      { name: 'the shop stock', expect: { registers: { A: 12 } } },
      { name: 'one of each', setup: { memory: { stock: [1, 1, 9, 2, 1, 9, 3, 1, 9] } }, expect: { registers: { A: 3 } } },
      { name: 'empty shelves', setup: { memory: { stock: [1, 0, 9, 2, 0, 9, 3, 0, 9] } }, expect: { registers: { A: 0 } } },
      { name: 'total of 255', setup: { memory: { stock: [1, 100, 0, 2, 100, 0, 3, 55, 0] } }, expect: { registers: { A: 255 } } },
    ],
  },
  {
    id: 'direction-table',
    title: 'Steer with a Table',
    difficulty: 'intermediate',
    category: 'conditionals',
    description: 'Turn a direction number into a move on a grid.',
    task: ['A holds a direction: 0 is up, 1 is down, 2 is left and 3 is right.', 'The bytes at $C800 and $C801 hold an x position and a y position.', 'Move one step: up subtracts 1 from y, down adds 1 to y, left subtracts 1 from x and right adds 1 to x.'],
    explanation: 'Games and menus use a table of routines to turn a small number (a key, a command) into an action.',
    starterCode: startWith('A = direction (0 up, 1 down, 2 left, 3 right)', '$C800 = x, $C801 = y'),
    uses: ['jump-tables', 'inc-dec'],
    hints: hints(
      ['Each direction can have its own few lines of code.', 'A table of their addresses lets A choose one. Each address is 2 bytes.'],
      'Look up the address and jump to it.',
      `        .org $C000
        ASL A
        TAX
        LDA table,X
        STA $FB
        LDA table+1,X
        STA $FC
        JMP ($FB)
table:  .word up,down,left,right
up:     DEC $C801
        RTS
down:   INC $C801
        RTS
left:   DEC $C800
        RTS
right:  INC $C800
        RTS`,
    ),
    tests: [['up', 10, 19], ['down', 10, 21], ['left', 9, 20], ['right', 11, 20]].map(([name, x, y], a) => ({
      name,
      setup: { registers: { A: a }, memory: { 0xc800: [10, 20] } },
      expect: { memory: { 0xc800: [x, y] } },
    })),
  },
]

export default challenges
