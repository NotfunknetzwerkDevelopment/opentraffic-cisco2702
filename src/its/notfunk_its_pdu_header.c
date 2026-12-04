#include "notfunk_its_pdu_header.h"
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
int nf_its_pdu_header_decode(uint32_t profile,const uint8_t *app,uint32_t bytes,
                             struct nf_its_pdu_header_view *out) {
    if (!app || !out) return NF_ITS_PDU_ARGUMENT;
    if (profile!=NF_ITS_PDU_UPER_CDD_1_3_1) return NF_ITS_PDU_INPUT_PROFILE;
    if (overlap(app,bytes,out,sizeof(*out))) return NF_ITS_PDU_ALIAS;
    if (bytes<6u) return NF_ITS_PDU_TRUNCATED;
    const volatile uint8_t *p=app;
    uint32_t version=p[0],id=p[1];
    uint32_t station=((uint32_t)p[2]<<24)|((uint32_t)p[3]<<16)|
                     ((uint32_t)p[4]<<8)|p[5];
    volatile struct nf_its_pdu_header_view *d=out;
    d->input_profile=profile;d->protocol_version=version;d->message_id=id;
    d->station_id=station;d->body_offset=6;d->body_bytes=bytes-6u;
    return NF_ITS_PDU_OK;
}
