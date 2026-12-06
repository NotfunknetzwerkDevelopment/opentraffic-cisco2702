#include "notfunk_mpdu_rx_pdu_ingress.h"
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_mpdu_rx_pdu_ingress_selftest(uint32_t *);
enum { NF_DIAG_EXPECTED_CHECKS=52, NF_DIAG_COOKIE=0x34900348u, NF_DIAG_FAILURE=-849 };
static int text(const char *s) {
    while(*s){int r=nf_boot_uart_putc((uint8_t)*s++);if(r)return r;}
    return 0;
}
static int hex(uint32_t v) {
    const char *digits="0123456789ABCDEF";
    for(uint32_t i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)digits[v>>28]);if(r)return r;v<<=4;}
    return 0;
}
/* Synthetische Softwarediagnose. Der Selftest verwendet nur seinen typisierten
 * RAMsink; hier wird ausschliesslich die bekannte Konsolen-UART angesprochen.
 * Kein Receiver-/PCI-/ARM-/DMA-/RFstart. Startup/Monitorreturn sind separat. */
int nf_notfunk_c_main(void) {
    uint32_t count=0,result=nf_mpdu_rx_pdu_ingress_selftest(&count);
    uint32_t fields[8]={result,count,sizeof(struct nf_mpdu_rx_pdu_ingress_result),
        sizeof(struct nf_mpdu_rx_pdu_ingress_input),NF_DIAG_COOKIE,0,0,0};
    int status=text("NFMPD349:");if(status)return status;
    for(uint32_t i=0;i<8;i++){status=hex(fields[i]);if(status)return status;}
    status=text("\r\n");if(status)return status;
    return result || count!=NF_DIAG_EXPECTED_CHECKS ? NF_DIAG_FAILURE : 0;
}
