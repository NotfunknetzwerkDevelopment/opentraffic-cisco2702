#include "notfunk_pcapng.h"

static int range(const void *p, uint32_t n) {
    return (uintptr_t)n <= UINTPTR_MAX - (uintptr_t)p;
}
static int overlaps(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;
    return n && m && (x<=y ? y-x<n : x-y<m);
}
static int common(const struct nf_pcapng_config *c, const uint8_t *p,
                  uint32_t n, uint8_t *out, uint32_t cap, uint32_t *written) {
    if (!c || !out || !written || ((uintptr_t)c % _Alignof(struct nf_pcapng_config)) ||
        ((uintptr_t)written % _Alignof(uint32_t))) return NF_PCAPNG_ARGUMENT;
    if (!range(c,sizeof(*c)) || !range(out,cap) || !range(written,sizeof(*written)) ||
        (p && !range(p,n))) return NF_PCAPNG_RANGE;
    if (overlaps(out,cap,c,sizeof(*c)) || overlaps(out,cap,written,sizeof(*written)) ||
        overlaps(c,sizeof(*c),written,sizeof(*written)) ||
        (p && (overlaps(out,cap,p,n) || overlaps(p,n,written,sizeof(*written)))))
        return NF_PCAPNG_ALIAS;
    if (c->payload_kind!=NF_PCAPNG_IEEE80211_MPDU ||
        (c->fcs!=NF_PCAPNG_FCS_ABSENT && c->fcs!=NF_PCAPNG_FCS_PRESENT) || !c->snaplen)
        return NF_PCAPNG_PROFILE;
    return 0;
}
static void le16(volatile uint8_t *p, uint32_t n) {
    p[0]=(uint8_t)n;p[1]=(uint8_t)(n>>8);
}
static void le32(volatile uint8_t *p, uint32_t n) {
    for(uint32_t i=0;i<4;i++) p[i]=(uint8_t)(n>>(8*i));
}
int nf_pcapng_begin(const struct nf_pcapng_config *c,
                    uint8_t *out, uint32_t cap, uint32_t *written) {
    int r=common(c,0,0,out,cap,written);if(r) return r;
    if(cap<60) return NF_PCAPNG_CAPACITY;
    volatile uint8_t *d=out;
    le32(d,0x0a0d0d0a);le32(d+4,28);le32(d+8,0x1a2b3c4d);
    le16(d+12,1);le16(d+14,0);le32(d+16,UINT32_MAX);le32(d+20,UINT32_MAX);le32(d+24,28);
    le32(d+28,1);le32(d+32,32);le16(d+36,105);le16(d+38,0);le32(d+40,c->snaplen);
    le16(d+44,13);le16(d+46,1);d[48]=c->fcs==NF_PCAPNG_FCS_PRESENT?32:0;
    d[49]=0;d[50]=0;d[51]=0;le32(d+52,0);le32(d+56,32);
    *written=60;return 0;
}
int nf_pcapng_packet(const struct nf_pcapng_config *c,
                     const uint8_t *mpdu, uint32_t bytes,
                     uint8_t *out, uint32_t cap, uint32_t *written) {
    if(!mpdu) return NF_PCAPNG_ARGUMENT;
    int r=common(c,mpdu,bytes,out,cap,written);if(r) return r;
    if(bytes>UINT32_MAX-19u) return NF_PCAPNG_RANGE;
    if(!bytes || bytes>c->snaplen || (c->fcs==NF_PCAPNG_FCS_PRESENT && bytes<4))
        return NF_PCAPNG_LENGTH;
    uint32_t padded=(bytes+3u)&~3u,total=16u+padded;
    if(cap<total) return NF_PCAPNG_CAPACITY;
    volatile uint8_t *d=out;const volatile uint8_t *p=mpdu;
    le32(d,3);le32(d+4,total);le32(d+8,bytes);
    for(uint32_t i=0;i<bytes;i++) d[12+i]=p[i];
    for(uint32_t i=bytes;i<padded;i++) d[12+i]=0;
    le32(d+12+padded,total);*written=total;return 0;
}
