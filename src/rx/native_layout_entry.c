#include <stdint.h>
extern uint32_t nf_rx_layout_selftest(uint32_t *);
/* Windows-Testentry ohne CRT/TLS-Nutzung;Zig-PE-Link verlangt diesen Anker. */
uint32_t _tls_index=0;
uint32_t nf_native_layout_entry(void){
 uint32_t count=0,result=nf_rx_layout_selftest(&count);
#ifdef NF_LAYOUT_COUNT_MODE
 return result?0x80000000u|result:count;
#else
 return result;
#endif
}
