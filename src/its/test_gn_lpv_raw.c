#include "notfunk_gn_lpv_raw.h"
#include <stddef.h>

static void fill(void *v,uint32_t n,uint8_t byte) {
    volatile uint8_t *p=v;for(uint32_t i=0;i<n;i++)p[i]=byte;
}
static void put32(uint8_t *p,uint32_t v) {
    volatile uint8_t *q=p;q[0]=(uint8_t)(v>>24);q[1]=(uint8_t)(v>>16);
    q[2]=(uint8_t)(v>>8);q[3]=(uint8_t)v;
}
static void put16(uint8_t *p,uint32_t v) {
    volatile uint8_t *q=p;q[0]=(uint8_t)(v>>8);q[1]=(uint8_t)v;
}
static int all(const void *v,uint32_t n,uint8_t byte) {
    const volatile uint8_t *p=v;for(uint32_t i=0;i<n;i++)if(p[i]!=byte)return 0;
    return 1;
}
static int same(const void *a,const void *b,uint32_t n) {
    const volatile uint8_t *x=a,*y=b;for(uint32_t i=0;i<n;i++)if(x[i]!=y[i])return 0;
    return 1;
}
void nf_gn_lpv_raw_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_gn_lpv_raw_view);out[1]=_Alignof(struct nf_gn_lpv_raw_view);
    out[2]=offsetof(struct nf_gn_lpv_raw_view,speed_signed_cms);
    out[3]=offsetof(struct nf_gn_lpv_raw_view,heading_raw_deci_degrees);
    out[4]=offsetof(struct nf_gn_lpv_raw_view,observations);
    out[5]=offsetof(struct nf_gn_lpv_raw_view,sentinel_policy);
}
int nf_gn_lpv_raw_selftest(uint32_t *count) {
    uint32_t checks=0;
#define CHECK(x) do{++checks;if(!(x)){*count=checks;return -(int)checks;}}while(0)
    uint8_t input[32],before[32];uint8_t *p=input+1;
    struct {uint32_t guard;struct nf_gn_lpv_raw_view view;uint8_t tail[32];uint32_t end;} box;
    fill(input,sizeof(input),0x69);put32(p,0xfedcba98u);put32(p+4,0x76543210u);
    put32(p+8,0xdeadbeefu);put32(p+12,(uint32_t)-900000000);put32(p+16,1800000000u);
    put16(p+20,0xc000);put16(p+22,3599);for(uint32_t i=0;i<sizeof(input);i++)((volatile uint8_t *)before)[i]=input[i];
    fill(&box,sizeof(box),0xa5);
    CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
    CHECK(box.view.gn_addr_hi==0xfedcba98u && box.view.gn_addr_lo==0x76543210u && box.view.tst_tai_ms_mod32==0xdeadbeefu);
    CHECK(box.view.latitude_1e7==-900000000 && box.view.longitude_1e7==1800000000);
    CHECK(box.view.pai==1 && box.view.speed_raw15==0x4000 && box.view.speed_signed_cms==-16384 && box.view.heading_raw_deci_degrees==3599);
    CHECK(box.view.observations==0 && box.view.sentinel_policy==0);
    CHECK(all(&box.guard,4,0xa5) && all(box.tail,32,0xa5) && all(&box.end,4,0xa5));
    CHECK(same(input,before,sizeof(input)));
    const uint32_t raw_words[8]={0,0x3fff,0x4000,0x7fff,0x8000,0xbfff,0xc000,0xffff};
    const int32_t speeds[4]={0,16383,-16384,-1};
    for(uint32_t i=0;i<8;i++){
        put16(p+20,raw_words[i]);fill(&box,sizeof(box),0xa5);
        CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
        CHECK(box.view.pai==i/4 && box.view.speed_raw15==(raw_words[i]&0x7fffu) && box.view.speed_signed_cms==speeds[i%4]);
        CHECK(all(box.tail,32,0xa5) && all(&box.guard,4,0xa5) && all(&box.end,4,0xa5));
    }
    const uint32_t headings[4]={3599,3600,3601,0xffff};
    for(uint32_t i=0;i<4;i++){
        put16(p+22,headings[i]);
        CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
        CHECK(box.view.heading_raw_deci_degrees==headings[i] && box.view.observations==(i?4u:0u) && box.view.sentinel_policy==0);
    }
    const int32_t coords[5][2]={{900000000,-1800000000},{-900000001,1800000001},{INT32_MIN,INT32_MAX},{900000001,1800000001},{-1,-1}};
    const uint32_t flags[5]={0,3,3,3,0};put16(p+22,0);
    for(uint32_t i=0;i<5;i++){
        put32(p+12,(uint32_t)coords[i][0]);put32(p+16,(uint32_t)coords[i][1]);
        CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
        CHECK(box.view.latitude_1e7==coords[i][0] && box.view.longitude_1e7==coords[i][1] && box.view.observations==flags[i]);
    }
    fill(p,24,0);CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
    CHECK(box.view.tst_tai_ms_mod32==0 && box.view.latitude_1e7==0 && box.view.longitude_1e7==0 && box.view.speed_signed_cms==0 && box.view.observations==0 && box.view.sentinel_policy==0);
    fill(p,24,0xff);CHECK(nf_gn_lpv_raw_decode(1,p,24,&box.view,64)==0);
    CHECK(box.view.gn_addr_hi==UINT32_MAX && box.view.gn_addr_lo==UINT32_MAX && box.view.tst_tai_ms_mod32==UINT32_MAX && box.view.latitude_1e7==-1 && box.view.longitude_1e7==-1 && box.view.speed_signed_cms==-1 && box.view.heading_raw_deci_degrees==65535 && box.view.observations==4 && box.view.sentinel_policy==0);
#define REJECT(expr,code) do{fill(&box,sizeof(box),0xa5);CHECK((expr)==(code));CHECK(all(&box,sizeof(box),0xa5));}while(0)
    REJECT(nf_gn_lpv_raw_decode(1,0,24,&box.view,64),-1500);
    REJECT(nf_gn_lpv_raw_decode(1,p,24,0,64),-1500);
    REJECT(nf_gn_lpv_raw_decode(1,p,23,&box.view,64),-1507);
    REJECT(nf_gn_lpv_raw_decode(1,p,25,&box.view,64),-1507);
    REJECT(nf_gn_lpv_raw_decode(0,p,23,&box.view,64),-1506);
    REJECT(nf_gn_lpv_raw_decode(0,p,24,&box.view,43),-1505);
    REJECT(nf_gn_lpv_raw_decode(1,p,24,(struct nf_gn_lpv_raw_view *)((uint8_t *)&box+5),64),-1502);
    REJECT(nf_gn_lpv_raw_decode(1,(const uint8_t *)&box+52,24,&box.view,64),-1503);
    *count=checks;return 0;
#undef REJECT
#undef CHECK
}
