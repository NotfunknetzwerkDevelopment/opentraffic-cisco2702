#include "notfunk_mpdu_rx_pdu_ingress.h"
#include <stddef.h>
_Static_assert(sizeof(struct nf_mpdu_rx_pdu_ingress_result)==140,"Result ABI");
_Static_assert(offsetof(struct nf_mpdu_rx_pdu_ingress_result,packet)==48,"Packet ABI");
_Static_assert(sizeof(struct nf_mpdu_rx_pdu_ingress_input)==(sizeof(void *)==4?40:56),"Input ABI");
static int span(const void *p,uint32_t n) {return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y?y-x<n:x-y<m);
}
#define LF(X) X(input_format);X(frame_control);X(mac_header_bytes);X(network_offset);X(network_bytes);X(ether_type);X(qos_tid);X(fcs_verified)
#define GF(X) X(version);X(lifetime_ms);X(remaining_hops);X(maximum_hops);X(traffic_class);X(mobile);X(transport);X(source_position_offset);X(media_dependent_be);X(btp_offset);X(btp_bytes);X(destination_port);X(source_port);X(destination_port_info);X(application_offset);X(application_bytes)
#define PF(X) X(input_profile);X(protocol_version);X(message_id);X(station_id);X(body_offset);X(body_bytes)
static void reset(struct nf_mpdu_rx_pdu_ingress_result *r) {
    volatile struct nf_mpdu_rx_pdu_ingress_result *d=r;
    d->record_bytes=0;d->sent_bytes=0;d->link_result=1;d->gn_pdu_result=1;
#define ZL(f) d->link.f=0
    LF(ZL);
#undef ZL
#define ZG(f) d->packet.rx.gn.f=0
    GF(ZG);
#undef ZG
    d->packet.rx.observations=0;
#define ZP(f) d->packet.pdu.f=0
    PF(ZP);
#undef ZP
}
static void commit(struct nf_mpdu_rx_pdu_ingress_result *out,const struct nf_mpdu_rx_pdu_ingress_result *r) {
    volatile struct nf_mpdu_rx_pdu_ingress_result *d=out;
    d->record_bytes=r->record_bytes;d->sent_bytes=r->sent_bytes;
    d->link_result=r->link_result;d->gn_pdu_result=r->gn_pdu_result;
#define PL(f) d->link.f=r->link.f
    LF(PL);
#undef PL
#define PG(f) d->packet.rx.gn.f=r->packet.rx.gn.f
    GF(PG);
#undef PG
    d->packet.rx.observations=r->packet.rx.observations;
#define PP(f) d->packet.pdu.f=r->packet.pdu.f
    PF(PP);
#undef PP
}
int nf_mpdu_rx_pdu_ingress_run(const struct nf_mpdu_rx_pdu_ingress_input *in,
                              struct nf_mpdu_rx_pdu_ingress_result *out,uint32_t result_capacity) {
    if(!in || !out)return NF_MPDU_INGRESS_ARGUMENT;
    if(!span(in,sizeof(*in)) || !span(out,result_capacity))return NF_MPDU_INGRESS_RANGE;
    if((uintptr_t)in%_Alignof(struct nf_mpdu_rx_pdu_ingress_input) ||
       (uintptr_t)out%_Alignof(struct nf_mpdu_rx_pdu_ingress_result))return NF_MPDU_INGRESS_ALIGNMENT;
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
    const void *readonly[3]={in,mpdu,sink};uint32_t read_sizes[3]={sizeof(*in),mc,sizeof(*sink)};
    const void *mutable[3]={record,out,context};uint32_t write_sizes[3]={rc,result_capacity,cc};
    for(uint32_t i=0;i<3;i++) {
        for(uint32_t j=0;j<3;j++)if(overlap(mutable[i],write_sizes[i],readonly[j],read_sizes[j]))return NF_MPDU_INGRESS_ALIAS;
        for(uint32_t j=0;j<i;j++)if(overlap(mutable[i],write_sizes[i],mutable[j],write_sizes[j]))return NF_MPDU_INGRESS_ALIAS;
    }
    if(!mc || mc>65535u || rc>NF_STREAM_MAX_BYTES || cc>NF_STREAM_MAX_BYTES ||
       result_capacity>65535u || budget>NF_STREAM_MAX_BYTES)return NF_MPDU_INGRESS_BUDGET;
    if(!n || n>mc)return NF_MPDU_INGRESS_LENGTH;
    if((format!=1u && format!=2u) || analysis>1u)return NF_MPDU_INGRESS_PROFILE;
    if(format==1u && n<4u)return NF_MPDU_INGRESS_LENGTH;
    uint32_t total=76u+((n+3u)&~3u);
    if(rc<total || result_capacity<sizeof(*out))return NF_MPDU_INGRESS_CAPACITY;
    if(total>budget)return NF_MPDU_INGRESS_BUDGET;
    struct nf_mpdu_rx_pdu_ingress_result r;reset(&r);
    if(analysis) {
        r.link_result=nf_its_g5_classify(format,mpdu,n,&r.link);
        if(!r.link_result) {
            if(r.link.network_offset>n || r.link.network_bytes>n-r.link.network_offset)
                r.gn_pdu_result=NF_GN_LENGTH;
            else r.gn_pdu_result=nf_gn_rx_pdu_decode(in->header_profile,mpdu+r.link.network_offset,
                                  r.link.network_bytes,&r.packet,sizeof(r.packet));
        }
    }
    struct nf_mpdu_ingress_input raw;
    raw.mpdu=mpdu;raw.mpdu_capacity=mc;raw.mpdu_bytes=n;raw.input_format=format;
    raw.analysis_enabled=0;raw.record=record;raw.record_capacity=rc;raw.sink=sink;raw.byte_budget=budget;
    struct nf_mpdu_ingress_result transfer;
    int status=nf_mpdu_ingress_run(&raw,&transfer,sizeof(transfer));
    if(status!=0 && status!=NF_STREAM_SINK_ERROR)return status;
    r.record_bytes=transfer.record_bytes;r.sent_bytes=transfer.sent_bytes;
    commit(out,&r);return status;
}
