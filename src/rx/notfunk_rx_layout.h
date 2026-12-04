#ifndef NOTFUNK_RX_LAYOUT_H
#define NOTFUNK_RX_LAYOUT_H
#include <stdint.h>

enum { NF_RX_INIT_BYTES=44, NF_RX_LAYOUT_SLOTS=256 };
enum nf_rx_layout_result {
 NF_RX_LAYOUT_OK=0,NF_RX_LAYOUT_ARGUMENT=-100,NF_RX_LAYOUT_PROFILE=-101,
 NF_RX_LAYOUT_HEADER=-102,NF_RX_LAYOUT_COUNT=-103,NF_RX_LAYOUT_ADDRESS=-104,
 NF_RX_LAYOUT_RELATION=-105,NF_RX_LAYOUT_ALIAS=-106
};
struct nf_rx_layout {
 uint32_t profile,wire_status,slots,ring_bytes,shared_cpu_base;
 uint32_t free_bus_begin,free_bus_end_exclusive;
 uint32_t done_bus_begin,done_bus_end_exclusive,arm_done_last_inclusive;
 uint32_t free_cpu_begin,done_cpu_begin;
};
/* Ausschliesslich exklusive unveraenderliche 44-Byte-Kopien der normalen
 * Cisco-8006-Anfrage3. Status0/1 ist nur ein dekodiertes Byte,kein Laufbeweis.
 * Keine Anfragen erzeugen/senden,keine numerischen Adressen dereferenzieren,
 * keine Ring-/DMA-/RF-Konfiguration. Fehler lassen out unveraendert.
 * Andere Anfragefelder,besonders TX-Konfiguration,werden nicht validiert. */
int nf_rx_layout_decode(uint32_t profile,const uint8_t *request,
 uint32_t request_bytes,struct nf_rx_layout *out);
#endif
