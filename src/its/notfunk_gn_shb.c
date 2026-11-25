#include "notfunk_gn_shb.h"
#include <stddef.h>

static uint32_t be16(const volatile uint8_t *p) {
    return ((uint32_t)p[0] << 8) | p[1];
}
static uint32_t be32(const volatile uint8_t *p) {
    return ((uint32_t)p[0] << 24) | ((uint32_t)p[1] << 16) |
           ((uint32_t)p[2] << 8) | p[3];
}
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x = (uintptr_t)a, y = (uintptr_t)b;
    return n && m && (x <= y ? y - x < n : x - y < m);
}
int nf_gn_shb_decode(const uint8_t *gn, uint32_t bytes, struct nf_gn_shb_view *out) {
    if (!gn || !out) return NF_GN_ARGUMENT;
    if (overlap(gn, bytes, out, sizeof(*out))) return NF_GN_ALIAS;
    if (bytes < 4u) return NF_GN_TRUNCATED;
    const volatile uint8_t *p = gn;
    uint32_t version = p[0] >> 4, next = p[0] & 15u;
    if (version != 1u) return NF_GN_VERSION;
    if (next == 2u) return NF_GN_SECURED;
    if (next != 1u) return NF_GN_UNSUPPORTED;
    if (bytes < 12u) return NF_GN_TRUNCATED;
    if (p[1] || (p[4] & 15u) || (p[7] & 0x7fu) || p[11]) return NF_GN_RESERVED;
    uint32_t transport = p[4] >> 4;
    if (p[5] != 0x50u || (transport != 1u && transport != 2u)) return NF_GN_UNSUPPORTED;
    if (p[3] != 1u || p[10] != 1u) return NF_GN_HOPS;
    if (bytes < 40u) return NF_GN_TRUNCATED;
    uint32_t payload = be16(p + 8);
    if (payload != bytes - 40u) return NF_GN_LENGTH;
    if (payload < 4u) return NF_GN_TRUNCATED;
    static const uint32_t base_ms[4] = {50u, 1000u, 10000u, 100000u};
    struct nf_gn_shb_view v;
    v.version = version; v.lifetime_ms = (p[2] >> 2) * base_ms[p[2] & 3u];
    v.remaining_hops = p[3]; v.maximum_hops = p[10];
    v.traffic_class = p[6]; v.mobile = p[7] >> 7; v.transport = transport;
    v.source_position_offset = 12u; v.media_dependent_be = be32(p + 36);
    v.btp_offset = 40u; v.btp_bytes = payload;
    v.destination_port = be16(p + 40);
    v.source_port = transport == 1u ? be16(p + 42) : 0u;
    v.destination_port_info = transport == 2u ? be16(p + 42) : 0u;
    v.application_offset = 44u; v.application_bytes = payload - 4u;
    *out = v;
    return NF_GN_OK;
}
int nf_its_g5_shb_decode(uint32_t format, const uint8_t *mpdu, uint32_t bytes,
                        struct nf_its_g5_shb_view *out) {
    if (!mpdu || !out) return NF_GN_ARGUMENT;
    if (overlap(mpdu, bytes, out, sizeof(*out))) return NF_GN_ALIAS;
    struct nf_its_g5_shb_view v;
    int result = nf_its_g5_classify(format, mpdu, bytes, &v.link);
    if (result) return result;
    if (v.link.network_offset > bytes || v.link.network_bytes > bytes - v.link.network_offset)
        return NF_GN_LENGTH;
    result = nf_gn_shb_decode(mpdu + v.link.network_offset, v.link.network_bytes, &v.gn);
    if (result) return result;
    /* Feste Wortstores vermeiden einen impliziten memcpy-Aufruf im
     * freestanding PPC-Build. Keine atomare Veroeffentlichung zugesichert. */
    volatile struct nf_its_g5_shb_view *d = out;
#define PUT(section, field) d->section.field = v.section.field
    PUT(link,input_format); PUT(link,frame_control); PUT(link,mac_header_bytes);
    PUT(link,network_offset); PUT(link,network_bytes); PUT(link,ether_type);
    PUT(link,qos_tid); PUT(link,fcs_verified);
    PUT(gn,version); PUT(gn,lifetime_ms); PUT(gn,remaining_hops); PUT(gn,maximum_hops);
    PUT(gn,traffic_class); PUT(gn,mobile); PUT(gn,transport);
    PUT(gn,source_position_offset); PUT(gn,media_dependent_be);
    PUT(gn,btp_offset); PUT(gn,btp_bytes); PUT(gn,destination_port);
    PUT(gn,source_port); PUT(gn,destination_port_info);
    PUT(gn,application_offset); PUT(gn,application_bytes);
#undef PUT
    return NF_GN_OK;
}
