#include "notfunk_arm_rx_status.h"
#include <stddef.h>
static uint8_t oversized_span[65536];

static void fill(void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)((volatile uint8_t *)p)[i]=v;
}
static int all(const void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)if(((const volatile uint8_t *)p)[i]!=v)return 0;
    return 1;
}
static void put32(uint8_t *p,uint32_t v) {
    for(uint32_t i=0;i<4;++i)((volatile uint8_t *)p)[i]=(uint8_t)(v>>(8*i));
}
static void put16(uint8_t *p,uint32_t v) {
    ((volatile uint8_t *)p)[0]=(uint8_t)v;((volatile uint8_t *)p)[1]=(uint8_t)(v>>8);
}
uint32_t nf_arm_rx_status_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_arm_rx_status_input);
    out[1]=_Alignof(struct nf_arm_rx_status_input);
    out[2]=offsetof(struct nf_arm_rx_status_input,slot_capacity);
    out[3]=offsetof(struct nf_arm_rx_status_input,slot_bytes);
    out[4]=offsetof(struct nf_arm_rx_status_input,frame_copy);
    out[5]=offsetof(struct nf_arm_rx_status_input,frame_capacity);
    out[6]=offsetof(struct nf_arm_rx_status_input,frame_bytes);
    out[7]=offsetof(struct nf_arm_rx_status_input,arm_copy_base);
    out[8]=sizeof(struct nf_arm_rx_status_view);
    out[9]=_Alignof(struct nf_arm_rx_status_view);
    return 0;
}
#define CHECK(x) do {++*checks;if(!(x))return __LINE__;} while(0)
#define REJECT(expr,status) do {fill(output,sizeof(output),0xa5);CHECK((expr)==(status));CHECK(all(output,sizeof(output),0xa5));} while(0)
uint32_t nf_arm_rx_status_selftest(uint32_t *checks) {
    *checks=0;
    uint8_t slot[16],copy[16];
    _Alignas(struct nf_arm_rx_status_input) uint8_t output[64],scratch[96];
    struct nf_arm_rx_status_view *view=(struct nf_arm_rx_status_view *)(void *)(output+4);
    struct nf_arm_rx_status_input in={slot,sizeof(slot),8,copy,sizeof(copy),2,0x31000060},bad;
    CHECK(sizeof(*view)==20&&_Alignof(struct nf_arm_rx_status_view)==4);
    const uint32_t lengths[]={0,1,8192,8193,65535};
    for(uint32_t i=0;i<5;++i)for(uint32_t a=0;a<2;++a) {
        fill(slot,sizeof(slot),0x6d);fill(copy,sizeof(copy),0x63);fill(output,sizeof(output),0xa5);
        uint32_t n=lengths[i],word=0xa0100005u|(n<<4),arm=a?0:0x31000000;
        put32(slot+a,word);put32(slot+a+4,arm);put16(copy+a,n);
        in.slot=slot+a;in.slot_capacity=sizeof(slot)-a;in.frame_copy=copy+a;
        in.frame_capacity=sizeof(copy)-a;in.arm_copy_base=arm+0x60;
        int result=nf_arm_rx_status_decode(&in,view,48);
        CHECK(result==(n<=8192?0:NF_ARM_RX_STATUS_GUARD_MISMATCH));
        if(n<=8192) {
            CHECK(view->status_word==word&&view->arm_frame==arm&&
                  view->descriptor_length==n&&view->frame_length==n&&view->length_copy_offset==0);
            CHECK(all(output,4,0xa5)&&all(output+24,40,0xa5));
        }else CHECK(all(output,sizeof(output),0xa5));
    }
    in.slot=slot;in.slot_capacity=sizeof(slot);in.slot_bytes=4;
    in.frame_copy=(const uint8_t *)(UINTPTR_MAX-1u);in.frame_capacity=0xffffffff;
    in.frame_bytes=0xffffffff;in.arm_copy_base=0xffffffff;
    put32(slot,0xffffffffu&~0x100000u);
    REJECT(nf_arm_rx_status_decode(&in,view,48),NF_ARM_RX_STATUS_NOT_READY);
    in.slot_bytes=8;in.frame_copy=copy;in.frame_capacity=sizeof(copy);in.frame_bytes=2;in.arm_copy_base=0x31000060;
    put32(slot,0x100800);put32(slot+4,0x31000000);put16(copy,128);
    fill(output,sizeof(output),0xa5);
    CHECK(nf_arm_rx_status_decode(&in,view,48)==0&&view->descriptor_length==128);
    CHECK(all(output,4,0xa5)&&all(output+24,40,0xa5));
    put16(copy,129);REJECT(nf_arm_rx_status_decode(&in,view,48),NF_ARM_RX_STATUS_GUARD_MISMATCH);put16(copy,128);
    put32(slot+4,0xffffff9e);in.arm_copy_base=0xfffffffe;
    fill(output,sizeof(output),0xa5);CHECK(nf_arm_rx_status_decode(&in,view,48)==0&&view->arm_frame==0xffffff9e);
    put32(slot+4,0xffffff9f);REJECT(nf_arm_rx_status_decode(&in,view,48),NF_ARM_RX_STATUS_RANGE);
    put32(slot+4,0x31000000);in.arm_copy_base=0x31000060;
    REJECT(nf_arm_rx_status_decode(0,view,48),NF_ARM_RX_STATUS_ARGUMENT);
    REJECT(nf_arm_rx_status_decode(&in,0,48),NF_ARM_RX_STATUS_ARGUMENT);
    REJECT(nf_arm_rx_status_decode((const struct nf_arm_rx_status_input *)(UINTPTR_MAX-3u),view,48),NF_ARM_RX_STATUS_RANGE);
    REJECT(nf_arm_rx_status_decode(&in,(struct nf_arm_rx_status_view *)(UINTPTR_MAX-3u),48),NF_ARM_RX_STATUS_RANGE);
    REJECT(nf_arm_rx_status_decode((const struct nf_arm_rx_status_input *)(const void *)(scratch+1),view,48),NF_ARM_RX_STATUS_ALIGNMENT);
    REJECT(nf_arm_rx_status_decode(&in,(struct nf_arm_rx_status_view *)(void *)(output+1),48),NF_ARM_RX_STATUS_ALIGNMENT);
    REJECT(nf_arm_rx_status_decode(&in,(struct nf_arm_rx_status_view *)(void *)&in,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.slot=0;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ARGUMENT);
    bad=in;bad.slot=(const uint8_t *)(UINTPTR_MAX-3u);REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_RANGE);
    bad=in;bad.slot=(const uint8_t *)(const void *)&bad;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.slot=output+51;bad.slot_capacity=8;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.slot_capacity=0;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_BUDGET);
    bad=in;bad.slot=oversized_span;bad.slot_capacity=65536;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_BUDGET);
    bad=in;bad.slot_bytes=3;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_SIZE);
    bad=in;bad.slot_bytes=17;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_SIZE);
    bad=in;bad.slot_bytes=7;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_SIZE);
    REJECT(nf_arm_rx_status_decode(&in,view,19),NF_ARM_RX_STATUS_CAPACITY);
    bad=in;bad.frame_copy=0;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ARGUMENT);
    bad=in;bad.frame_copy=(const uint8_t *)(UINTPTR_MAX-3u);REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_RANGE);
    bad=in;bad.frame_copy=(const uint8_t *)(const void *)&bad;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.frame_copy=slot+15;bad.frame_capacity=1;bad.frame_bytes=1;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.frame_copy=output+51;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_ALIAS);
    bad=in;bad.frame_copy=oversized_span;bad.frame_capacity=65536;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_BUDGET);
    bad=in;bad.frame_bytes=17;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_SIZE);
    bad=in;bad.arm_copy_base=0xffffffff;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_RANGE);
    bad=in;bad.arm_copy_base=0x31000061;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_FRAME_WINDOW);
    bad=in;bad.frame_bytes=1;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_FRAME_WINDOW);
    bad=in;bad.frame_copy=0;bad.frame_capacity=0;bad.frame_bytes=0;REJECT(nf_arm_rx_status_decode(&bad,view,48),NF_ARM_RX_STATUS_FRAME_WINDOW);
    return 0;
}
