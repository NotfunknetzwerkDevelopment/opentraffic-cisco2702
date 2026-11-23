#include <stdint.h>
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_rx_snapshot_selftest(uint32_t *);
static int text(const char *s){while(*s){int r=nf_boot_uart_putc((uint8_t)*s++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(unsigned i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
int nf_notfunk_c_main(void){
 uint32_t count=0,result=nf_rx_snapshot_selftest(&count);int r=text("NFRXVIEW1:");if(r)return r;
 uint32_t fields[5]={result,count,0x8006,0,0};
 for(unsigned i=0;i<5;i++)if((r=hex(fields[i])))return r;
 if((r=text("\r\n")))return r;return result?-760:0;
}
