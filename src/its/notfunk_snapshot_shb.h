#ifndef NOTFUNK_SNAPSHOT_SHB_H
#define NOTFUNK_SNAPSHOT_SHB_H
#include "notfunk_gn_shb.h"
#include "notfunk_rx_snapshot.h"

enum nf_snapshot_payload_kind { NF_SNAPSHOT_PAYLOAD_IEEE80211_MPDU = 1 };
enum nf_snapshot_shb_error {
    NF_SNAPSHOT_SHB_ARGUMENT = -400, NF_SNAPSHOT_SHB_PAYLOAD_KIND = -401,
    NF_SNAPSHOT_SHB_CAPACITY = -402, NF_SNAPSHOT_SHB_ALIAS = -403,
    NF_SNAPSHOT_SHB_COPY = -404, NF_SNAPSHOT_SHB_RANGE = -405
};
struct nf_snapshot_shb_input {
    uint32_t profile, payload_kind, input_format;
    const uint8_t *before, *after;
    const struct nf_rx_snapshot *snapshot;
    uint8_t *scratch;
    uint32_t scratch_capacity;
};
struct nf_snapshot_shb_output {
    struct nf_rx_view rx;
    struct nf_its_g5_shb_view packet;
    uint32_t application_offset_mpdu;
};

/* Ausschliesslich bereits exklusive, unveraenderliche eigene Kopien.
 * Request, Token, Snapshotstruktur und -bytes bleiben bis zur Rueckkehr gueltig
 * und unveraendert. payload_kind und FCS-Format sind Aufruferdeklarationen,
 * kein Nachweis einer Cisco-MPDU-, Status- oder RF-Herkunft.
 * Scratch ist nichtnullig, besitzt scratch_capacity gueltige eigene Bytes und
 * gehoert waehrend des Aufrufs exklusiv dieser Funktion. Gesamte deklarierte
 * Scratchspanne und out muessen von allen Eingaben und voneinander getrennt
 * sein. Nur lesende Eingaben duerfen sich untereinander ueberlappen.
 * Frischer Parse -> volle Kapazitaet -> Copy OK UND volle Laenge -> frischer
 * ITS/GN-Decode. Bestehende NF_RX/NF_ITS/NF_GN-Codes werden weitergereicht;
 * EMPTY=1 ist kein Erfolg. NULL-Scratch ist ARGUMENT, auch bei Kapazitaet 0.
 * Leere Snapshotpayload mit nichtnulligem Scratch erreicht den bestehenden
 * Decoder und ergibt NF_ITS_TRUNCATED.
 * Jedes Nichtnullresultat erhaelt alle out-Bytes. Scratch kann nach einem
 * spaeteren Decodefehler bereits die vollstaendige neue MPDU enthalten.
 * Ergebnisstores bei Erfolg sind keine atomare Veroeffentlichung.
 * rx-Offsets: Snapshot; packet.link: Scratch-MPDU; packet.gn: GN-Anfang;
 * application_offset_mpdu: Scratch. App im Snapshot: rx.payload_offset plus
 * application_offset_mpdu. Resultat bindet keine Scratchgeneration; nach
 * Wiederverwendung ist es keine gueltige Beschreibung der neuen Bytes.
 * Keine Allokation, Lease, Cache-/DMA-Synchronisation, Live-Dereferenz,
 * Hardware-/Sendersteuerung, Signatur-, CAM-/DENM- oder RF-Pruefung.
 * out und Struktureingaben sind korrekt ausgerichtete gueltige C-Objekte. */
int nf_snapshot_shb_decode(const struct nf_snapshot_shb_input *in,
                           struct nf_snapshot_shb_output *out);
#endif
