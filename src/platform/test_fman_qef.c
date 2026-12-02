#include "notfunk_fman_qef.h"
#include <stddef.h>
#ifdef NF_FMAN_QEF_PUBLIC_REFERENCE
#include "fman_qef_public_reference.h"
#endif
extern uint32_t nf_fman_qef_test_crc32(const uint8_t *, uint32_t);
_Static_assert(sizeof(struct nf_fman_qef_policy) == 28, "policy ABI");
_Static_assert(sizeof(struct nf_fman_qef_view) == 48, "view ABI");
static void fill(void *p, uint32_t n, uint8_t v) {
    for (uint32_t i = 0; i < n; ++i) ((volatile uint8_t *)p)[i] = v;
}
static void copy(void *d, const void *s, uint32_t n) {
    for (uint32_t i = 0; i < n; ++i)
        ((volatile uint8_t *)d)[i] = ((const volatile uint8_t *)s)[i];
}
static int all(const void *p, uint32_t n, uint8_t v) {
    for (uint32_t i = 0; i < n; ++i)
        if (((const volatile uint8_t *)p)[i] != v) return 0;
    return 1;
}
static void put32(volatile uint8_t *p, uint32_t v) {
    p[0]=(uint8_t)(v>>24); p[1]=(uint8_t)(v>>16);
    p[2]=(uint8_t)(v>>8); p[3]=(uint8_t)v;
}
/* Eigenstaendige Testoracle, nicht der Produktions-CRC-Aufruf. */
static uint32_t oracle_crc(const uint8_t *p, uint32_t n) {
    uint32_t c=0;
    for(uint32_t i=0;i<n;++i) {
        c^=p[i];
        for(uint32_t bit=0;bit<8;++bit) {
            if(c&1u)c=(c>>1)^0xedb88320u;else c>>=1;
        }
    }
    return c;
}
static void seal(uint8_t *b, uint32_t n) {put32(b+n-4,oracle_crc(b,n-4));}
static void synthetic(uint8_t *b) {
    volatile uint8_t *v=b;
    fill(b,252,0); put32(b,252); v[4]='Q';v[5]='E';v[6]='F';v[7]=1;
    v[71]=1;v[72]=3;v[73]=255;v[74]=1;v[75]=1;
    put32(b+220,0x20800000);put32(b+228,1);put32(b+232,244);
    v[236]=160;v[238]=18;put32(b+244,0x12345678);seal(b,252);
}
uint32_t nf_fman_qef_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_fman_qef_policy);
    out[1]=sizeof(struct nf_fman_qef_view);
    out[2]=_Alignof(struct nf_fman_qef_policy);
    out[3]=_Alignof(struct nf_fman_qef_view);
    out[4]=offsetof(struct nf_fman_qef_policy,max_code_bytes);
    out[5]=offsetof(struct nf_fman_qef_view,crc32);
    return 0;
}
#define CHECK(x) do {++*checks;if(!(x))return __LINE__;} while(0)
#define REJECT(expr,status) do {fill(&g,sizeof(g),0xa5);CHECK((expr)==(status));CHECK(all(&g,sizeof(g),0xa5));} while(0)
uint32_t nf_fman_qef_selftest(uint32_t *checks) {
    *checks=0;
    struct nf_fman_qef_policy policy={1023,1,1,160,0,18,22512};
    struct {uint32_t pre;struct nf_fman_qef_view out;uint32_t post;} g;
    _Alignas(4) uint8_t storage[256], changed[256], unaligned[64];
    _Alignas(4) uint8_t base[252];synthetic(base);
    const uint8_t vector[9]={'1','2','3','4','5','6','7','8','9'};
    CHECK(nf_fman_qef_test_crc32(vector,9)==0x2dfd2d88u);
    CHECK(nf_fman_qef_test_crc32(vector,0)==0u);
    CHECK(nf_fman_qef_test_crc32(vector,9)!=0xcbf43926u);
    for(uint32_t align=0;align<4;++align) {
        copy(storage+align,base,sizeof(base));fill(&g,sizeof(g),0xa5);
        CHECK(nf_fman_qef_preflight(storage+align,252,&policy,&g.out)==0);
        CHECK(g.pre==0xa5a5a5a5u&&g.post==0xa5a5a5a5u);
        CHECK(g.out.container_bytes==252&&g.out.code_offset==244&&g.out.code_bytes==4&&g.out.code_words==1);
        CHECK(g.out.iram_offset==0&&g.out.soc_model==1023&&g.out.soc_major==1&&g.out.soc_minor==1);
        CHECK(g.out.ucode_major==160&&g.out.ucode_minor==0&&g.out.ucode_revision==18&&g.out.crc32==oracle_crc(base,248));
    }
    REJECT(nf_fman_qef_preflight(0,252,&policy,&g.out),NF_FMAN_QEF_ARGUMENT);
    REJECT(nf_fman_qef_preflight(base,252,0,&g.out),NF_FMAN_QEF_ARGUMENT);
    REJECT(nf_fman_qef_preflight(base,252,&policy,0),NF_FMAN_QEF_ARGUMENT);
    REJECT(nf_fman_qef_preflight((const uint8_t *)(UINTPTR_MAX-3u),252,&policy,&g.out),NF_FMAN_QEF_RANGE);
    REJECT(nf_fman_qef_preflight(base,252,(const struct nf_fman_qef_policy *)(UINTPTR_MAX-3u),&g.out),NF_FMAN_QEF_RANGE);
    REJECT(nf_fman_qef_preflight(base,252,&policy,(struct nf_fman_qef_view *)(UINTPTR_MAX-3u)),NF_FMAN_QEF_RANGE);
    fill(unaligned,sizeof(unaligned),0xa5);
    REJECT(nf_fman_qef_preflight(base,252,(const struct nf_fman_qef_policy *)(const void *)(unaligned+1),&g.out),NF_FMAN_QEF_ALIGNMENT);
    REJECT(nf_fman_qef_preflight(base,252,&policy,(struct nf_fman_qef_view *)(void *)(unaligned+1)),NF_FMAN_QEF_ALIGNMENT);
    CHECK(all(unaligned,sizeof(unaligned),0xa5));
    REJECT(nf_fman_qef_preflight(base,252,(const struct nf_fman_qef_policy *)(const void *)base,&g.out),NF_FMAN_QEF_ALIAS);
    REJECT(nf_fman_qef_preflight(base,252,&policy,(struct nf_fman_qef_view *)(void *)base),NF_FMAN_QEF_ALIAS);
    REJECT(nf_fman_qef_preflight(base,252,&policy,(struct nf_fman_qef_view *)(void *)&policy),NF_FMAN_QEF_ALIAS);
    for(uint32_t n=0;n<252;++n)
        REJECT(nf_fman_qef_preflight(base,n,&policy,&g.out),n<248?NF_FMAN_QEF_TRUNCATED:NF_FMAN_QEF_LENGTH);
    for(uint32_t i=0;i<3;++i) {
        copy(changed,base,252);changed[4+i]^=1;
        REJECT(nf_fman_qef_preflight(changed,252,&policy,&g.out),NF_FMAN_QEF_MAGIC);
    }
    const struct {uint32_t at,value,width;int status;} cases[]={
        {7,0,1,NF_FMAN_QEF_VERSION},{7,2,1,NF_FMAN_QEF_VERSION},
        {70,1,1,NF_FMAN_QEF_LAYOUT},{71,0,1,NF_FMAN_QEF_LAYOUT},
        {71,2,1,NF_FMAN_QEF_LAYOUT},{71,255,1,NF_FMAN_QEF_LAYOUT},
        {224,4,4,NF_FMAN_QEF_LAYOUT},{232,0,4,NF_FMAN_QEF_LAYOUT},
        {232,120,4,NF_FMAN_QEF_LAYOUT},{232,243,4,NF_FMAN_QEF_LAYOUT},
        {232,248,4,NF_FMAN_QEF_LAYOUT},{232,0xfffffffc,4,NF_FMAN_QEF_LAYOUT},
        {228,0,4,NF_FMAN_QEF_LENGTH},{228,2,4,NF_FMAN_QEF_LENGTH},
        {228,0x3fffffc2,4,NF_FMAN_QEF_LENGTH},{228,0xffffffff,4,NF_FMAN_QEF_LENGTH},
        {0,0,4,NF_FMAN_QEF_LENGTH},{0,256,4,NF_FMAN_QEF_LENGTH},
        {0,0xffffffff,4,NF_FMAN_QEF_LENGTH},
        {73,254,1,NF_FMAN_QEF_REVISION},{74,2,1,NF_FMAN_QEF_REVISION},
        {75,0,1,NF_FMAN_QEF_REVISION},{236,159,1,NF_FMAN_QEF_REVISION},
        {237,1,1,NF_FMAN_QEF_REVISION},{238,17,1,NF_FMAN_QEF_REVISION},
        {8,1,1,NF_FMAN_QEF_CRC},{220,0,1,NF_FMAN_QEF_CRC},
        {244,0,1,NF_FMAN_QEF_CRC},{248,0,1,NF_FMAN_QEF_CRC},
        {251,0,1,NF_FMAN_QEF_CRC}
    };
    for(uint32_t i=0;i<sizeof(cases)/sizeof(cases[0]);++i) {
        copy(changed,base,252);
        if(cases[i].width==4)put32(changed+cases[i].at,cases[i].value);
        else changed[cases[i].at]=(uint8_t)cases[i].value;
        REJECT(nf_fman_qef_preflight(changed,252,&policy,&g.out),cases[i].status);
    }
    copy(changed,base,252);changed[252]=0;
    REJECT(nf_fman_qef_preflight(changed,253,&policy,&g.out),NF_FMAN_QEF_LENGTH);
    put32(changed,253);
    REJECT(nf_fman_qef_preflight(changed,253,&policy,&g.out),NF_FMAN_QEF_LENGTH);
    const uint32_t ignored[]={8,69,76,80,88,120,124,155,156,219,220,223,239,240,243};
    for(uint32_t i=0;i<sizeof(ignored)/sizeof(ignored[0]);++i) {
        copy(changed,base,252);changed[ignored[i]]^=0x80;seal(changed,252);
        fill(&g,sizeof(g),0xa5);
        CHECK(nf_fman_qef_preflight(changed,252,&policy,&g.out)==0);
        CHECK(g.pre==0xa5a5a5a5u&&g.post==0xa5a5a5a5u);
    }
    struct nf_fman_qef_policy bad=policy;
    bad.max_code_bytes=0;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.max_code_bytes=5;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.max_code_bytes=0xfffffffc;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.soc_model=0x1023;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.soc_major=2;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.soc_minor=2;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.ucode_major=256;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.ucode_minor=256;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.ucode_revision=256;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_POLICY);
    bad=policy;bad.ucode_revision=17;REJECT(nf_fman_qef_preflight(base,252,&bad,&g.out),NF_FMAN_QEF_REVISION);
    /* Beruehrende gueltige Spannen, keine ueberlappenden Bytes. */
    struct {uint8_t blob[252];struct nf_fman_qef_policy p;struct nf_fman_qef_view v;} adjacent;
    copy(adjacent.blob,base,252);adjacent.p=policy;
    CHECK(nf_fman_qef_preflight(adjacent.blob,252,&adjacent.p,&adjacent.v)==0);
    CHECK(adjacent.v.code_bytes==4);
    /* Synthetisches Rawarray ist ausdruecklich kein QEF-Container. */
    fill(changed,sizeof(changed),0xff);
    REJECT(nf_fman_qef_preflight(changed,252,&policy,&g.out),NF_FMAN_QEF_MAGIC);
#ifdef NF_FMAN_QEF_PUBLIC_REFERENCE
    CHECK(sizeof(nf_qef_public_reference)==22760);
    fill(&g,sizeof(g),0xa5);
    CHECK(nf_fman_qef_preflight(nf_qef_public_reference,sizeof(nf_qef_public_reference),&policy,&g.out)==0);
    CHECK(g.pre==0xa5a5a5a5u&&g.post==0xa5a5a5a5u);
    CHECK(g.out.container_bytes==22760&&g.out.code_offset==244&&g.out.code_bytes==22512&&g.out.code_words==5628);
    CHECK(g.out.iram_offset==0&&g.out.soc_model==1023&&g.out.soc_major==1&&g.out.soc_minor==1);
    CHECK(g.out.ucode_major==160&&g.out.ucode_minor==0&&g.out.ucode_revision==18&&g.out.crc32==0x6804efb0u);
    bad=policy;bad.max_code_bytes=22508;
    REJECT(nf_fman_qef_preflight(nf_qef_public_reference,sizeof(nf_qef_public_reference),&bad,&g.out),NF_FMAN_QEF_BUDGET);
    bad=policy;bad.soc_minor=0;
    REJECT(nf_fman_qef_preflight(nf_qef_public_reference,sizeof(nf_qef_public_reference),&bad,&g.out),NF_FMAN_QEF_REVISION);
#endif
    return 0;
}
