#ifndef NOTFUNK_GN_RX_PDU_H
#define NOTFUNK_GN_RX_PDU_H
#include "notfunk_gn_shb_rx.h"
#include "notfunk_its_pdu_header.h"

enum { NF_GN_RX_PDU_FIELDS_PARSED=0, NF_GN_RX_PDU_MAX_BYTES=65535 };
enum nf_gn_rx_pdu_error {
    NF_GN_RX_PDU_RANGE=-1300,
    NF_GN_RX_PDU_ALIGNMENT=-1301,
    NF_GN_RX_PDU_CAPACITY=-1302,
    NF_GN_RX_PDU_BUDGET=-1303,
    NF_GN_RX_PDU_APP_SPAN=-1304
};
struct nf_gn_rx_pdu_view {
    struct nf_gn_shb_rx_view rx;
    struct nf_its_pdu_header_view pdu;
};

/* Native Komposition zweier unveraenderter vorhandener Decoder. Exklusive
 * unveraenderliche vollstaendige GN-Kopie; kein Ether-/MAC-/Tokenadapter.
 * header_profile ist ausdruecklich vom Aufrufer vorgegeben. Nur
 * NF_ITS_PDU_UPER_CDD_1_3_1 wird unterstuetzt, keine Profil-/Portheuristik.
 * GN-RX-Profil und rohe Hops/Observations siehe notfunk_gn_shb_rx.h.
 * Der daraus gelesene Appbereich wird nochmals gegen gn_bytes begrenzt,
 * dann wird sein erster ItsPduHeader unter dem Aufruferprofil gelesen.
 * GN-Offsets bleiben relativ zu gn; pdu.body_offset bleibt relativ zur App.
 * Erfolg bedeutet nur diese beiden Feld-/Spannenpruefungen: keine CAM-/DENM-
 * oder Bodyvalidierung, Schemaerkennung, Security-/Frische-/Identitaets-/RF-
 * oder vollstaendige GN-Receiverkonformitaet. Rohe PDUzahlen werden erhalten.
 *
 * gn und die ganze out_capacity sind gueltige C-Objekte, gn bis Rueckkehr
 * exklusiv/unveraenderlich und out exklusiv. Ganze Spannen inklusive Tail
 * muessen disjunkt sein. NULL -> Range -> Alignment -> Alias -> Budget ->
 * Capacity -> Profil vor Eingabereads. bytes/out_capacity<=65535, Out>=92.
 * GN-/PDU-Fehler werden unveraendert durchgereicht; eigene Fehler oben.
 * GN- und PDU-Ergebnisse bleiben lokal, bis beide Aufrufe erfolgreich sind.
 * Jeder Fehler erhaelt alle Ausgabebytes. Erfolg schreibt23 uint32-Felder
 * (92Bytes) und erhaelt den Tail; keine atomare Publikations-/Storereihenfolge.
 * Keine Allokation, Peripherie, numerische Dereferenz, Live-Lease, Cache-/DMA-
 * oder IRQsteuerung. Diese Preflightguards beweisen keinen Speicherbesitz.
 */
int nf_gn_rx_pdu_decode(uint32_t header_profile,const uint8_t *gn,
                        uint32_t gn_bytes,struct nf_gn_rx_pdu_view *out,
                        uint32_t out_capacity);
#endif
