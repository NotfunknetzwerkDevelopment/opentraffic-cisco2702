#ifndef NOTFUNK_ARM_RX_STATUS_H
#define NOTFUNK_ARM_RX_STATUS_H
#include <stdint.h>

enum {
    NF_ARM_RX_STATUS_FIELDS_MATCH = 0,
    NF_ARM_RX_STATUS_NOT_READY = 1,
    NF_ARM_RX_STATUS_READY_MASK = 0x00100000,
    NF_ARM_RX_STATUS_MAX_LENGTH = 0x2000,
    NF_ARM_RX_STATUS_MAX_CAPACITY = 65535
};
enum nf_arm_rx_status_error {
    NF_ARM_RX_STATUS_ARGUMENT = -1000,
    NF_ARM_RX_STATUS_RANGE = -1001,
    NF_ARM_RX_STATUS_ALIGNMENT = -1002,
    NF_ARM_RX_STATUS_ALIAS = -1003,
    NF_ARM_RX_STATUS_BUDGET = -1004,
    NF_ARM_RX_STATUS_SIZE = -1005,
    NF_ARM_RX_STATUS_CAPACITY = -1006,
    NF_ARM_RX_STATUS_FRAME_WINDOW = -1007,
    NF_ARM_RX_STATUS_GUARD_MISMATCH = -1008
};
struct nf_arm_rx_status_input {
    const uint8_t *slot;
    uint32_t slot_capacity, slot_bytes;
    const uint8_t *frame_copy;
    uint32_t frame_capacity, frame_bytes, arm_copy_base;
};
struct nf_arm_rx_status_view {
    uint32_t status_word, arm_frame, descriptor_length, frame_length;
    uint32_t length_copy_offset;
};

/* Eigener Decoder fuer eine exklusive unveraenderliche Kopie des internen
 * ARM-RX-Statusslots. Originalanker:1B15C..1B184, Record-SHA256
 * 961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89.
 * Kein4Byte-Hostringtoken, kein BUSbias und keine Host-Snapshot-View.
 *
 * in/out sind gueltige korrekt ausgerichtete C-Objekte; out_capacity
 * bezeichnet die gesamte gueltige CPU-Ausgabespanne, mindestens sizeof(*out).
 * Ganze Request-/Slotkapazitaets-/Ausgabekapazitaetsspannen muessen paarweise
 * disjunkt sein, bei Ready auch die gesamte Framekapazitaet, jeweils mit
 * unbenutzten Tails. Pointerendwrap,
 * Ausrichtung, Groessen, Budget und alle Aliase werden vor Stores geprueft.
 * Keine Spannenpruefung ersetzt die Objektgueltigkeit. Alle Spannen sind
 * waehrend des gesamten Aufrufs gueltig und exklusiv gegen fremde Schreiber.
 * Relevante Kapazitaeten sind <=65535, slot_capacity ist nichtnull; bytes<=capacity.
 * frame_copy darf bei frame_capacity=frame_bytes=0 NULL sein.
 *
 * Der Decoder liest zuerst nur LE32[slot]. Fuer NOT_READY genuegen4gueltige
 * Slotbytes; Slot+4 und Framebytes bleiben ungelesen. Alle Framefelder werden
 * bei NOT_READY ignoriert: keine Framekapazitaets-/Alias-/Numericpruefung.
 * Request-/Slot-/Outputmetadaten erfuellen weiterhin den obigen Vorvertrag.
 * Ready benoetigt8Slotbytes. LE32[slot+4] ist nur eine numerische ARMadresse.
 * LE16[arm_frame+0x60] wird ausschliesslich aus dem expliziten Kopiefenster
 * [arm_copy_base,arm_copy_base+frame_bytes) gelesen. Dieses darf nur genau
 * diese2Bytes enthalten; ein vollstaendiger Header/Frame ist nicht verlangt.
 * Numerische Fenster duerfen als letztes Byte FFFFFFFF enthalten, nie wrappen.
 * Null oder ungerade numerische Frameadressen sind kein eigener Originalguard;
 * CPU-Bytekopien duerfen unaligned sein. Daraus folgt keine Livezugriffsfreigabe.
 *
 * descriptor_length=(status>>4)&FFFF. Erst nach dem Frame-Laengenread prueft
 * der Decoder Gleichheit und <=2000h, auch Laenge0 kann FIELDS_MATCH sein.
 * Nur dieses Ergebnis schreibt die5Viewwoerter. NOT_READY und alle Fehler
 * erhalten saemtliche out_capacity Bytes. Erfolg erhaelt den unbenutzten Tail.
 * Einzelne Erfolgsstores sind keine atomare Veroeffentlichung.
 *
 * FIELDS_MATCH bestaetigt nur diese numerische Laengenpruefung: keine
 * zeitliche Koharenz der Kopien oder Verfuegbarkeit der angegebenen Framebytes,
 * Frame-/Body-/RawMAC-/FCS-/RF-/Lease-/DMA-/Koharenz-/Flag80-Gueltigkeit.
 * Keine MMIO-/numerischePointerdereferenz, Slotfreigabe, IRQ-/Cacheaktion,
 * Livekopie, Hardwareausfuehrung oder Weiterleitung.
 */
int nf_arm_rx_status_decode(const struct nf_arm_rx_status_input *in,
                           struct nf_arm_rx_status_view *out,
                           uint32_t out_capacity);
#endif
