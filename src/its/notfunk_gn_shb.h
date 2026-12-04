#ifndef NOTFUNK_GN_SHB_H
#define NOTFUNK_GN_SHB_H
#include "notfunk_its_g5.h"

enum nf_gn_result {
    NF_GN_OK = 0, NF_GN_ARGUMENT = -300, NF_GN_TRUNCATED = -301,
    NF_GN_VERSION = -302, NF_GN_SECURED = -303, NF_GN_UNSUPPORTED = -304,
    NF_GN_RESERVED = -305, NF_GN_HOPS = -306, NF_GN_LENGTH = -307,
    NF_GN_ALIAS = -308
};
struct nf_gn_shb_view {
    uint32_t version, lifetime_ms, remaining_hops, maximum_hops;
    uint32_t traffic_class, mobile, transport;
    uint32_t source_position_offset, media_dependent_be;
    uint32_t btp_offset, btp_bytes, destination_port, source_port, destination_port_info;
    uint32_t application_offset, application_bytes;
};
struct nf_its_g5_shb_view {
    struct nf_its_g5_view link;
    struct nf_gn_shb_view gn;
};
/* Vollstaendige exklusive unveraenderliche GN-Kopie. Enges Profil nach
 * EN302636-4-1 V1.3.1: Version1, ungesichert, SHB, RHL=MHL=1, BTP-A/B.
 * Basic4/Common8/SHB28; Payloadlaenge exakt, mindestens4BTP-Bytes.
 * GN-Offsets relativ zum GN-Eingang; LPV bleibt opaque24Bytes, Mediendaten
 * bleiben roher BE32-Wert. Lifetime ist nur dekodiert, keine Frischepruefung.
 * Ports/Anwendungsbytes unvalidiert, auch leere Anwendung zulaessig.
 * Keine Signatur-, Identitaets-, Positions-, CAM-/DENM- oder RF-Pruefung.
 * out ausgerichtet und vom gesamten Eingang getrennt; Fehler erhalten out. */
int nf_gn_shb_decode(const uint8_t *gn, uint32_t bytes, struct nf_gn_shb_view *out);
/* Klassifiziert jedes Mal frisch, akzeptiert keine gespeicherte Link-View.
 * link-Offsets relativ zur MPDU, gn-Offsets relativ zu deren GN-Bereich.
 * Exklusivitaet/Unveraenderlichkeit gelten fuer den gesamten Aufruf.
 * Linkfehler unveraendert als NF_ITS_*; GN-Fehler als NF_GN_*. */
int nf_its_g5_shb_decode(uint32_t format, const uint8_t *mpdu, uint32_t bytes,
                        struct nf_its_g5_shb_view *out);
#endif
