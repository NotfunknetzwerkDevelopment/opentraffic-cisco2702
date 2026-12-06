#include "notfunk_otv2_location_json.h"
#include "notfunk_gn_lpv_raw.h"
#include <stddef.h>

_Static_assert(sizeof(struct nf_gn_lpv_raw_view)==44,"Frozen raw LPV ABI");
_Static_assert(sizeof(struct nf_otv2_location_policy)==sizeof(void *)+16,"Native policy ABI");
_Static_assert(offsetof(struct nf_otv2_location_policy,known_mask)==sizeof(void *)+12,"Policy final field");
_Static_assert(NF_OTV2_LOCATION_JSON_MAX<=256,"Bounded JSON scratch");
static int span(const void *p,uint32_t n) {
    return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;
}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y?y-x<n:x-y<m);
}
static int safe_ascii(uint32_t c) {
    return (c>='A' && c<='Z') || (c>='a' && c<='z') || (c>='0' && c<='9') ||
           c=='.' || c=='_' || c==':' || c=='-';
}
static void text(volatile uint8_t *b,uint32_t *n,const char *s) {
    for(uint32_t i=0;s[i];i++)b[(*n)++]=(uint8_t)s[i];
}
/* Bounded integer conversion: <=10 positions, <=9 subtractions per position.
 * No division, floating point, locale, libc or compiler-runtime helper. */
static void decimal(volatile uint8_t *b,uint32_t *n,uint32_t v) {
    static const uint32_t powers[10]={1000000000,100000000,10000000,1000000,
                                    100000,10000,1000,100,10,1};
    uint32_t started=0;
    for(uint32_t i=0;i<10;i++) {
        uint32_t digit=0;while(v>=powers[i]){v-=powers[i];digit++;}
        if(digit || started || i==9){b[(*n)++]=(uint8_t)('0'+digit);started=1;}
    }
}
static void coordinate(volatile uint8_t *b,uint32_t *n,int32_t value) {
    uint32_t magnitude=(uint32_t)value;
    if(value<0){b[(*n)++]='-';magnitude=0u-magnitude;}
    uint32_t integral=0;
    while(magnitude>=10000000u){magnitude-=10000000u;integral++;}
    decimal(b,n,integral);b[(*n)++]='.';
    static const uint32_t powers[7]={1000000,100000,10000,1000,100,10,1};
    for(uint32_t i=0;i<7;i++) {
        uint32_t digit=0;while(magnitude>=powers[i]){magnitude-=powers[i];digit++;}
        b[(*n)++]=(uint8_t)('0'+digit);
    }
}
int nf_otv2_location_json(const uint8_t *lpv,uint32_t lpv_bytes,
                         const struct nf_otv2_location_policy *policy,
                         uint8_t *out,uint32_t out_capacity,uint32_t *written) {
    if(!lpv || !policy || !out || !written)return NF_OTV2_LOCATION_ARGUMENT;
    if(!span(lpv,lpv_bytes) || !span(policy,sizeof(*policy)) ||
       !span(out,out_capacity) || !span(written,sizeof(*written)))return NF_OTV2_LOCATION_RANGE;
    if((uintptr_t)policy%_Alignof(struct nf_otv2_location_policy) ||
       (uintptr_t)written%_Alignof(uint32_t))return NF_OTV2_LOCATION_ALIGNMENT;
    if(overlap(out,out_capacity,written,4) || overlap(out,out_capacity,lpv,lpv_bytes) ||
       overlap(out,out_capacity,policy,sizeof(*policy)) || overlap(written,4,lpv,lpv_bytes) ||
       overlap(written,4,policy,sizeof(*policy)))return NF_OTV2_LOCATION_ALIAS;
    if(lpv_bytes>NF_OTV2_LOCATION_MAX_CAPACITY || out_capacity>NF_OTV2_LOCATION_MAX_CAPACITY)
        return NF_OTV2_LOCATION_BUDGET;
    if(lpv_bytes!=NF_GN_LPV_RAW_BYTES)return NF_OTV2_LOCATION_LPV_LENGTH;
    const volatile struct nf_otv2_location_policy *p=policy;
    const uint8_t *uuid=p->uuid;
    uint32_t uuid_bytes=p->uuid_bytes,seconds=p->unix_seconds,accuracy=p->accuracy_m,known=p->known_mask;
    if(!uuid)return NF_OTV2_LOCATION_ARGUMENT;
    if(!span(uuid,uuid_bytes))return NF_OTV2_LOCATION_RANGE;
    if(overlap(out,out_capacity,uuid,uuid_bytes) || overlap(written,4,uuid,uuid_bytes))
        return NF_OTV2_LOCATION_ALIAS;
    if(!uuid_bytes || uuid_bytes>NF_OTV2_LOCATION_UUID_MAX)return NF_OTV2_LOCATION_UUID;
    if(known!=NF_OTV2_LOCATION_ALL_KNOWN)return NF_OTV2_LOCATION_POLICY;
    if(accuracy>INT32_MAX)return NF_OTV2_LOCATION_ACCURACY;
    volatile uint8_t json[256];uint32_t n=0;
    text(json,&n,"{\"uuid\":\"");
    const volatile uint8_t *id=uuid;
    for(uint32_t i=0;i<uuid_bytes;i++) {
        uint32_t c=id[i];if(!safe_ascii(c))return NF_OTV2_LOCATION_UUID;
        json[n++]=(uint8_t)c;
    }
    struct nf_gn_lpv_raw_view v;
    if(nf_gn_lpv_raw_decode(NF_GN_LPV_RAW_V1,lpv,lpv_bytes,&v,sizeof(v)))
        return NF_OTV2_LOCATION_INTERNAL;
    if(v.latitude_1e7 < -900000000 || v.latitude_1e7 > 900000000 ||
       v.longitude_1e7 < -1800000000 || v.longitude_1e7 > 1800000000)
        return NF_OTV2_LOCATION_COORDINATES;
    text(json,&n,"\",\"lat\":");coordinate(json,&n,v.latitude_1e7);
    text(json,&n,",\"lon\":");coordinate(json,&n,v.longitude_1e7);
    text(json,&n,",\"time\":");decimal(json,&n,seconds);
    text(json,&n,",\"accuracy\":");decimal(json,&n,accuracy);json[n++]='}';
    if(n>NF_OTV2_LOCATION_JSON_MAX)return NF_OTV2_LOCATION_INTERNAL;
    if(out_capacity<n)return NF_OTV2_LOCATION_CAPACITY;
    volatile uint8_t *d=out;for(uint32_t i=0;i<n;i++)d[i]=json[i];
    *(volatile uint32_t *)written=n;
    return NF_OTV2_LOCATION_SERIALIZED;
}
