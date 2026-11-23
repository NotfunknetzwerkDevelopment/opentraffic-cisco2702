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

    .section .text.nf_pcie_svr,"ax",@progbits
    .globl nf_pcie_svr
nf_pcie_svr:
    lis 3,0xe00e
    ori 3,3,0x00a4
    lwz 3,0(3)
    sync
    blr
    .section .text.nf_pcie_read_le32,"ax",@progbits
    .globl nf_pcie_read_le32
nf_pcie_read_le32:
    lwbrx 3,0,3
    sync
    blr
    .section .text.nf_pcie_settle,"ax",@progbits
    .globl nf_pcie_settle
nf_pcie_settle:
    lis 4,0x40
    mtctr 4
.Lsettle73:
    bdnz .Lsettle73
    blr
    .section .text.nf_boot_tlb36_snapshot,"ax",@progbits
    .globl nf_boot_tlb36_snapshot
nf_boot_tlb36_snapshot:
    cmplwi 3,0
    beq .Lbad73
    andi. 0,3,3
    bne .Lbad73
    mfspr 0,287
    lis 5,0x8021
    ori 5,5,0x2151
    cmplw 0,5
    bne .Lbad73
    mfspr 0,689
    lis 5,0x101b
    ori 5,5,0xc010
    cmplw 0,5
    bne .Lbad73
    mfspr 6,1008
    cmplwi 6,0x4000
    bne .Lbad73
    mfspr 7,624
    mfspr 8,625
    mfspr 9,626
    mfspr 10,627
    mfspr 11,944
    stw 6,0(3)
    stw 7,4(3)
    stw 8,8(3)
    stw 9,12(3)
    stw 10,16(3)
    stw 11,20(3)
    mr 12,3
    addi 3,3,24
    ori 0,6,0x80
    isync
    mtspr 1008,0
    isync
    li 4,0
.Ltlb73:
    slwi 0,4,16
    oris 0,0,0x1000
    mtspr 624,0
    isync
    .long 0x7c000764
    mfspr 0,625
    stw 0,0(3)
    mfspr 0,626
    stw 0,4(3)
    mfspr 0,627
    stw 0,8(3)
    mfspr 0,944
    stw 0,12(3)
    addi 3,3,16
    addi 4,4,1
    cmplwi 4,16
    blt .Ltlb73
    mtspr 624,7
    mtspr 625,8
    mtspr 626,9
    mtspr 627,10
    mtspr 944,11
    isync
    mtspr 1008,6
    isync
    mfspr 0,1008
    stw 0,280(12)
    mfspr 0,624
    stw 0,284(12)
    mfspr 0,625
    stw 0,288(12)
    mfspr 0,626
    stw 0,292(12)
    mfspr 0,627
    stw 0,296(12)
    mfspr 0,944
    stw 0,300(12)
    li 3,0
    blr
.Lbad73:
    li 3,-640
    blr

    .section .text.nf_dma_clean_line,"ax",@progbits
    .globl nf_dma_clean_line
nf_dma_clean_line:
    dcbst 0,3
    sync
    blr
    .section .text.nf_dma_pause,"ax",@progbits
    .globl nf_dma_pause
nf_dma_pause:
    li 4,4096
    mtctr 4
.Lpause77:
    bdnz .Lpause77
    blr
