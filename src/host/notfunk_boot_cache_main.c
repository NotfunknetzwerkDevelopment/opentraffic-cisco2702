#include "notfunk_boot_cache_probe.h"
extern int nf_boot_uart_putc(uint32_t);
static int text(const char *p){while(*p){int r=nf_boot_uart_putc((uint8_t)*p++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(uint32_t i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}

/* Own cache-status diagnostic main. Link frozen353 startup/LD
 * read-only; never replace/modify the actual353 main/image or old reports.
 * Raw43B frame NFCSR356:+PVR/MSR/L1CSR0/L1CSR1 as8uppercaseHex each+CRLF.
 * No selftest, decoded-enable verdict, PHY/FMan/SVR access or provider start.
 * A zero return means all UART putc calls returned zero, not a separately
 * observed final-byte drain or host reception. Exceptions are not caught.
 */
int nf_notfunk_c_main(void){
    struct nf_boot_cache_raw raw;
    int r=nf_boot_cache_read(&raw,sizeof raw);if(r)return r;
    const uint32_t fields[4]={raw.pvr,raw.msr,raw.l1csr0,raw.l1csr1};
    r=text("NFCSR356:");if(r)return r;
    for(uint32_t i=0;i<4;i++){r=hex(fields[i]);if(r)return r;}
    return text("\r\n");
}
