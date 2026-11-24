/* Own C startup. Only private load memory and configured console UART.
 * Save/restore boot monitor SP/LR; own64KiB stack; explicit BSS initialization.
 * No IOS services,allocator,interrupt/TLB/cache configuration or RF driver.
 */
    .section .text.nf_notfunk_c_entry,"ax",@progbits
    .balign 4
    .globl nf_notfunk_c_entry
    .type nf_notfunk_c_entry,@function
nf_notfunk_c_entry:
    mfmsr 8
    andi. 0,8,0xc031
    bne .Lrefuse
    mfspr 8,287
    srwi 8,8,16
    cmplwi 8,0x8021
    bne .Lrefuse
    lis 9,nf_boot_saved@ha
    addi 9,9,nf_boot_saved@l
    stw 1,0(9)
    mflr 8
    stw 8,4(9)
    lis 9,nf_bss_start@ha
    addi 9,9,nf_bss_start@l
    lis 10,nf_bss_end@ha
    addi 10,10,nf_bss_end@l
    li 0,0
.Lzero:
    cmplw 9,10
    bge .Lstack
    stw 0,0(9)
    addi 9,9,4
    b .Lzero
.Lstack:
    lis 1,nf_stack_top@ha
    addi 1,1,nf_stack_top@l
    addi 1,1,-16
    stw 0,0(1)
    bl nf_notfunk_c_main
    lis 9,nf_boot_saved@ha
    addi 9,9,nf_boot_saved@l
    lwz 1,0(9)
    lwz 8,4(9)
    mtlr 8
    blr
.Lrefuse:
    li 3,-381
    blr
    .size nf_notfunk_c_entry,.-nf_notfunk_c_entry

    .section .text.nf_boot_uart_putc,"ax",@progbits
    .balign 4
    .globl nf_boot_uart_putc
    .type nf_boot_uart_putc,@function
nf_boot_uart_putc:
    lis 10,0xe000
    ori 10,10,0x4500
    lbz 0,3(10)
    andi. 0,0,0x80
    bne .Ldlab
    lis 4,0x0010
.Lwait:
    lbz 0,5(10)
    andi. 5,0,0x60
    cmplwi 5,0x60
    beq .Lready
    addic. 4,4,-1
    bne .Lwait
    li 3,-387
    blr
.Lready:
    stb 3,0(10)
    sync
    li 3,0
    blr
.Ldlab:
    li 3,-388
    blr
    .size nf_boot_uart_putc,.-nf_boot_uart_putc
    .section .nf_boot_saved,"aw",@progbits
    .balign 4
nf_boot_saved:
    .long 0,0
