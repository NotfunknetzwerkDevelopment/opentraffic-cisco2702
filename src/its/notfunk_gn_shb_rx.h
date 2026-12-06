#ifndef NOTFUNK_GN_SHB_RX_H
#define NOTFUNK_GN_SHB_RX_H
#include "notfunk_gn_shb.h"

enum {
    NF_GN_RX_FIELDS_PARSED = 0,
    NF_GN_RX_MAX_BYTES = 65535,
    NF_GN_RX_NONDEFAULT_SHB_HOPS = 1,
    NF_GN_RX_BASIC_NEXT_ANY = 2
};
enum nf_gn_rx_error {
    NF_GN_RX_RANGE = -1200,
    NF_GN_RX_ALIGNMENT = -1201,
    NF_GN_RX_CAPACITY = -1202,
    NF_GN_RX_BUDGET = -1203
};
struct nf_gn_shb_rx_view {
    struct nf_gn_shb_view gn;
    uint32_t observations;
};

/* Passiver Beobachtungsdecoder fuer exklusive unveraenderliche GN-Bytekopien.
 * Eigenes enges Profil: Version1, ungesichert, SHB, BTP-A/B; BasicNH0 oder1.
 * Grundstruktur EN302636-4-1 V1.4.1,9.6/9.7/9.8.4/10.3.3/10.3.5.
 * Wie bei der Common-Header-Empfangspruefung muss RHL<=MHL sein. Die rohen
 * Hopfelder werden erhalten. Ist eines ungleich1, wird NONDEFAULT_SHB_HOPS
 * gesetzt; die fuer Sender vorgegebenen1/1 werden NICHT vorgetaeuscht.
 * BASIC_NEXT_ANY kennzeichnet NH0. Kein Header wird normalisiert oder ersetzt.
 * Der bisherige nf_gn_shb_decode mit seinem Senderprofil bleibt unveraendert.
 *
 * Reservierte Felder muessen in diesem eigenen Profil0 sein. Andere Typen,
 * Transporte, Versionen und gesicherte Inhalte bleiben ununterstuetzt. Ganze
 * GN-Laenge ist exakt40+PL, PL>=4, BTP-Anwendung beginnt bei44; LPV bleibt
 * opaque24Bytes, Mediendaten sind roher BE32-Wert. Leere Anwendung ist erlaubt.
 * NF_GN_RX_FIELDS_PARSED bestaetigt nur diese Struktur-/Spannenpruefungen,
 * keine vollstaendige Protokollkonformitaet oder Router-Receiveroperationen,
 * gueltige Sender-/Positions-/Identitaetsdaten, Frische, CAM/DENM, Signatur,
 * Schemaherkunft oder RF-Herkunft. Kein Sendebefehl oder Weiterleitungsfilter.
 * Syntaxfehler verwenden die vorhandenen NF_GN_* Fehlercodes.
 *
 * gn/out sind gueltige C-Objekte, out korrekt ausgerichtet. Die volle
 * out_capacity einschliesslich Tail muss vom ganzen gn-Eingang getrennt sein.
 * bytes und out_capacity<=65535; out_capacity>=sizeof(*out). Wrap, Alignment,
 * Aliase, Budget und Kapazitaet werden vor Stores geprueft. Diese Guards
 * beweisen keinen Speicherbesitz; die Eingabe bleibt waehrend des Aufrufs
 * exklusiv/unveraenderlich, out exklusiv. Fehler erhalten alle Ausgabebytes;
 * Erfolg schreibt nur die17Worte und erhaelt den Tail. Keine atomare Publish-
 * oder Live-DMA-/Cache-/IRQ-/Lease-Zusage, keine Allokation oder Peripherie.
 */
int nf_gn_shb_rx_decode(const uint8_t *gn, uint32_t bytes,
                        struct nf_gn_shb_rx_view *out,
                        uint32_t out_capacity);
#endif
