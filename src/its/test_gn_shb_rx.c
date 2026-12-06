#include "notfunk_gn_shb_rx.h"
#include <stddef.h>

/* Nur eigene synthetische Bytes. Keine Capture-, Positions- oder Vendorbytes. */
#define BYTE(p,i) (((volatile uint8_t *)(p))[i])
#define CHECK(x) do { ++*checks; if (!(x)) return (uint32_t)__LINE__; } while (0)
static void fill(void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;i++) BYTE(p,i)=v;
}
static int same(const void *a,const void *b,uint32_t n) {
    const volatile uint8_t *x=a,*y=b;
    for(uint32_t i=0;i<n;i++) if(x[i]!=y[i]) return 0;
    return 1;
}
static void be16(uint8_t *p,uint32_t value) {
    BYTE(p,0)=(uint8_t)(value>>8); BYTE(p,1)=(uint8_t)value;
}
static uint32_t packet(uint8_t *p,uint32_t transport,uint32_t app) {
    fill(p,128,0);
    BYTE(p,0)=0x11; BYTE(p,2)=0x0d; BYTE(p,3)=1;
    BYTE(p,4)=(uint8_t)(transport<<4); BYTE(p,5)=0x50;
    BYTE(p,6)=0xa5; BYTE(p,7)=0x80; BYTE(p,10)=1;
    be16(p+8,app+4);
    for(uint32_t i=12;i<36;i++) BYTE(p,i)=(uint8_t)(i*3u+7u);
    BYTE(p,36)=0x12; BYTE(p,37)=0x34; BYTE(p,38)=0x56; BYTE(p,39)=0x78;
    be16(p+40,0xcafe); be16(p+42,0x0103);
    for(uint32_t i=0;i<app;i++) BYTE(p,44+i)=(uint8_t)(0xd0u+i);
    return 44+app;
}
static int positive(uint8_t *p,uint32_t n,uint32_t transport,
                    uint32_t remaining,uint32_t maximum,uint32_t next) {
    _Alignas(4) uint8_t output[108],expected[108];
    uint8_t before[128];
    for(uint32_t i=0;i<128;i++) BYTE(before,i)=BYTE(p,i);
    fill(output,sizeof(output),0xa5); fill(expected,sizeof(expected),0xa5);
    uint32_t observations=(remaining!=1u || maximum!=1u)?1u:0u;
    if(next==0u) observations|=2u;
    const uint32_t words[17]={1,3000,remaining,maximum,0xa5,1,transport,
        12,0x12345678,40,n-40,0xcafe,transport==1u?0x0103u:0u,
        transport==2u?0x0103u:0u,44,n-44,observations};
    for(uint32_t i=0;i<68;i++) BYTE(expected,4+i)=((const volatile uint8_t *)words)[i];
    return nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)(output+4),100)==0 &&
           same(output,expected,sizeof(output)) && same(p,before,128);
}
static int reject(uint8_t *p,uint32_t n,int expected) {
    _Alignas(4) uint8_t output[108],before_out[108];
    uint8_t before_in[128];
    fill(output,sizeof(output),0x5a); fill(before_out,sizeof(before_out),0x5a);
    for(uint32_t i=0;i<128;i++) BYTE(before_in,i)=BYTE(p,i);
    return nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)(output+4),100)==expected &&
           same(output,before_out,sizeof(output)) && same(p,before_in,128);
}
uint32_t nf_gn_shb_rx_selftest(uint32_t *checks) {
    _Alignas(4) uint8_t input[132],out[108];
    uint8_t unchanged[108];
    _Alignas(4) static uint8_t oversized_input[65536];
    _Alignas(4) static uint8_t oversized_output[65536];
    uint8_t *p=input+1;
    struct nf_gn_shb_rx_view *v=(struct nf_gn_shb_rx_view *)(out+4);
    *checks=0;
    CHECK(sizeof(*v)==68 && _Alignof(struct nf_gn_shb_rx_view)==4);
    CHECK(offsetof(struct nf_gn_shb_rx_view,observations)==64);
    for(uint32_t transport=1;transport<=2;transport++) {
        uint32_t n=packet(p,transport,7);
        CHECK(positive(p,n,transport,1,1,1));
        BYTE(p,10)=10; CHECK(positive(p,n,transport,1,10,1));
        BYTE(p,0)=0x10; CHECK(positive(p,n,transport,1,10,0));
        BYTE(p,3)=0; BYTE(p,10)=0; CHECK(positive(p,n,transport,0,0,0));
        BYTE(p,3)=255; BYTE(p,10)=255; CHECK(positive(p,n,transport,255,255,0));
        BYTE(p,10)=254; CHECK(reject(p,n,NF_GN_HOPS));
        n=packet(p,transport,0); CHECK(positive(p,n,transport,1,1,1));
    }
    uint32_t n=packet(p,2,7);
    for(uint32_t base=0;base<4;base++) {
        static const uint32_t units[4]={50,1000,10000,100000};
        BYTE(p,2)=(uint8_t)((63u<<2)|base);
        CHECK(nf_gn_shb_rx_decode(p,n,v,100)==0 && v->gn.lifetime_ms==63u*units[base]);
    }
    n=packet(p,2,7);
    const uint32_t short_lengths[]={0,3,4,11,12,39};
    for(uint32_t i=0;i<sizeof(short_lengths)/sizeof(short_lengths[0]);i++)
        CHECK(reject(p,short_lengths[i],NF_GN_TRUNCATED));
    CHECK(reject(p,40,NF_GN_LENGTH)); CHECK(reject(p,n-1,NF_GN_LENGTH));
    CHECK(reject(p,n+1,NF_GN_LENGTH));
    be16(p+8,3); CHECK(reject(p,43,NF_GN_TRUNCATED));
    n=packet(p,2,7);
    BYTE(p,0)=0x01; CHECK(reject(p,n,NF_GN_VERSION));
    BYTE(p,0)=0x12; CHECK(reject(p,4,NF_GN_SECURED));
    BYTE(p,0)=0x13; CHECK(reject(p,n,NF_GN_UNSUPPORTED));
    n=packet(p,2,7);
    const uint32_t reserved_offsets[]={1,4,7,11};
    for(uint32_t i=0;i<4;i++) {
        BYTE(p,reserved_offsets[i])^=1;
        CHECK(reject(p,n,NF_GN_RESERVED));
        BYTE(p,reserved_offsets[i])^=1;
    }
    BYTE(p,5)=0x51; CHECK(reject(p,n,NF_GN_UNSUPPORTED));
    BYTE(p,5)=0x50; BYTE(p,4)=0x30; CHECK(reject(p,n,NF_GN_UNSUPPORTED));
    n=packet(p,2,7); fill(out,sizeof(out),0x5a); fill(unchanged,sizeof(unchanged),0x5a);
    CHECK(nf_gn_shb_rx_decode(NULL,n,v,100)==NF_GN_ARGUMENT);
    CHECK(nf_gn_shb_rx_decode(p,n,NULL,100)==NF_GN_ARGUMENT);
    CHECK(nf_gn_shb_rx_decode(p,n,v,67)==NF_GN_RX_CAPACITY);
    CHECK(nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)(out+5),99)==NF_GN_RX_ALIGNMENT);
    CHECK(nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)input,128)==NF_GN_ALIAS);
    CHECK(nf_gn_shb_rx_decode(out+103,1,v,100)==NF_GN_ALIAS);
    CHECK(nf_gn_shb_rx_decode((const uint8_t *)(UINTPTR_MAX-3u),8,v,100)==NF_GN_RX_RANGE);
    CHECK(nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)(UINTPTR_MAX-3u),100)==NF_GN_RX_RANGE);
    fill(oversized_input,sizeof(oversized_input),0x11);
    CHECK(nf_gn_shb_rx_decode(oversized_input,sizeof(oversized_input),v,100)==NF_GN_RX_BUDGET);
    CHECK(nf_gn_shb_rx_decode(p,n,(struct nf_gn_shb_rx_view *)oversized_output,
                            sizeof(oversized_output))==NF_GN_RX_BUDGET);
    CHECK(same(out,unchanged,sizeof(out)));
    return 0;
}
void nf_gn_shb_rx_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_gn_shb_rx_view);
    out[1]=_Alignof(struct nf_gn_shb_rx_view);
    out[2]=offsetof(struct nf_gn_shb_rx_view,observations);
    out[3]=sizeof(struct nf_gn_shb_view);
}
