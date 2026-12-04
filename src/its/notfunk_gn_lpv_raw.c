#include "notfunk_gn_lpv_raw.h"
#include <stddef.h>

_Static_assert(sizeof(struct nf_gn_lpv_raw_view)==44,"Raw LPV view ABI");
_Static_assert(_Alignof(struct nf_gn_lpv_raw_view)==4,"Raw LPV alignment ABI");
_Static_assert(offsetof(struct nf_gn_lpv_raw_view,sentinel_policy)==40,"Raw LPV final field ABI");
static int span(const void *p,uint32_t n) {
    return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y?y-x<n:x-y<m);
}
static uint32_t be16(const volatile uint8_t *p) {
    return (uint32_t)p[0]<<8 | p[1];
}
static uint32_t be32(const volatile uint8_t *p) {
    return (uint32_t)p[0]<<24 | (uint32_t)p[1]<<16 |
           (uint32_t)p[2]<<8 | p[3];
}
/* Both conversion arms stay representable; no out-of-range unsigned->signed
 * cast, arithmetic right shift assumption or signed overflow is required. */
static int32_t signed32(uint32_t v) {
    return v<=INT32_MAX?(int32_t)v:-1-(int32_t)(UINT32_MAX-v);
}
int nf_gn_lpv_raw_decode(uint32_t profile,const uint8_t *lpv,uint32_t bytes,
                         struct nf_gn_lpv_raw_view *out,uint32_t out_capacity) {
    if(!lpv || !out)return NF_GN_LPV_RAW_ARGUMENT;
    if(!span(lpv,bytes) || !span(out,out_capacity))return NF_GN_LPV_RAW_RANGE;
    if((uintptr_t)out%_Alignof(struct nf_gn_lpv_raw_view))return NF_GN_LPV_RAW_ALIGNMENT;
    if(overlap(lpv,bytes,out,out_capacity))return NF_GN_LPV_RAW_ALIAS;
    if(bytes>NF_GN_LPV_RAW_MAX_CAPACITY || out_capacity>NF_GN_LPV_RAW_MAX_CAPACITY)
        return NF_GN_LPV_RAW_BUDGET;
    if(out_capacity<sizeof(*out))return NF_GN_LPV_RAW_CAPACITY;
    if(profile!=NF_GN_LPV_RAW_V1)return NF_GN_LPV_RAW_PROFILE;
    if(bytes!=NF_GN_LPV_RAW_BYTES)return NF_GN_LPV_RAW_LENGTH;
    const volatile uint8_t *p=lpv;
    uint32_t hi=be32(p),lo=be32(p+4),time=be32(p+8);
    int32_t lat=signed32(be32(p+12)),lon=signed32(be32(p+16));
    uint32_t speed_word=be16(p+20),heading=be16(p+22);
    uint32_t speed_raw=speed_word&0x7fffu;
    int32_t speed=speed_raw<0x4000u?(int32_t)speed_raw:(int32_t)speed_raw-0x8000;
    uint32_t observations=0;
    if(lat < -900000000 || lat > 900000000)
        observations|=NF_GN_LPV_RAW_LAT_OUTSIDE_GEOGRAPHIC_RANGE;
    if(lon < -1800000000 || lon > 1800000000)
        observations|=NF_GN_LPV_RAW_LON_OUTSIDE_GEOGRAPHIC_RANGE;
    if(heading>=3600u)observations|=NF_GN_LPV_RAW_HEADING_NONCANONICAL;
    volatile struct nf_gn_lpv_raw_view *d=out;
    d->gn_addr_hi=hi;d->gn_addr_lo=lo;d->tst_tai_ms_mod32=time;
    d->latitude_1e7=lat;d->longitude_1e7=lon;
    d->pai=speed_word>>15;d->speed_raw15=speed_raw;d->speed_signed_cms=speed;
    d->heading_raw_deci_degrees=heading;d->observations=observations;
    d->sentinel_policy=NF_GN_LPV_RAW_WIRE_SENTINELS_UNSPECIFIED;
    return NF_GN_LPV_RAW_FIELDS_PARSED;
}
