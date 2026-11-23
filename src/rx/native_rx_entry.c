#include <stdint.h>
extern uint32_t nf_rx_snapshot_selftest(uint32_t *);
/* Zig 0.13 erzwingt beim PE-Link diesen Symbolanker auch ohne TLS-Nutzung.
 * Der Test verwendet weder TLS noch CRT; kein produktiver Firmwarebestandteil. */
uint32_t _tls_index=0;
/* Freestanding Windows-Test ohne CRT/DLL-Importe; Rueckgabecode wird separat
 * mit absichtlich17 lieferndem Kontrollbuild geprueft. Kein Produktionsentry. */
uint32_t nf_native_entry(void){
#ifdef NF_RX_EXIT_CONTROL
 return 17;
#else
 uint32_t checks=0;return nf_rx_snapshot_selftest(&checks);
#endif
}
