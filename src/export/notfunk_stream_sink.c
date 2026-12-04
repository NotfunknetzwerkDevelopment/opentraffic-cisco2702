#include "notfunk_stream_sink.h"

static int span(const void *p,uint32_t n){return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m){
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y?y-x<n:x-y<m);
}
int nf_stream_send(const struct nf_stream_sink *sink,const uint8_t *bytes,
                    uint32_t count,uint32_t budget,uint32_t *sent){
    if(!sink || !bytes || !sent || (uintptr_t)sink%_Alignof(struct nf_stream_sink) ||
       (uintptr_t)sent%_Alignof(uint32_t))return NF_STREAM_ARGUMENT;
    if(!span(sink,sizeof(*sink)) || !span(bytes,count) || !span(sent,sizeof(*sent)))return NF_STREAM_RANGE;
    if(overlap(sent,sizeof(*sent),sink,sizeof(*sink)) || overlap(sent,sizeof(*sent),bytes,count))return NF_STREAM_ALIAS;
    if(!sink->put || (!sink->context && sink->context_bytes) ||
       (sink->context && !sink->context_bytes))return NF_STREAM_ARGUMENT;
    if(!span(sink->context,sink->context_bytes))return NF_STREAM_RANGE;
    if(overlap(sink->context,sink->context_bytes,sink,sizeof(*sink)) ||
       overlap(sink->context,sink->context_bytes,bytes,count) ||
       overlap(sink->context,sink->context_bytes,sent,sizeof(*sent)))return NF_STREAM_ALIAS;
    if(budget>NF_STREAM_MAX_BYTES || count>budget)return NF_STREAM_BUDGET;
    nf_stream_put_byte put=sink->put;void *context=sink->context;
    const volatile uint8_t *p=bytes;volatile uint32_t *done=sent;
    *done=0;
    for(uint32_t i=0;i<count;i++){
        if(put(context,p[i]))return NF_STREAM_SINK_ERROR;
        *done=i+1;
    }
    return 0;
}
