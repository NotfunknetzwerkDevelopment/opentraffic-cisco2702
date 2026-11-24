#include <stdint.h>
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_rx_snapshot_selftest(uint32_t *);
extern uint32_t nf_rx_layout_selftest(uint32_t *);
static int text(const char *s){while(*s){int r=nf_boot_uart_putc((uint8_t)*s++);if(r)return r;}return 0;}
static int hex(uint32_t v){const char *h="0123456789ABCDEF";for(unsigned i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
int nf_notfunk_c_main(void){
 uint32_t snapshot_count=0,layout_count=0;
 uint32_t snapshot_result=nf_rx_snapshot_selftest(&snapshot_count);
 uint32_t layout_result=nf_rx_layout_selftest(&layout_count);
 uint32_t fields[8]={snapshot_result,snapshot_count,layout_result,layout_count,0x8006,44,0,0};
 int r=text("NFRXALL1:");if(r)return r;
 for(unsigned i=0;i<8;i++)if((r=hex(fields[i])))return r;
 if((r=text("\r\n")))return r;
 return snapshot_result||layout_result||snapshot_count!=14132||layout_count!=2085?-761:0;
}
