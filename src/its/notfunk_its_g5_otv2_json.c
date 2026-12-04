#include "notfunk_its_g5_otv2_json.h"
#include "notfunk_gn_shb_rx.h"
static int span(const void *p,uint32_t n) {return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y?y-x<n:x-y<m);
}
int nf_its_g5_otv2_json(uint32_t format,const uint8_t *mpdu,uint32_t bytes,
                        const struct nf_otv2_location_policy *policy,
                        uint8_t *out,uint32_t out_capacity,uint32_t *written) {
    if(!mpdu || !policy || !out || !written)return NF_ITS_OTV2_ARGUMENT;
    if(!span(mpdu,bytes) || !span(policy,sizeof(*policy)) ||
       !span(out,out_capacity) || !span(written,sizeof(*written)))return NF_ITS_OTV2_RANGE;
    if((uintptr_t)policy%_Alignof(struct nf_otv2_location_policy) ||
       (uintptr_t)written%_Alignof(uint32_t))return NF_ITS_OTV2_ALIGNMENT;
    if(overlap(out,out_capacity,written,4) || overlap(out,out_capacity,mpdu,bytes) ||
       overlap(out,out_capacity,policy,sizeof(*policy)) || overlap(written,4,mpdu,bytes) ||
       overlap(written,4,policy,sizeof(*policy)))return NF_ITS_OTV2_ALIAS;
    if(bytes>65535u || out_capacity>65535u)return NF_ITS_OTV2_BUDGET;
    if(format!=NF_ITS_MPDU_WITH_FCS && format!=NF_ITS_MPDU_WITHOUT_FCS)return NF_ITS_INPUT_FORMAT;
    const volatile struct nf_otv2_location_policy *p=policy;
    const uint8_t *uuid=p->uuid;uint32_t uuid_bytes=p->uuid_bytes;
    if(!uuid)return NF_ITS_OTV2_ARGUMENT;
    if(!span(uuid,uuid_bytes))return NF_ITS_OTV2_RANGE;
    if(overlap(out,out_capacity,uuid,uuid_bytes) || overlap(written,4,uuid,uuid_bytes))return NF_ITS_OTV2_ALIAS;
    struct nf_its_g5_view link;
    int result=nf_its_g5_classify(format,mpdu,bytes,&link);if(result)return result;
    uint32_t tail=format==NF_ITS_MPDU_WITH_FCS?4u:0u;
    if(link.network_offset>bytes || link.network_bytes>bytes-link.network_offset ||
       tail>bytes || link.network_offset>bytes-tail ||
       link.network_bytes!=bytes-tail-link.network_offset)return NF_ITS_OTV2_SPAN;
    const uint8_t *gn=mpdu+link.network_offset;
    struct nf_gn_shb_rx_view view;
    result=nf_gn_shb_rx_decode(gn,link.network_bytes,&view,sizeof(view));if(result)return result;
    uint32_t lpv=view.gn.source_position_offset;
    if(lpv>link.network_bytes || 24u>link.network_bytes-lpv)return NF_ITS_OTV2_SPAN;
    return nf_otv2_location_json(gn+lpv,24u,policy,out,out_capacity,written);
}
