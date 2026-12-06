#include "notfunk_gn_rx_pdu.h"
#include <stddef.h>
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
/* Eigene synthetische Testbytes. Keine oeffentlichen Capture-/Stationsdaten. */
static uint32_t packet(uint8_t *p,uint32_t transport,uint32_t app) {
    fill(p,128,0);
    BYTE(p,0)=0x11; BYTE(p,2)=0x0d; BYTE(p,3)=1;
    BYTE(p,4)=(uint8_t)(transport<<4); BYTE(p,5)=0x50;
    BYTE(p,6)=0xa5; BYTE(p,7)=0x80; BYTE(p,10)=1;
    be16(p+8,app+4);
    for(uint32_t i=12;i<36;i++) BYTE(p,i)=(uint8_t)(i*3u+7u);
    BYTE(p,36)=0x12; BYTE(p,37)=0x34; BYTE(p,38)=0x56; BYTE(p,39)=0x78;
    be16(p+40,0xcafe); be16(p+42,0x0103);
    for(uint32_t i=0;i<app;i++) BYTE(p,44+i)=(uint8_t)(0x80u+i);
    if(app>=6) {
        BYTE(p,44)=0xff; BYTE(p,45)=0x7e;
        BYTE(p,46)=0x11; BYTE(p,47)=0x22; BYTE(p,48)=0x33; BYTE(p,49)=0x44;
    }
    return 44+app;
}
static int positive(uint8_t *p,uint32_t n,uint32_t transport,
                    uint32_t remaining,uint32_t maximum,uint32_t next) {
    _Alignas(4) uint8_t output[140],expected[140];
    uint8_t before[128];
    for(uint32_t i=0;i<128;i++) BYTE(before,i)=BYTE(p,i);
    fill(output,sizeof(output),0xa5); fill(expected,sizeof(expected),0xa5);
    uint32_t observations=(remaining!=1u || maximum!=1u)?1u:0u;
    if(next==0u) observations|=2u;
    const uint32_t words[23]={1,3000,remaining,maximum,0xa5,1,transport,
        12,0x12345678,40,n-40,0xcafe,transport==1u?0x0103u:0u,
        transport==2u?0x0103u:0u,44,n-44,observations,
        1,0xff,0x7e,0x11223344,6,n-50};
    for(uint32_t i=0;i<92;i++) BYTE(expected,4+i)=((const volatile uint8_t *)words)[i];
    return nf_gn_rx_pdu_decode(1,p,n,(struct nf_gn_rx_pdu_view *)(output+4),132)==0 &&
           same(output,expected,sizeof(output)) && same(p,before,128);
}
static int reject(uint32_t profile,uint8_t *p,uint32_t n,int expected) {
    _Alignas(4) uint8_t output[140],before_out[140];
    uint8_t before_in[128];
    fill(output,sizeof(output),0x5a); fill(before_out,sizeof(before_out),0x5a);
    for(uint32_t i=0;i<128;i++) BYTE(before_in,i)=BYTE(p,i);
    return nf_gn_rx_pdu_decode(profile,p,n,(struct nf_gn_rx_pdu_view *)(output+4),132)==expected &&
           same(output,before_out,sizeof(output)) && same(p,before_in,128);
}
uint32_t nf_gn_rx_pdu_selftest(uint32_t *checks) {
    _Alignas(4) uint8_t input[132],out[140];
    uint8_t unchanged[140];
    _Alignas(4) static uint8_t oversized_input[65536];
    _Alignas(4) static uint8_t oversized_output[65536];
    uint8_t *p=input+1;
    struct nf_gn_rx_pdu_view *v=(struct nf_gn_rx_pdu_view *)(out+4);
    *checks=0;
    CHECK(sizeof(*v)==92 && _Alignof(struct nf_gn_rx_pdu_view)==4);
    CHECK(offsetof(struct nf_gn_rx_pdu_view,pdu)==68);
    for(uint32_t transport=1;transport<=2;transport++) {
        uint32_t n=packet(p,transport,9);
        CHECK(positive(p,n,transport,1,1,1));
        BYTE(p,10)=10; CHECK(positive(p,n,transport,1,10,1));
        BYTE(p,0)=0x10; BYTE(p,3)=0; BYTE(p,10)=0;
        CHECK(positive(p,n,transport,0,0,0));
        n=packet(p,transport,6); CHECK(positive(p,n,transport,1,1,1));
    }
    const uint32_t short_apps[]={0,1,5};
    for(uint32_t i=0;i<3;i++) {
        uint32_t n=packet(p,2,short_apps[i]);
        CHECK(reject(1,p,n,NF_ITS_PDU_TRUNCATED));
    }
    uint32_t n=packet(p,2,9);
    CHECK(reject(0,p,n,NF_ITS_PDU_INPUT_PROFILE));
    CHECK(reject(2,p,n,NF_ITS_PDU_INPUT_PROFILE));
    BYTE(p,0)=0x12; CHECK(reject(1,p,n,NF_GN_SECURED));
    BYTE(p,0)=0x02; CHECK(reject(1,p,n,NF_GN_VERSION));
    BYTE(p,0)=0x11; BYTE(p,3)=2; CHECK(reject(1,p,n,NF_GN_HOPS));
    CHECK(reject(0,p,n,NF_ITS_PDU_INPUT_PROFILE));
    n=packet(p,2,9); be16(p+8,12); CHECK(reject(1,p,n,NF_GN_LENGTH));
    n=packet(p,2,9); fill(out,sizeof(out),0x5a); fill(unchanged,sizeof(unchanged),0x5a);
    CHECK(nf_gn_rx_pdu_decode(1,NULL,n,v,132)==NF_GN_ARGUMENT);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,NULL,132)==NF_GN_ARGUMENT);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,v,91)==NF_GN_RX_PDU_CAPACITY);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,(struct nf_gn_rx_pdu_view *)(out+5),91)==NF_GN_RX_PDU_ALIGNMENT);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,(struct nf_gn_rx_pdu_view *)input,128)==NF_GN_ALIAS);
    CHECK(nf_gn_rx_pdu_decode(1,out+135,1,v,132)==NF_GN_ALIAS);
    CHECK(nf_gn_rx_pdu_decode(1,(const uint8_t *)(UINTPTR_MAX-3u),8,v,132)==NF_GN_RX_PDU_RANGE);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,(struct nf_gn_rx_pdu_view *)(UINTPTR_MAX-3u),132)==NF_GN_RX_PDU_RANGE);
    CHECK(nf_gn_rx_pdu_decode(1,oversized_input,sizeof(oversized_input),v,132)==NF_GN_RX_PDU_BUDGET);
    CHECK(nf_gn_rx_pdu_decode(1,p,n,(struct nf_gn_rx_pdu_view *)oversized_output,
                            sizeof(oversized_output))==NF_GN_RX_PDU_BUDGET);
    CHECK(same(out,unchanged,sizeof(out)));
    return 0;
}
void nf_gn_rx_pdu_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_gn_rx_pdu_view);
    out[1]=_Alignof(struct nf_gn_rx_pdu_view);
    out[2]=offsetof(struct nf_gn_rx_pdu_view,pdu);
    out[3]=sizeof(struct nf_gn_shb_rx_view);
    out[4]=sizeof(struct nf_its_pdu_header_view);
}
