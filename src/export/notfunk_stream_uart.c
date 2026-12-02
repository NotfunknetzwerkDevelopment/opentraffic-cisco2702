/* Nur der neue Adapter. Provider bleibt unveraendertes existierendes Assembler-
 * nf_boot_uart_putc, neue Tests rufen diese Linkeinheit niemals auf. */
#include "notfunk_stream_sink.h"
extern int nf_boot_uart_putc(uint32_t byte);
static int uart_byte(void *context,uint32_t byte){
    (void)context;
    return nf_boot_uart_putc(byte);
}
int nf_stream_uart_send(const uint8_t *bytes,uint32_t count,
                         uint32_t budget,uint32_t *sent){
    const struct nf_stream_sink sink={uart_byte,0,0};
    return nf_stream_send(&sink,bytes,count,budget,sent);
}
