#include <stdint.h>
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_mpdu_rx_pdu_ingress_selftest(uint32_t *);
extern int nf_gn_lpv_raw_selftest(uint32_t *);
extern int nf_otv2_location_json_selftest(uint32_t *);
extern uint32_t nf_its_g5_otv2_json_selftest(uint32_t *);
static int text(const char *s){while(*s){int r=nf_boot_uart_putc((uint8_t)*s++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(uint32_t i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
/* Reine eigene Softwarediagnose mit synthetischen Inputs und RAMsink.
 * UARTdruckt nur Ergebnisse/Counts, keine UUID-/Positions-/Capturewerte.
 * Kein PCI-/ARM-/DMA-/RFstart oder Netzwerkprovider. */
int nf_notfunk_c_main(void){
    uint32_t c348=0,c350=0,c351=0,c352=0;
    uint32_t r348=nf_mpdu_rx_pdu_ingress_selftest(&c348);
    int r350=nf_gn_lpv_raw_selftest(&c350);
    int r351=nf_otv2_location_json_selftest(&c351);
    uint32_t r352=nf_its_g5_otv2_json_selftest(&c352);
    uint32_t fields[8]={r348,c348,(uint32_t)r350,c350,(uint32_t)r351,c351,r352,c352};
    int r=text("NFALL353:");if(r)return r;
    for(uint32_t i=0;i<8;i++){r=hex(fields[i]);if(r)return r;}
    r=text("\r\n");if(r)return r;
    return r348 || r350 || r351 || r352 || c348!=52 || c350!=69 || c351!=97 || c352!=23 ? -853 : 0;
}
