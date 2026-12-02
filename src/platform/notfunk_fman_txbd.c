#include "notfunk_fman_txbd.h"

/* Eigene Implementierung von Formatfakten, kein kopierter GPL-Treibercode.
 * U-Boot 183acb700378a8cfc5d50a01a65de93fb2c24586:
 * drivers/net/fm/fm.h:33..68 (BD/QD-Layout und READY/LAST),
 * drivers/net/fm/eth.c:445..498 (32Bit-Adressprofil und Publishfolge).
 * Diese Funktion endet VOR jedem READY-/QD-Publish und greift nicht auf
 * Controller, numerische DMA-Adressen oder Frameinhalte zu.
 */
static int span(const void *p, uint32_t n) {
    return (uintptr_t)n <= UINTPTR_MAX - (uintptr_t)p;
}
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
static void be16(volatile uint8_t *p,uint32_t v) {
    p[0]=(uint8_t)(v>>8);p[1]=(uint8_t)v;
}
static void be32(volatile uint8_t *p,uint32_t v) {
    p[0]=(uint8_t)(v>>24);p[1]=(uint8_t)(v>>16);
    p[2]=(uint8_t)(v>>8);p[3]=(uint8_t)v;
}
int nf_fman_txbd_prepare(const struct nf_fman_txbd_input *in,
                        uint8_t *bd,uint32_t bd_capacity) {
    if(!in || !bd)return NF_FMAN_TXBD_ARGUMENT;
    if(!span(in,sizeof(*in)) || !span(bd,bd_capacity))return NF_FMAN_TXBD_RANGE;
    if((uintptr_t)in % _Alignof(struct nf_fman_txbd_input))
        return NF_FMAN_TXBD_ALIGNMENT;
    if(overlap(in,sizeof(*in),bd,bd_capacity))return NF_FMAN_TXBD_ALIAS;
    if(!in->frame)return NF_FMAN_TXBD_ARGUMENT;
    uint32_t frame_capacity=in->frame_capacity;
    if(!span(in->frame,frame_capacity))return NF_FMAN_TXBD_RANGE;
    if(overlap(in,sizeof(*in),in->frame,frame_capacity) ||
       overlap(bd,bd_capacity,in->frame,frame_capacity))return NF_FMAN_TXBD_ALIAS;
    if(!frame_capacity || frame_capacity>NF_FMAN_TXBD_MAX_BYTES ||
       bd_capacity>NF_FMAN_TXBD_MAX_BYTES)return NF_FMAN_TXBD_BUDGET;
    uint32_t n=in->frame_bytes;
    if(!n || n>NF_FMAN_TXBD_MAX_BYTES || n>frame_capacity)return NF_FMAN_TXBD_LENGTH;
    if(bd_capacity<NF_FMAN_TXBD_BYTES)return NF_FMAN_TXBD_CAPACITY;
    uint32_t bus=in->dma_lo;
    if(in->dma_hi || n-1u>UINT32_MAX-bus)return NF_FMAN_TXBD_DMA_ADDRESS;

    volatile uint8_t *d=bd;
    be16(d,NF_FMAN_TXBD_LAST);be16(d+2,n);
    for(uint32_t i=4;i<10;++i)d[i]=0;
    be16(d+10,0);be32(d+12,bus);
    return 0;
}
