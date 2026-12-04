#ifndef NOTFUNK_ITS_G5_H
#define NOTFUNK_ITS_G5_H
#include <stdint.h>

enum nf_its_input_format {
    NF_ITS_MPDU_WITH_FCS = 1,
    NF_ITS_MPDU_WITHOUT_FCS = 2
};
enum nf_its_result {
    NF_ITS_OK = 0, NF_ITS_ARGUMENT = -200, NF_ITS_INPUT_FORMAT = -201,
    NF_ITS_TRUNCATED = -202, NF_ITS_UNSUPPORTED = -203,
    NF_ITS_LLC = -204, NF_ITS_ETHERTYPE = -205,
    NF_ITS_FCS = -206, NF_ITS_ALIAS = -207
};
struct nf_its_g5_view {
    uint32_t input_format, frame_control, mac_header_bytes;
    uint32_t network_offset, network_bytes, ether_type, qos_tid, fcs_verified;
};

/* Nur vollstaendige, exklusive, unveraenderliche MPDU-Kopien mit explizitem
 * FCS-Vertrag. Enges Profil: Data/QoS-Data, drei Adressen, kein DS, Fragment,
 * Protected, Order/HT-Control, A-MSDU oder Mesh-Control. qos_tid=16 bei Data.
 * OK bedeutet nur LLC/SNAP EtherType 8947; GN/BTP/CAM/DENM bleiben ungeprueft.
 * Ohne FCS bleibt fcs_verified=0. Kein RF-/Besitz-/Authentizitaetsnachweis.
 * Keine automatische Cisco-Payloadbindung. Fehler lassen out unveraendert.
 * out muss ein ausgerichtetes, vom gesamten Eingang getrenntes Objekt sein. */
int nf_its_g5_classify(uint32_t input_format, const uint8_t *mpdu,
                     uint32_t bytes, struct nf_its_g5_view *out);
#endif
