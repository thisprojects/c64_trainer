import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'indirect-y',
    title: 'Pointers',
    module: 'Data structures',
    intro: 'A pointer is an address that tells you where a value is.',
    content: [
      { type: 'text', text: 'The 6502 keeps a pointer in two zero page bytes, low byte first. `($FB),Y` means the byte at the address held in `$FB` and `$FC`, plus Y. `.byte 10,20,30` stores three bytes side by side.' },
      { type: 'text', text: '1. Store the low byte of the address with `LDA #<numbers` and `STA $FB`.\n2. Store the high byte with `LDA #>numbers` and `STA $FC`.\n3. Set Y to 0 with `LDY`.\n4. Read with `LDA ($FB),Y`.\n5. Move on with `INY`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #<numbers
        STA $FB
        LDA #>numbers
        STA $FC         ; $FB/$FC point at the 10
        LDY #0
        LDA ($FB),Y     ; A = 10
        INY
        CLC
        ADC ($FB),Y     ; A = 30
        RTS
numbers: .byte 10,20,30`,
      },
    ],
    task: ['Make `prices` holding 5, 10, 15 and 20.', 'Add them up through a pointer. Leave the total in A.'],
    starterCode: startWith('make prices with .byte after RTS'),
    hints: hints(
      ['Point $FB and $FC at prices first.', 'Raise Y with INY before each further ADC.'],
      'Four reads through the pointer.',
      `        .org $C000
        LDA #<prices
        STA $FB
        LDA #>prices
        STA $FC
        LDY #0
        LDA ($FB),Y
        INY
        CLC
        ADC ($FB),Y     ; 5 + 10
        INY
        CLC
        ADC ($FB),Y     ; + 15
        INY
        CLC
        ADC ($FB),Y     ; + 20
        RTS
prices: .byte 5,10,15,20`,
    ),
    tests: [
      { name: '5,10,15,20 gives 50', expect: { registers: { A: 50 }, memory: { prices: [5, 10, 15, 20] } } },
      { name: '1,2,3,4 gives 10', setup: { memory: { prices: [1, 2, 3, 4] } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'indexing',
    title: 'Arrays',
    module: 'Data structures',
    intro: 'An array is a row of values that you reach by position.',
    content: [
      { type: 'text', text: 'Each value is an element, and its index is its position, counting from 0. `table,X` means the byte X places after `table`. This is called indexed addressing.' },
      { type: 'text', text: '1. Put the index in X with `LDX`.\n2. Read the element with `LDA table,X`.\n3. Change it.\n4. Store it with `STA table,X`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #2          ; the index we want
        LDA table,X     ; A = 30
        CLC
        ADC #1
        STA table,X     ; the array now holds 10,20,31,40
        RTS
table:  .byte 10,20,30,40`,
      },
      { type: 'tip', text: 'An array of 4 elements has indexes 0 to 3. A bigger index reads whatever comes after it.' },
    ],
    task: ['Make `scores` holding 10, 20, 30, 40 and 50.', 'X holds an index from 0 to 4.', 'Add 5 to that element.'],
    starterCode: startWith('X contains an index from 0 to 4'),
    hints: hints(
      ['X already holds the index.', 'Load scores,X, add 5, then store it back.'],
      'Read, add, write.',
      `        .org $C000
        LDA scores,X
        CLC
        ADC #5
        STA scores,X
        RTS
scores: .byte 10,20,30,40,50`,
    ),
    tests: [0, 2, 4].map((x) => ({
      name: `index ${x}`,
      setup: { registers: { X: x } },
      expect: { memory: { scores: [10, 20, 30, 40, 50].map((v, i) => (i === x ? v + 5 : v)) } },
    })),
  },
  {
    id: 'array-sum',
    title: 'Looping over an array',
    module: 'Data structures',
    intro: 'A loop can visit every element of an array.',
    content: [
      { type: 'text', text: 'X is the index, and it goes up by one each pass. Adding `\'0\'` turns a digit into its character.' },
      { type: 'text', text: '`*` means the address of the line it is on. The `count` line comes straight after the list, so there `*` is the address just past its last byte. Subtracting `list`, the address of the first byte, leaves the length of the array.' },
      { type: 'text', text: 'Say `list` is at `$C100`. Its three bytes end just before `$C103`, so `* - list` is `$C103 - $C100`, which is 3.' },
      { type: 'text', text: '1. Set the index with `LDX #0`.\n2. Read `list,X`.\n3. Work on the value.\n4. Move on with `INX`.\n5. Repeat with `CPX` and `BNE`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
next:   LDA list,X
        CLC
        ADC #'0'        ; digit to character
        JSR $FFD2
        INX
        CPX #count      ; 3 elements
        BNE next
        RTS
list:   .byte 7,8,9
count   = * - list      ; counted by the assembler`,
        prints: '789',
      },
    ],
    task: ['Make `values` holding 3, 5, 7, 9 and 11.', 'Double every element where it is.'],
    starterCode: startWith('make values with .byte after RTS'),
    hints: hints(
      ['Load each element, double it with ASL A, and store it back.', 'There are five elements, so stop when X reaches 5.'],
      'Read, double, write, five times.',
      `        .org $C000
        LDX #0
loop:   LDA values,X
        ASL A           ; double
        STA values,X
        INX
        CPX #5
        BNE loop
        RTS
values: .byte 3,5,7,9,11`,
    ),
    tests: [
      { name: '3,5,7,9,11', expect: { memory: { values: [6, 10, 14, 18, 22] } } },
      { name: 'other values', setup: { memory: { values: [100, 0, 5, 7, 127, 9] } }, expect: { memory: { values: [200, 0, 10, 14, 254, 9] } } },
    ],
  },
  {
    id: 'array-terminator',
    title: 'End markers',
    module: 'Data structures',
    intro: 'A 0 at the end of an array shows a loop where to stop.',
    content: [
      { type: 'text', text: 'With an end marker you do not need to count the elements. So 0 cannot be an ordinary element. `LDA` sets the Zero flag itself, so you can branch straight after it.' },
      { type: 'text', text: '1. Set the index with `LDX #0`.\n2. Read with `LDA list,X`.\n3. Stop with `BEQ done` if it is 0.\n4. Otherwise use it.\n5. Add 1 with `INX` and jump back.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
next:   LDA list,X      ; sets Zero if it is 0
        BEQ done        ; 0 is the end of the array
        CLC
        ADC #'0'
        JSR $FFD2
        INX
        JMP next
done:   RTS
list:   .byte 7,8,9,0`,
        prints: '789',
      },
    ],
    task: ['Make `nums` holding 4, 9, 15, 2 and then 0.', 'Add them up.', 'Leave the total in a variable `total`.'],
    starterCode: startWith('make nums and total with .byte after RTS'),
    hints: hints(
      ['Start total at 0, and add each element to it.', 'Load the element, stop if it is 0, then add total and store the result.'],
      'Add until the marker.',
      `        .org $C000
        LDX #0
next:   LDA nums,X
        BEQ done        ; the marker
        CLC
        ADC total
        STA total
        INX
        JMP next
done:   RTS
nums:   .byte 4,9,15,2,0
total:  .byte 0`,
    ),
    tests: [
      { name: '4,9,15,2 adds up to 30', expect: { memory: { total: [30] } } },
      { name: 'an empty array', setup: { memory: { nums: [0] } }, expect: { memory: { total: [0] } } },
      { name: 'stops at the first 0', setup: { memory: { nums: [5, 5, 0, 9, 9] } }, expect: { memory: { total: [10] } } },
    ],
  },
  {
    id: 'strings',
    title: 'Strings',
    module: 'Data structures',
    intro: 'A string is an array of characters that ends with 0.',
    content: [
      { type: 'text', text: 'You write the 0 yourself, after the text. Each byte is already a character, so you can print it as it is. The ROM routine at `$AB1E` does this for you, and here you write the loop yourself.' },
      { type: 'text', text: '1. Set the index with `LDX #0`.\n2. Read a character with `LDA msg,X`.\n3. Stop at 0 with `BEQ`.\n4. Print it with `JSR $FFD2`.\n5. Move on with `INX` and repeat.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
next:   LDA msg,X       ; read a character
        BEQ done        ; the 0 at the end
        JSR $FFD2       ; print it
        INX
        JMP next
done:   RTS
msg:    .byte "HI!",0`,
        prints: 'HI!',
      },
    ],
    task: ['Make a string `msg` holding `HELLO, C64!`.', 'Print it with a loop.'],
    starterCode: startWith('make msg with .byte after RTS'),
    hints: hints(
      ['Put ,0 after the closing quote.', 'The loop is the same for any length of text.'],
      'The loop from the example with a longer string.',
      `        .org $C000
        LDX #0
next:   LDA msg,X
        BEQ done
        JSR $FFD2
        INX
        JMP next
done:   RTS
msg:    .byte "HELLO, C64!",0`,
    ),
    tests: [
      { name: 'HELLO, C64!', expect: { output: 'HELLO, C64!' } },
      { name: 'a shorter string', setup: { memory: { msg: [72, 73, 33, 0] } }, expect: { output: 'HI!' } },
    ],
  },
  {
    id: 'search',
    title: 'Searching an array',
    module: 'Data structures',
    intro: 'A search looks at each element until it finds the one you want.',
    content: [
      { type: 'text', text: '`CMP list,X` compares A with the element at index X. The value you want stays in A for the whole loop.' },
      { type: 'text', text: '1. Put the wanted value in A.\n2. Set the index with `LDX #0`.\n3. Compare with `CMP list,X`.\n4. Jump out with `BEQ found` on a match.\n5. Otherwise `INX`, and repeat until `CPX` reaches the length.\n6. After the loop, nothing matched.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #30         ; the value wanted
        LDX #0
next:   CMP list,X
        BEQ found
        INX
        CPX #5
        BNE next
        LDA #'N'        ; not found
        JMP show
found:  LDA #'Y'
show:   JSR $FFD2       ; prints Y
        RTS
list:   .byte 10,20,30,40,50`,
        prints: 'Y',
      },
    ],
    task: ['Make `text` holding the characters `HELLO*C64`, and `found` holding 0.', 'If `text` contains `*`, put 1 in `found`.'],
    starterCode: startWith('make text and found with .byte after RTS'),
    hints: hints(
      ['There are nine characters to look at.', 'Jump to a block that stores 1 in found.'],
      'Compare each character with a star.',
      `        .org $C000
        LDA #'*'
        LDX #0
next:   CMP text,X
        BEQ hit
        INX
        CPX #9
        BNE next
        RTS
hit:    LDA #1
        STA found
        RTS
text:   .byte "HELLO*C64"
found:  .byte 0`,
    ),
    tests: [
      { name: 'star in the middle', expect: { memory: { found: [1] } } },
      { name: 'not present', setup: { memory: { text: [72, 69, 76, 76, 79, 45, 67, 54, 52] } }, expect: { memory: { found: [0] } } },
      { name: 'star at the very end', setup: { memory: { text: [72, 69, 76, 76, 79, 67, 54, 52, 42] } }, expect: { memory: { found: [1] } } },
    ],
  },
  {
    id: 'max-min',
    title: 'Largest and smallest',
    module: 'Data structures',
    intro: 'Keep the best value so far while you loop.',
    content: [
      { type: 'text', text: 'This finds the largest value and keeps it in A. Start with 0, because no byte is smaller. For the smallest, start at 255 and turn the test round.' },
      { type: 'text', text: '1. Put 0 in A, the best so far.\n2. Compare it with `CMP list,X`.\n3. Skip with `BCS` if the best is not smaller.\n4. Otherwise load the new best with `LDA list,X`.\n5. Move on with `INX` and `CPX`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #0          ; the best so far
        LDX #0
next:   CMP list,X
        BCS keep        ; not bigger
        LDA list,X      ; a new best
keep:   INX
        CPX #4
        BNE next
        RTS             ; A = 91
list:   .byte 23,4,91,17`,
      },
    ],
    task: ['Make `list` with `.byte`, after `RTS`, holding 23, 0, 91, 17 and 4.', 'Leave the smallest value in A, ignoring any zeros.', 'At least one value is not 0.'],
    starterCode: startWith('make list with .byte after RTS'),
    hints: hints(
      ['Use the loop from the example and start the best at 255.', 'Before comparing, read the element into Y. If it is 0, BEQ can jump past the rest.'],
      'Skip the zeros, then compare as before.',
      `        .org $C000
        LDA #255        ; the best so far
        LDX #0
next:   LDY list,X      ; is it 0?
        BEQ keep        ; yes: ignore it
        CMP list,X
        BCC keep        ; the best is already smaller
        LDA list,X
keep:   INX
        CPX #5
        BNE next
        RTS             ; A = 4
list:   .byte 23,0,91,17,4`,
    ),
    tests: [[23, 0, 91, 17, 4], [9, 0, 8, 0, 7], [200, 0, 0, 0, 0], [0, 0, 0, 0, 1], [5, 50, 60, 70, 80]].map((list) => ({
      name: list.join(', '),
      setup: { memory: { list } },
      expect: { registers: { A: Math.min(...list.filter((n) => n)) } },
    })),
  },
  {
    id: 'no-duplicates',
    title: 'Adding to a list',
    module: 'Data structures',
    intro: 'A list keeps its values and a count of how many it has.',
    content: [
      { type: 'text', text: '`.res 2` ("reserve") sets aside two empty bytes, so the list has room to grow. Nothing stops you writing past the end, so check first.' },
      { type: 'text', text: '1. Read the count with `LDX length`.\n2. Stop if the list is full, using `CPX` and `BCS`.\n3. Store the value with `STA list,X`.\n4. Add 1 to the count with `INC length`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #50         ; the value to add
        LDX length
        CPX #4          ; room for 4
        BCS full
        STA list,X      ; the first free place
        INC length
full:   RTS
length: .byte 2
list:   .byte 10,20
        .res 2          ; room to grow`,
      },
    ],
    task: ['`list` has room for 6 and `length` starts at 0.', 'Add the value in A to the end of the list, then add 1 to `length`.', 'Do nothing if the list is full.'],
    starterCode: '        .org $C000\n\n        ; A contains the value to add\n\n        RTS\nlength: .byte 0\nlist:   .res 6\n',
    hints: hints(
      ['LDX leaves the value in A alone.', 'The list is full when length is 6.'],
      'Check for room, store, count.',
      `        .org $C000
        LDX length
        CPX #6
        BCS full
        STA list,X
        INC length
full:   RTS
length: .byte 0
list:   .res 6`,
    ),
    tests: [
      { name: 'into an empty list', setup: { registers: { A: 9 } }, expect: { memory: { length: [1], list: [9] } } },
      { name: 'into a list of two', setup: { registers: { A: 3 }, memory: { length: [2], list: [1, 2] } }, expect: { memory: { length: [3], list: [1, 2, 3] } } },
      { name: 'full list', setup: { registers: { A: 7 }, memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } }, expect: { memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } } },
    ],
  },
  {
    id: 'block-copy',
    title: 'Copying a block',
    module: 'Data structures',
    intro: 'A loop with one index copies a row of bytes.',
    content: [
      { type: 'text', text: 'The same X reaches the matching place in both blocks. The 6502 has no instruction that copies a whole block.' },
      { type: 'text', text: '1. Set the index with `LDX #0`.\n2. Read a byte with `LDA source,X`.\n3. Write it with `STA target,X`.\n4. Move on with `INX`.\n5. Repeat until `CPX` reaches the length.' },
      {
        type: 'code',
        code: `        .org $C000
        LDX #0
next:   LDA source,X
        STA target,X
        INX
        CPX #3          ; copy 3 bytes
        BNE next
        RTS
source: .byte "HI!"
target: .res 3`,
      },
      { type: 'tip', text: 'One index register reaches 256 bytes at most.' },
    ],
    task: ['Make `source` holding 1, 2, 3, 4, 5 and 6, and `target` with `.res 6`.', 'Copy `source` into `target`.'],
    starterCode: startWith('make source and target after RTS'),
    hints: hints(
      ['Only the length differs from the example.', 'Stop when X reaches 6.'],
      'Copy six bytes.',
      `        .org $C000
        LDX #0
next:   LDA source,X
        STA target,X
        INX
        CPX #6
        BNE next
        RTS
source: .byte 1,2,3,4,5,6
target: .res 6`,
    ),
    tests: [
      { name: 'copy 1 to 6', expect: { memory: { source: [1, 2, 3, 4, 5, 6], target: [1, 2, 3, 4, 5, 6] } } },
      { name: 'other values', setup: { memory: { source: [9, 8, 7, 6, 5, 4] } }, expect: { memory: { target: [9, 8, 7, 6, 5, 4] } } },
    ],
  },
  {
    id: 'records',
    title: 'Records',
    module: 'Data structures',
    intro: 'A record keeps values that belong together side by side.',
    content: [
      { type: 'text', text: 'A player might have health, ammo and score. Each is a field, and its offset is how far it is from the start. The assembler adds an offset to a label for you.' },
      { type: 'text', text: 'The record `player` is three bytes, one after another. Each constant is a value set with `=` that holds the offset of one field. It is a position, not the value stored there.' },
      {
        type: 'table',
        head: ['Constant', 'Field it names', 'Where it is', 'Value in `player`'],
        rows: [
          ['`HEALTH`\u00a0=\u00a00', 'health', 'first byte, `player`', '`100`'],
          ['`AMMO`\u00a0=\u00a01', 'ammo', 'one byte on, `player+1`', '`5`'],
          ['`SCORE`\u00a0=\u00a02', 'score', 'two bytes on, `player+2`', '`20`'],
        ],
      },
      { type: 'text', text: '1. Name each offset with `=`.\n2. Read a field with `LDA player+SCORE`.\n3. Change it.\n4. Store it with `STA player+SCORE`.' },
      {
        type: 'code',
        code: `HEALTH  = 0             ; offsets of each field
AMMO    = 1
SCORE   = 2
        .org $C000
        LDA player+SCORE
        CLC
        ADC #1
        STA player+SCORE ; score = 21
        DEC player+HEALTH
        RTS
player: .byte 100,5,20`,
      },
    ],
    task: ['Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `=`.', 'Make `hero` holding 3, 6 and 40: lives, keys and coins.', 'Take 1 from the `KEYS` field and add 15 to the `COINS` field.'],
    starterCode: startWith('make hero with .byte after RTS'),
    hints: hints(
      ['DEC works on a field like any variable.', 'The second field is at hero+1 and the third at hero+2.'],
      'Two fields, reached by offset.',
      `LIVES   = 0
KEYS    = 1
COINS   = 2
        .org $C000
        DEC hero+KEYS
        LDA hero+COINS
        CLC
        ADC #15
        STA hero+COINS
        RTS
hero: .byte 3,6,40`,
    ),
    tests: [
      { name: 'typical hero', expect: { memory: { hero: [3, 5, 55] } } },
      { name: 'last key', setup: { memory: { hero: [2, 1, 0] } }, expect: { memory: { hero: [2, 0, 15] } } },
      { name: 'coins reach 255', setup: { memory: { hero: [1, 9, 240] } }, expect: { memory: { hero: [1, 8, 255] } } },
    ],
  },
  {
    id: 'field-pointers',
    title: 'Fields through a pointer',
    module: 'Data structures',
    intro: 'With a pointer to a record, Y chooses the field.',
    content: [
      { type: 'text', text: 'A pointer lets the same code work on any record. The address stays in zero page, and Y holds the offset of the field.' },
      { type: 'text', text: '1. Point `$FB` and `$FC` at the record.\n2. Put the offset in Y with `LDY #SCORE`.\n3. Read with `LDA ($FB),Y`.\n4. Change the value.\n5. Store it with `STA ($FB),Y`.' },
      {
        type: 'code',
        code: `SCORE   = 2
        .org $C000
        LDA #<player
        STA $FB
        LDA #>player
        STA $FC
        LDY #SCORE
        LDA ($FB),Y     ; A = 20
        CLC
        ADC #5
        STA ($FB),Y     ; score = 25
        RTS
player: .byte 100,5,20`,
      },
    ],
    task: ['Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `=`.', 'Make `point` holding 3, 4 and 0: x, y and total.', 'Through a pointer, set the `TOTAL` field to x plus y. Then double the y field.'],
    starterCode: startWith('make point with .byte after RTS'),
    hints: hints(
      ['Change Y to move between fields.', 'Load Y with a constant, such as LDY #YPOS, to choose the field.'],
      'Read two fields, write the total, then double y.',
      `XPOS    = 0
YPOS    = 1
TOTAL   = 2
        .org $C000
        LDA #<point
        STA $FB
        LDA #>point
        STA $FC
        LDY #XPOS
        LDA ($FB),Y     ; x
        LDY #YPOS
        CLC
        ADC ($FB),Y     ; + y
        LDY #TOTAL
        STA ($FB),Y
        LDY #YPOS
        LDA ($FB),Y
        ASL A           ; y * 2
        STA ($FB),Y
        RTS
point:  .byte 3,4,0`,
    ),
    tests: [
      { name: '3, 4', expect: { memory: { point: [3, 8, 7] } } },
      { name: '10, 20', setup: { memory: { point: [10, 20, 99] } }, expect: { memory: { point: [10, 40, 30] } } },
    ],
  },
  {
    id: 'record-lists',
    title: 'A list of records',
    module: 'Data structures',
    intro: 'Records of the same shape can sit one after another.',
    content: [
      { type: 'text', text: 'Each record here is three bytes, so adding 3 to X moves to the next one. `players+SCORE,X` is the score of the record that starts at X.' },
      { type: 'text', text: '1. Set X to 0 with `LDX`.\n2. Use the fields with `players+offset,X`.\n3. Move on by adding the record size: `TXA`, `CLC`, `ADC #SIZE`, `TAX`.\n4. Stop when `CPX` reaches the size of the whole list.' },
      {
        type: 'code',
        code: `SIZE    = 3             ; bytes in one record
SCORE   = 2
        .org $C000
        LDX #SIZE       ; the second player
        LDA players+SCORE,X
        TAX
        LDA #0
        JSR $BDCD       ; prints 40
        RTS
players:
        .byte 100,5,20  ; health, ammo, score
        .byte 80,3,40`,
        prints: '40',
      },
    ],
    task: ['Make `players` with records (100, 2, 20), (80, 0, 40) and (60, 7, 0).', 'Set every second field to 10.', 'Add 5 to every third field.'],
    starterCode: startWith('make players with .byte after RTS'),
    hints: hints(
      ['The whole list is nine bytes.', 'Change both fields, then add 3 to X.'],
      'Three records, three bytes apart.',
      `        .org $C000
        LDX #0
loop:   LDA #10
        STA players+1,X ; ammo
        LDA players+2,X
        CLC
        ADC #5
        STA players+2,X ; score
        TXA
        CLC
        ADC #3          ; the next record
        TAX
        CPX #9
        BNE loop
        RTS
players:
        .byte 100,2,20
        .byte 80,0,40
        .byte 60,7,0`,
    ),
    tests: [
      { name: 'the given players', expect: { memory: { players: [100, 10, 25, 80, 10, 45, 60, 10, 5] } } },
      { name: 'other values', setup: { memory: { players: [1, 1, 1, 2, 2, 2, 3, 3, 3] } }, expect: { memory: { players: [1, 10, 6, 2, 10, 7, 3, 10, 8] } } },
    ],
  },
  {
    id: 'lookup-tables',
    title: 'Lookup tables',
    module: 'Data structures',
    intro: 'A lookup table stores answers that you pick by index.',
    content: [
      { type: 'text', text: 'It can be shorter and faster than working each answer out. This table holds powers of 2.' },
      { type: 'text', text: '1. Write the answers in order with `.byte`.\n2. Put the input in A.\n3. Move it to X with `TAX`.\n4. Read the answer with `LDA table,X`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #3          ; which entry
        TAX
        LDA pow,X       ; A = 8
        RTS
pow:    .byte 1,2,4,8,16`,
      },
      { type: 'tip', text: 'An index past the end reads other bytes. Check the input if it could be too big.' },
    ],
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square, using a table called `squares`.'],
    starterCode: startWith('A contains a digit from 0 to 9'),
    hints: hints(
      ['The table needs ten entries, from 0 to 81.', 'The digit is the index.'],
      'Index the table with the digit.',
      `        .org $C000
        TAX
        LDA squares,X
        RTS
squares:
        .byte 0,1,4,9,16,25,36,49,64,81`,
    ),
    tests: [0, 3, 7, 9].map((a) => ({ name: String(a), setup: { registers: { A: a } }, expect: { registers: { A: a * a } } })),
  },
  {
    id: 'jump-tables',
    title: 'Jump tables',
    module: 'Data structures',
    intro: 'A jump table lets a number choose which code runs.',
    content: [
      { type: 'text', text: 'It is a table of addresses, made with `.word`. `JMP ($FB)` jumps to the address held in `$FB` and `$FC`.' },
      { type: 'text', text: '1. Double the choice with `ASL A`, as each address is 2 bytes.\n2. Move it to X with `TAX`.\n3. Copy the low byte, `table,X`, to `$FB`.\n4. Copy the high byte, `table+1,X`, to `$FC`.\n5. Jump with `JMP ($FB)`.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA #1          ; which case: 0 or 1
        ASL A
        TAX
        LDA table,X
        STA $FB
        LDA table+1,X
        STA $FC
        JMP ($FB)
table:  .word case0,case1
case0:  LDA #'0'
        JMP show
case1:  LDA #'1'
show:   JSR $FFD2       ; prints 1
        RTS`,
        prints: '1',
      },
      { type: 'tip', text: 'A choice past the end jumps to a random place. Check it first if it could be too big.' },
    ],
    task: ['A holds 0, 1 or 2.', 'Use a jump table to put 10, 20 or 30 in X.'],
    starterCode: startWith('A contains 0, 1 or 2'),
    hints: hints(
      ['The table has three labels in it.', 'Each case loads X and ends with RTS.'],
      'Pick the address, then jump to it.',
      `        .org $C000
        ASL A
        TAX
        LDA table,X
        STA $FB
        LDA table+1,X
        STA $FC
        JMP ($FB)
table:  .word case0,case1,case2
case0:  LDX #10
        RTS
case1:  LDX #20
        RTS
case2:  LDX #30
        RTS`,
    ),
    tests: [0, 1, 2].map((a) => ({ name: `case ${a}`, setup: { registers: { A: a } }, expect: { registers: { X: (a + 1) * 10 } } })),
  },
  {
    id: 'linked-queue',
    title: 'Linked lists',
    module: 'Data structures',
    intro: 'In a linked list, each item says where the next one is.',
    content: [
      { type: 'text', text: 'Each item is a word holding the next address, then a value. An address of 0 ends the list. `ORA` of the two bytes is 0 only when both are.' },
      { type: 'text', text: '1. Copy `head` into `$FB` and `$FC`.\n2. Stop if the address is 0, using `ORA`.\n3. Use the value at offset 2 with `LDA ($FB),Y`.\n4. Read the next address into X and A.\n5. Store it in `$FB` and `$FC` and jump back.' },
      {
        type: 'code',
        code: `        .org $C000
        LDA head
        STA $FB
        LDA head+1
        STA $FC
next:   LDA $FB
        ORA $FC         ; is the address 0?
        BEQ done
        LDY #2
        LDA ($FB),Y     ; this item's value
        CLC
        ADC #'0'
        JSR $FFD2       ; prints 7, then 8
        LDY #0
        LDA ($FB),Y     ; next address, low byte
        TAX
        INY
        LDA ($FB),Y     ; high byte
        STX $FB
        STA $FC
        JMP next
done:   RTS
head:   .word first
first:  .word second
        .byte 7
second: .word 0         ; the last item
        .byte 8`,
        prints: '78',
      },
    ],
    task: ['Add up the values in the list.', 'Leave the total in the variable `total`.'],
    starterCode: `        .org $C000

        ; add up the list, leaving the sum in total

        RTS
head:   .word first
first:  .word second
num_a:  .byte 7
second: .word third
num_b:  .byte 8
third:  .word 0
num_c:  .byte 9
total:  .byte 0
`,
    hints: hints(
      ['The walk is the same as the example. Only the use of the value changes.', 'Add each value to total instead of printing it.'],
      'Walk the list and add.',
      `        .org $C000
        LDA head
        STA $FB
        LDA head+1
        STA $FC
next:   LDA $FB
        ORA $FC
        BEQ done
        LDY #2
        LDA ($FB),Y
        CLC
        ADC total
        STA total
        LDY #0
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP next
done:   RTS
head:   .word first
first:  .word second
num_a:  .byte 7
second: .word third
num_b:  .byte 8
third:  .word 0
num_c:  .byte 9
total:  .byte 0`,
    ),
    tests: [
      { name: '7 + 8 + 9', expect: { memory: { total: [24] } } },
      { name: 'other values', setup: { memory: { num_a: [1], num_b: [2], num_c: [3] } }, expect: { memory: { total: [6] } } },
    ],
  },
]
