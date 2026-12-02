#include "notfunk_otsh_export.h"
#include <stddef.h>

static uint8_t source[65540],destination[65640];
static uint32_t count;
static const uint32_t sizes[]={1,2,3,255,256,65535,65536};
#define CHECK(x) do { count++; if (!(x)) { *checks=count; return __LINE__; } } while (0)
static uint32_t get32(const uint8_t *p) {
    const volatile uint8_t *v=p;
    return (uint32_t)v[0]|((uint32_t)v[1]<<8)|((uint32_t)v[2]<<16)|((uint32_t)v[3]<<24);
}
static void fill(uint8_t *p,uint32_t n,uint8_t v) { for(uint32_t i=0;i<n;i++) ((volatile uint8_t *)p)[i]=v; }
static int filled(const uint8_t *p,uint32_t n,uint8_t v) { for(uint32_t i=0;i<n;i++) if(p[i]!=v)return 0; return 1; }
static void copy_bytes(void *to,const void *from,uint32_t n) {
    for(uint32_t i=0;i<n;i++) ((volatile uint8_t *)to)[i]=((const volatile uint8_t *)from)[i];
}
uint32_t nf_otsh_export_selftest(uint32_t *checks) {
    count=0;
    CHECK(sizeof(struct nf_otsh_export_input)==32+sizeof(void *));
    CHECK(offsetof(struct nf_otsh_export_input,snapshot)==32);
    CHECK(offsetof(struct nf_otsh_export_input,before)==24&&offsetof(struct nf_otsh_export_input,after)==28);
    for(uint32_t i=0;i<sizeof(source);i++) ((volatile uint8_t *)source)[i]=(uint8_t)(13u*i+7u);
    struct nf_otsh_export_input in;
    volatile struct nf_otsh_export_input *v=&in;
    v->profile=0x8006;v->payload_kind=1;v->input_format=1;v->cpu_base=0x12345678;
    v->snapshot_bytes=1;v->source_kind=1;v->snapshot=source+1;
    v->before[0]=0x81;v->before[1]=0x32;v->before[2]=0x76;v->before[3]=0x54;
    v->after[0]=0x91;v->after[1]=0x42;v->after[2]=0x86;v->after[3]=0x64;
    for(uint32_t j=0;j<sizeof(sizes)/sizeof(sizes[0]);j++)for(uint32_t f=1;f<=2;f++)for(uint32_t k=1;k<=2;k++) {
        in.snapshot_bytes=sizes[j];in.input_format=f;in.source_kind=k;
        fill(destination,sizeof(destination),0xa5); uint32_t written=0xdeadbeef;
        CHECK(nf_otsh_export_encode(&in,destination+1,in.snapshot_bytes+48,&written)==0);
        CHECK(written==in.snapshot_bytes+48);
        CHECK(destination[0]==0xa5 && filled(destination+1+written,sizeof(destination)-1-written,0xa5));
        CHECK(destination[1]=='O'&&destination[2]=='T'&&destination[3]=='S'&&destination[4]=='H');
        CHECK(destination[5]==1&&destination[6]==0&&destination[7]==48&&destination[8]==0);
        CHECK(get32(destination+9)==0x8006&&get32(destination+13)==1);
        CHECK(get32(destination+17)==f&&get32(destination+21)==0x12345678);
        CHECK(get32(destination+25)==0x54763281&&get32(destination+29)==0x64864291);
        CHECK(get32(destination+33)==in.snapshot_bytes&&get32(destination+37)==k);
        CHECK(get32(destination+41)==0&&get32(destination+45)==0);
        for(uint32_t i=0;i<in.snapshot_bytes;i++) CHECK(destination[49+i]==source[1+i]);
    }
    in.snapshot_bytes=17;in.input_format=2;in.source_kind=2;
    for(uint32_t capacity=0;capacity<65;capacity++) {
        fill(destination,100,0xa5);uint32_t written=0xdeadbeef;
        CHECK(nf_otsh_export_encode(&in,destination+1,capacity,&written)==NF_OTSH_EXPORT_CAPACITY);
        CHECK(filled(destination,100,0xa5)&&written==0xdeadbeef);
    }
    for(uint32_t kind=0;kind<10;kind++) {
        struct nf_otsh_export_input bad;copy_bytes(&bad,&in,sizeof(in));int want=NF_OTSH_EXPORT_ARGUMENT;
        if(kind==0)bad.snapshot=0;
        if(kind==1){bad.profile=0;want=NF_OTSH_EXPORT_PROFILE;}
        if(kind==2){bad.payload_kind=0;want=NF_OTSH_EXPORT_PAYLOAD_KIND;}
        if(kind==3){bad.input_format=0;want=NF_OTSH_EXPORT_FORMAT;}
        if(kind==4){bad.input_format=3;want=NF_OTSH_EXPORT_FORMAT;}
        if(kind==5){bad.source_kind=0;want=NF_OTSH_EXPORT_SOURCE;}
        if(kind==6){bad.source_kind=3;want=NF_OTSH_EXPORT_SOURCE;}
        if(kind==7){bad.snapshot_bytes=0;want=NF_OTSH_EXPORT_LENGTH;}
        if(kind==8){bad.snapshot_bytes=65537;want=NF_OTSH_EXPORT_LENGTH;}
        if(kind==9){bad.snapshot_bytes=UINT32_MAX;want=NF_OTSH_EXPORT_LENGTH;}
        fill(destination,100,0xa5);uint32_t written=0xdeadbeef;
        CHECK(nf_otsh_export_encode(&bad,destination+1,100,&written)==want);
        CHECK(filled(destination,100,0xa5)&&written==0xdeadbeef);
    }
    uint32_t written=0xdeadbeef;
    CHECK(nf_otsh_export_encode(0,destination,100,&written)==NF_OTSH_EXPORT_ARGUMENT);
    CHECK(nf_otsh_export_encode(&in,0,100,&written)==NF_OTSH_EXPORT_ARGUMENT);
    CHECK(nf_otsh_export_encode(&in,destination,100,0)==NF_OTSH_EXPORT_ARGUMENT);
    CHECK(nf_otsh_export_encode(&in,(uint8_t *)&in,sizeof(in),&written)==NF_OTSH_EXPORT_ALIAS);
    CHECK(nf_otsh_export_encode(&in,destination,100,(uint32_t *)&in)==NF_OTSH_EXPORT_ALIAS);
    CHECK(nf_otsh_export_encode(&in,destination,100,(uint32_t *)destination)==NF_OTSH_EXPORT_ALIAS);
    CHECK(nf_otsh_export_encode(&in,source,100,&written)==NF_OTSH_EXPORT_ALIAS);
    CHECK(nf_otsh_export_encode(&in,destination,100,(uint32_t *)(source+4))==NF_OTSH_EXPORT_ALIAS);
    /* Ausschliesslich mathematische Pointergrenzen: jeder Aufruf muss vor
     * dem ersten Zugriff auf den absichtlich ungueltigen Pointer abbrechen. */
    CHECK(nf_otsh_export_encode((const struct nf_otsh_export_input *)(UINTPTR_MAX-8),destination,100,&written)==NF_OTSH_EXPORT_RANGE);
    CHECK(nf_otsh_export_encode(&in,(uint8_t *)(UINTPTR_MAX-8),100,&written)==NF_OTSH_EXPORT_RANGE);
    CHECK(nf_otsh_export_encode(&in,destination,100,(uint32_t *)(UINTPTR_MAX-1))==NF_OTSH_EXPORT_RANGE);
    struct nf_otsh_export_input bad;copy_bytes(&bad,&in,sizeof(in));bad.snapshot=(const uint8_t *)(UINTPTR_MAX-8);
    CHECK(nf_otsh_export_encode(&bad,destination,100,&written)==NF_OTSH_EXPORT_RANGE);
    CHECK(written==0xdeadbeef);
    CHECK(filled(destination,100,0xa5));
    *checks=count;return 0;
}
uint32_t nf_otsh_export_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_otsh_export_input);out[1]=offsetof(struct nf_otsh_export_input,snapshot);
    out[2]=offsetof(struct nf_otsh_export_input,before);out[3]=offsetof(struct nf_otsh_export_input,after);return 0;
}
