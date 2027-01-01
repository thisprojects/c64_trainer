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
    intro: 'Records of the same shape can sit one after another under the same label.',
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
    task: ['Name the offsets `HEALTH`, `AMMO` and `SCORE` (0, 1 and 2), and the record size `SIZE` (3), with `=`.', 'Make `players` with records (100, 2, 20), (80, 0, 40) and (60, 7, 0): health, ammo and score.', 'In every record, set the `AMMO` field to 10 and add 5 to the `SCORE` field.'],
    starterCode: startWith('make players with .byte after RTS'),
    hints: hints(
      ['The whole list is nine bytes.', 'Change both fields, then add 3 to X.'],
      'Three records, three bytes apart.',
      `HEALTH  = 0
AMMO    = 1
SCORE   = 2
SIZE    = 3
        .org $C000
        LDX #0
loop:   LDA #10
        STA players+AMMO,X
        LDA players+SCORE,X
        CLC
        ADC #5
        STA players+SCORE,X
        TXA
        CLC
        ADC #SIZE       ; the next record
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
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square, using the table `squares`, which is already in the editor.'],
    starterCode: `${startWith('A contains a digit from 0 to 9')}squares: .byte 0,1,4,9,16,25,36,49,64,81\n`,
    hints: hints(
      ['The digit is the index.', 'Move it to X, then read the entry of squares at X.'],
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
      { type: 'text', text: 'Use a jump table when a number, such as 0, 1 or 2, must pick which code runs. With many cases, it is shorter than comparing them one at a time.' },
      { type: 'text', text: 'No single instruction can jump to a case label. `JMP` needs an address, so keep a table of addresses, one for each case.' },
      { type: 'text', text: 'The table is made with `.word`. Each entry is an address, which needs 2 bytes, so `.byte` is too small.' },
      { type: 'text', text: '`JMP ($FB)` jumps to the address stored in `$FB` and `$FC`. So there are three jobs: find the entry, copy it there, and jump.' },
      { type: 'text', text: '1. Find the entry: double the choice with `ASL A`, as each address is 2 bytes.\n2. Move that number to X with `TAX`, so it can index the table.\n3. Copy the address: put `table,X` in `$FB`.\n4. Then put `table+1,X` in `$FC`, as an address has two halves.\n5. Jump there with `JMP ($FB)`.' },
      {
        type: 'table',
        head: ['Choice', 'Bytes into the table', 'Entry read'],
        rows: [
          ['`0`', '`0`', 'the address of `case0`'],
          ['`1`', '`2`', 'the address of `case1`'],
        ],
      },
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
      { type: 'text', text: 'A jump does not come back, so each case must finish by itself and not run on into the next one.' },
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
      { type: 'text', text: 'In a normal list, the order of the values is their order in memory. That is fine until you want a new value in the middle. To put `4` between `5` and `9`, every later value must first move up to make room.' },
      {
        type: 'table',
        head: ['Place in memory', 'Before', 'After adding 4'],
        rows: [
          ['first', '`2`', '`2`'],
          ['second', '`5`', '`5`'],
          ['third', '`9`', '`4`, the new value'],
          ['fourth', '`7`', '`9`, moved'],
          ['fifth', 'free', '`7`, moved'],
        ],
      },
      { type: 'text', text: 'Here only two values move. Now picture a game with 100 enemies, where one more must go near the front. Almost all 100 must move, which takes time on every change. Removing one means moving them all back.' },
      { type: 'text', text: 'In a linked list, the order comes from the addresses, not from where the items are. A new item can go in any free space. You change two addresses and nothing moves, however long the list is.' },
      {
        type: 'table',
        head: ['Job', 'Normal list', 'Linked list'],
        rows: [
          ['Space for each value', '1 byte', '3 bytes'],
          ['Read the fifth value', 'go straight to it', 'pass the four before it'],
          ['Add or remove in the middle', 'move every later value', 'change addresses, move nothing'],
          ['Good for', 'short or fixed lists', 'lists that change often'],
        ],
      },
      { type: 'text', text: 'The price is 2 extra bytes for each item, and you cannot go straight to the fifth one. So use a normal list if it is short or rarely changes. Use a linked list when items are often added or removed.' },
      { type: 'text', text: 'The items of a list can be anywhere in memory, so each one must say where the next one is. Each item is 3 bytes: a value, then the 2-byte address of the next item. The last item is the tail, with a next address of 0.' },
      { type: 'text', text: 'You also need to know where the list starts. A 2-byte variable called `head` holds the address of the first item, which is labelled `first`. You write it as `head: .word first`.' },
      { type: 'text', text: 'The processor loads one byte at a time, so the next address arrives in two halves. The low half is stored first. Here `head` is at `$C02A`, `first` is at `$C02C` and the tail is at `$C02F`.' },
      {
        type: 'table',
        head: ['Address', 'Holds', 'What it is'],
        rows: [
          ['`$C02A` and `$C02B`', '`$2C` and `$C0`', '`head`: the address of `first`'],
          ['`$C02C`', '`7`', 'value of `first`'],
          ['`$C02D`', '`$2F`', 'low half of the next address'],
          ['`$C02E`', '`$C0`', 'high half of the next address'],
          ['`$C02F`', '`8`', 'value of the tail'],
          ['`$C030` and `$C031`', '`0` and `0`', 'no next item'],
        ],
      },
      { type: 'text', text: '1. Copy the address of `first` from `head` into `$FB` and `$FC` with `LDA` and `STA`, so that the value of `first` can be read. `($FB),Y` needs the address in zero page.\n2. Stop if the address is 0. `ORA` combines the halves, giving 0 only if both are 0.\n3. Read the value with `LDY #0` and `LDA ($FB),Y`. Y counts bytes from the start of the item.\n4. Read the low half with `LDY #1`, and keep it in X with `TAX`.\n5. Read the high half with `INY`, which leaves it in A.\n6. Now store both, with `STX $FB` and `STA $FC`, and jump back to step 2.' },
      { type: 'text', text: 'Why not store the low half in `$FB` at once? You are still reading through `$FB`. The pointer would change to `$C02F`, and the next read would miss the high half.' },
      {
        type: 'table',
        head: ['After', 'Pointer in `$FB` and `$FC`', 'A', 'X'],
        rows: [
          ['`LDA ($FB),Y` with Y = 0', '`$C02C`', '`7`, the value of `first`', 'not set yet'],
          ['`LDA ($FB),Y` with Y = 1', '`$C02C`', '`$2F`', 'not set yet'],
          ['`TAX`', '`$C02C`', '`$2F`', '`$2F`'],
          ['`INY` then `LDA ($FB),Y`', '`$C02C`', '`$C0`', '`$2F`'],
          ['`STX $FB` and `STA $FC`', '`$C02F`', '`$C0`', '`$2F`'],
        ],
      },
      {
        type: 'code',
        code: `        .org $C000
        LDA head
        STA $FB
        LDA head+1
        STA $FC         ; $FB and $FC = the address of first
next:   LDA $FB
        ORA $FC         ; is the address 0?
        BEQ done
        LDY #0
        LDA ($FB),Y     ; the value at the address in $FB
        CLC
        ADC #'0'
        JSR $FFD2       ; prints 7, then 8
        LDY #1
        LDA ($FB),Y     ; next address, low byte
        TAX
        INY
        LDA ($FB),Y     ; high byte
        STX $FB
        STA $FC
        JMP next
done:   RTS
head:   .word first
first:  .byte 7
        .word tail
tail:   .byte 8
        .word 0         ; the last item`,
        prints: '78',
      },
    ],
    task: ['Add up the values in the list.', 'Leave the total in the variable `total`.'],
    starterCode: `        .org $C000

        ; add up the list, leaving the sum in total

        RTS
head:   .word first
first:  .byte 7
        .word second
second: .byte 8
        .word tail
tail:   .byte 9
        .word 0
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
        LDY #0
        LDA ($FB),Y
        CLC
        ADC total
        STA total
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP next
done:   RTS
head:   .word first
first:  .byte 7
        .word second
second: .byte 8
        .word tail
tail:   .byte 9
        .word 0
total:  .byte 0`,
    ),
    tests: [
      { name: '7 + 8 + 9', expect: { memory: { total: [24] } } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], tail: [3] } }, expect: { memory: { total: [6] } } },
    ],
  },
  {
    id: 'list-insert',
    title: 'Adding to a linked list',
    module: 'Data structures',
    intro: 'To add an item to a linked list, you change two addresses.',
    content: [
      { type: 'text', text: 'A linked list can grow in the middle without moving any item. The new item goes in any free space, and two addresses change.' },
      {
        type: 'table',
        head: ['Item', 'Next address before', 'Next address after'],
        rows: [
          ['`first`', '`tail`', '`extra`'],
          ['`extra`', 'none yet', '`tail`'],
          ['`tail`', '`0`', '`0`'],
        ],
      },
      { type: 'text', text: '1. Name the place of the next address `NEXT`, which is 1, after the value byte.\n2. Copy where `first` points into the new item, one half at a time, with `LDA` and `STA`.\n3. Then point `first` at the new item. `#<extra` and `#>extra` give the two halves of its address.' },
      { type: 'text', text: 'Why `first+NEXT` and not `($FB),Y`? You know which item you want before the program runs, so the assembler can work out the address.' },
      { type: 'text', text: 'The printing loop cannot do this. Its item changes on every pass, so its address is only in `$FB` and `$FC`. There you pick each byte with Y.' },
      { type: 'text', text: 'The order matters. `first` holds the only note of where the rest of the list is. Overwrite it too soon and the new item would copy its own address, so it points at itself.' },
      {
        type: 'code',
        code: `        .org $C000
NEXT    = 1
        LDA first+NEXT
        STA extra+NEXT
        LDA first+NEXT+1
        STA extra+NEXT+1
        LDA #<extra
        STA first+NEXT
        LDA #>extra
        STA first+NEXT+1
        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 7
        .word tail
tail:   .byte 9
        .word 0
extra:  .byte 8
        .word 0`,
        prints: '789',
      },
      { type: 'tip', text: 'To add at the front, change where the list starts instead of an item.' },
    ],
    task: ['Name the offset `NEXT` (1) with `=`.', 'The list is `first`, `second` and `tail`, holding 2, 5 and 9. `extra` holds 4 and is not in the list.', 'Add `extra` between `second` and `tail`. The code below prints the list, which should show `2549`.'],
    starterCode: `        .org $C000
NEXT    = 1

        ; add extra between second and tail, before printing

        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 2
        .word second
second: .byte 5
        .word tail
tail:   .byte 9
        .word 0
extra:  .byte 4
        .word 0
`,
    hints: hints(
      ['Two addresses change. Set the one inside extra first.', 'Copy the next address held in second into extra, then point second at extra.'],
      'Point the new item onwards, then point the list at it.',
      `        .org $C000
NEXT    = 1
        LDA second+NEXT
        STA extra+NEXT
        LDA second+NEXT+1
        STA extra+NEXT+1
        LDA #<extra
        STA second+NEXT
        LDA #>extra
        STA second+NEXT+1
        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 2
        .word second
second: .byte 5
        .word tail
tail:   .byte 9
        .word 0
extra:  .byte 4
        .word 0`,
    ),
    tests: [
      { name: '2, 5, 4, 9', expect: { output: '2549' } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], extra: [3], tail: [4] } }, expect: { output: '1234' } },
    ],
  },
  {
    id: 'list-remove',
    title: 'Removing from a linked list',
    module: 'Data structures',
    intro: 'To remove an item, make the one before it point past it.',
    content: [
      { type: 'text', text: 'Removing an item moves nothing either. You make the item before it skip past it.' },
      {
        type: 'table',
        head: ['Item', 'Next address before', 'Next address after'],
        rows: [
          ['`first`', '`second`', '`tail`'],
          ['`second`', '`tail`', '`tail`, but never reached'],
          ['`tail`', '`0`', '`0`'],
        ],
      },
      { type: 'text', text: '1. Find the item before the one to remove. Here that is `first`.\n2. Copy the low half from `second+NEXT` to `first+NEXT`, using `LDA` and `STA`.\n3. Copy the high half from `second+NEXT+1` in the same way, as an address has two halves.' },
      { type: 'text', text: 'The removed item is still in memory, but nothing leads to it. Its 3 bytes are free for a new item.' },
      {
        type: 'code',
        code: `        .org $C000
NEXT    = 1
        LDA second+NEXT
        STA first+NEXT
        LDA second+NEXT+1
        STA first+NEXT+1
        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 7
        .word second
second: .byte 8
        .word tail
tail:   .byte 9
        .word 0`,
        prints: '79',
      },
      { type: 'tip', text: 'Removing the first item is different: nothing is before it, so you change where the list starts.' },
    ],
    task: ['Name the offset `NEXT` (1) with `=`.', 'The list is `first`, `second`, `third` and `tail`, holding 2, 5, 6 and 9.', 'Remove `third` from the list. The code below prints the list, which should show `259`.'],
    starterCode: `        .org $C000
NEXT    = 1

        ; remove third, before the list is printed

        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 2
        .word second
second: .byte 5
        .word third
third:  .byte 6
        .word tail
tail:   .byte 9
        .word 0
`,
    hints: hints(
      ['Which item is just before third? Its address is the one to change.', 'Copy the next address held in third into second.'],
      'Make second point where third pointed.',
      `        .org $C000
NEXT    = 1
        LDA third+NEXT
        STA second+NEXT
        LDA third+NEXT+1
        STA second+NEXT+1
        LDA head
        STA $FB
        LDA head+1
        STA $FC
show:   LDA $FB
        ORA $FC
        BEQ done
        LDY #0
        LDA ($FB),Y
        CLC
        ADC #'0'
        JSR $FFD2       ; prints each value
        LDY #1
        LDA ($FB),Y
        TAX
        INY
        LDA ($FB),Y
        STX $FB
        STA $FC
        JMP show
done:   RTS
head:   .word first
first:  .byte 2
        .word second
second: .byte 5
        .word third
third:  .byte 6
        .word tail
tail:   .byte 9
        .word 0`,
    ),
    tests: [
      { name: '2, 5, 9', expect: { output: '259' } },
      { name: 'other values', setup: { memory: { first: [1], second: [2], third: [3], tail: [4] } }, expect: { output: '124' } },
    ],
  },
]
