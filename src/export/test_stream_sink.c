#include "notfunk_stream_sink.h"
#include <stddef.h>
#include "stream_payloads.h"
struct nf_stream_test_context {uint32_t used,attempts,fail_at;uint8_t captured[512];};
int nf_stream_test_sink(void *context,uint32_t byte){
    struct nf_stream_test_context *c=context;
    c->attempts++;
    if(c->used==c->fail_at)return c->fail_at&1u?-71:77;
    if(byte>255 || c->used>=sizeof(c->captured))return -88;
    c->captured[c->used++]=(uint8_t)byte;
    return 0;
}
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v;}
static int same(const void *a,const void *b,uint32_t n){for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)a)[i]!=((const volatile uint8_t *)b)[i])return 0;return 1;}
static int all(const void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)if(((const volatile uint8_t *)p)[i]!=v)return 0;return 1;}
uint32_t nf_stream_test_abi(uint32_t *p){p[0]=sizeof(struct nf_stream_sink);p[1]=offsetof(struct nf_stream_sink,context);p[2]=offsetof(struct nf_stream_sink,context_bytes);p[3]=sizeof(struct nf_stream_test_context);return 0;}
/* Exakter Stubmitschnitt fuer direkte frische Modellaufrufe. */
int nf_stream_test_capture(const uint8_t *bytes,uint32_t n,uint32_t fail_at,uint8_t *out){
    struct nf_stream_test_context c;fill(&c,sizeof(c),0xa5);c.used=0;c.attempts=0;c.fail_at=fail_at;
    const struct nf_stream_sink sink={nf_stream_test_sink,&c,sizeof(c)};uint32_t sent=0xdeadbeef;
    int r=nf_stream_send(&sink,bytes,n,NF_STREAM_MAX_BYTES,&sent);
    uint32_t *words=(uint32_t *)(void *)out;words[0]=sent;words[1]=c.used;words[2]=c.attempts;words[3]=(uint32_t)r;
    for(uint32_t i=0;i<sizeof(c.captured);i++)out[16+i]=c.captured[i];
    return r;
}
#define CHECK(x) do {++*checks;if(!(x))return __LINE__;} while(0)
uint32_t nf_stream_sink_selftest(uint32_t *checks){
    *checks=0;struct nf_stream_test_context c;uint32_t sent;uint8_t before[sizeof(c)];
    CHECK(sizeof(c)==524);
    CHECK(sizeof(struct nf_stream_sink)==3*sizeof(void *));
    CHECK(offsetof(struct nf_stream_sink,context)==sizeof(void *));
    CHECK(offsetof(struct nf_stream_sink,context_bytes)==2*sizeof(void *));
    for(uint32_t k=0;k<NF_STREAM_PAYLOAD_COUNT;k++){
        const struct nf_stream_payload *p=&nf_stream_payloads[k];
        fill(&c,sizeof(c),0xa5);c.used=0;c.attempts=0;c.fail_at=UINT32_MAX;sent=0xdeadbeef;
        const struct nf_stream_sink sink={nf_stream_test_sink,&c,sizeof(c)};
        CHECK(nf_stream_send(&sink,p->bytes,p->length,p->length,&sent)==0);
        CHECK(sent==p->length&&c.used==p->length&&c.attempts==p->length);
        CHECK(same(c.captured,p->bytes,p->length)&&all(c.captured+p->length,sizeof(c.captured)-p->length,0xa5));
    }
    /* Erster OTSH-Record und kleinster PCAPNG-Stream: jeder moegliche Prefix. */
    for(uint32_t k=0;k<2;k++){
        const struct nf_stream_payload *p=&nf_stream_failure_payloads[k];
        for(uint32_t fail_at=0;fail_at<=p->length;fail_at++){
            fill(&c,sizeof(c),0xa5);c.used=0;c.attempts=0;c.fail_at=fail_at;sent=0xdeadbeef;
            const struct nf_stream_sink sink={nf_stream_test_sink,&c,sizeof(c)};
            int r=nf_stream_send(&sink,p->bytes,p->length,p->length,&sent);
            CHECK(r==(fail_at<p->length?NF_STREAM_SINK_ERROR:0));
            CHECK(sent==fail_at&&c.used==fail_at&&c.attempts==(fail_at<p->length?fail_at+1:fail_at));
            CHECK(same(c.captured,p->bytes,fail_at)&&all(c.captured+fail_at,sizeof(c.captured)-fail_at,0xa5));
        }
    }
    fill(&c,sizeof(c),0xa5);c.used=0;c.attempts=0;c.fail_at=UINT32_MAX;
    for(uint32_t i=0;i<sizeof(c);i++)before[i]=((const volatile uint8_t *)&c)[i];
    _Alignas(4) const uint8_t bytes[8]={0,255,13,10,0x80,0x7f,1,0};
    struct nf_stream_sink sink={nf_stream_test_sink,&c,sizeof(c)};
    sent=0xdeadbeef;
    CHECK(nf_stream_send(0,bytes,8,8,&sent)==NF_STREAM_ARGUMENT);
    CHECK(nf_stream_send(&sink,0,8,8,&sent)==NF_STREAM_ARGUMENT);
    CHECK(nf_stream_send(&sink,bytes,8,8,0)==NF_STREAM_ARGUMENT);
    CHECK(nf_stream_send(&sink,bytes,8,7,&sent)==NF_STREAM_BUDGET);
    CHECK(nf_stream_send(&sink,bytes,8,NF_STREAM_MAX_BYTES+1u,&sent)==NF_STREAM_BUDGET);
    CHECK(nf_stream_send(&sink,(const uint8_t *)(UINTPTR_MAX-3u),8,8,&sent)==NF_STREAM_RANGE);
    CHECK(nf_stream_send(&sink,bytes,8,8,(uint32_t *)(UINTPTR_MAX-3u))==NF_STREAM_RANGE);
    CHECK(nf_stream_send(&sink,bytes,8,8,(uint32_t *)(void *)&sink)==NF_STREAM_ALIAS);
    CHECK(nf_stream_send(&sink,bytes,8,8,(uint32_t *)(void *)bytes)==NF_STREAM_ALIAS);
    CHECK(nf_stream_send(&sink,bytes,8,8,&c.attempts)==NF_STREAM_ALIAS);
    CHECK(nf_stream_send(&sink,(const uint8_t *)&c+sizeof(c)-4,8,8,&sent)==NF_STREAM_ALIAS);
    struct nf_stream_sink bad=sink;bad.context=&bad;bad.context_bytes=sizeof(bad);
    CHECK(nf_stream_send(&bad,bytes,8,8,&sent)==NF_STREAM_ALIAS);
    bad=sink;bad.put=0;CHECK(nf_stream_send(&bad,bytes,8,8,&sent)==NF_STREAM_ARGUMENT);
    bad=sink;bad.context=0;CHECK(nf_stream_send(&bad,bytes,8,8,&sent)==NF_STREAM_ARGUMENT);
    bad=sink;bad.context_bytes=0;CHECK(nf_stream_send(&bad,bytes,8,8,&sent)==NF_STREAM_ARGUMENT);
    bad=sink;bad.context=(void *)(UINTPTR_MAX-3u);bad.context_bytes=8;
    CHECK(nf_stream_send(&bad,bytes,8,8,&sent)==NF_STREAM_RANGE);
    CHECK(sent==0xdeadbeef&&same(&c,before,sizeof(c)));
    CHECK(nf_stream_send(&sink,bytes,0,0,&sent)==0&&sent==0&&same(&c,before,sizeof(c)));
    CHECK(nf_stream_send(&sink,bytes,8,8,&sent)==0&&sent==8&&c.used==8&&c.attempts==8&&same(c.captured,bytes,8));
    /* Beruehrende Daten-/Kontextspannen ueberlappen nicht. */
    struct {struct nf_stream_test_context context;uint8_t bytes[8];} adjacent;
    fill(&adjacent,sizeof(adjacent),0xa5);adjacent.context.used=0;adjacent.context.attempts=0;adjacent.context.fail_at=UINT32_MAX;
    sink.context=&adjacent.context;sink.context_bytes=sizeof(adjacent.context);
    CHECK(nf_stream_send(&sink,adjacent.bytes,sizeof(adjacent.bytes),8,&sent)==0&&sent==8);
    return 0;
}
