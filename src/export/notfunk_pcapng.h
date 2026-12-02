#ifndef NOTFUNK_PCAPNG_H
#define NOTFUNK_PCAPNG_H
#include <stdint.h>

enum nf_pcapng_payload { NF_PCAPNG_IEEE80211_MPDU = 1 };
enum nf_pcapng_fcs { NF_PCAPNG_FCS_ABSENT = 1, NF_PCAPNG_FCS_PRESENT = 2 };
enum nf_pcapng_result {
    NF_PCAPNG_OK = 0, NF_PCAPNG_ARGUMENT = -600,
    NF_PCAPNG_PROFILE = -601, NF_PCAPNG_RANGE = -602,
    NF_PCAPNG_ALIAS = -603, NF_PCAPNG_CAPACITY = -604,
    NF_PCAPNG_LENGTH = -605
};
struct nf_pcapng_config { uint32_t payload_kind, fcs, snaplen; };

/* Reine Serializer fuer bereits vollstaendige, exklusive, unveraenderliche
 * eigene IEEE802.11-MPDU-Kopien. Deklarationen sind kein Format-/RF-Nachweis.
 * begin: 60 Byte LE-PCAPNG (SHB 1.0, IDB LinkType105, if_fcslen=0/32 BIT).
 * packet: SPB ohne Timestamp, 16+auf4gerundete MPDU-Bytes. Kein Abschneiden,
 * kein GN-/CAM-/FCS-Filter; vorhandene FCS-Bytes werden unveraendert kopiert.
 * Der Aufrufer verkettet begin und packets mit derselben Konfiguration auf
 * genau Interface0. Aenderungen von FCS/SnapLen brauchen einen neuen Stream.
 * Nullargumente, nicht darstellbare exclusive Endadressen, Ganzspannenaliase,
 * ungueltige Profile/Laengen und Kapazitaet werden vor allen Stores geprueft.
 * Gesamte out_capacity (auch unbenutztes Tail) muss von config, mpdu und
 * written getrennt sein; written muss auch von beiden Eingaben getrennt sein.
 * Nur Eingaben duerfen einander ueberlappen. Fehler erhalten out und *written;
 * Erfolg schreibt genau den Prefix und *written, laesst alle Tailbytes stehen.
 * Gueltige C-Objekte, korrekte struct/uint32-Ausrichtung und Exklusivitaet
 * bleiben Aufruferpflicht; Zahlenpruefungen beweisen keinen Speicherbesitz.
 * Keine Allokation, Hardware, Live-DMA, Uhr, Dateisystem oder Netzverbindung.
 */
int nf_pcapng_begin(const struct nf_pcapng_config *config,
                    uint8_t *out, uint32_t out_capacity, uint32_t *written);
int nf_pcapng_packet(const struct nf_pcapng_config *config,
                     const uint8_t *mpdu, uint32_t mpdu_bytes,
                     uint8_t *out, uint32_t out_capacity, uint32_t *written);
#endif
