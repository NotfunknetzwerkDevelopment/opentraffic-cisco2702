.syntax unified
.arch armv7-a
.arm
.section .text,"ax",%progbits
.globl nf_radio_entry
nf_radio_entry:
 b nf_radio_main
 b nf_undefined
 b .
 b .
 b nf_data_abort
 b .
 b .
 b .
 .rept 8
 b .
 .endr
nf_radio_main:
 cpsid if
 movw r0,#0x0c14
 movt r0,#0x8000
 movw r4,#0x5a00
 movt r4,#0x4e46
 mov r5,#0
 mrc p15,0,r1,c0,c0,0
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 mrs r1,cpsr
 bl nf_publish
 mrc p15,0,r1,c12,c0,0
 bl nf_publish
 mrc p15,0,r1,c2,c0,0
 bl nf_publish
 mrc p15,0,r1,c2,c0,1
 bl nf_publish
 mrc p15,0,r1,c2,c0,2
 bl nf_publish
 mrc p15,0,r1,c0,c0,1
 bl nf_publish
 mrc p15,0,r1,c1,c0,1
 bl nf_publish
 mrc p15,0,r1,c12,c0,0
 cmp r1,#0
 bne nf_guard
 mrc p15,0,r1,c0,c0,0
 movw r2,#0xc090
 movt r2,#0x413f
 cmp r1,r2
 bne nf_guard
 mrc p15,0,r1,c1,c0,0
 bic r2,r1,#0x2000
 movw r3,#0x0078
 movt r3,#0x00c5
 cmp r2,r3
 bne nf_guard
 dsb sy
 mcr p15,0,r2,c1,c0,0
 isb sy
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 mrc p15,0,r1,c12,c0,0
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 tst r1,#0x2000
 bne nf_guard
 mrc p15,0,r1,c12,c0,0
 cmp r1,#0
 bne nf_guard
 movw r6,#0
 movt r6,#0
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 movw r6,#8204
 movt r6,#32768
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 movw r6,#8220
 movt r6,#32768
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 movw r6,#8300
 movt r6,#32768
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 movw r6,#8384
 movt r6,#32768
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 movw r6,#8224
 movt r6,#32768
 mov r1,r6
 bl nf_preload
 ldr r1,[r6]
 bl nf_publish
 mrs r1,cpsr
 bl nf_publish
.globl nf_udf_test,nf_udf_resume,nf_undefined
nf_udf_test:
 udf #0
nf_udf_resume:
 mrs r1,cpsr
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 mrc p15,0,r1,c12,c0,0
 bl nf_publish
 movw r1,#0x4631
 movt r1,#0x5544
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 movw r3,#0x0078
 movt r3,#0x00c5
 cmp r1,r3
 bne nf_guard
 orr r2,r1,#2
 dsb sy
 mcr p15,0,r2,c1,c0,0
 isb sy
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 movw r3,#0x007a
 movt r3,#0x00c5
 cmp r1,r3
 bne nf_guard
 mrs r1,cpsr
 bl nf_publish
 movw r6,#1
 movt r6,#0
.globl nf_alignment_test,nf_abort_resume,nf_data_abort
nf_alignment_test:
 ldr r1,[r6]
nf_abort_resume:
 mrs r1,cpsr
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 movw r3,#0x0078
 movt r3,#0x00c5
 cmp r1,r3
 bne nf_guard
 movw r6,#0
 movt r6,#0
 ldr r1,[r6]
 bl nf_publish
 movw r1,#0x4231
 movt r1,#0x4441
 bl nf_publish
 mrc p15,0,r1,c0,c1,1
 bl nf_publish
 mov r6,#0
 cmp r5,r5
.globl nf_scr_probe,nf_scr_resume
nf_scr_probe:
 mrc p15,0,r1,c1,c1,0
nf_scr_resume:
 mov r12,r1
 mov r1,r6
 bl nf_publish
 mov r1,r12
 bl nf_publish
 mov r6,#0
 cmp r5,r5
.globl nf_mvbar_probe,nf_mvbar_resume
nf_mvbar_probe:
 mrc p15,0,r1,c12,c0,1
nf_mvbar_resume:
 mov r12,r1
 mov r1,r6
 bl nf_publish
 mov r1,r12
 bl nf_publish
 mov r6,#0
 cmp r5,r5
.globl nf_nsacr_probe,nf_nsacr_resume
nf_nsacr_probe:
 mrc p15,0,r1,c1,c1,2
nf_nsacr_resume:
 mov r12,r1
 mov r1,r6
 bl nf_publish
 mov r1,r12
 bl nf_publish
 mrs r1,cpsr
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 bl nf_publish
 mrc p15,0,r1,c12,c0,0
 bl nf_publish
 mov r6,#0
 ldr r1,[r6]
 bl nf_publish
 movw r1,#0x4331
 movt r1,#0x5345
 bl nf_publish
.globl nf_buffer_prepare,nf_buffer_ready
 mov r11,#0
 mov r6,#0
nf_buffer_prepare:
 movw r10,#:lower16:nf_request_buffer
 movt r10,#:upper16:nf_request_buffer
 movw r7,#21058
 movt r7,#20038
 eor r7,r7,r11,lsl #24
 str r7,[r10,#0]
 movw r7,#17767
 movt r7,#291
 eor r7,r7,r11,lsl #24
 str r7,[r10,#4]
 movw r7,#52719
 movt r7,#35243
 eor r7,r7,r11,lsl #24
 str r7,[r10,#8]
 movw r7,#0
 movt r7,#0
 eor r7,r7,r11,lsl #24
 str r7,[r10,#12]
 movw r7,#65535
 movt r7,#65535
 eor r7,r7,r11,lsl #24
 str r7,[r10,#16]
 movw r7,#0
 movt r7,#32768
 eor r7,r7,r11,lsl #24
 str r7,[r10,#20]
 movw r7,#39903
 movt r7,#4951
 eor r7,r7,r11,lsl #24
 str r7,[r10,#24]
 movw r7,#44256
 movt r7,#9320
 eor r7,r7,r11,lsl #24
 str r7,[r10,#28]
 dsb sy
nf_buffer_ready:

.globl nf_request_ready,nf_request_wait,nf_request_load,nf_request_end
nf_request_ready:
 mov r1,#8
 str r1,[r0,#0x2c]
 dsb sy
 movw r2,#0x6000
 movt r2,#0x4e46
 orr r2,r2,r6
 str r2,[r0]
 dsb sy
nf_request_wait:
 ldr r2,[r0,#-4]
 mov r3,r2,lsr #24
 cmp r3,#0xa5
 bne nf_request_wait
 mov r3,r2,lsr #16
 and r3,r3,#255
 cmp r3,r6
 bne nf_request_wait
 mov r7,r2,lsr #8
 and r7,r7,#255
 and r8,r2,#255
 cmp r8,#1
 blo nf_request_bad_count
 cmp r8,#4
 bhi nf_request_bad_count
 add r9,r7,r8
 cmp r9,#8
 bhi nf_request_bad_range
 mov r1,#0
 bl nf_publish
 movw r10,#:lower16:nf_request_buffer
 movt r10,#:upper16:nf_request_buffer
 add r10,r10,r7,lsl #2
nf_request_load:
 ldr r1,[r10],#4
 bl nf_publish
 subs r8,r8,#1
 bne nf_request_load
 b nf_request_end
nf_request_bad_count:
 mov r1,#1
 bl nf_publish
 b nf_request_end
nf_request_bad_range:
 mov r1,#2
 bl nf_publish
nf_request_end:
 add r6,r6,#1
 and r7,r6,#3
 cmp r7,#0
 bne nf_request_ready
 movw r1,#0x5231
 movt r1,#0x5244
 eor r1,r1,r11
 bl nf_publish
 add r11,r11,#1
 cmp r11,#2
 blo nf_buffer_prepare
nf_done:
 b nf_done
nf_publish:
 str r1,[r0,#0x2c]
 dsb sy
 orr r2,r4,r5
 str r2,[r0]
 dsb sy
nf_wait_ack:
 ldr r2,[r0,#-4]
 cmp r2,r5
 bne nf_wait_ack
 add r5,r5,#1
 bx lr
nf_preload:
 str r1,[r0,#0x2c]
 dsb sy
 movw r2,#0x5f00
 movt r2,#0x4e46
 orr r2,r2,r5
 str r2,[r0]
 dsb sy
 bx lr
nf_guard:
 movw r2,#0xf100
 b nf_fault
nf_undefined:
 mov r8,lr
 mrs r9,spsr
 mrs r11,cpsr
 cmp r5,#38
 beq nf_scr_undefined
 cmp r5,#40
 beq nf_mvbar_undefined
 cmp r5,#42
 beq nf_nsacr_undefined
 cmp r5,#18
 bne nf_unexpected_undefined
 movw r10,#:lower16:nf_udf_resume
 movt r10,#:upper16:nf_udf_resume
 cmp r8,r10
 bne nf_unexpected_undefined
 movw r10,#0x01d3
 movt r10,#0x6000
 cmp r9,r10
 bne nf_unexpected_undefined
 mov r1,r11
 bl nf_publish
 mov r1,r9
 bl nf_publish
 mov r1,r8
 bl nf_publish
 mov lr,r8
 movs pc,lr
nf_unexpected_undefined:
 mov r1,#0
 movw r2,#0xf200
 b nf_fault
nf_scr_undefined:
 movw r10,#:lower16:nf_scr_resume
 movt r10,#:upper16:nf_scr_resume
 b nf_context_undefined
nf_mvbar_undefined:
 movw r10,#:lower16:nf_mvbar_resume
 movt r10,#:upper16:nf_mvbar_resume
 b nf_context_undefined
nf_nsacr_undefined:
 movw r10,#:lower16:nf_nsacr_resume
 movt r10,#:upper16:nf_nsacr_resume
 b nf_context_undefined
nf_context_undefined:
 cmp r8,r10
 bne nf_unexpected_undefined
 movw r10,#0x01d3
 movt r10,#0x6000
 cmp r9,r10
 bne nf_unexpected_undefined
 movw r10,#0x01db
 movt r10,#0x6000
 cmp r11,r10
 bne nf_unexpected_undefined
 mov r6,#1
 mov r1,#0
 mov lr,r8
 movs pc,lr
nf_data_abort:
 mov r8,lr
 mrs r9,spsr
 mrs r11,cpsr
 cmp r5,#28
 bne nf_unexpected_abort
 movw r10,#:lower16:(nf_abort_resume+4)
 movt r10,#:upper16:(nf_abort_resume+4)
 cmp r8,r10
 bne nf_unexpected_abort
 movw r10,#0x01d3
 movt r10,#0x6000
 cmp r9,r10
 bne nf_unexpected_abort
 mrc p15,0,r1,c5,c0,0
 and r10,r1,#15
 cmp r10,#1
 bne nf_unexpected_abort
 tst r1,#0xc00
 bne nf_unexpected_abort
 bl nf_publish
 mrc p15,0,r1,c6,c0,0
 cmp r1,#1
 bne nf_unexpected_abort
 bl nf_publish
 mov r1,r11
 bl nf_publish
 mov r1,r9
 bl nf_publish
 mov r1,r8
 bl nf_publish
 mrc p15,0,r1,c1,c0,0
 movw r3,#0x007a
 movt r3,#0x00c5
 cmp r1,r3
 bne nf_unexpected_abort
 bic r2,r1,#2
 dsb sy
 mcr p15,0,r2,c1,c0,0
 isb sy
 mov lr,r8
 subs pc,lr,#4
nf_unexpected_abort:
 mrc p15,0,r1,c6,c0,0
 movw r2,#0xf000
nf_fault:
 movt r2,#0x4e46
 orr r2,r2,r5
 str r1,[r0,#0x2c]
 dsb sy
 str r2,[r0]
 dsb sy
 b nf_fault

.balign 4
.globl nf_request_buffer
nf_request_buffer:
 .word 0xb1b9adbd,0xfedcba98,0x76543210,0xffffffff,0x0,0x7fffffff,0xeca86420,0xdb97531f
