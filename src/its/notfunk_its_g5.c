#include "notfunk_its_g5.h"
#include <stddef.h>

static uint32_t le16(const volatile uint8_t *p) {
    return (uint32_t)p[0] | ((uint32_t)p[1] << 8);
}
static uint32_t le32(const volatile uint8_t *p) {
    return (uint32_t)p[0] | ((uint32_t)p[1] << 8) |
           ((uint32_t)p[2] << 16) | ((uint32_t)p[3] << 24);
}
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x = (uintptr_t)a, y = (uintptr_t)b;
    return n && m && (x <= y ? y - x < n : x - y < m);
}
static uint32_t fcs(const volatile uint8_t *p, uint32_t n) {
    uint32_t crc = UINT32_MAX;
    for (uint32_t i = 0; i < n; ++i) {
        crc ^= p[i];
        for (unsigned bit = 0; bit < 8; ++bit)
            crc = (crc >> 1) ^ ((0u - (crc & 1u)) & 0xedb88320u);
    }
    return ~crc;
}
int nf_its_g5_classify(uint32_t format, const uint8_t *mpdu,
                     uint32_t bytes, struct nf_its_g5_view *out) {
    if (!mpdu || !out) return NF_ITS_ARGUMENT;
    if (format != NF_ITS_MPDU_WITH_FCS && format != NF_ITS_MPDU_WITHOUT_FCS)
        return NF_ITS_INPUT_FORMAT;
    if (overlap(mpdu, bytes, out, sizeof(*out))) return NF_ITS_ALIAS;
    uint32_t tail = format == NF_ITS_MPDU_WITH_FCS ? 4u : 0u;
    if (bytes < 24u + 8u + tail) return NF_ITS_TRUNCATED;
    uint32_t body = bytes - tail;
    const volatile uint8_t *p = mpdu;
    uint32_t fc = le16(p), subtype = fc & 0xffu;
    if ((subtype != 0x08u && subtype != 0x88u) || (fc & 0xc700u) ||
        (le16(p + 22) & 15u)) return NF_ITS_UNSUPPORTED;
    uint32_t header = subtype == 0x88u ? 26u : 24u;
    if (body - 8u < header) return NF_ITS_TRUNCATED;
    uint32_t tid = 16u;
    if (header == 26u) {
        uint32_t qos = le16(p + 24);
        if (qos & 0x0180u) return NF_ITS_UNSUPPORTED;
        tid = qos & 15u;
    }
    if (p[header] != 0xaau || p[header + 1] != 0xaau ||
        p[header + 2] != 3u || p[header + 3] || p[header + 4] || p[header + 5])
        return NF_ITS_LLC;
    uint32_t ether = ((uint32_t)p[header + 6] << 8) | p[header + 7];
    if (ether != 0x8947u) return NF_ITS_ETHERTYPE;
    if (tail && fcs(p, body) != le32(p + body)) return NF_ITS_FCS;
    struct nf_its_g5_view v;
    v.input_format = format; v.frame_control = fc; v.mac_header_bytes = header;
    v.network_offset = header + 8u; v.network_bytes = body - v.network_offset;
    v.ether_type = ether; v.qos_tid = tid; v.fcs_verified = tail ? 1u : 0u;
    *out = v;
    return NF_ITS_OK;
}
