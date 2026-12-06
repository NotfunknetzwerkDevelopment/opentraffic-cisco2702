#include "notfunk_gn_shb_rx.h"

static int span(const void *p,uint32_t n) {
    return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
static uint32_t be16(const volatile uint8_t *p) {
    return (uint32_t)p[0]<<8 | p[1];
}
static uint32_t be32(const volatile uint8_t *p) {
    return (uint32_t)p[0]<<24 | (uint32_t)p[1]<<16 |
           (uint32_t)p[2]<<8 | p[3];
}
int nf_gn_shb_rx_decode(const uint8_t *gn,uint32_t bytes,
                        struct nf_gn_shb_rx_view *out,
                        uint32_t out_capacity) {
    if(!gn || !out)return NF_GN_ARGUMENT;
    if(!span(gn,bytes) || !span(out,out_capacity))return NF_GN_RX_RANGE;
    if((uintptr_t)out%_Alignof(struct nf_gn_shb_rx_view))return NF_GN_RX_ALIGNMENT;
    if(overlap(gn,bytes,out,out_capacity))return NF_GN_ALIAS;
    if(bytes>NF_GN_RX_MAX_BYTES || out_capacity>NF_GN_RX_MAX_BYTES)return NF_GN_RX_BUDGET;
    if(out_capacity<sizeof(*out))return NF_GN_RX_CAPACITY;
    if(bytes<4u)return NF_GN_TRUNCATED;
    const volatile uint8_t *p=gn;
    uint32_t version=p[0]>>4,next=p[0]&15u;
    if(version!=1u)return NF_GN_VERSION;
    if(next==2u)return NF_GN_SECURED;
    if(next!=0u && next!=1u)return NF_GN_UNSUPPORTED;
    if(bytes<12u)return NF_GN_TRUNCATED;
    if(p[1] || (p[4]&15u) || (p[7]&0x7fu) || p[11])return NF_GN_RESERVED;
    uint32_t transport=p[4]>>4;
    if(p[5]!=0x50u || (transport!=1u && transport!=2u))return NF_GN_UNSUPPORTED;
    uint32_t remaining=p[3],maximum=p[10];
    if(remaining>maximum)return NF_GN_HOPS;
    if(bytes<40u)return NF_GN_TRUNCATED;
    uint32_t payload=be16(p+8);
    if(payload!=bytes-40u)return NF_GN_LENGTH;
    if(payload<4u)return NF_GN_TRUNCATED;
    uint32_t observations=(remaining!=1u || maximum!=1u)?NF_GN_RX_NONDEFAULT_SHB_HOPS:0u;
    if(next==0u)observations|=NF_GN_RX_BASIC_NEXT_ANY;
    uint32_t base=p[2]&3u;
    uint32_t unit=base==0u?50u:base==1u?1000u:base==2u?10000u:100000u;
    volatile struct nf_gn_shb_rx_view *d=out;
    d->gn.version=version;d->gn.lifetime_ms=(p[2]>>2)*unit;
    d->gn.remaining_hops=remaining;d->gn.maximum_hops=maximum;
    d->gn.traffic_class=p[6];d->gn.mobile=p[7]>>7;d->gn.transport=transport;
    d->gn.source_position_offset=12u;d->gn.media_dependent_be=be32(p+36);
    d->gn.btp_offset=40u;d->gn.btp_bytes=payload;
    d->gn.destination_port=be16(p+40);
    d->gn.source_port=transport==1u?be16(p+42):0u;
    d->gn.destination_port_info=transport==2u?be16(p+42):0u;
    d->gn.application_offset=44u;d->gn.application_bytes=payload-4u;
    d->observations=observations;
    return NF_GN_RX_FIELDS_PARSED;
}
