#ifndef NOTFUNK_MPDU_INGRESS_H
#define NOTFUNK_MPDU_INGRESS_H
#include "notfunk_gn_shb.h"
#include "notfunk_stream_sink.h"

enum {
    NF_MPDU_INGRESS_NOT_RUN = 1,
    NF_MPDU_INGRESS_MAX_MPDU = 65535,
    NF_MPDU_INGRESS_MAX_RESULT_CAPACITY = 65535
};
enum nf_mpdu_ingress_error {
    NF_MPDU_INGRESS_ARGUMENT = -1100, NF_MPDU_INGRESS_RANGE = -1101,
    NF_MPDU_INGRESS_ALIGNMENT = -1102, NF_MPDU_INGRESS_ALIAS = -1103,
    NF_MPDU_INGRESS_BUDGET = -1104, NF_MPDU_INGRESS_LENGTH = -1105,
    NF_MPDU_INGRESS_CAPACITY = -1106, NF_MPDU_INGRESS_PROFILE = -1107,
    NF_MPDU_INGRESS_INTERNAL = -1108
};
struct nf_mpdu_ingress_input {
    const uint8_t *mpdu;
    uint32_t mpdu_capacity, mpdu_bytes, input_format, analysis_enabled;
    uint8_t *record;
    uint32_t record_capacity;
    const struct nf_stream_sink *sink;
    uint32_t byte_budget;
};
struct nf_mpdu_ingress_result {
    uint32_t record_bytes, sent_bytes;
    int32_t link_result, gn_result;
    struct nf_its_g5_view link;
    struct nf_gn_shb_view gn;
};

/* Eine ausdruecklich vollstaendige, exklusive unveraenderliche MPDU-Kopie
 * wird mit bestehenden C-Bausteinen analysiert, serialisiert und uebergeben.
 * input_format ist NF_ITS_MPDU_WITH_FCS/ WITHOUT_FCS, eine Aufruferdeklaration.
 * Keine automatische Erkennung falscher Token-/Metadatenbytes und keine
 * Rekonstruktion/Bindung von CiscoD+62/D+80 oder ARM-/Hostringadressen.
 *
 * Request/Sink/Result sind gueltige korrekt ausgerichtete C-Objekte. Alle
 * deklarierten CPU-Kapazitaeten sind volle gueltige Objektspannen; Byteinputs
 * und Record duerfen ungerade beginnen. Lesende Eingaben duerfen ueberlappen.
 * Mutable Record-/Result-/Sinkkontextkapazitaeten muessen paarweise und von
 * Request, ganzer MPDUkapazitaet und Sinkdescriptor getrennt sein, auch Tails.
 * Sie bleiben bis Rueckkehr gueltig, Inputs unveraendert und Mutable exklusiv.
 * Sinkcallback ist typisiert; er darf nur seinen deklarierten Kontext aendern,
 * nie Request/MPDU/Record/Result/Sink und nicht mit diesen Objekten reentrieren.
 * NULL-Kontext braucht context_bytes=0, sonst nonnull und nonzero.
 *
 * 0<mpdu_bytes<=mpdu_capacity<=65535; bei FCS-present mindestens4Bytes.
 * analysis_enabled ist0oder1; Record-/Kontextkapazitaet und byte_budget sind
 * <=NF_STREAM_MAX_BYTES. Resultkapazitaet liegt in sizeof(Result)..65535.
 * Benoetigt werden76+auf4gerundete MPDUbytes, <=Recordkapazitaet und Budget.
 * Budget begrenzt nur Bytezahlen, weder Callbacklaufzeit noch Rueckkehr.
 * Preflight prueft Endwrap/Ausrichtung/ganze Aliase/Profile/Laengen/Budget
 * vor Record-/Resultstores oder Callback. Solche Fehler erhalten alle Outputs
 * und den gesamten Kontext. Objektgueltigkeit/Exklusivitaet bleiben Pflichten.
 *
 * Jeder Aufruf erzeugt genau eine timestampfreie PCAPNG-Section mit IDB105
 * und einem SPB; FCSenum1->PCAPNG2,2->PCAPNG1 wird explizit umgesetzt.
 * Kein Trunkieren, Reparieren oder Filtern: alle MPDUbytes werden unveraendert
 * in den vollstaendigen Record serialisiert,
 * einschliesslich Protected-/Managementdaten und fehlerhafter deklarierterFCS.
 * Optionale bestehende Link-/GN-Analyse ist KEIN Exportfilter. GN nur nach
 * LinkOK und erneut geprueften Offsets. NOT_RUN=1 markiert nicht versuchte
 * Analysen; Views sind bei deren Fehler/NotRun0, LinkOK bleibt bei GNfehler.
 * Diese Analyse ist das vorhandene enge non-NGV-Profil, kein universeller
 * 802.11bd-/Mesh-/Fragment-/CAM-Decoder und kein OCB-/BSSID-/Frischebeweis.
 *
 * Nach Preflight wird Recordscratch beschrieben. Ein unerwarteter Fehler
 * des unveraenderten Serializers wird weitergegeben: Scratch kann dann einen
 * Prefix enthalten, Result bleibt erhalten und kein Callback wurde gestartet.
 * Sonst folgt nf_stream_send: sein Status wird unveraendert zurueckgegeben,
 * danach Result komplett gesetzt. 0 bedeutet nur alle Callbackrueckgaben0;
 * Analyse kann trotzdem scheitern. sent_bytes zaehlt bestaetigte Prefixbytes.
 * Der erste Callbackfehler stoppt ohneRetry/Rollback; dessen Byte kann bereits
 * externe Wirkung gehabt haben. Record bleibt vollstaendig vorbereitet,
 * unbenutzte Record-/Resulttails bleiben unveraendert. Erfolgsstores sind
 * keine atomare Veroeffentlichung und keine physische Zustellbestaetigung.
 *
 * Nach einem Teilblock darf der Caller NICHT einfach die naechste Section
 * an denselben defekten Stream haengen: Abbruch/Neuaufsetzen und Decoderreset
 * sind seine Aufgabe. Ein Prefix an gueltiger Blockgrenze kann hingegen legal
 * sein, z.B. nur die60Byte-Section ohneFrame. Diese Funktion ist zustandslos.
 * Keine Hardwareprovider-/UART-/MMIO-/DMA-/IRQ-/Cacheaktion, Allokation,
 * Uhr, Netzwerkverbindung oder neue WireABI.
 */
int nf_mpdu_ingress_run(const struct nf_mpdu_ingress_input *in,
                        struct nf_mpdu_ingress_result *out,
                        uint32_t result_capacity);
#endif
