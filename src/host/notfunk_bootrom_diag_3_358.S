/* Eigener CPU-only Bootmonitor-C-Aufruf. Neue358-Namen; kein alter Main.
 * Voraussetzung: gueltiger Supervisor-/Ausnahmekontext und bekannte UART.
 * MSR/PVR lesen; keine IRQ-/MMU-/Cache-/TLB-Konfiguration.
 * Monitor-SP/LR getrennt von BSS speichern, private64KiBStack, BSS explizit0.
 * Reale UART ist die einzige beabsichtigte Peripherie; kein PCI/Radio/DMA.
 */
 .section .text.nf_bootrom_diag_entry_358,"ax",@progbits
 .balign 4
 .globl nf_bootrom_diag_entry_358
 .type nf_bootrom_diag_entry_358,@function
nf_bootrom_diag_entry_358:
 mfmsr 8
 andi. 0,8,0xc031
 bne .Lrefuse358
 mfspr 8,287
 srwi 8,8,16
 cmplwi 8,0x8021
 bne .Lrefuse358
 lis 9,nf_bootrom_diag_saved_358@ha
 addi 9,9,nf_bootrom_diag_saved_358@l
 stw 1,0(9)
 mflr 8
 stw 8,4(9)
 lis 9,nf_bootrom_diag_bss_start_358@ha
 addi 9,9,nf_bootrom_diag_bss_start_358@l
 lis 10,nf_bootrom_diag_bss_end_358@ha
 addi 10,10,nf_bootrom_diag_bss_end_358@l
 li 0,0
.Lzero358:
 cmplw 9,10
 bge .Lstack358
 stw 0,0(9)
 addi 9,9,4
 b .Lzero358
.Lstack358:
 lis 1,nf_bootrom_diag_stack_top_358@ha
 addi 1,1,nf_bootrom_diag_stack_top_358@l
 addi 1,1,-16
 stw 0,0(1)
 bl nf_bootrom_diag_main_358
 lis 9,nf_bootrom_diag_saved_358@ha
 addi 9,9,nf_bootrom_diag_saved_358@l
 lwz 1,0(9)
 lwz 8,4(9)
 mtlr 8
 blr
.Lrefuse358:
 li 3,-381
 blr
 .size nf_bootrom_diag_entry_358,.-nf_bootrom_diag_entry_358

 .section .text.nf_bootrom_diag_putc_358,"ax",@progbits
 .balign 4
 .globl nf_bootrom_diag_putc_358
 .type nf_bootrom_diag_putc_358,@function
nf_bootrom_diag_putc_358:
 lis 10,0xe000
 ori 10,10,0x4500
 lbz 0,3(10)
 andi. 0,0,0x80
 bne .Ldlab358
 lis 4,0x0010
.Lwait358:
 lbz 0,5(10)
 andi. 5,0,0x60
 cmplwi 5,0x60
 beq .Lready358
 addic. 4,4,-1
 bne .Lwait358
 li 3,-387
 blr
.Lready358:
 stb 3,0(10)
 sync
 li 3,0
 blr
.Ldlab358:
 li 3,-388
 blr
 .size nf_bootrom_diag_putc_358,.-nf_bootrom_diag_putc_358

 .section .nf_bootrom_diag_saved_358,"aw",@progbits
 .balign 4
 .globl nf_bootrom_diag_saved_358
nf_bootrom_diag_saved_358:
 .long 0,0
