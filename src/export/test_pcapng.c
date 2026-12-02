#include "notfunk_pcapng.h"
#include <stddef.h>
#define CHECK(x) do { ++*checks; if(!(x)) return (uint32_t)__LINE__; } while(0)
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v;}
static uint32_t hash(const void *p,uint32_t n){uint32_t h=2166136261u;for(uint32_t i=0;i<n;i++)h=(h^((const volatile uint8_t *)p)[i])*16777619u;return h;}
static uint32_t le(const volatile uint8_t *p){return (uint32_t)p[0]|((uint32_t)p[1]<<8)|((uint32_t)p[2]<<16)|((uint32_t)p[3]<<24);}
static uint32_t eq(const uint8_t *a,const uint8_t *b,uint32_t n){for(uint32_t i=0;i<n;i++)if(a[i]!=b[i])return 0;return 1;}
static uint32_t all(const uint8_t *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)if(p[i]!=v)return 0;return 1;}
static const uint8_t absent_header[60]={
  0x0a,0x0d,0x0d,0x0a,28,0,0,0,0x4d,0x3c,0x2b,0x1a,1,0,0,0,
  255,255,255,255,255,255,255,255,28,0,0,0,1,0,0,0,32,0,0,0,
  105,0,0,0,0,16,0,0,13,0,1,0,0,0,0,0,0,0,0,0,32,0,0,0
};
uint32_t nf_pcapng_test_abi(uint32_t *p){p[0]=sizeof(struct nf_pcapng_config);p[1]=offsetof(struct nf_pcapng_config,fcs);p[2]=offsetof(struct nf_pcapng_config,snaplen);return 0;}
/* Gleiche Beispielausgabe fuer native Byte-Dump und separat gepruefte PPC-Bytes. */
uint32_t nf_pcapng_test_example(uint8_t *out){
    struct nf_pcapng_config c={1,1,4096};uint32_t n=0,k=0;
    const uint8_t frame[13]={0x08,0,0,0,255,255,255,255,255,255,0x12,0x34,0x56};
    if(nf_pcapng_begin(&c,out,92,&n) || n!=60) return 1;
    if(nf_pcapng_packet(&c,frame,sizeof(frame),out+n,92-n,&k) || k!=32) return 2;
    return 0;
}
uint32_t nf_pcapng_selftest(uint32_t *checks){
    *checks=0;struct nf_pcapng_config c={1,1,4096};
    _Alignas(8) uint8_t out[192],source[80];uint32_t n=0x87654321u;
    fill(source,sizeof(source),0x73);fill(out,sizeof(out),0xa5);
    CHECK(sizeof(c)==12&&offsetof(struct nf_pcapng_config,fcs)==4&&offsetof(struct nf_pcapng_config,snaplen)==8);
    CHECK(nf_pcapng_begin(&c,out+1,100,&n)==0&&n==60);
    CHECK(eq(out+1,absent_header,60)&&out[0]==0xa5&&all(out+61,sizeof(out)-61,0xa5));
    c.fcs=2;fill(out,sizeof(out),0xa5);CHECK(nf_pcapng_begin(&c,out,60,&n)==0&&n==60);
    CHECK(out[48]==32&&eq(out,absent_header,48)&&eq(out+49,absent_header+49,11)&&all(out+60,132,0xa5));
    for(uint32_t fcs=1;fcs<=2;fcs++)for(uint32_t align=0;align<4;align++)for(uint32_t bytes=fcs==2?4u:1u;bytes<=33;bytes++){
        c.fcs=fcs;for(uint32_t i=0;i<sizeof(source);i++)source[i]=(uint8_t)(17*i+bytes);
        uint32_t old=hash(source,sizeof(source)),need=16+((bytes+3)&~3u);n=0x87654321u;fill(out,sizeof(out),0xa5);
        CHECK(nf_pcapng_packet(&c,source+align,bytes,out+align,need,&n)==0&&n==need);
        CHECK(le(out+align)==3&&le(out+align+4)==need&&le(out+align+8)==bytes&&le(out+align+need-4)==need);
        CHECK(eq(out+align+12,source+align,bytes)&&all(out+align+12+bytes,need-16-bytes,0));
        CHECK(all(out,align,0xa5)&&all(out+align+need,sizeof(out)-align-need,0xa5)&&hash(source,sizeof(source))==old);
        fill(out,sizeof(out),0x5c);n=0x87654321u;
        CHECK(nf_pcapng_packet(&c,source+align,bytes,out+align,need-1,&n)==NF_PCAPNG_CAPACITY);
        CHECK(all(out,sizeof(out),0x5c)&&n==0x87654321u&&hash(source,sizeof(source))==old);
    }
    c.fcs=1;
    for(uint32_t cap=0;cap<60;cap++){
        fill(out,sizeof(out),0x5c);n=0x87654321u;
        CHECK(nf_pcapng_begin(&c,out,cap,&n)==NF_PCAPNG_CAPACITY);
        CHECK(n==0x87654321u&&all(out,sizeof(out),0x5c));
    }
    CHECK(nf_pcapng_begin(0,out,sizeof(out),&n)==NF_PCAPNG_ARGUMENT);
    CHECK(nf_pcapng_begin(&c,0,sizeof(out),&n)==NF_PCAPNG_ARGUMENT);
    CHECK(nf_pcapng_begin(&c,out,sizeof(out),0)==NF_PCAPNG_ARGUMENT);
    CHECK(nf_pcapng_packet(&c,0,1,out,sizeof(out),&n)==NF_PCAPNG_ARGUMENT);
    for(uint32_t which=0;which<3;which++){
        struct nf_pcapng_config bad=c;if(which==0)bad.payload_kind=0;else if(which==1)bad.fcs=0;else bad.snaplen=0;
        fill(out,sizeof(out),0x5c);n=0x87654321u;
        CHECK(nf_pcapng_begin(&bad,out,sizeof(out),&n)==NF_PCAPNG_PROFILE);
        CHECK(nf_pcapng_packet(&bad,source,10,out,sizeof(out),&n)==NF_PCAPNG_PROFILE);
        CHECK(n==0x87654321u&&all(out,sizeof(out),0x5c));
    }
    for(uint32_t bytes=0;bytes<=3;bytes++){
        c.fcs=2;fill(out,sizeof(out),0x5c);n=0x87654321u;
        CHECK(nf_pcapng_packet(&c,source,bytes,out,sizeof(out),&n)==NF_PCAPNG_LENGTH);
        CHECK(n==0x87654321u&&all(out,sizeof(out),0x5c));
    }
    c.fcs=1;c.snaplen=9;CHECK(nf_pcapng_packet(&c,source,10,out,sizeof(out),&n)==NF_PCAPNG_LENGTH);c.snaplen=4096;
    /* Nur mathematische Abweisungsprobes; keine gueltigen Nutzspeicherziele. */
    CHECK(nf_pcapng_packet(&c,(const uint8_t *)(UINTPTR_MAX-1u),4,out,sizeof(out),&n)==NF_PCAPNG_RANGE);
    CHECK(nf_pcapng_begin(&c,(uint8_t *)(UINTPTR_MAX-1u),4,&n)==NF_PCAPNG_RANGE);
    CHECK(nf_pcapng_begin((const struct nf_pcapng_config *)(UINTPTR_MAX-3u),out,sizeof(out),&n)==NF_PCAPNG_RANGE);
    CHECK(nf_pcapng_begin(&c,out,sizeof(out),(uint32_t *)(UINTPTR_MAX-3u))==NF_PCAPNG_RANGE);
    CHECK(nf_pcapng_packet(&c,(const uint8_t *)(uintptr_t)1u,UINT32_MAX,out,sizeof(out),&n)==NF_PCAPNG_RANGE);
    for(uint32_t offset=0;offset<16;offset++){
        fill(out,sizeof(out),0x5c);n=0x87654321u;
        CHECK(nf_pcapng_packet(&c,out+64+offset,8,out,80,&n)==NF_PCAPNG_ALIAS);
        CHECK(n==0x87654321u&&all(out,sizeof(out),0x5c));
    }
    /* Alias nur im unbenutzten Outputtail ist ebenfalls verboten. */
    fill(out,sizeof(out),0x5c);n=0x87654321u;
    CHECK(nf_pcapng_begin(&c,out,sizeof(out),(uint32_t *)(void *)(out+100))==NF_PCAPNG_ALIAS);
    CHECK(all(out,sizeof(out),0x5c));
    CHECK(nf_pcapng_packet(&c,(const uint8_t *)&n,4,out,sizeof(out),&n)==NF_PCAPNG_ALIAS);
    CHECK(n==0x87654321u&&all(out,sizeof(out),0x5c));
    uint32_t confighash=hash(&c,sizeof(c));
    CHECK(nf_pcapng_begin(&c,(uint8_t *)(void *)&c,sizeof(c),&n)==NF_PCAPNG_ALIAS);
    CHECK(hash(&c,sizeof(c))==confighash&&n==0x87654321u);
    CHECK(nf_pcapng_begin(&c,out,sizeof(out),(uint32_t *)(void *)&c)==NF_PCAPNG_ALIAS);
    CHECK(hash(&c,sizeof(c))==confighash&&all(out,sizeof(out),0x5c));
    /* Exakte angrenzende Spannen sind erlaubt. */
    fill(out,sizeof(out),0x5c);for(uint32_t i=0;i<13;i++)out[32+i]=(uint8_t)(17*i);
    CHECK(nf_pcapng_packet(&c,out+32,13,out,32,&n)==0&&n==32);
    CHECK(all(out+45,sizeof(out)-45,0x5c));
    fill(out,sizeof(out),0xa5);CHECK(nf_pcapng_test_example(out)==0);
    CHECK(eq(out,absent_header,60)&&le(out+60)==3&&le(out+64)==32&&le(out+68)==13&&le(out+88)==32&&all(out+92,100,0xa5));
    return 0;
}
