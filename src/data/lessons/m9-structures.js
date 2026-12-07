import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'sixteen-bit',
    title: '16-bit numbers',
    module: 'Data structures',
    intro: 'Add numbers bigger than 255 by adding the low bytes, then the high bytes with the carry.',
    content: [
      { type: 'text', text: 'A byte only reaches 255. For bigger numbers you use two bytes, low byte first (little-endian). To add two 16-bit numbers, add the low bytes, then add the high bytes: the carry from the first addition flows into the second, because `ADC` adds it. So `CLC` once, at the start, and no second `CLC`.' },
      { type: 'compare', high: 'total = a + b', asm: '        CLC\n        LDA $C800\n        ADC $C802\n        STA $C804\n        LDA $C801\n        ADC $C803\n        STA $C805' },
      {
        type: 'code',
        code: `        .org $C000
        CLC             ; only once
        LDA first       ; low bytes
        ADC second
        STA total
        LDA first+1     ; high bytes, plus the carry
        ADC second+1
        STA total+1     ; 500 + 300 = 800
        RTS
first:  .word 500
second: .word 300
total:  .res 2`,
      },
    ],
    task: ['Two 16-bit numbers are stored at $C800 and $C802 (low byte first).', 'Store their 16-bit sum at $C804 (low byte first).'],
    starterCode: startWith('the numbers are at $C800 and $C802; put the sum at $C804'),
    hints: hints(
      ['Add the low bytes first, then the high bytes. Each number\'s high byte is the next address after its low byte.', 'Clear the carry once, before the first ADC, and do not clear it between the two additions.'],
      'Low bytes, then high bytes with the carry carried over.',
      `        .org $C000
        CLC
        LDA $C800       ; low bytes
        ADC $C802
        STA $C804
        LDA $C801       ; high bytes
        ADC $C803
        STA $C805
        RTS`,
    ),
    tests: [
      { name: '500 + 300', setup: { memory: { 0xc800: [0xf4, 0x01, 0x2c, 0x01] } }, expect: { memory: { 0xc804: [0x20, 0x03] } } },
      { name: 'carry between bytes', setup: { memory: { 0xc800: [0xff, 0x00, 0x01, 0x00] } }, expect: { memory: { 0xc804: [0x00, 0x01] } } },
      { name: '1000 + 2000', setup: { memory: { 0xc800: [0xe8, 0x03, 0xd0, 0x07] } }, expect: { memory: { 0xc804: [0xb8, 0x0b] } } },
    ],
  },
  {
    id: 'bcd',
    title: 'Decimal mode: SED and CLD',
    module: 'Data structures',
    intro: 'The 6502 can add and subtract in decimal. In decimal mode each hex digit is a decimal digit.',
    content: [
      { type: 'text', text: 'Binary-coded decimal (BCD) stores each decimal digit in four bits, so the number 47 is the byte `$47`. Scores and clocks use it because printing a BCD byte needs no division. The 6502 has a decimal mode: after `SED` ("set decimal"), `ADC` and `SBC` treat bytes as BCD and give a BCD answer, and `CLD` switches back to normal. Decimal mode stays on until you clear it.' },
      {
        type: 'code',
        code: `        .org $C000
        SED             ; decimal mode on
        CLC
        LDA #$19
        ADC #$28        ; 19 + 28 = 47
        CLD             ; decimal mode off again
        RTS             ; A = $47`,
      },
      { type: 'tip', text: 'Always `CLD` when you are done. A program that leaves decimal mode on will give wrong answers in whatever code runs next. The carry is set when the sum goes past 99.' },
    ],
    task: ['The bytes at $C800 and $C801 hold two BCD numbers (each from 00 to 99).', 'Leave their BCD sum in A, with the carry set if it went past 99. Leave decimal mode off.'],
    starterCode: startWith('BCD numbers at $C800 and $C801'),
    hints: hints(
      ['Turn decimal mode on before the addition and off after it.', 'Clear the carry before ADC as usual. CLD does not change the carry.'],
      'SED, CLC, LDA, ADC, CLD.',
      `        .org $C000
        SED
        CLC
        LDA $C800
        ADC $C801
        CLD
        RTS`,
    ),
    tests: [
      { name: '19 + 28', setup: { memory: { 0xc800: [0x19, 0x28] } }, expect: { registers: { A: 0x47, C: 0, D: 0 } } },
      { name: '99 + 01', setup: { memory: { 0xc800: [0x99, 0x01] } }, expect: { registers: { A: 0x00, C: 1, D: 0 } } },
      { name: '58 + 46', setup: { memory: { 0xc800: [0x58, 0x46] } }, expect: { registers: { A: 0x04, C: 1, D: 0 } } },
    ],
  },
  {
    id: 'records',
    title: 'Records: fields at a fixed offset',
    module: 'Data structures',
    intro: 'Group related bytes into a record, and step through an array of them with a fixed stride.',
    content: [
      { type: 'text', text: 'A record is several bytes stored together that belong to one thing: say a monster\'s type, health and attack. An array of records repeats the same layout, so the health of record 0 is at offset 1, of record 1 at offset 4 (if each is 3 bytes), and so on. Keep X pointing at the start of the current record and read a field with `LDA table+1,X`, where the `+1` is the field\'s offset. Move to the next record by adding the record size to X.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0          ; start of record 0
        LDA monsters+1,X ; its health: 30
        INX
        INX
        INX             ; 3 bytes per record
        LDA monsters+1,X ; the next one's health: 45
        RTS
monsters:
        .byte 1,30,5    ; type, health, attack
        .byte 2,45,9`,
      },
    ],
    task: ['The array at label stock has Y records of 3 bytes each: item number, quantity, price.', 'Y holds the number of records (at least 1). Leave the sum of all the quantities (second byte of each) in A. The total never exceeds 255.'],
    starterCode: '        .org $C000\n\n        ; Y holds the number of records\n\n        RTS\nstock:  .res 15\n',
    hints: hints(
      ['Use X as the byte offset of the current record, stepping 3 at a time, and Y as the count of records left.', 'LDA stock+1,X reads the quantity. Keep the total in A by adding with ADC stock+1,X.'],
      'ADC stock+1,X adds the quantity; three INX move to the next record.',
      `        .org $C000
        LDX #0
        LDA #0
        CLC
loop:   ADC stock+1,X   ; add this record's quantity
        INX
        INX
        INX             ; next record
        DEY
        BNE loop
        RTS
stock:  .res 15`,
    ),
    tests: [
      { name: 'three records', setup: { registers: { Y: 3 }, memory: { stock: [1, 5, 100, 2, 10, 50, 3, 20, 7] } }, expect: { registers: { A: 35 } } },
      { name: 'one record', setup: { registers: { Y: 1 }, memory: { stock: [9, 77, 1] } }, expect: { registers: { A: 77 } } },
    ],
  },
  {
    id: 'linked-queue',
    title: 'A queue as a linked list',
    module: 'Data structures',
    intro: 'Let each item say where the next one is, and you can remove the first without moving the others.',
    content: [
      { type: 'text', text: 'In an array, removing the first element means shifting all the rest. A linked list stores in each item, called a node, the address of the next one. Here a node is a two-byte link followed by one byte of data, and a link of 0 means there is no next node. A queue keeps two addresses: `queue_head`, the first node, and `queue_tail`, the last. New items join at the tail and leave from the head.' },
      { type: 'text', text: 'To follow a link, copy it into a zero page pointer and read through it with `LDA ($FB),Y`. This program walks from the head and prints each job number:' },
      {
        type: 'code',
        code: `        .org $C000
        LDA queue_head
        STA $FB
        LDA queue_head+1
        STA $FC
next:   LDA $FB
        ORA $FC         ; is the link 0?
        BEQ done
        LDY #2
        LDA ($FB),Y     ; this job's number
        CLC
        ADC #'0'
        JSR $FFD2       ; prints 7, 8, 9
        LDY #0
        LDA ($FB),Y     ; low byte of the link
        TAX
        INY
        LDA ($FB),Y     ; high byte
        STA $FC
        STX $FB         ; move to the next node
        JMP next
done:   RTS
queue_head: .word job_a     ; the front of the queue
job_a:      .word job_b     ; link to the next job
            .byte 7
job_b:      .word job_c
            .byte 8
job_c:      .word 0         ; 0: nothing follows
            .byte 9`,
        prints: '789',
      },
      { type: 'tip', text: 'To remove the front node, copy its link into `queue_head`. If that link is 0 the queue is now empty, so set `queue_tail` to 0 as well, or it still points at the node you removed.' },
      { type: 'text', text: 'Joining works at the other end. The new node gets a link of 0, the old tail\'s link is pointed at it, and `queue_tail` moves to it. If the queue was empty there is no old tail, so the new node becomes the head as well. This program joins two jobs to an empty queue:' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #<job_a
        LDX #>job_a
        JSR enqueue
        LDA #<job_b
        LDX #>job_b
        JSR enqueue
        LDA queue_head
        STA $FB
        LDA queue_head+1
        STA $FC
        JSR show        ; prints 7
        LDA queue_tail
        STA $FB
        LDA queue_tail+1
        STA $FC
        JSR show        ; prints 8
        RTS

show:   LDY #2
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2
        RTS

enqueue:                ; A = low byte, X = high byte of the new node
        STA $FD
        STX $FE
        LDY #0
        TYA
        STA ($FD),Y     ; its link is 0: nothing follows
        INY
        STA ($FD),Y
        LDA queue_tail
        STA $FB
        LDA queue_tail+1
        STA $FC
        ORA $FB         ; was the queue empty?
        BEQ first
        LDY #0
        LDA $FD
        STA ($FB),Y     ; the old tail links to the new node
        INY
        LDA $FE
        STA ($FB),Y
        JMP joined
first:  LDA $FD
        STA queue_head
        LDA $FE
        STA queue_head+1
joined: LDA $FD
        STA queue_tail
        LDA $FE
        STA queue_tail+1
        RTS

queue_head: .word 0         ; empty to begin with
queue_tail: .word 0
job_a:      .word 0
            .byte 7
job_b:      .word 0
            .byte 8`,
        prints: '78',
      },
    ],
    task: ['Write a subroutine called dequeue. It removes the front job and returns its number in A. If the queue is empty it returns 0.', 'Call it four times and store the four answers in the four bytes called served.'],
    starterCode: `        .org $C000

        ; call dequeue four times, storing A in served

        RTS

queue_head: .word job_a     ; the front of the queue
queue_tail: .word job_c     ; the back of the queue
job_a:      .word job_b     ; link to the next job
num_a:      .byte 7         ; this job's number
job_b:      .word job_c
num_b:      .byte 8
job_c:      .word 0         ; 0: nothing follows
num_c:      .byte 9
served:     .res 4
`,
    requires: { call: { label: 'dequeue', min: 4 } },
    hints: hints(
      ['Start dequeue by copying queue_head into $FB/$FC and testing both bytes for 0 with ORA.', 'Read the two link bytes through the pointer into queue_head. The job number is at offset 2.', 'If the new head is 0, store 0 in both bytes of queue_tail too. Do that before you load the number into A.'],
      'dequeue moves the head to the next node, clears the tail when the queue empties and returns the number.',
      `        .org $C000
        JSR dequeue
        STA served
        JSR dequeue
        STA served+1
        JSR dequeue
        STA served+2
        JSR dequeue
        STA served+3
        RTS

dequeue:
        LDA queue_head
        STA $FB
        LDA queue_head+1
        STA $FC
        ORA $FB         ; empty? then A is already 0
        BEQ empty
        LDY #0
        LDA ($FB),Y
        STA queue_head  ; the next node
        INY
        LDA ($FB),Y
        STA queue_head+1
        ORA queue_head
        BNE number
        STA queue_tail  ; now empty: clear the tail (A is 0)
        STA queue_tail+1
number: LDY #2
        LDA ($FB),Y
empty:  RTS

queue_head: .word job_a     ; the front of the queue
queue_tail: .word job_c     ; the back of the queue
job_a:      .word job_b     ; link to the next job
num_a:      .byte 7         ; this job's number
job_b:      .word job_c
num_b:      .byte 8
job_c:      .word 0         ; 0: nothing follows
num_c:      .byte 9
served:     .res 4`,
    ),
    tests: [
      { name: 'three jobs, then empty', expect: { memory: { served: [7, 8, 9, 0], queue_head: [0, 0], queue_tail: [0, 0] } } },
      { name: 'other job numbers', setup: { memory: { num_a: [41], num_b: [42], num_c: [43] } }, expect: { memory: { served: [41, 42, 43, 0] } } },
      {
        name: 'a longer queue: four served, two still waiting',
        setup: {
          memory: {
            queue_head: [0x00, 0xc8], queue_tail: [0x0f, 0xc8],
            0xc800: [0x03, 0xc8, 11, 0x06, 0xc8, 12, 0x09, 0xc8, 13, 0x0c, 0xc8, 14, 0x0f, 0xc8, 15, 0x00, 0x00, 16],
          },
        },
        expect: { memory: { served: [11, 12, 13, 14], queue_head: [0x0c, 0xc8], queue_tail: [0x0f, 0xc8] } },
      },
      { name: 'empty from the start', setup: { memory: { queue_head: [0, 0], queue_tail: [0, 0], served: [9, 9, 9, 9], 0: [0x2f, 0x37, 0x55] } }, expect: { memory: { served: [0, 0, 0, 0] } } },
    ],
  },
]
