#include "notfunk_otsh_export.h"
#include <stddef.h>

static int span(const void *p, uint32_t n) {
    return (uintptr_t)n <= UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
static void le32(volatile uint8_t *p, uint32_t v) {
    p[0]=(uint8_t)v; p[1]=(uint8_t)(v>>8);
    p[2]=(uint8_t)(v>>16); p[3]=(uint8_t)(v>>24);
}
int nf_otsh_export_encode(const struct nf_otsh_export_input *in,
                         uint8_t *destination, uint32_t capacity,
                         uint32_t *written) {
    if (!in || !destination || !written) return NF_OTSH_EXPORT_ARGUMENT;
    if (!span(in,sizeof(*in)) || !span(destination,capacity) ||
        !span(written,sizeof(*written))) return NF_OTSH_EXPORT_RANGE;
    if (overlap(destination,capacity,in,sizeof(*in)) ||
        overlap(written,sizeof(*written),in,sizeof(*in)) ||
        overlap(destination,capacity,written,sizeof(*written)))
        return NF_OTSH_EXPORT_ALIAS;
    if (!in->snapshot) return NF_OTSH_EXPORT_ARGUMENT;
    if (in->profile!=0x8006u) return NF_OTSH_EXPORT_PROFILE;
    if (in->payload_kind!=1u) return NF_OTSH_EXPORT_PAYLOAD_KIND;
    if (in->input_format!=1u && in->input_format!=2u) return NF_OTSH_EXPORT_FORMAT;
    if (in->source_kind!=1u && in->source_kind!=2u) return NF_OTSH_EXPORT_SOURCE;
    uint32_t n=in->snapshot_bytes;
    if (!n || n>NF_OTSH_MAX_SNAPSHOT_BYTES) return NF_OTSH_EXPORT_LENGTH;
    if (!span(in->snapshot,n)) return NF_OTSH_EXPORT_RANGE;
    if (overlap(destination,capacity,in->snapshot,n) ||
        overlap(written,sizeof(*written),in->snapshot,n)) return NF_OTSH_EXPORT_ALIAS;
    uint32_t size=NF_OTSH_HEADER_BYTES+n;
    if (capacity<size) return NF_OTSH_EXPORT_CAPACITY;

    /* Volatile Bytezugriffe: auch ungerade Quellen/Ziele ohne zusammengefasste
     * Halfword-/Wordzugriffe, keine implizite memcpy-/memset-Abhaengigkeit. */
    volatile uint8_t *d=destination;
    const volatile uint8_t *s=in->snapshot;
    d[0]='O'; d[1]='T'; d[2]='S'; d[3]='H';
    d[4]=1; d[5]=0; d[6]=48; d[7]=0;
    le32(d+8,in->profile); le32(d+12,in->payload_kind);
    le32(d+16,in->input_format); le32(d+20,in->cpu_base);
    for (uint32_t i=0;i<4;i++) { d[24+i]=in->before[i]; d[28+i]=in->after[i]; }
    le32(d+32,n); le32(d+36,in->source_kind);
    le32(d+40,0); le32(d+44,0);
    for (uint32_t i=0;i<n;i++) d[NF_OTSH_HEADER_BYTES+i]=s[i];
    *written=size;
    return 0;
}
