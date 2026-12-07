        .org $C000
zp1     = $10
big     = $1234
start:  LDA #<big           ; low and high byte operators
        LDA #>big
        LDA #(big+1)>>8
        LDA #<table+1
        LDA zp1             ; zero page: known constant
        LDA later           ; forward constant: absolute form
        LDA table,X
        LDA table-1,Y
        LDA zp1,X
        LDA (zp1),Y
        LDA (zp1,X)
        STA $C800+3
        LDX #3*4+2
        LDY #(1<<4)|3
        LDA #$F0&$3C
        LDA #%10100101
        LDA #1+2<<3         ; ca65's precedence: * / & ^ << >> bind tighter than + - |
        LDA #8>>1+1
        LDA #6&3+1
        LDA #$F0^$FF&$0F
        LDA #1|2&3
        LDA #10-2-3
        LDA #'A'
        JMP start
        JMP (big)
        JSR sub
        BNE start
        BEQ *+4
        NOP
        NOP
        CMP #'0'
        ASL
        ASL A
        ROR $10
        ROR table,X
        INC table
        DEC zp1
        RTS
sub:    RTS
table:  .byte 1,2,$FF,"HI",0,'x'
words:  .word $1234,start,table+2
pad:    .res 5
fill:   .res 3,$EA
later   = $20
