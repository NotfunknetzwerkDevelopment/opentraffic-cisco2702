#include "notfunk_mpdu_ingress.h"
#include <stddef.h>

enum { CAPTURE_BYTES=512 };
struct nf_mpdu_ingress_capture {
    uint32_t used,attempts,fail_at;
    uint8_t bytes[CAPTURE_BYTES];
};
static void fill(void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)((volatile uint8_t *)p)[i]=v;
}
static int all(const void *p,uint32_t n,uint8_t v) {
    for(uint32_t i=0;i<n;++i)if(((const volatile uint8_t *)p)[i]!=v)return 0;
    return 1;
}
static int same(const void *a,const void *b,uint32_t n) {
    for(uint32_t i=0;i<n;++i)if(((const volatile uint8_t *)a)[i]!=((const volatile uint8_t *)b)[i])return 0;
    return 1;
}
static void copy_input(struct nf_mpdu_ingress_input *out,const struct nf_mpdu_ingress_input *in) {
    volatile struct nf_mpdu_ingress_input *d=out;
    d->mpdu=in->mpdu;d->mpdu_capacity=in->mpdu_capacity;d->mpdu_bytes=in->mpdu_bytes;
    d->input_format=in->input_format;d->analysis_enabled=in->analysis_enabled;
    d->record=in->record;d->record_capacity=in->record_capacity;d->sink=in->sink;d->byte_budget=in->byte_budget;
}
static void copy_sink(struct nf_stream_sink *out,const struct nf_stream_sink *in) {
    volatile struct nf_stream_sink *d=out;
    d->put=in->put;d->context=in->context;d->context_bytes=in->context_bytes;
}
int nf_mpdu_ingress_capture_byte(void *opaque,uint32_t byte) {
    volatile struct nf_mpdu_ingress_capture *c=opaque;
    c->attempts++;
    uint32_t at=c->used;
    if(at==c->fail_at || at>=CAPTURE_BYTES || byte>255u)return -1;
    c->bytes[at]=(uint8_t)byte;c->used=at+1u;return 0;
}
static void capture_reset(struct nf_mpdu_ingress_capture *c,uint32_t fail_at) {
    fill(c,sizeof(*c),0x63);c->used=0;c->attempts=0;c->fail_at=fail_at;
}
/* One all-own synthetic fixture source, reused by native tests and model
 * production calls. No vendor/public-capture/position/station input bytes. */
uint32_t nf_mpdu_ingress_test_fixture(uint32_t index,uint8_t *p,uint32_t capacity,uint32_t *format) {
    if(index>2 || capacity<82u)return 0;
    volatile uint8_t *d=p;
    fill(p,82,0);d[0]=8;
    d[24]=0xaa;d[25]=0xaa;d[26]=3;d[30]=0x89;d[31]=0x47;
    d[32]=0x11;d[34]=5;d[35]=1;d[36]=0x20;d[37]=0x50;d[41]=6;d[42]=1;
    d[72]=7;d[73]=0xd1;d[76]=0x55;d[77]=0xaa;
    if(index==1){d[1]=0x40;*format=NF_ITS_MPDU_WITHOUT_FCS;return 78;}
    uint32_t crc=UINT32_MAX;
    for(uint32_t i=0;i<78;++i){crc^=d[i];for(uint32_t bit=0;bit<8;++bit)crc=crc&1u?(crc>>1)^0xedb88320u:crc>>1;}
    crc=~crc;for(uint32_t i=0;i<4;++i)d[78+i]=(uint8_t)(crc>>(8*i));
    if(index==2)d[81]^=1;
    *format=NF_ITS_MPDU_WITH_FCS;return 82;
}
uint32_t nf_mpdu_ingress_test_abi(uint32_t *p) {
    p[0]=sizeof(struct nf_mpdu_ingress_input);p[1]=_Alignof(struct nf_mpdu_ingress_input);
    p[2]=offsetof(struct nf_mpdu_ingress_input,record);p[3]=offsetof(struct nf_mpdu_ingress_input,sink);
    p[4]=offsetof(struct nf_mpdu_ingress_input,byte_budget);p[5]=sizeof(struct nf_mpdu_ingress_result);
    p[6]=_Alignof(struct nf_mpdu_ingress_result);p[7]=sizeof(struct nf_stream_sink);
    p[8]=offsetof(struct nf_stream_sink,context_bytes);p[9]=sizeof(struct nf_mpdu_ingress_capture);return 0;
}
#define CHECK(x) do{++*checks;if(!(x))return __LINE__;}while(0)
#define REJECT(expr,status) do{fill(record,sizeof(record),0xa5);fill(&output,sizeof(output),0xa5);fill(&capture,sizeof(capture),0x63);CHECK((expr)==(status));CHECK(all(record,sizeof(record),0xa5));CHECK(all(&output,sizeof(output),0xa5));CHECK(all(&capture,sizeof(capture),0x63));}while(0)
uint32_t nf_mpdu_ingress_selftest(uint32_t *checks) {
    *checks=0;
    _Alignas(struct nf_mpdu_ingress_input) uint8_t mpdu[96];
    uint8_t record[257];
    struct {uint32_t before;struct nf_mpdu_ingress_result view;uint8_t tail[40];uint32_t after;} output;
    struct nf_mpdu_ingress_capture capture;
    struct nf_stream_sink sink={nf_mpdu_ingress_capture_byte,&capture,sizeof(capture)},bad_sink;
    struct nf_mpdu_ingress_input in={mpdu,sizeof(mpdu),0,1,1,record+1,256,&sink,256},bad;
    CHECK(sizeof(output.view)==112);
    CHECK(sizeof(in)==(sizeof(void *)==8?56:36));
    CHECK(offsetof(struct nf_mpdu_ingress_input,sink)==(sizeof(void *)==8?40:28));
    for(uint32_t index=0;index<3;++index){
        in.mpdu_bytes=nf_mpdu_ingress_test_fixture(index,mpdu,sizeof(mpdu),&in.input_format);
        fill(record,sizeof(record),0xa5);fill(&output,sizeof(output),0xa5);capture_reset(&capture,UINT32_MAX);
        CHECK(nf_mpdu_ingress_run(&in,&output.view,152)==0);
        uint32_t total=76+((in.mpdu_bytes+3u)&~3u);
        CHECK(output.view.record_bytes==total&&output.view.sent_bytes==total&&capture.used==total&&capture.attempts==total);
        CHECK(output.view.link_result==(index==0?0:index==1?NF_ITS_UNSUPPORTED:NF_ITS_FCS));
        CHECK(output.view.gn_result==(index==0?0:NF_MPDU_INGRESS_NOT_RUN));
        CHECK(same(capture.bytes,record+1,total)&&same(capture.bytes+72,mpdu,in.mpdu_bytes));
        CHECK(capture.bytes[48]==(in.input_format==1?32:0));
        CHECK(record[0]==0xa5&&all(record+1+total,sizeof(record)-1-total,0xa5)&&output.before==0xa5a5a5a5&&all(output.tail,sizeof(output.tail),0xa5)&&output.after==0xa5a5a5a5);
        if(index==0)CHECK(output.view.link.fcs_verified==1&&output.view.link.network_bytes==46&&output.view.gn.application_bytes==2);
        else CHECK(all(&output.view.link,sizeof(output.view.link),0)&&all(&output.view.gn,sizeof(output.view.gn),0));
    }
    in.mpdu_bytes=nf_mpdu_ingress_test_fixture(0,mpdu,sizeof(mpdu),&in.input_format);
    capture_reset(&capture,79);fill(record,sizeof(record),0xa5);fill(&output,sizeof(output),0xa5);
    CHECK(nf_mpdu_ingress_run(&in,&output.view,152)==NF_STREAM_SINK_ERROR);
    CHECK(output.view.record_bytes==160&&output.view.sent_bytes==79&&capture.used==79&&capture.attempts==80);
    CHECK(same(capture.bytes,record+1,79)&&all(capture.bytes+79,CAPTURE_BYTES-79,0x63));
    in.analysis_enabled=0;capture_reset(&capture,UINT32_MAX);
    CHECK(nf_mpdu_ingress_run(&in,&output.view,152)==0);
    CHECK(output.view.link_result==1&&output.view.gn_result==1&&all(&output.view.link,sizeof(output.view.link),0)&&all(&output.view.gn,sizeof(output.view.gn),0));
    in.analysis_enabled=1;in.input_format=2;in.mpdu_bytes=32;capture_reset(&capture,UINT32_MAX);
    CHECK(nf_mpdu_ingress_run(&in,&output.view,152)==0);
    CHECK(output.view.link_result==0&&output.view.gn_result==NF_GN_TRUNCATED&&output.view.link.network_bytes==0&&all(&output.view.gn,sizeof(output.view.gn),0));
    in.mpdu_bytes=nf_mpdu_ingress_test_fixture(0,mpdu,sizeof(mpdu),&in.input_format);
    REJECT(nf_mpdu_ingress_run(0,&output.view,152),NF_MPDU_INGRESS_ARGUMENT);
    REJECT(nf_mpdu_ingress_run(&in,0,152),NF_MPDU_INGRESS_ARGUMENT);
    REJECT(nf_mpdu_ingress_run((const struct nf_mpdu_ingress_input *)(UINTPTR_MAX-3u),&output.view,152),NF_MPDU_INGRESS_RANGE);
    REJECT(nf_mpdu_ingress_run(&in,(struct nf_mpdu_ingress_result *)(UINTPTR_MAX-3u),152),NF_MPDU_INGRESS_RANGE);
    REJECT(nf_mpdu_ingress_run((const struct nf_mpdu_ingress_input *)(const void *)(mpdu+1),&output.view,152),NF_MPDU_INGRESS_ALIGNMENT);
    REJECT(nf_mpdu_ingress_run(&in,(struct nf_mpdu_ingress_result *)(void *)((uint8_t *)&output.view+1),152),NF_MPDU_INGRESS_ALIGNMENT);
    REJECT(nf_mpdu_ingress_run(&in,(struct nf_mpdu_ingress_result *)(void *)&in,152),NF_MPDU_INGRESS_ALIAS);
    copy_input(&bad,&in);bad.mpdu=0;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ARGUMENT);
    copy_input(&bad,&in);bad.mpdu_bytes=0;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_LENGTH);
    copy_input(&bad,&in);bad.mpdu_bytes=97;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_LENGTH);
    copy_input(&bad,&in);bad.mpdu_bytes=3;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_LENGTH);
    copy_input(&bad,&in);bad.input_format=0;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_PROFILE);
    copy_input(&bad,&in);bad.analysis_enabled=2;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_PROFILE);
    copy_input(&bad,&in);bad.record_capacity=159;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_CAPACITY);
    REJECT(nf_mpdu_ingress_run(&in,&output.view,111),NF_MPDU_INGRESS_CAPACITY);
    copy_input(&bad,&in);bad.byte_budget=159;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_BUDGET);
    copy_input(&bad,&in);bad.byte_budget=1048577;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_BUDGET);
    copy_input(&bad,&in);bad.record=mpdu;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ALIAS);
    copy_input(&bad,&in);bad.record=(uint8_t *)(void *)&output.view+151;bad.record_capacity=1;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ALIAS);
    copy_sink(&bad_sink,&sink);bad_sink.put=0;copy_input(&bad,&in);bad.sink=&bad_sink;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ARGUMENT);
    copy_sink(&bad_sink,&sink);bad_sink.context=0;copy_input(&bad,&in);bad.sink=&bad_sink;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ARGUMENT);
    copy_sink(&bad_sink,&sink);bad_sink.context=record+255;bad_sink.context_bytes=1;copy_input(&bad,&in);bad.sink=&bad_sink;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ALIAS);
    copy_sink(&bad_sink,&sink);bad_sink.context=(uint8_t *)&output.view+151;bad_sink.context_bytes=1;copy_input(&bad,&in);bad.sink=&bad_sink;REJECT(nf_mpdu_ingress_run(&bad,&output.view,152),NF_MPDU_INGRESS_ALIAS);
    return 0;
}
