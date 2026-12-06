#include "notfunk_snapshot_shb.h"
#include <stddef.h>

static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x = (uintptr_t)a, y = (uintptr_t)b;
    return n && m && (x <= y ? y - x < n : x - y < m);
}
static int touches_input(const void *p, uint32_t n,
                         const struct nf_snapshot_shb_input *in) {
    return overlap(p,n,in,sizeof(*in)) ||
        overlap(p,n,in->before,4) || overlap(p,n,in->after,4) ||
        overlap(p,n,in->snapshot,sizeof(*in->snapshot)) ||
        overlap(p,n,in->snapshot->bytes,in->snapshot->size);
}
int nf_snapshot_shb_decode(const struct nf_snapshot_shb_input *in,
                           struct nf_snapshot_shb_output *out) {
    if (!in || !out) return NF_SNAPSHOT_SHB_ARGUMENT;
    if (overlap(out,sizeof(*out),in,sizeof(*in))) return NF_SNAPSHOT_SHB_ALIAS;
    if (!in->before || !in->after || !in->snapshot ||
        !in->snapshot->bytes || !in->scratch) return NF_SNAPSHOT_SHB_ARGUMENT;
    if (in->payload_kind != NF_SNAPSHOT_PAYLOAD_IEEE80211_MPDU)
        return NF_SNAPSHOT_SHB_PAYLOAD_KIND;
    if (in->input_format != NF_ITS_MPDU_WITH_FCS &&
        in->input_format != NF_ITS_MPDU_WITHOUT_FCS) return NF_ITS_INPUT_FORMAT;
    if (touches_input(out,sizeof(*out),in) ||
        touches_input(in->scratch,in->scratch_capacity,in) ||
        overlap(out,sizeof(*out),in->scratch,in->scratch_capacity))
        return NF_SNAPSHOT_SHB_ALIAS;

    struct nf_rx_view rx;
    int result = nf_rx_snapshot_parse(in->profile,in->before,in->after,in->snapshot,&rx);
    if (result) return result;
    if (in->scratch_capacity < rx.payload_length) return NF_SNAPSHOT_SHB_CAPACITY;
    uint32_t copied = 0;
    result = nf_rx_snapshot_copy_prefix(&rx,in->snapshot,in->scratch,in->scratch_capacity,&copied);
    if (result) return result;
    if (copied != rx.payload_length) return NF_SNAPSHOT_SHB_COPY;
    struct nf_its_g5_shb_view packet;
    result = nf_its_g5_shb_decode(in->input_format,in->scratch,copied,&packet);
    if (result) return result;
    if (packet.link.network_offset > copied ||
        packet.gn.application_offset > copied - packet.link.network_offset)
        return NF_SNAPSHOT_SHB_RANGE;
    uint32_t app = packet.link.network_offset + packet.gn.application_offset;
    if (packet.gn.application_bytes > copied - app ||
        rx.payload_offset > in->snapshot->size ||
        copied > in->snapshot->size - rx.payload_offset) return NF_SNAPSHOT_SHB_RANGE;

    /* Feste Memberstores: keine implizite memcpy-Abhaengigkeit im PPC-Build. */
    volatile struct nf_snapshot_shb_output *d = out;
#define RX(field) d->rx.field = rx.field
    RX(profile); RX(cpu_address); RX(buffer_offset); RX(wire_length);
    RX(payload_offset); RX(payload_length); RX(marker_be);
#undef RX
#define LINK(field) d->packet.link.field = packet.link.field
    LINK(input_format); LINK(frame_control); LINK(mac_header_bytes);
    LINK(network_offset); LINK(network_bytes); LINK(ether_type); LINK(qos_tid); LINK(fcs_verified);
#undef LINK
#define GN(field) d->packet.gn.field = packet.gn.field
    GN(version); GN(lifetime_ms); GN(remaining_hops); GN(maximum_hops);
    GN(traffic_class); GN(mobile); GN(transport); GN(source_position_offset);
    GN(media_dependent_be); GN(btp_offset); GN(btp_bytes); GN(destination_port);
    GN(source_port); GN(destination_port_info); GN(application_offset); GN(application_bytes);
#undef GN
    d->application_offset_mpdu = app;
    return 0;
}
