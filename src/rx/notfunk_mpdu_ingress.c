#include "notfunk_mpdu_ingress.h"
#include "notfunk_pcapng.h"

static int span(const void *p,uint32_t n) {
    return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
#define LINK_FIELDS(X) X(input_format);X(frame_control);X(mac_header_bytes);X(network_offset);X(network_bytes);X(ether_type);X(qos_tid);X(fcs_verified)
#define GN_FIELDS(X) X(version);X(lifetime_ms);X(remaining_hops);X(maximum_hops);X(traffic_class);X(mobile);X(transport);X(source_position_offset);X(media_dependent_be);X(btp_offset);X(btp_bytes);X(destination_port);X(source_port);X(destination_port_info);X(application_offset);X(application_bytes)
static void reset(struct nf_mpdu_ingress_result *r) {
    volatile struct nf_mpdu_ingress_result *d=r;
    d->record_bytes=0;d->sent_bytes=0;
    d->link_result=NF_MPDU_INGRESS_NOT_RUN;d->gn_result=NF_MPDU_INGRESS_NOT_RUN;
#define ZERO_LINK(f) d->link.f=0
    LINK_FIELDS(ZERO_LINK);
#undef ZERO_LINK
#define ZERO_GN(f) d->gn.f=0
    GN_FIELDS(ZERO_GN);
#undef ZERO_GN
}
static void commit(struct nf_mpdu_ingress_result *out,const struct nf_mpdu_ingress_result *r) {
    volatile struct nf_mpdu_ingress_result *d=out;
    d->record_bytes=r->record_bytes;d->sent_bytes=r->sent_bytes;
    d->link_result=r->link_result;d->gn_result=r->gn_result;
#define PUT_LINK(f) d->link.f=r->link.f
    LINK_FIELDS(PUT_LINK);
#undef PUT_LINK
#define PUT_GN(f) d->gn.f=r->gn.f
    GN_FIELDS(PUT_GN);
#undef PUT_GN
}
int nf_mpdu_ingress_run(const struct nf_mpdu_ingress_input *in,
                        struct nf_mpdu_ingress_result *out,
                        uint32_t result_capacity) {
    if(!in || !out)return NF_MPDU_INGRESS_ARGUMENT;
    if(!span(in,sizeof(*in)) || !span(out,result_capacity))return NF_MPDU_INGRESS_RANGE;
    if((uintptr_t)in%_Alignof(struct nf_mpdu_ingress_input) ||
       (uintptr_t)out%_Alignof(struct nf_mpdu_ingress_result))return NF_MPDU_INGRESS_ALIGNMENT;
    if(overlap(out,result_capacity,in,sizeof(*in)))return NF_MPDU_INGRESS_ALIAS;
    const uint8_t *mpdu=in->mpdu;uint8_t *record=in->record;
    const struct nf_stream_sink *sink=in->sink;
    uint32_t mc=in->mpdu_capacity,n=in->mpdu_bytes,format=in->input_format;
    uint32_t analysis=in->analysis_enabled,rc=in->record_capacity,budget=in->byte_budget;
    if(!mpdu || !record || !sink)return NF_MPDU_INGRESS_ARGUMENT;
    if(!span(mpdu,mc) || !span(record,rc) || !span(sink,sizeof(*sink)))return NF_MPDU_INGRESS_RANGE;
    if((uintptr_t)sink%_Alignof(struct nf_stream_sink))return NF_MPDU_INGRESS_ALIGNMENT;
    void *context=sink->context;uint32_t cc=sink->context_bytes;
    if(!sink->put || (!context && cc) || (context && !cc))return NF_MPDU_INGRESS_ARGUMENT;
    if(!span(context,cc))return NF_MPDU_INGRESS_RANGE;
    const void *readonly[3]={in,mpdu,sink};
    uint32_t read_sizes[3]={sizeof(*in),mc,sizeof(*sink)};
    const void *mutable[3]={record,out,context};
    uint32_t write_sizes[3]={rc,result_capacity,cc};
    for(uint32_t i=0;i<3;++i){
        for(uint32_t j=0;j<3;++j)
            if(overlap(mutable[i],write_sizes[i],readonly[j],read_sizes[j]))return NF_MPDU_INGRESS_ALIAS;
        for(uint32_t j=0;j<i;++j)
            if(overlap(mutable[i],write_sizes[i],mutable[j],write_sizes[j]))return NF_MPDU_INGRESS_ALIAS;
    }
    if(!mc || mc>NF_MPDU_INGRESS_MAX_MPDU || rc>NF_STREAM_MAX_BYTES ||
       cc>NF_STREAM_MAX_BYTES || result_capacity>NF_MPDU_INGRESS_MAX_RESULT_CAPACITY ||
       budget>NF_STREAM_MAX_BYTES)return NF_MPDU_INGRESS_BUDGET;
    if(!n || n>mc)return NF_MPDU_INGRESS_LENGTH;
    if((format!=NF_ITS_MPDU_WITH_FCS && format!=NF_ITS_MPDU_WITHOUT_FCS) || analysis>1u)
        return NF_MPDU_INGRESS_PROFILE;
    if(format==NF_ITS_MPDU_WITH_FCS && n<4u)return NF_MPDU_INGRESS_LENGTH;
    uint32_t packet=16u+((n+3u)&~3u),total=60u+packet;
    if(rc<total || result_capacity<sizeof(*out))return NF_MPDU_INGRESS_CAPACITY;
    if(total>budget)return NF_MPDU_INGRESS_BUDGET;

    struct nf_mpdu_ingress_result r;reset(&r);
    if(analysis){
        r.link_result=nf_its_g5_classify(format,mpdu,n,&r.link);
        if(r.link_result==0){
            if(r.link.network_offset>n || r.link.network_bytes>n-r.link.network_offset)
                r.gn_result=NF_GN_LENGTH;
            else r.gn_result=nf_gn_shb_decode(mpdu+r.link.network_offset,r.link.network_bytes,&r.gn);
        }
    }
    struct nf_pcapng_config config;
    config.payload_kind=NF_PCAPNG_IEEE80211_MPDU;
    config.fcs=format==NF_ITS_MPDU_WITH_FCS ? NF_PCAPNG_FCS_PRESENT : NF_PCAPNG_FCS_ABSENT;
    config.snaplen=n;
    uint32_t begin=0,written=0;
    int status=nf_pcapng_begin(&config,record,rc,&begin);
    if(status)return status;
    if(begin!=60u)return NF_MPDU_INGRESS_INTERNAL;
    status=nf_pcapng_packet(&config,mpdu,n,record+begin,rc-begin,&written);
    if(status)return status;
    if(written!=packet)return NF_MPDU_INGRESS_INTERNAL;
    uint32_t sent=0;
    status=nf_stream_send(sink,record,total,budget,&sent);
    r.record_bytes=total;r.sent_bytes=sent;commit(out,&r);
    return status;
}
