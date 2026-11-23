#ifndef NOTFUNK_RX_SNAPSHOT_H
#define NOTFUNK_RX_SNAPSHOT_H
#include <stdint.h>

/* Nur exklusive/unveraenderliche Kopien. Kein Zugriff auf Live-DMA/MMIO,
 * keine Cache-Synchronisation,keine Slotfreigabe,kein Framegueltigkeitsbeweis.
 * Zeigerausgaben muessen von allen Eingaben getrennte Objekte sein. */
enum { NF_RX_PROFILE_8006=0x8006, NF_RX_PREFIX=0x80, NF_RX_RING_BYTES=0x400 };
enum nf_rx_result { NF_RX_OK=0,NF_RX_EMPTY=1,NF_RX_ARGUMENT=-1,NF_RX_PROFILE=-2,
 NF_RX_UNSTABLE=-3,NF_RX_POINTER=-4,NF_RX_TRUNCATED=-5,NF_RX_LENGTH=-6,
 NF_RX_FORMAT=-7,NF_RX_ALIAS=-8,NF_RX_VIEW=-9,NF_RX_RING=-10 };
struct nf_rx_snapshot { const uint8_t *bytes; uint32_t size,cpu_base; };
struct nf_rx_view { uint32_t profile,cpu_address,buffer_offset,wire_length,
 payload_offset,payload_length,marker_be; };

/* Vorher/Nachher-Slotwerte sind aufgezeichnete LE32-Werte. Gleichheit allein
 * schliesst ABA/Wiederverwendung nicht aus; Eigentum muss der Aufrufer sichern.
 * Fehler und EMPTY lassen die Ausgabe unveraendert. Normales Image8006-Format
 * allein; ECECECEC/0000ECEC (BE32 bei+40) werden bewusst abgewiesen. */
int nf_rx_snapshot_parse(uint32_t profile,const uint8_t before[4],
 const uint8_t after[4],const struct nf_rx_snapshot *,struct nf_rx_view *);
/* Kopiert maximal capacity Bytes; Ansicht wird gegen Snapshot erneut geprueft.
 * Keine direkten Dereferenzen der numerischen CPU-/Busadresse. */
int nf_rx_snapshot_copy_prefix(const struct nf_rx_view *,const struct nf_rx_snapshot *,
 uint8_t *destination,uint32_t capacity,uint32_t *copied);
/* Berechnet nur den naechsten Cursor im belegten 256-Slot-Ring. */
int nf_rx_ring_next(uint32_t current,uint32_t begin,uint32_t end,uint32_t *next);
#endif
