ENTRY(nf_bootrom_diag_entry_358)
SECTIONS {
 .text 0x02003000 : { KEEP(*(.text.nf_bootrom_diag_entry_358)) *(.text*) }
 .rodata ALIGN(4096) : { *(.rodata*) *(.srodata*) }
 .data ALIGN(64) : { *(.data*) *(.sdata*) KEEP(*(.nf_bootrom_diag_saved_358)) }
 .bss ALIGN(64) (NOLOAD) : {
  nf_bootrom_diag_bss_start_358 = .;
  *(.bss*) *(.sbss*) *(COMMON)
  . = ALIGN(4); nf_bootrom_diag_bss_end_358 = .;
 }
 .stack ALIGN(64) (NOLOAD) : {
  nf_bootrom_diag_stack_bottom_358 = .;
  . += 65536; nf_bootrom_diag_stack_top_358 = .;
 }
 ASSERT(. <= 0x02023000, "358 exceeds fixed128KiB private extent")
 /DISCARD/ : { *(.comment*) *(.note*) *(.eh_frame*) }
}
