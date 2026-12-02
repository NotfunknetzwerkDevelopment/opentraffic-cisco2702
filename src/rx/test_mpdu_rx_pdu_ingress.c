#include "notfunk_mpdu_rx_pdu_ingress.h"
#include <stddef.h>
#define BYTE(p,i) (((volatile uint8_t *)(p))[i])
#define CHECK(x) do {++*checks;if(!(x))return (uint32_t)__LINE__;} while(0)
struct nf_mpdu_rx_pdu_capture {uint32_t used,attempts,fail_at;uint8_t bytes[512];};
static void fill(void *p,uint32_t n,uint8_t v) {for(uint32_t i=0;i<n;i++)BYTE(p,i)=v;}
static int all(const void *p,uint32_t n,uint8_t v) {for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)p)[i]!=v)return 0;return 1;}
static int same(const void *a,const void *b,uint32_t n) {for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)a)[i]!=((const volatile uint8_t *)b)[i])return 0;return 1;}
int nf_mpdu_rx_pdu_capture_byte(void *opaque,uint32_t byte) {
    volatile struct nf_mpdu_rx_pdu_capture *c=opaque;c->attempts++;
    uint32_t at=c->used;if(at==c->fail_at || at>=512u || byte>255u)return -1;
    c->bytes[at]=(uint8_t)byte;c->used=at+1u;return 0;
}
static void capture_reset(struct nf_mpdu_rx_pdu_capture *c,uint32_t fail_at) {
    fill(c,sizeof(*c),0x63);c->used=0;c->attempts=0;c->fail_at=fail_at;
}
/* Einzige Quelle eigener synthetischer MPDUs, auch fuer Modell/Hostfixtures.
 * Keine rekonstruierten Cisco- oder umgerahmten oeffentlichen Capturebytes. */
uint32_t nf_mpdu_rx_pdu_test_fixture(uint32_t index,uint8_t *p,uint32_t cap,uint32_t *format) {
    if(index>6u || cap<128u)return 0;
    fill(p,128,0);volatile uint8_t *d=p;
    if(index==5u){for(uint32_t i=0;i<5;i++)d[i]=(uint8_t)(0xb0u+i);*format=2;return 5;}
    uint32_t header=index==6u?26u:24u,g=header+8u,app=index==4u?5u:9u;
    d[0]=header==26u?0x88:8;if(header==26u)d[24]=7;
    d[header]=0xaa;d[header+1]=0xaa;d[header+2]=3;d[header+6]=0x89;d[header+7]=0x47;
    d[g]=0x11;d[g+2]=0x0d;d[g+3]=1;d[g+4]=0x20;d[g+5]=0x50;d[g+6]=0xa5;d[g+7]=0x80;
    d[g+9]=(uint8_t)(app+4u);d[g+10]=10;
    for(uint32_t i=12;i<36;i++)d[g+i]=(uint8_t)(i*3u+7u);
    d[g+36]=0x12;d[g+37]=0x34;d[g+38]=0x56;d[g+39]=0x78;
    d[g+40]=0xca;d[g+41]=0xfe;d[g+42]=1;d[g+43]=3;
    for(uint32_t i=0;i<app;i++)d[g+44+i]=(uint8_t)(0x80u+i);
    if(app>=6){d[g+44]=0xff;d[g+45]=0x7e;d[g+46]=0x11;d[g+47]=0x22;d[g+48]=0x33;d[g+49]=0x44;}
    if(index==1)d[1]=0x40;if(index==3)d[g]=2;
    uint32_t n=g+44u+app;
    if(index==1u || index==3u || index==4u){*format=2;return n;}
    uint32_t crc=UINT32_MAX;
    for(uint32_t i=0;i<n;i++){crc^=d[i];for(uint32_t b=0;b<8;b++)crc=(crc>>1)^((0u-(crc&1u))&0xedb88320u);}
    crc=~crc;for(uint32_t i=0;i<4;i++)d[n+i]=(uint8_t)(crc>>(8u*i));
    if(index==2u)d[n+3]^=1;
    *format=1;return n+4;
}
void nf_mpdu_rx_pdu_test_abi(uint32_t *out) {
    out[0]=sizeof(struct nf_mpdu_rx_pdu_ingress_input);out[1]=_Alignof(struct nf_mpdu_rx_pdu_ingress_input);
    out[2]=offsetof(struct nf_mpdu_rx_pdu_ingress_input,header_profile);
    out[3]=sizeof(struct nf_mpdu_rx_pdu_ingress_result);out[4]=_Alignof(struct nf_mpdu_rx_pdu_ingress_result);
    out[5]=offsetof(struct nf_mpdu_rx_pdu_ingress_result,packet);out[6]=sizeof(struct nf_stream_sink);out[7]=sizeof(struct nf_mpdu_rx_pdu_capture);
}
uint32_t nf_mpdu_rx_pdu_ingress_selftest(uint32_t *checks) {
    _Alignas(4) uint8_t mpdu[256],record[265];
    struct {uint32_t before;struct nf_mpdu_rx_pdu_ingress_result view;uint8_t tail[32];uint32_t after;} output;
    struct nf_mpdu_rx_pdu_capture capture;
    struct nf_stream_sink sink={nf_mpdu_rx_pdu_capture_byte,&capture,sizeof(capture)},bad_sink;
    struct nf_mpdu_rx_pdu_ingress_input in={mpdu,sizeof(mpdu),0,1,1,record+1,256,&sink,256,1};
    *checks=0;
    CHECK(sizeof(output.view)==140 && offsetof(struct nf_mpdu_rx_pdu_ingress_result,packet)==48);
    const int links[7]={0,-203,-206,0,0,-202,0},packets[7]={0,1,1,-302,-502,1,0};
    for(uint32_t i=0;i<7;i++) {
        in.mpdu_bytes=nf_mpdu_rx_pdu_test_fixture(i,mpdu,sizeof(mpdu),&in.input_format);
        fill(record,sizeof(record),0xa5);fill(&output,sizeof(output),0xa5);capture_reset(&capture,UINT32_MAX);
        CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==0);
        uint32_t total=76u+((in.mpdu_bytes+3u)&~3u);
        CHECK(output.view.record_bytes==total && output.view.sent_bytes==total && capture.used==total && capture.attempts==total);
        CHECK(output.view.link_result==links[i] && output.view.gn_pdu_result==packets[i]);
        CHECK(same(capture.bytes,record+1,total) && same(capture.bytes+72,mpdu,in.mpdu_bytes));
        CHECK(record[0]==0xa5 && all(record+1+total,sizeof(record)-1-total,0xa5) && output.before==0xa5a5a5a5 && all(output.tail,32,0xa5) && output.after==0xa5a5a5a5);
        if(!packets[i])CHECK(output.view.packet.rx.observations==1 && output.view.packet.rx.gn.maximum_hops==10 && output.view.packet.pdu.body_bytes==3);
        else CHECK(all(&output.view.packet,92,0));
    }
    in.mpdu_bytes=nf_mpdu_rx_pdu_test_fixture(0,mpdu,sizeof(mpdu),&in.input_format);
    in.header_profile=0;capture_reset(&capture,UINT32_MAX);
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==0 && output.view.link_result==0 && output.view.gn_pdu_result==-501 && all(&output.view.packet,92,0));
    in.analysis_enabled=0;capture_reset(&capture,UINT32_MAX);
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==0 && output.view.link_result==1 && output.view.gn_pdu_result==1 && all((uint8_t *)&output.view+16,124,0));
    in.analysis_enabled=1;in.header_profile=1;capture_reset(&capture,79);
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==-704 && output.view.record_bytes==168 && output.view.sent_bytes==79 && capture.used==79 && capture.attempts==80);
    CHECK(output.view.gn_pdu_result==0 && same(capture.bytes,record+1,79));
    fill(&output,sizeof(output),0xa5);fill(record,sizeof(record),0xa5);capture_reset(&capture,UINT32_MAX);
    bad_sink.put=sink.put;bad_sink.context=(uint8_t *)&output.view+171;bad_sink.context_bytes=1;in.sink=&bad_sink;
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==-1103);
    CHECK(all(&output,sizeof(output),0xa5) && all(record,sizeof(record),0xa5) && capture.used==0);
    bad_sink.context=(uint8_t *)&in.header_profile+3;
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,172)==-1103);
    in.sink=&sink;
    CHECK(nf_mpdu_rx_pdu_ingress_run(&in,&output.view,139)==-1106);
    CHECK(all(&output,sizeof(output),0xa5) && all(record,sizeof(record),0xa5) && capture.used==0);
    return 0;
}
