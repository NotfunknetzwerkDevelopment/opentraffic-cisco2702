ENTRY(nf_radio_entry)
SECTIONS { . = 0; .text : { *(.text) } /DISCARD/ : { *(.ARM.attributes) *(.note.GNU-stack) *(.comment) } }
