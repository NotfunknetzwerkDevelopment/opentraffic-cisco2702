#include "notfunk_its_g5.h"
#include "notfunk_rx_snapshot.h"
#include <stddef.h>
#define CHECK(x) do { ++*checks; if (!(x)) return (uint32_t)__LINE__; } while (0)
#define BYTE(p, i) (((volatile uint8_t *)(p))[i])

static void fill(void *p, uint32_t n, uint8_t v) {
    for (uint32_t i = 0; i < n; ++i) ((volatile uint8_t *)p)[i] = v;
}
static uint32_t hash(const void *p, uint32_t n) {
    uint32_t h = 2166136261u;
    for (uint32_t i = 0; i < n; ++i) h = (h ^ ((const uint8_t *)p)[i]) * 16777619u;
    return h;
}
static void le32(uint8_t *p, uint32_t v) {
    for (unsigned i = 0; i < 4; ++i) ((volatile uint8_t *)p)[i] = (uint8_t)(v >> (8u * i));
}
static uint32_t fixture(uint8_t *p, int qos) {
    uint32_t h = qos ? 26u : 24u;
    fill(p, 64, 0); BYTE(p, 0) = qos ? 0x88 : 8;
    if (qos) BYTE(p, 24) = 5;
    BYTE(p, h) = 0xaa; BYTE(p, h+1) = 0xaa; BYTE(p, h+2) = 3;
    BYTE(p, h+6) = 0x89; BYTE(p, h+7) = 0x47;
    for (uint32_t i = 0; i < 6; ++i) BYTE(p, h+8+i) = (uint8_t)(i+1);
    return h+14;
}
static int rejected(uint32_t format, uint8_t *p, uint32_t n, int expected) {
    struct nf_its_g5_view v;
    fill(&v, sizeof(v), 0xa5);
    uint32_t before = hash(&v, sizeof(v)), input = hash(p, n);
    int result = nf_its_g5_classify(format, p, n, &v);
    return (expected ? result == expected : result != NF_ITS_OK) &&
           hash(&v, sizeof(v)) == before && hash(p, n) == input;
}
uint32_t nf_its_g5_selftest(uint32_t *checks) {
    _Alignas(4) uint8_t storage[256], snapshot[256], copied[64], slots[4];
    uint8_t *p = storage+65; /* alle Wirefelder absichtlich ungerade */
    struct nf_its_g5_view out;
    *checks = 0;
    fill(storage, sizeof(storage), 0);
    uint32_t n = fixture(p, 0), input = hash(p, n);
    CHECK(n == 38);
    CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK);
    CHECK(out.mac_header_bytes == 24 && out.network_offset == 32 && out.network_bytes == 6);
    CHECK(out.ether_type == 0x8947 && out.qos_tid == 16 && !out.fcs_verified && out.input_format == 2);
    CHECK(hash(p, n) == input);
    CHECK(nf_its_g5_classify(2, NULL, n, &out) == NF_ITS_ARGUMENT);
    CHECK(nf_its_g5_classify(2, p, n, NULL) == NF_ITS_ARGUMENT);
    CHECK(rejected(0, p, n, NF_ITS_INPUT_FORMAT));
    CHECK(rejected(3, p, n, NF_ITS_INPUT_FORMAT));
    CHECK(rejected(UINT32_MAX, p, n, NF_ITS_INPUT_FORMAT));
    for (uint32_t length = 0; length < 32; ++length)
        CHECK(rejected(2, p, length, NF_ITS_TRUNCATED));
    CHECK(nf_its_g5_classify(2, p, 32, &out) == NF_ITS_OK && out.network_bytes == 0);
    for (uint32_t fc = 0; fc < 256; ++fc) {
        n = fixture(p, fc == 0x88); BYTE(p, 0) = (uint8_t)fc;
        if (fc == 8 || fc == 0x88)
            CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK);
        else CHECK(rejected(2, p, n, NF_ITS_UNSUPPORTED));
    }
    for (uint32_t flags = 0; flags < 256; ++flags) {
        n = fixture(p, 0); BYTE(p, 1) = (uint8_t)flags;
        if (flags & 0xc7) CHECK(rejected(2, p, n, NF_ITS_UNSUPPORTED));
        else CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK && out.frame_control == (8u | (flags << 8)));
    }
    n = fixture(p, 0);
    for (uint32_t frag = 1; frag < 16; ++frag) {
        BYTE(p, 22) = (uint8_t)frag;
        CHECK(rejected(2, p, n, NF_ITS_UNSUPPORTED));
    }
    BYTE(p, 22) = 0xf0; BYTE(p, 23) = 0xff;
    CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK);
    n = fixture(p, 1);
    for (uint32_t length = 0; length < 34; ++length)
        CHECK(rejected(2, p, length, NF_ITS_TRUNCATED));
    CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK);
    CHECK(out.mac_header_bytes == 26 && out.network_offset == 34 && out.network_bytes == 6 && out.qos_tid == 5);
    for (uint32_t tid = 0; tid < 16; ++tid) {
        BYTE(p, 24) = (uint8_t)tid;
        CHECK(nf_its_g5_classify(2, p, n, &out) == NF_ITS_OK && out.qos_tid == tid);
    }
    BYTE(p, 24) = 0x80; CHECK(rejected(2, p, n, NF_ITS_UNSUPPORTED));
    BYTE(p, 24) = 0; BYTE(p, 25) = 1; CHECK(rejected(2, p, n, NF_ITS_UNSUPPORTED));
    n = fixture(p, 0);
    for (uint32_t at = 24; at < 30; ++at) {
        BYTE(p, at) ^= 1; CHECK(rejected(2, p, n, NF_ITS_LLC)); BYTE(p, at) ^= 1;
    }
    BYTE(p, 30) = 0x47; BYTE(p, 31) = 0x89;
    CHECK(rejected(2, p, n, NF_ITS_ETHERTYPE));
    BYTE(p, 30) = 0x08; BYTE(p, 31) = 0;
    CHECK(rejected(2, p, n, NF_ITS_ETHERTYPE));
    n = fixture(p, 0);
    /* Unabhaengiger fester CRC32-Wert: Node zlib.crc32 fuer diese 38 Bytes.
     * FCS auf dem Draht LE32; kein FCS aus einem gekuerzten Praefix. */
    le32(p+n, 0x1081f531u);
    CHECK(nf_its_g5_classify(1, p, n+4, &out) == NF_ITS_OK);
    CHECK(out.fcs_verified == 1 && out.network_bytes == 6 && out.input_format == 1);
    for (uint32_t length = 0; length < 36; ++length)
        CHECK(rejected(1, p, length, NF_ITS_TRUNCATED));
    CHECK(rejected(1, p, n, NF_ITS_FCS));
    for (uint32_t bit = 0; bit < (n+4)*8; ++bit) {
        BYTE(p, bit/8) ^= (uint8_t)(1u << (bit%8));
        CHECK(rejected(1, p, n+4, bit >= n*8 ? NF_ITS_FCS : 0));
        BYTE(p, bit/8) ^= (uint8_t)(1u << (bit%8));
    }
    BYTE(p, n) = 0x10; BYTE(p, n+1) = 0x81; BYTE(p, n+2) = 0xf5; BYTE(p, n+3) = 0x31;
    CHECK(rejected(1, p, n+4, NF_ITS_FCS));
    n = fixture(p, 0); input = hash(storage, sizeof(storage));
    CHECK(nf_its_g5_classify(2, p, n, (struct nf_its_g5_view *)(storage+64)) == NF_ITS_ALIAS);
    CHECK(nf_its_g5_classify(2, p, n, (struct nf_its_g5_view *)(storage+100)) == NF_ITS_ALIAS);
    CHECK(hash(storage, sizeof(storage)) == input);

    /* Ausschliesslich konstruierte Cisco-8006-Huelle mit deklarierter MPDU.
     * Dieser Test beweist keine Identitaet eines echten Cisco-Payloads. */
    fill(snapshot, sizeof(snapshot), 0); n = fixture(p, 0);
    le32(p+n, 0x1081f531u); n += 4;
    snapshot[0x60] = (uint8_t)(128+n); snapshot[0x61] = 0;
    for (uint32_t i = 0; i < n; ++i) snapshot[128+i] = p[i];
    le32(slots, 0x22010000u);
    struct nf_rx_snapshot s = {snapshot, sizeof(snapshot), 0x02010000u};
    struct nf_rx_view view; uint32_t count = 0;
    CHECK(nf_rx_snapshot_parse(0x8006, slots, slots, &s, &view) == NF_RX_OK);
    CHECK(nf_rx_snapshot_copy_prefix(&view, &s, copied, n-1, &count) == NF_RX_OK);
    CHECK(count != view.payload_length); /* Vor Paketklassifikation abbrechen. */
    CHECK(nf_rx_snapshot_copy_prefix(&view, &s, copied, n, &count) == NF_RX_OK);
    CHECK(count == view.payload_length && count == n);
    CHECK(nf_its_g5_classify(NF_ITS_MPDU_WITH_FCS, copied, count, &out) == NF_ITS_OK);
    CHECK(out.fcs_verified == 1 && out.network_bytes == 6);
    return 0;
}
