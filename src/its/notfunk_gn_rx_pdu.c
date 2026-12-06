#include "notfunk_gn_rx_pdu.h"
#include <stddef.h>

_Static_assert(sizeof(struct nf_gn_shb_rx_view)==68,"GN-RX view ABI");
_Static_assert(sizeof(struct nf_its_pdu_header_view)==24,"PDU view ABI");
_Static_assert(sizeof(struct nf_gn_rx_pdu_view)==92,"Combined view ABI");
_Static_assert(offsetof(struct nf_gn_rx_pdu_view,pdu)==68,"PDU offset ABI");
_Static_assert(_Alignof(struct nf_gn_rx_pdu_view)==4,"Output alignment ABI");

static int span(const void *p,uint32_t bytes) {
    return (uintptr_t)bytes<=UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
int nf_gn_rx_pdu_decode(uint32_t profile,const uint8_t *gn,uint32_t bytes,
                        struct nf_gn_rx_pdu_view *out,uint32_t out_capacity) {
    if(!gn || !out) return NF_GN_ARGUMENT;
    if(!span(gn,bytes) || !span(out,out_capacity)) return NF_GN_RX_PDU_RANGE;
    if((uintptr_t)out%_Alignof(struct nf_gn_rx_pdu_view)) return NF_GN_RX_PDU_ALIGNMENT;
    if(overlap(gn,bytes,out,out_capacity)) return NF_GN_ALIAS;
    if(bytes>NF_GN_RX_PDU_MAX_BYTES || out_capacity>NF_GN_RX_PDU_MAX_BYTES)
        return NF_GN_RX_PDU_BUDGET;
    if(out_capacity<sizeof(*out)) return NF_GN_RX_PDU_CAPACITY;
    if(profile!=NF_ITS_PDU_UPER_CDD_1_3_1) return NF_ITS_PDU_INPUT_PROFILE;
    struct nf_gn_rx_pdu_view v;
    int result=nf_gn_shb_rx_decode(gn,bytes,&v.rx,sizeof(v.rx));
    if(result) return result;
    uint32_t offset=v.rx.gn.application_offset,length=v.rx.gn.application_bytes;
    if(offset>bytes || length>bytes-offset) return NF_GN_RX_PDU_APP_SPAN;
    result=nf_its_pdu_header_decode(profile,gn+offset,length,&v.pdu);
    if(result) return result;
    volatile struct nf_gn_rx_pdu_view *d=out;
#define PUT_RX(field) d->rx.gn.field=v.rx.gn.field
    PUT_RX(version);PUT_RX(lifetime_ms);PUT_RX(remaining_hops);PUT_RX(maximum_hops);
    PUT_RX(traffic_class);PUT_RX(mobile);PUT_RX(transport);
    PUT_RX(source_position_offset);PUT_RX(media_dependent_be);
    PUT_RX(btp_offset);PUT_RX(btp_bytes);PUT_RX(destination_port);
    PUT_RX(source_port);PUT_RX(destination_port_info);
    PUT_RX(application_offset);PUT_RX(application_bytes);
#undef PUT_RX
    d->rx.observations=v.rx.observations;
#define PUT_PDU(field) d->pdu.field=v.pdu.field
    PUT_PDU(input_profile);PUT_PDU(protocol_version);PUT_PDU(message_id);
    PUT_PDU(station_id);PUT_PDU(body_offset);PUT_PDU(body_bytes);
#undef PUT_PDU
    return NF_GN_RX_PDU_FIELDS_PARSED;
}
