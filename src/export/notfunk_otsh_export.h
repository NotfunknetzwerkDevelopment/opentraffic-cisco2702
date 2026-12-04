#ifndef NOTFUNK_OTSH_EXPORT_H
#define NOTFUNK_OTSH_EXPORT_H
#include <stdint.h>

enum { NF_OTSH_HEADER_BYTES=48, NF_OTSH_MAX_SNAPSHOT_BYTES=65536 };
enum nf_otsh_export_error {
    NF_OTSH_EXPORT_ARGUMENT=-500, NF_OTSH_EXPORT_PROFILE=-501,
    NF_OTSH_EXPORT_PAYLOAD_KIND=-502, NF_OTSH_EXPORT_FORMAT=-503,
    NF_OTSH_EXPORT_SOURCE=-504, NF_OTSH_EXPORT_LENGTH=-505,
    NF_OTSH_EXPORT_CAPACITY=-506, NF_OTSH_EXPORT_ALIAS=-507,
    NF_OTSH_EXPORT_RANGE=-508
};
struct nf_otsh_export_input {
    uint32_t profile, payload_kind, input_format, cpu_base;
    uint32_t snapshot_bytes, source_kind;
    uint8_t before[4], after[4];
    const uint8_t *snapshot;
};

/* Kodiert ausschliesslich das bestehende OTSH-v1-Dateiformat.
 * Request und Snapshot muessen waehrend des Aufrufs gueltig, exklusiv gegen
 * Schreiber und unveraenderlich bleiben. Numerische cpu_base/Token sind nur
 * Metadaten; keine Adresse wird daraus dereferenziert. source_kind=1/2 ist
 * die unbestaetigte Deklaration synthetic/unverified, kein Herkunftsbeweis.
 * Die MPDU-/FCS-Deklaration wird nicht durch Payloadpruefung bestaetigt.
 * destination besitzt capacity gueltige exklusive Bytes. Die gesamte Spanne
 * muss von Request, Snapshot und written getrennt sein, auch ungenutzter Tail.
 * written ist ein korrekt ausgerichtetes gueltiges uint32_t-Objekt und muss
 * ebenso von allen Eingaben getrennt sein. Lesende Eingaben duerfen sich
 * ueberlappen. destination und Snapshotbytes duerfen ungerade beginnen.
 * Fehler erhalten ALLE destination- und written-Bytes. Erfolg schreibt genau
 * 48+snapshot_bytes Bytes und setzt written erst danach; der Tail bleibt
 * erhalten. Kein atomarer Publish, keine Allokation, kein Rollback bei fremder
 * Mutation, keine Live-Lease, DMA, Hardware, RF-Steuerung oder Ausgabesink.
 * Pointerspannenpruefung ersetzt keine Gueltigkeitspruefung realer C-Objekte.
 */
int nf_otsh_export_encode(const struct nf_otsh_export_input *in,
                         uint8_t *destination, uint32_t capacity,
                         uint32_t *written);
#endif
