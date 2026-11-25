#include "notfunk_snapshot_shb.h"
#include <stddef.h>
#define CHECK(x) do { ++*checks; if (!(x)) return (uint32_t)__LINE__; } while (0)
static void fill(void *p,uint32_t n,uint8_t v) { for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v; }
static void copy(void *d,const void *s,uint32_t n) { for(uint32_t i=0;i<n;i++)((volatile uint8_t *)d)[i]=((const volatile uint8_t *)s)[i]; }
static int equal(const void *a,const void *b,uint32_t n) { for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)a)[i]!=((const volatile uint8_t *)b)[i])return 0;return 1; }
static uint32_t hash(const void *p,uint32_t n) { uint32_t h=2166136261u;for(uint32_t i=0;i<n;i++)h=(h^((const volatile uint8_t *)p)[i])*16777619u;return h; }
static void le16(volatile uint8_t *p,uint32_t v) { p[0]=(uint8_t)v;p[1]=(uint8_t)(v>>8); }
static void le32(volatile uint8_t *p,uint32_t v) { for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(v>>(8*i)); }
static void be16(volatile uint8_t *p,uint32_t v) { p[0]=(uint8_t)(v>>8);p[1]=(uint8_t)v; }
static void be32(volatile uint8_t *p,uint32_t v) { for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(v>>(24-8*i)); }
static uint32_t crc(const volatile uint8_t *p,uint32_t n) { uint32_t c=0xffffffffu;for(uint32_t i=0;i<n;i++){c^=p[i];for(uint32_t b=0;b<8;b++)c=(c>>1)^((0u-(c&1u))&0xedb88320u);}return ~c; }
struct fixture {
    _Alignas(8) uint8_t storage[512],scratch[256],tokens[256];
    union { struct nf_rx_snapshot s; uint8_t pad[256]; } source;
    union { struct nf_snapshot_shb_input in; uint8_t pad[256]; } request;
    struct nf_snapshot_shb_output out;
    uint32_t offset,n;
};
static void refresh_fcs(struct fixture *f) {
    uint8_t *p=f->storage+1+f->offset+128;
    if(f->request.in.input_format==1)le32(p+f->n-4,crc(p,f->n-4));
}
static void prepare(struct fixture *f,uint32_t qos,uint32_t fcs,uint32_t t,uint32_t offset) {
    fill(f,sizeof(*f),0);fill(f->scratch,sizeof(f->scratch),0xa5);fill(&f->out,sizeof(f->out),0xa5);
    f->offset=offset;f->n=(qos?26u:24u)+8u+50u+(fcs?4u:0u);
    volatile uint8_t *d=f->storage+1+offset,*p=d+128,*g=p+(qos?26:24)+8;
    le16(d+0x60,128+f->n);p[0]=qos?0x88:8;if(qos)p[24]=7;
    uint32_t h=qos?26:24;p[h]=p[h+1]=0xaa;p[h+2]=3;p[h+6]=0x89;p[h+7]=0x47;
    g[0]=0x11;g[2]=0x0d;g[3]=1;g[4]=(uint8_t)(t<<4);g[5]=0x50;g[6]=0xa5;g[7]=0x80;
    be16(g+8,10);g[10]=1;for(uint32_t i=12;i<36;i++)g[i]=(uint8_t)(3*i+7);
    be32(g+36,0x12345678);be16(g+40,0x1234);be16(g+42,0x5678);
    for(uint32_t i=0;i<6;i++)g[44+i]=(uint8_t)(0xa0+i);
    le32(f->tokens,0x22010000+offset);copy(f->tokens+8,f->tokens,4);
    f->source.s.bytes=f->storage+1;f->source.s.size=offset+128+f->n+11;f->source.s.cpu_base=0x02010000;
    f->request.in.profile=0x8006;f->request.in.payload_kind=NF_SNAPSHOT_PAYLOAD_IEEE80211_MPDU;
    f->request.in.input_format=fcs?1:2;f->request.in.before=f->tokens;f->request.in.after=f->tokens+8;
    f->request.in.snapshot=&f->source.s;f->request.in.scratch=f->scratch;f->request.in.scratch_capacity=f->n+(qos?1:0);
    refresh_fcs(f);
}
uint32_t nf_snapshot_shb_test_abi(uint32_t *p) {
    p[0]=sizeof(struct nf_snapshot_shb_input);p[1]=sizeof(struct nf_snapshot_shb_output);
    p[2]=offsetof(struct nf_snapshot_shb_input,before);p[3]=offsetof(struct nf_snapshot_shb_input,scratch);
    p[4]=offsetof(struct nf_snapshot_shb_input,scratch_capacity);p[5]=offsetof(struct nf_snapshot_shb_output,application_offset_mpdu);return 0;
}
uint32_t nf_snapshot_shb_selftest(uint32_t *checks) {
    *checks=0;struct fixture f;_Alignas(8) uint8_t old[128];
    CHECK(sizeof(struct nf_snapshot_shb_output)==128);
    CHECK(sizeof(struct nf_snapshot_shb_input)==(sizeof(void *)==4?32:56));
    CHECK(offsetof(struct nf_snapshot_shb_input,before)==(sizeof(void *)==4?12:16));
    CHECK(offsetof(struct nf_snapshot_shb_input,scratch)==(sizeof(void *)==4?24:40));
    CHECK(offsetof(struct nf_snapshot_shb_input,scratch_capacity)==(sizeof(void *)==4?28:48));
    CHECK(offsetof(struct nf_snapshot_shb_output,application_offset_mpdu)==124);
    for(uint32_t q=0;q<2;q++)for(uint32_t fcs=0;fcs<2;fcs++)for(uint32_t t=1;t<=2;t++) {
        prepare(&f,q,fcs,t,q?7:0);uint32_t source=hash(f.storage,sizeof(f.storage));
        CHECK(nf_snapshot_shb_decode(&f.request.in,&f.out)==0);
        CHECK(hash(f.storage,sizeof(f.storage))==source);
        CHECK(equal(f.scratch,f.storage+1+f.offset+128,f.n));
        CHECK(f.scratch[f.n]==0xa5);
        CHECK(f.out.rx.profile==0x8006);CHECK(f.out.rx.cpu_address==0x02010000+f.offset);
        CHECK(f.out.rx.buffer_offset==f.offset);CHECK(f.out.rx.wire_length==128+f.n);
        CHECK(f.out.rx.payload_offset==f.offset+128);CHECK(f.out.rx.payload_length==f.n);CHECK(f.out.rx.marker_be==0);
        CHECK(f.out.packet.link.input_format==(fcs?1u:2u));CHECK(f.out.packet.link.frame_control==(q?0x88u:8u));
        CHECK(f.out.packet.link.mac_header_bytes==(q?26u:24u));CHECK(f.out.packet.link.network_offset==(q?34u:32u));
        CHECK(f.out.packet.link.network_bytes==50);CHECK(f.out.packet.link.ether_type==0x8947);
        CHECK(f.out.packet.link.qos_tid==(q?7u:16u));CHECK(f.out.packet.link.fcs_verified==fcs);
        CHECK(f.out.packet.gn.version==1);CHECK(f.out.packet.gn.lifetime_ms==3000);
        CHECK(f.out.packet.gn.remaining_hops==1);CHECK(f.out.packet.gn.maximum_hops==1);
        CHECK(f.out.packet.gn.traffic_class==0xa5);CHECK(f.out.packet.gn.mobile==1);CHECK(f.out.packet.gn.transport==t);
        CHECK(f.out.packet.gn.source_position_offset==12);CHECK(f.out.packet.gn.media_dependent_be==0x12345678);
        CHECK(f.out.packet.gn.btp_offset==40);CHECK(f.out.packet.gn.btp_bytes==10);CHECK(f.out.packet.gn.destination_port==0x1234);
        CHECK(f.out.packet.gn.source_port==(t==1?0x5678u:0u));CHECK(f.out.packet.gn.destination_port_info==(t==2?0x5678u:0u));
        CHECK(f.out.packet.gn.application_offset==44);CHECK(f.out.packet.gn.application_bytes==6);
        CHECK(f.out.application_offset_mpdu==(q?78u:76u));
        CHECK(equal(f.scratch+f.out.application_offset_mpdu,f.source.s.bytes+f.out.rx.payload_offset+f.out.application_offset_mpdu,6));
        for(uint32_t i=0;i<6;i++)CHECK(f.scratch[f.out.application_offset_mpdu+i]==0xa0+i);
    }
#define RESET() prepare(&f,0,1,2,0)
#define FAIL(code,changed) do { copy(old,&f.out,128);uint32_t s=hash(f.scratch,256); \
    CHECK(nf_snapshot_shb_decode(&f.request.in,&f.out)==(code));CHECK(equal(old,&f.out,128)); \
    CHECK((changed)?equal(f.scratch,f.storage+1+f.offset+128,f.n):hash(f.scratch,256)==s); } while(0)
    RESET();CHECK(nf_snapshot_shb_decode(NULL,&f.out)==NF_SNAPSHOT_SHB_ARGUMENT);
    CHECK(nf_snapshot_shb_decode(&f.request.in,NULL)==NF_SNAPSHOT_SHB_ARGUMENT);
    RESET();f.request.in.scratch=NULL;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.request.in.scratch=NULL;f.request.in.scratch_capacity=0;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.request.in.before=NULL;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.request.in.after=NULL;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.request.in.snapshot=NULL;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.source.s.bytes=NULL;FAIL(NF_SNAPSHOT_SHB_ARGUMENT,0);
    RESET();f.request.in.payload_kind=0;FAIL(NF_SNAPSHOT_SHB_PAYLOAD_KIND,0);
    RESET();f.request.in.input_format=0;FAIL(NF_ITS_INPUT_FORMAT,0);
    RESET();f.request.in.profile=0;FAIL(NF_RX_PROFILE,0);
    RESET();le32(f.tokens,0);le32(f.tokens+8,0);FAIL(NF_RX_EMPTY,0);
    RESET();f.tokens[8]^=4;FAIL(NF_RX_UNSTABLE,0);
    RESET();be32(f.storage+1+0x40,0x0000ecec);FAIL(NF_RX_FORMAT,0);
    RESET();be32(f.storage+1+0x40,0xecececec);FAIL(NF_RX_FORMAT,0);
    RESET();f.source.s.size=128+f.n-1;FAIL(NF_RX_TRUNCATED,0);
    RESET();f.request.in.scratch_capacity=0;FAIL(NF_SNAPSHOT_SHB_CAPACITY,0);
    RESET();f.request.in.scratch_capacity=f.n-1;FAIL(NF_SNAPSHOT_SHB_CAPACITY,0);
    RESET();f.request.in.scratch_capacity=sizeof(f.scratch)+1;FAIL(NF_SNAPSHOT_SHB_ALIAS,0);
    RESET();f.request.in.after=f.request.in.before;CHECK(nf_snapshot_shb_decode(&f.request.in,&f.out)==0);
    RESET();le16(f.storage+1+0x60,128);FAIL(NF_ITS_TRUNCATED,0);
    RESET();f.storage[1+128+f.n-1]^=1;FAIL(NF_ITS_FCS,1);
    RESET();f.storage[1+128+32]=0x12;refresh_fcs(&f);FAIL(NF_GN_SECURED,1);
    RESET();f.request.in.input_format=2;FAIL(NF_GN_LENGTH,1);
    prepare(&f,0,0,2,0);f.request.in.input_format=1;FAIL(NF_ITS_FCS,1);
    /* Auch ein alter erfolgreicher Ergebnisblock bleibt bei Folgefehler erhalten. */
    RESET();CHECK(nf_snapshot_shb_decode(&f.request.in,&f.out)==0);
    f.storage[1+128+32]=0x12;refresh_fcs(&f);FAIL(NF_GN_SECURED,1);
    for(uint32_t which=0;which<6;which++) {
        RESET();
        if(which==0)f.request.in.scratch=f.request.pad;
        if(which==1)f.request.in.scratch=f.source.pad;
        if(which==2)f.request.in.scratch=f.storage;
        if(which==3)f.request.in.scratch=f.tokens;
        if(which==4)f.request.in.scratch=f.tokens+8;
        if(which==5)f.request.in.scratch=(uint8_t *)&f.out;
        uint32_t all=hash(&f,sizeof(f));CHECK(nf_snapshot_shb_decode(&f.request.in,&f.out)==NF_SNAPSHOT_SHB_ALIAS);CHECK(hash(&f,sizeof(f))==all);
    }
    for(uint32_t which=0;which<6;which++) {
        RESET();struct nf_snapshot_shb_output *out=&f.out;
        if(which==0)out=(struct nf_snapshot_shb_output *)(void *)f.request.pad;
        if(which==1)out=(struct nf_snapshot_shb_output *)(void *)f.source.pad;
        if(which==2)out=(struct nf_snapshot_shb_output *)(void *)f.storage;
        if(which==3)out=(struct nf_snapshot_shb_output *)(void *)f.tokens;
        if(which==4)out=(struct nf_snapshot_shb_output *)(void *)(f.tokens+8);
        if(which==5)out=(struct nf_snapshot_shb_output *)(void *)f.scratch;
        uint32_t all=hash(&f,sizeof(f));CHECK(nf_snapshot_shb_decode(&f.request.in,out)==NF_SNAPSHOT_SHB_ALIAS);CHECK(hash(&f,sizeof(f))==all);
    }
#undef FAIL
#undef RESET
    return 0;
}
