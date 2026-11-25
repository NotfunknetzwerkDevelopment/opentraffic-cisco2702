#include "notfunk_gn_shb.h"
#include <stddef.h>
#define CHECK(x) do { ++*checks; if (!(x)) return (uint32_t)__LINE__; } while (0)
#define BYTE(p, i) (((volatile uint8_t *)(p))[i])
static void fill(void *p, uint32_t n, uint8_t v) {
    for (uint32_t i=0; i<n; ++i) BYTE(p,i)=v;
}
static uint32_t hash(const void *p, uint32_t n) {
    uint32_t h=2166136261u;
    for (uint32_t i=0; i<n; ++i) h=(h^((const uint8_t *)p)[i])*16777619u;
    return h;
}
static void be16(uint8_t *p, uint32_t v) { BYTE(p,0)=(uint8_t)(v>>8); BYTE(p,1)=(uint8_t)v; }
static void le32(uint8_t *p, uint32_t v) {
    for(unsigned i=0;i<4;++i) BYTE(p,i)=(uint8_t)(v>>(8u*i));
}
static uint32_t gn_packet(uint8_t *p, uint32_t transport, uint32_t app) {
    fill(p,128,0); BYTE(p,0)=0x11; BYTE(p,2)=0x0d; BYTE(p,3)=1;
    BYTE(p,4)=(uint8_t)(transport<<4); BYTE(p,5)=0x50;
    BYTE(p,6)=0xa5; BYTE(p,7)=0x80; be16(p+8,app+4); BYTE(p,10)=1;
    for(uint32_t i=12;i<36;++i) BYTE(p,i)=(uint8_t)(3*i+7);
    BYTE(p,36)=0x12; BYTE(p,37)=0x34; BYTE(p,38)=0x56; BYTE(p,39)=0x78;
    be16(p+40,0x1234); be16(p+42,0x5678);
    for(uint32_t i=0;i<app;++i) BYTE(p,44+i)=(uint8_t)(0x80+i);
    return 44+app;
}
static uint32_t crc(const uint8_t *p, uint32_t n) {
    uint32_t value=UINT32_MAX;
    for(uint32_t i=0;i<n;++i) {
        value^=p[i];
        for(unsigned bit=0;bit<8;++bit) value=(value>>1)^((0u-(value&1u))&0xedb88320u);
    }
    return ~value;
}
static uint32_t mpdu(uint8_t *p, int qos, uint32_t transport) {
    uint8_t gn[128]; uint32_t n=gn_packet(gn,transport,6), h=qos?26u:24u;
    fill(p,256,0); BYTE(p,0)=qos?0x88:8; if(qos)BYTE(p,24)=7;
    BYTE(p,h)=0xaa; BYTE(p,h+1)=0xaa; BYTE(p,h+2)=3;
    BYTE(p,h+6)=0x89; BYTE(p,h+7)=0x47;
    for(uint32_t i=0;i<n;++i)BYTE(p,h+8+i)=gn[i];
    uint32_t body=h+8+n; le32(p+body,crc(p,body)); return body+4;
}
static int reject_gn(uint8_t *p, uint32_t n, int expected) {
    struct nf_gn_shb_view v; fill(&v,sizeof(v),0xa5);
    uint32_t before=hash(&v,sizeof(v)), input=hash(p,n);
    return nf_gn_shb_decode(p,n,&v)==expected && hash(&v,sizeof(v))==before && hash(p,n)==input;
}
static int reject_link(uint32_t format,uint8_t *p,uint32_t n,int expected) {
    struct nf_its_g5_shb_view v; fill(&v,sizeof(v),0xa5);
    uint32_t before=hash(&v,sizeof(v)), input=hash(p,n);
    int result=nf_its_g5_shb_decode(format,p,n,&v);
    return (expected?result==expected:result!=NF_GN_OK) &&
        hash(&v,sizeof(v))==before && hash(p,n)==input;
}
uint32_t nf_gn_shb_selftest(uint32_t *checks) {
    _Alignas(4) uint8_t storage[512], link_storage[512];
    _Alignas(4) static uint8_t maximum[65580];
    uint8_t *p=storage+129, *m=link_storage+129;
    struct nf_gn_shb_view out; struct nf_its_g5_shb_view whole;
    *checks=0; fill(storage,sizeof(storage),0); fill(link_storage,sizeof(link_storage),0);
    uint32_t n=gn_packet(p,1,6);
    CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
    CHECK(sizeof(out)==64 && sizeof(whole)==96);
    CHECK(out.version==1 && out.lifetime_ms==3000 && out.remaining_hops==1 && out.maximum_hops==1);
    CHECK(out.traffic_class==0xa5 && out.mobile==1 && out.transport==1);
    CHECK(out.source_position_offset==12 && out.media_dependent_be==0x12345678u);
    CHECK(out.btp_offset==40 && out.btp_bytes==10 && out.application_offset==44 && out.application_bytes==6);
    CHECK(out.destination_port==0x1234 && out.source_port==0x5678 && out.destination_port_info==0);
    CHECK(nf_gn_shb_decode(NULL,n,&out)==NF_GN_ARGUMENT);
    CHECK(nf_gn_shb_decode(p,n,NULL)==NF_GN_ARGUMENT);
    for(uint32_t length=0;length<40;++length)CHECK(reject_gn(p,length,NF_GN_TRUNCATED));
    for(uint32_t length=40;length<n;++length)CHECK(reject_gn(p,length,NF_GN_LENGTH));
    CHECK(reject_gn(p,n+1,NF_GN_LENGTH));
    for(uint32_t first=0;first<256;++first) {
        BYTE(p,0)=(uint8_t)first;
        if(first==0x11)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        else CHECK(reject_gn(p,n,(first>>4)!=1?NF_GN_VERSION:
            (first&15)==2?NF_GN_SECURED:NF_GN_UNSUPPORTED));
    }
    BYTE(p,0)=0x12; CHECK(reject_gn(p,4,NF_GN_SECURED));
    n=gn_packet(p,1,6);
    for(uint32_t common=0;common<256;++common) {
        BYTE(p,4)=(uint8_t)common;
        if(common==0x10 || common==0x20) {
            CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
            CHECK(out.transport==(common>>4));
        } else CHECK(reject_gn(p,n,common&15?NF_GN_RESERVED:NF_GN_UNSUPPORTED));
    }
    n=gn_packet(p,2,6);
    CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
    CHECK(out.source_port==0 && out.destination_port_info==0x5678);
    for(uint32_t ht=0;ht<256;++ht) {
        BYTE(p,5)=(uint8_t)ht;
        if(ht==0x50)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        else CHECK(reject_gn(p,n,NF_GN_UNSUPPORTED));
    }
    n=gn_packet(p,2,6);
    for(uint32_t flags=0;flags<256;++flags) {
        BYTE(p,7)=(uint8_t)flags;
        if(flags==0 || flags==0x80)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK && out.mobile==(flags>>7));
        else CHECK(reject_gn(p,n,NF_GN_RESERVED));
    }
    n=gn_packet(p,2,6);
    const uint32_t reserved[3]={1,4,11};
    for(uint32_t i=0;i<3;++i)for(uint32_t bit=0;bit<8;++bit) {
        if(i==1 && bit>=4)continue;
        BYTE(p,reserved[i])^=(uint8_t)(1u<<bit);
        CHECK(reject_gn(p,n,NF_GN_RESERVED));
        BYTE(p,reserved[i])^=(uint8_t)(1u<<bit);
    }
    const uint32_t bases[4]={50,1000,10000,100000};
    for(uint32_t lifetime=0;lifetime<256;++lifetime) {
        BYTE(p,2)=(uint8_t)lifetime;
        CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK && out.lifetime_ms==(lifetime>>2)*bases[lifetime&3]);
    }
    for(uint32_t hops=0;hops<256;++hops) {
        BYTE(p,3)=(uint8_t)hops;
        if(hops==1)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        else CHECK(reject_gn(p,n,NF_GN_HOPS));
        BYTE(p,3)=1; BYTE(p,10)=(uint8_t)hops;
        if(hops==1)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        else CHECK(reject_gn(p,n,NF_GN_HOPS));
        BYTE(p,10)=1;
    }
    for(uint32_t length=0;length<258;++length) {
        be16(p+8,length);
        if(length==10)CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        else CHECK(reject_gn(p,n,NF_GN_LENGTH));
    }
    be16(p+8,65535);CHECK(reject_gn(p,n,NF_GN_LENGTH));
    for(uint32_t length=0;length<4;++length) {
        be16(p+8,length);CHECK(reject_gn(p,40+length,NF_GN_TRUNCATED));
    }
    n=gn_packet(p,1,0);
    CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK && out.application_bytes==0);
    const uint32_t ports[4]={0,1,0x1234,65535};
    for(uint32_t t=1;t<=2;++t)for(uint32_t i=0;i<4;++i)for(uint32_t j=0;j<4;++j) {
        BYTE(p,4)=(uint8_t)(t<<4);be16(p+40,ports[i]);be16(p+42,ports[j]);
        CHECK(nf_gn_shb_decode(p,n,&out)==NF_GN_OK);
        CHECK(out.destination_port==ports[i] && out.source_port==(t==1?ports[j]:0) &&
            out.destination_port_info==(t==2?ports[j]:0));
    }
    fill(maximum,sizeof(maximum),0);gn_packet(maximum+1,2,0);be16(maximum+9,65535);
    CHECK(nf_gn_shb_decode(maximum+1,65575,&out)==NF_GN_OK);
    CHECK(out.btp_bytes==65535 && out.application_bytes==65531);
    n=gn_packet(p,2,6);uint32_t input=hash(storage,sizeof(storage));
    const uint32_t alias[3]={128,140,176};
    for(uint32_t i=0;i<3;++i)CHECK(nf_gn_shb_decode(p,n,(struct nf_gn_shb_view *)(storage+alias[i]))==NF_GN_ALIAS);
    CHECK(hash(storage,sizeof(storage))==input);
    for(int qos=0;qos<2;++qos)for(uint32_t t=1;t<=2;++t) {
        n=mpdu(m,qos,t);
        CHECK(nf_its_g5_shb_decode(1,m,n,&whole)==NF_GN_OK);
        CHECK(whole.link.fcs_verified==1 && whole.link.network_offset==(qos?34u:32u));
        CHECK(whole.gn.transport==t && whole.gn.application_offset==44 && whole.gn.application_bytes==6);
        CHECK(nf_its_g5_shb_decode(2,m,n-4,&whole)==NF_GN_OK && whole.link.fcs_verified==0);
        CHECK(reject_link(1,m,n-1,NF_ITS_FCS));
        uint32_t g=qos?34u:32u;
        BYTE(m,g)=0x12;le32(m+n-4,crc(m,n-4));
        CHECK(reject_link(1,m,n,NF_GN_SECURED));
        n=mpdu(m,qos,t);BYTE(m,g+9)=9;le32(m+n-4,crc(m,n-4));
        CHECK(reject_link(1,m,n,NF_GN_LENGTH));
    }
    n=mpdu(m,0,2);input=hash(link_storage,sizeof(link_storage));
    const uint32_t link_alias[4]={128,152,176,212};
    for(uint32_t i=0;i<4;++i)CHECK(nf_its_g5_shb_decode(1,m,n,
        (struct nf_its_g5_shb_view *)(link_storage+link_alias[i]))==NF_GN_ALIAS);
    CHECK(hash(link_storage,sizeof(link_storage))==input);
    CHECK(reject_link(0,m,n,NF_ITS_INPUT_FORMAT));
    CHECK(nf_its_g5_shb_decode(1,NULL,n,&whole)==NF_GN_ARGUMENT);
    CHECK(nf_its_g5_shb_decode(1,m,n,NULL)==NF_GN_ARGUMENT);
    return 0;
}
