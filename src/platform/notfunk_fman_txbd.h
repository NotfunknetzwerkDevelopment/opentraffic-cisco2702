#ifndef NOTFUNK_FMAN_TXBD_H
#define NOTFUNK_FMAN_TXBD_H
#include <stdint.h>

enum {
    NF_FMAN_TXBD_BYTES = 16,
    NF_FMAN_TXBD_LAST = 0x0800,
    NF_FMAN_TXBD_MAX_BYTES = 65535
};
enum nf_fman_txbd_error {
    NF_FMAN_TXBD_ARGUMENT = -900, NF_FMAN_TXBD_RANGE = -901,
    NF_FMAN_TXBD_ALIGNMENT = -902, NF_FMAN_TXBD_ALIAS = -903,
    NF_FMAN_TXBD_BUDGET = -904, NF_FMAN_TXBD_LENGTH = -905,
    NF_FMAN_TXBD_DMA_ADDRESS = -906, NF_FMAN_TXBD_CAPACITY = -907
};
struct nf_fman_txbd_input {
    const uint8_t *frame;
    uint32_t frame_capacity, frame_bytes, dma_hi, dma_lo;
};

/* Eigener Byteformatter fuer das enge 32Bit-Offlineprofil des gepinnten
 * FMan-Independent-Mode-TX-BD. Ein gueltiger Aufrufer hat den Senderpuffer
 * bereits fachlich validiert. Diese Funktion liest/kopiert KEIN Framebyte
 * und bestaetigt weder Ethernetformat, FCS, Paketinhalt noch DMA-Mapping.
 * frame ist eine gueltige unveraenderliche CPU-Byteobjektspanne; dma_hi/lo
 * sind getrennte explizite Metadaten, nie aus dem CPU-Zeiger abgeleitet und
 * nie dereferenziert. Es gilt dma_hi=0; der gesamte adressierte Framebereich
 * muss ohne 32Bit-Wrap passen (letztes Byte FFFFFFFF ist zulaessig).
 *
 * frame_capacity und bd_capacity sind jeweils <=65535; frame_capacity ist
 * nichtnull, frame_bytes liegt in 1..65535 und <=frame_capacity. bd_capacity
 * ist mindestens16. Request, ganze Framekapazitaet und ganze BDkapazitaet
 * muessen paarweise disjunkt sein, auch alle unbenutzten Tails. Request ist
 * ein korrekt ausgerichtetes gueltiges Objekt; frame/bd duerfen ungerade
 * beginnen. Pointerwrap/Ausrichtung/saemtliche Aliase werden vor Stores
 * geprueft. Spannenpruefung ersetzt keine Objektgueltigkeit. Alle Eingaben
 * bleiben waehrend des Aufrufs gueltig und exklusiv gegen fremde Schreiber.
 *
 * Fehler erhalten ALLE bd_capacity Bytes. Erfolg schreibt genau16Bytes:
 * BE16 status0800(LAST,READY0), BE16 Laenge, Nullbytes4..9, BE16 high0@10,
 * BE32 dma_lo@12. Der unbenutzte Ausgabetail bleibt erhalten. bd ist nur
 * exklusiver Offline-RAM, KEIN Live-/DMA-/MMIO-Descriptor. Kein Statusread,
 * READY-Publish, QD-/Queuezugriff, Barrier-/Cache-/DMA-/Sink-/Hardwarecode.
 * Kein atomarer Publish und keine Pufferbesitz-/Lease-/Koharenzgarantie.
 * Adressfeldformat und 32Bit-Profil beweisen keine realen Hardwareadressbits.
 */
int nf_fman_txbd_prepare(const struct nf_fman_txbd_input *in,
                        uint8_t *bd, uint32_t bd_capacity);
#endif
