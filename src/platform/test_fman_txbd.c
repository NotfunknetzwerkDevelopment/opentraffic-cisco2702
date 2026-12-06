#include "notfunk_fman_txbd.h"
#include <stddef.h>
static uint8_t frame[65538];
static uint8_t oversized_output[65536];
static void fill(void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)((volatile uint8_t *)p)[i]=v;
}
static int all(const void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)if(((const volatile uint8_t *)p)[i]!=v)return 0;
    return 1;
}
static int same(const void *a,const void *b,uint32_t n) {
    for(uint32_t i=0;i<n;++i)
        if(((const volatile uint8_t *)a)[i]!=((const volatile uint8_t *)b)[i])return 0;
    return 1;
}
uint32_t nf_fman_txbd_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_fman_txbd_input);out[1]=_Alignof(struct nf_fman_txbd_input);
    out[2]=offsetof(struct nf_fman_txbd_input,frame_capacity);
    out[3]=offsetof(struct nf_fman_txbd_input,frame_bytes);
    out[4]=offsetof(struct nf_fman_txbd_input,dma_hi);out[5]=offsetof(struct nf_fman_txbd_input,dma_lo);
    return 0;
}
/* Eigenstaendige konstante Formatvektoren; keine Produktionshelfer/Bitmakros. */
static const struct {
    uint32_t length,bus;
    uint8_t expected[16];
} vectors[]={
    {1,0,{8,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0}},
    {1,0xffffffff,{8,0,0,1,0,0,0,0,0,0,0,0,255,255,255,255}},
    {16,0xfffffff0,{8,0,0,16,0,0,0,0,0,0,0,0,255,255,255,240}},
    {0x1234,0x01020304,{8,0,18,52,0,0,0,0,0,0,0,0,1,2,3,4}},
    {65535,0xffff0001,{8,0,255,255,0,0,0,0,0,0,0,0,255,255,0,1}},
    {65535,0x76543210,{8,0,255,255,0,0,0,0,0,0,0,0,118,84,50,16}}
};
#define CHECK(x) do {++*checks;if(!(x))return __LINE__;} while(0)
#define REJECT(expr,status) do {fill(output,sizeof(output),0xa5);CHECK((expr)==(status));CHECK(all(output,sizeof(output),0xa5));} while(0)
uint32_t nf_fman_txbd_selftest(uint32_t *checks) {
    *checks=0;
    _Alignas(struct nf_fman_txbd_input) uint8_t output[96],scratch[128];
    struct nf_fman_txbd_input in={frame,65535,1,0,0},bad;
    CHECK(sizeof(in)==sizeof(void *)+16);
    CHECK(offsetof(struct nf_fman_txbd_input,dma_lo)==sizeof(void *)+12);
    for(uint32_t i=0;i<sizeof(vectors)/sizeof(vectors[0]);++i)
        for(uint32_t fa=0;fa<4;++fa)for(uint32_t da=0;da<4;++da) {
            in.frame=frame+fa;in.frame_bytes=vectors[i].length;in.dma_lo=vectors[i].bus;
            fill(output,sizeof(output),0xa5);
            CHECK(nf_fman_txbd_prepare(&in,output+4+da,64)==0);
            CHECK(same(output+4+da,vectors[i].expected,16));
            CHECK(all(output,4+da,0xa5)&&all(output+20+da,sizeof(output)-20-da,0xa5));
        }
    in.frame=frame;in.frame_bytes=0x1234;in.dma_lo=0x01020304;
    for(uint32_t cap=16;cap<=64;++cap) {
        fill(output,sizeof(output),0xa5);
        CHECK(nf_fman_txbd_prepare(&in,output+4,cap)==0);
        CHECK(same(output+4,vectors[3].expected,16)&&all(output+20,sizeof(output)-20,0xa5)&&all(output,4,0xa5));
    }
    for(uint32_t cap=0;cap<16;++cap)
        REJECT(nf_fman_txbd_prepare(&in,output+4,cap),NF_FMAN_TXBD_CAPACITY);
    REJECT(nf_fman_txbd_prepare(0,output+4,64),NF_FMAN_TXBD_ARGUMENT);
    REJECT(nf_fman_txbd_prepare(&in,0,64),NF_FMAN_TXBD_ARGUMENT);
    REJECT(nf_fman_txbd_prepare((const struct nf_fman_txbd_input *)(UINTPTR_MAX-3u),output+4,64),NF_FMAN_TXBD_RANGE);
    REJECT(nf_fman_txbd_prepare(&in,(uint8_t *)(UINTPTR_MAX-3u),64),NF_FMAN_TXBD_RANGE);
    REJECT(nf_fman_txbd_prepare((const struct nf_fman_txbd_input *)(const void *)(scratch+1),output+4,64),NF_FMAN_TXBD_ALIGNMENT);
    REJECT(nf_fman_txbd_prepare(&in,(uint8_t *)(void *)&in,64),NF_FMAN_TXBD_ALIAS);
    REJECT(nf_fman_txbd_prepare(&in,(uint8_t *)(void *)&in+sizeof(in)-1,16),NF_FMAN_TXBD_ALIAS);
    REJECT(nf_fman_txbd_prepare(&in,frame+65534,16),NF_FMAN_TXBD_ALIAS);
    bad=in;bad.frame=0;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_ARGUMENT);
    bad=in;bad.frame=(const uint8_t *)(UINTPTR_MAX-3u);REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_RANGE);
    bad=in;bad.frame=(const uint8_t *)(const void *)&bad;bad.frame_capacity=1;
    REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_ALIAS);
    bad=in;bad.frame=output+67;bad.frame_capacity=1;
    REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_ALIAS);
    bad=in;bad.frame_capacity=0;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_BUDGET);
    bad=in;bad.frame_capacity=65536;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_BUDGET);
    fill(oversized_output,sizeof(oversized_output),0xa5);
    CHECK(nf_fman_txbd_prepare(&in,oversized_output,sizeof(oversized_output))==NF_FMAN_TXBD_BUDGET);
    CHECK(all(oversized_output,sizeof(oversized_output),0xa5));
    bad=in;bad.frame_bytes=0;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_LENGTH);
    bad=in;bad.frame_bytes=65536;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_LENGTH);
    bad=in;bad.frame_capacity=1;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_LENGTH);
    bad=in;bad.dma_hi=1;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_DMA_ADDRESS);
    bad=in;bad.frame_bytes=2;bad.dma_lo=0xffffffff;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_DMA_ADDRESS);
    bad=in;bad.frame_bytes=65535;bad.dma_lo=0xffff0002;REJECT(nf_fman_txbd_prepare(&bad,output+4,64),NF_FMAN_TXBD_DMA_ADDRESS);
    /* Exakt angrenzende echte Objekte, einschliesslich unbenutzter Tails. */
    struct {struct nf_fman_txbd_input input;uint8_t frame[32];uint8_t bd[32];} adjacent;
    adjacent.input.frame=adjacent.frame;adjacent.input.frame_capacity=32;
    adjacent.input.frame_bytes=16;adjacent.input.dma_hi=0;adjacent.input.dma_lo=0xfffffff0;
    fill(adjacent.bd,sizeof(adjacent.bd),0xa5);
    CHECK(nf_fman_txbd_prepare(&adjacent.input,adjacent.bd,sizeof(adjacent.bd))==0);
    CHECK(same(adjacent.bd,vectors[2].expected,16)&&all(adjacent.bd+16,16,0xa5));
    return 0;
}
