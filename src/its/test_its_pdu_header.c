#include "notfunk_its_pdu_header.h"
#include "notfunk_snapshot_shb.h"
#include <stddef.h>
#define CHECK(x) do { ++*checks; if (!(x)) return (uint32_t)__LINE__; } while(0)
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v;}
static uint32_t hash(const void *p,uint32_t n){uint32_t h=2166136261u;for(uint32_t i=0;i<n;i++)h=(h^((const volatile uint8_t *)p)[i])*16777619u;return h;}
static void be16(volatile uint8_t *p,uint32_t v){p[0]=(uint8_t)(v>>8);p[1]=(uint8_t)v;}
static void be32(volatile uint8_t *p,uint32_t v){for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(v>>(24-8*i));}
static void le16(volatile uint8_t *p,uint32_t v){p[0]=(uint8_t)v;p[1]=(uint8_t)(v>>8);}
static void le32(volatile uint8_t *p,uint32_t v){for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(v>>(8*i));}
static uint32_t crc(const volatile uint8_t *p,uint32_t n){uint32_t c=0xffffffffu;for(uint32_t i=0;i<n;i++){c^=p[i];for(uint32_t b=0;b<8;b++)c=(c>>1)^((0u-(c&1u))&0xedb88320u);}return ~c;}
static int reject(uint32_t profile,const uint8_t *p,uint32_t n,int code){struct nf_its_pdu_header_view v;fill(&v,sizeof(v),0xa5);uint32_t before=hash(&v,sizeof(v));return nf_its_pdu_header_decode(profile,p,n,&v)==code&&hash(&v,sizeof(v))==before;}
struct guarded { uint32_t before;struct nf_its_pdu_header_view v;uint32_t after; };
uint32_t nf_its_pdu_header_test_abi(uint32_t *p){p[0]=sizeof(struct nf_its_pdu_header_view);p[1]=offsetof(struct nf_its_pdu_header_view,protocol_version);p[2]=offsetof(struct nf_its_pdu_header_view,station_id);p[3]=offsetof(struct nf_its_pdu_header_view,body_offset);p[4]=offsetof(struct nf_its_pdu_header_view,body_bytes);return 0;}
uint32_t nf_its_pdu_header_selftest(uint32_t *checks) {
    *checks=0;_Alignas(8) uint8_t data[256];uint8_t *p=data+65;struct guarded o;
    fill(data,sizeof(data),0x73);fill(&o,sizeof(o),0xa5);
    CHECK(sizeof(o.v)==24);CHECK(offsetof(struct nf_its_pdu_header_view,protocol_version)==4);CHECK(offsetof(struct nf_its_pdu_header_view,message_id)==8);
    CHECK(offsetof(struct nf_its_pdu_header_view,station_id)==12);CHECK(offsetof(struct nf_its_pdu_header_view,body_offset)==16);CHECK(offsetof(struct nf_its_pdu_header_view,body_bytes)==20);
    CHECK(reject(1,NULL,6,NF_ITS_PDU_ARGUMENT));CHECK(nf_its_pdu_header_decode(1,p,6,NULL)==NF_ITS_PDU_ARGUMENT);
    CHECK(reject(0,NULL,6,NF_ITS_PDU_ARGUMENT));CHECK(reject(0,p,6,NF_ITS_PDU_INPUT_PROFILE));CHECK(reject(UINT32_MAX,p,0,NF_ITS_PDU_INPUT_PROFILE));
    for(uint32_t n=0;n<6;n++)CHECK(reject(1,p,n,NF_ITS_PDU_TRUNCATED));
    for(uint32_t i=0;i<256;i++) {
        p[0]=(uint8_t)i;p[1]=(uint8_t)(255-i);p[2]=(uint8_t)i;p[3]=(uint8_t)(i^0xa5);p[4]=(uint8_t)(255-i);p[5]=(uint8_t)(17*i);
        uint32_t n=6+i%12,old=hash(data,sizeof(data)),station=i*0x1000000u+(i^0xa5)*0x10000u+(255-i)*256u+(17*i&255u);
        CHECK(nf_its_pdu_header_decode(1,p,n,&o.v)==0);
        CHECK(o.v.input_profile==1&&o.v.protocol_version==i&&o.v.message_id==255-i&&o.v.station_id==station);
        CHECK(o.v.body_offset==6&&o.v.body_bytes==n-6);CHECK(hash(data,sizeof(data))==old&&o.before==0xa5a5a5a5&&o.after==0xa5a5a5a5);
    }
    static const uint32_t ids[]={0,1,0xffffffffu,0x80000000u,0x01020304u,0x89abcdefu};
    for(uint32_t i=0;i<6;i++){be32(p+2,ids[i]);CHECK(nf_its_pdu_header_decode(1,p,6,&o.v)==0);CHECK(o.v.station_id==ids[i]&&o.v.body_bytes==0);}
    /* Auch ein nur im Body liegendes out ueberlappt die ganze Appspanne. */
    for(uint32_t offset=0;offset<=28;offset+=4){uint32_t old=hash(data,sizeof(data));CHECK(nf_its_pdu_header_decode(1,data+64,64,(struct nf_its_pdu_header_view *)(void *)(data+64+offset))==NF_ITS_PDU_ALIAS);CHECK(hash(data,sizeof(data))==old);}
    {uint32_t old=hash(data,sizeof(data));CHECK(nf_its_pdu_header_decode(0,data+64,64,(struct nf_its_pdu_header_view *)(void *)(data+64))==NF_ITS_PDU_INPUT_PROFILE);CHECK(hash(data,sizeof(data))==old);}
    /* Ausschliesslich Testkomposition mit kompletter exklusiver Scratchkopie. */
    for(uint32_t q=0;q<2;q++)for(uint32_t fcs=0;fcs<2;fcs++)for(uint32_t t=1;t<=2;t++)for(uint32_t a=0;a<3;a++) {
        _Alignas(8) uint8_t source[512],scratch[256],tokens[16];fill(source,sizeof(source),0);fill(scratch,sizeof(scratch),0xa5);fill(tokens,sizeof(tokens),0);
        uint32_t app=a==0?0:a==1?6:9,h=q?26:24,n=h+8+44+app+(fcs?4:0);
        volatile uint8_t *d=source+1,*m=d+128,*g=m+h+8;le16(d+0x60,128+n);m[0]=q?0x88:8;if(q)m[24]=7;
        m[h]=m[h+1]=0xaa;m[h+2]=3;m[h+6]=0x89;m[h+7]=0x47;g[0]=0x11;g[2]=0x0d;g[3]=1;g[4]=(uint8_t)(t<<4);g[5]=0x50;g[10]=1;be16(g+8,4+app);be16(g+40,0x1234);be16(g+42,0x5678);
        if(app){g[44]=2;g[45]=2;be32(g+46,0x12345678);for(uint32_t i=6;i<app;i++)g[44+i]=(uint8_t)(0xc0+i);}
        if(fcs)le32(m+n-4,crc(m,n-4));
        le32(tokens,0x22010000);le32(tokens+8,0x22010000);
        struct nf_rx_snapshot s={source+1,128+n,0x02010000};
        struct nf_snapshot_shb_input in={0x8006,NF_SNAPSHOT_PAYLOAD_IEEE80211_MPDU,fcs?1u:2u,tokens,tokens+8,&s,scratch,n+1};
        struct nf_snapshot_shb_output decoded;uint32_t old=hash(source,sizeof(source));fill(&o,sizeof(o),0xa5);uint32_t old_pdu=hash(&o,sizeof(o));
        CHECK(nf_snapshot_shb_decode(&in,&decoded)==0);CHECK(decoded.packet.gn.application_bytes==app&&decoded.application_offset_mpdu==h+8+44);
        CHECK(scratch[n]==0xa5&&hash(source,sizeof(source))==old);
        int result=nf_its_pdu_header_decode(1,scratch+decoded.application_offset_mpdu,decoded.packet.gn.application_bytes,&o.v);
        CHECK(result==(app?NF_ITS_PDU_OK:NF_ITS_PDU_TRUNCATED));
        CHECK(app?(o.v.protocol_version==2&&o.v.message_id==2&&o.v.station_id==0x12345678&&o.v.body_bytes==app-6):hash(&o,sizeof(o))==old_pdu);
        CHECK(o.before==0xa5a5a5a5&&o.after==0xa5a5a5a5);
    }
    return 0;
}
