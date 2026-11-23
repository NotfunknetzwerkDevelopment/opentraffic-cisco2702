ENTRY(nf_notfunk_c_entry)
SECTIONS {
 .text 0x02003000 : { KEEP(*(.text.nf_notfunk_c_entry)) *(.text*) }
 .rodata ALIGN(4096) : { *(.rodata*) }
 .data ALIGN(64) : { *(.data*) *(.sdata*) KEEP(*(.nf_boot_saved)) }
 .bss ALIGN(64) (NOLOAD) : { nf_bss_start = .; *(.bss*) *(.sbss*) *(COMMON) . = ALIGN(4); nf_bss_end = .; }
 .stack ALIGN(64) (NOLOAD) : { . += 65536; nf_stack_top = .; }
 /DISCARD/ : { *(.comment*) *(.note*) *(.eh_frame*) }
}
