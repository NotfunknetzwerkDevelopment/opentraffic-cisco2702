#ifndef NOTFUNK_ITS_PDU_HEADER_H
#define NOTFUNK_ITS_PDU_HEADER_H
#include <stdint.h>
enum nf_its_pdu_profile { NF_ITS_PDU_UPER_CDD_1_3_1 = 1 };
enum nf_its_pdu_result {
    NF_ITS_PDU_OK = 0, NF_ITS_PDU_ARGUMENT = -500,
    NF_ITS_PDU_INPUT_PROFILE = -501, NF_ITS_PDU_TRUNCATED = -502,
    NF_ITS_PDU_ALIAS = -503
};
struct nf_its_pdu_header_view {
    uint32_t input_profile, protocol_version, message_id;
    uint32_t station_id, body_offset, body_bytes;
};
/* Nur ausdruecklich deklariertes UPER-Profil des ItsPduHeader aus
 * TS102894-2 V1.3.1, ohne OPTIONAL/Erweiterungsmarker: 8+8+32 Bits.
 * Der Header beginnt am ersten Bit von app[0]; kein APER/Bitoffsetparser.
 * Vollstaendige gueltige, nicht ueberlaufende eigene Appspanne, exklusiv und unveraenderlich bis
 * zur Rueckkehr; out ist ein ausgerichtetes gueltiges C-Objekt und von der
 * GESAMTEN deklarierten Appspanne getrennt. Fehler erhalten alle out-Bytes.
 * NULL -> Profil -> Alias -> Laenge; bytes=0 mit app!=NULL ist TRUNCATED.
 * Version/ID/StationID bleiben rohe Zahlen, unbekannte Werte und leerer
 * Body sind zulaessig. body_offset=6, body_bytes=bytes-6, relativ zu app.
 * Erfolg ist KEINE ITS-Erkennung oder CAM/DENM-/Body-/Signatur-/Frische- oder
 * Identitaetspruefung. Keine BTP-Portheuristik oder automatische GN-Anbindung.
 * Eingabeprofil ist keine Nachrichten-protocolVersion oder CDD-Modul-OID.
 * Ausgabe bindet keine Generation; Stores sind nicht atomar. Kein Hardware-,
 * Allokations-, Lease-, Cache-/DMA- oder RF-Vertrag. */
int nf_its_pdu_header_decode(uint32_t profile, const uint8_t *app, uint32_t bytes,
                             struct nf_its_pdu_header_view *out);
#endif
