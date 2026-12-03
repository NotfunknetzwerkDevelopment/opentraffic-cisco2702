/* Own read-only e500v2 leaf. Actual standalone AP measurement: see
 * docs/NATIVE-CACHE-STATUS-3.356.md; not a live-IOS/DMA/RF contract.
 * SPR1010/1011: NXP E500CORERM Rev1 sections2.11.1/2.11.2.
 * Clobbers volatile r0,r3-r10,CR0/XER; no stack/nonvolatile/LR changes.
 * MSR IS/DS are BookE address-space selectors, not an MMU-disable proof.
 */
    .section .text.nf_boot_cache_read,"ax",@progbits
    .balign 4
    .globl nf_boot_cache_read
    .type nf_boot_cache_read,@function
nf_boot_cache_read:
    cmplwi 3,0
    beq .Largs
    andi. 0,3,3
    bne .Largs
    cmplwi 4,16
    bne .Largs
    addi 5,3,16
    cmplw 5,3
    blt .Largs
    mfmsr 8
    andi. 0,8,0xc031 /* EE/PR/BookE IS/DS/reserved LSB context filter */
    bne .Lcontext
    mfspr 7,287
    srwi 0,7,16
    cmplwi 0,0x8021
    bne .Lcontext
    mfspr 9,1010 /* L1CSR0 raw; no writes/invalidation/unlock */
    mfspr 10,1011 /* L1CSR1 raw; no writes/invalidation/unlock */
    stw 7,0(3)
    stw 8,4(3)
    stw 9,8(3)
    stw 10,12(3)
    li 3,0
    blr
.Largs:
    li 3,-1800
    blr
.Lcontext:
    li 3,-381
    blr
    .size nf_boot_cache_read,.-nf_boot_cache_read
