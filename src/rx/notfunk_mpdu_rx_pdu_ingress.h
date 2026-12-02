#ifndef NOTFUNK_MPDU_RX_PDU_INGRESS_H
#define NOTFUNK_MPDU_RX_PDU_INGRESS_H
#include "notfunk_mpdu_ingress.h"
#include "notfunk_gn_rx_pdu.h"

struct nf_mpdu_rx_pdu_ingress_input {
    const uint8_t *mpdu;
    uint32_t mpdu_capacity,mpdu_bytes,input_format,analysis_enabled;
    uint8_t *record;
    uint32_t record_capacity;
    const struct nf_stream_sink *sink;
    uint32_t byte_budget,header_profile;
};
struct nf_mpdu_rx_pdu_ingress_result {
    uint32_t record_bytes,sent_bytes;
    int32_t link_result,gn_pdu_result;
    struct nf_its_g5_view link;
    struct nf_gn_rx_pdu_view packet;
};
/* Vollstaendige exklusive unveraenderliche MPDUkopie. Dieselben Objekt-,
 * Spannen-, Callback-, FCS- und Streamvoraussetzungen wie344Ingress gelten
 * fuer die GANZE neue Request-/Resultkapazitaet einschliesslich Tails.
 * Keine ARM-/Token-/D62-/D80-Rekonstruktion oder Quelle-/Besitzgarantie.
 * Input40B aufPPC32, Result140B/35Worte, Resultalign4. analysis_enabled0/1.
 *
 * analysis0 ignoriert header_profile vollstaendig, beide Status=NOT_RUN1 und
 * beide Views0. analysis1 ruft den bestehenden engen MACClassifier frisch auf;
 * nur LinkOK und erneut begrenzte GNspanne erreichen nf_gn_rx_pdu_decode.
 * header_profile ist beliebigesuint32 als ausdrueckliche Aufruferdeklaration;
 * unbekanntes Profil ergibt dort gn_pdu_result=-501 und filtert keinen Export.
 * Linkview bleibt bei LinkOK/347Fehler erhalten; gesamte347View bleibt bei
 * dessen Fehler0, auch wenn nur der PDUHeader zu kurz ist. gn_pdu_result ist
 * ein KOMBINIERTER GN/PDU-Status; NOT_RUN bedeutet kein347Aufruf.
 * GN-Offsets relativ zum GN-Anfang, PDUbodyoffset relativ zur App.
 * Diagnoseerfolg beweist keine CAM-/Body-/Security-/Identitaets-/Frische-/RF-
 * oder vollstaendige GN-Receiverkonformitaet; Profil bleibt enges non-NGV.
 *
 * Volles Preflight wie344 vor MPDUreads, externen Stores oder Callback:
 * gueltige ausgerichtete Structs; Endwrap; mutable Record/Result/Kontext
 * paarweise und von Request/ganzerMPDUkapazitaet/Sink getrennt; nur lesende
 * Spannen duerfen ueberlappen. Resultcapacity140..65535. MPDU0<n<=cap<=65535;
 * Record/Kontext/Budget<=NF_STREAM_MAX_BYTES, benoetigt76+align4(n) Bytes.
 * Bytepuffer duerfen ungerade beginnen; expliziteFCSdeklaration min4beiPresent.
 * Preflightfehler NF_MPDU_INGRESS_* erhalten alle mutablen Spannen.
 *
 * Nach optionaler lokaler Analyse wird unveraenderter344Ingress mit lokaler
 * Requestkopie analysis0 aufgerufen. Kein zweiter GNdecode, keine Wireaenderung:
 * eine timestampfreie IDB105/SPB-Section, FCS1->PCAPNG2/2->1, alle Rohbytes.
 * Nur dessen Return0 oder NF_STREAM_SINK_ERROR publiziert die140Resultbytes
 * nach beendeter Streamsend-Stufe; Tail bleibt erhalten. Andere344Returns
 * erhalten Result; Recordscratch kann bei unerwartetem Serializerfehler schon
 * einen Prefix enthalten. Diese Stufentrennung bindet den unveraenderten344Code.
 * Sinkfehler stoppt ohneRetry/Rollback; sent zaehlt nur Callback0-Prefixbytes,
 * der fehlgeschlagene Callback kann externe Wirkung gehabt haben. Teilblock
 * erfordert Callerstreamabbruch/-reset, kein automatisches Section-Anhaengen.
 * Stores nicht atomar; Bytebudget kein Zeitlimit. Keine Allokation/Uhr/Provider-
 * oder MMIO-/IRQ-/Cache-/DMAaktion und keine Netzwerk-/Backendverbindung.
 */
int nf_mpdu_rx_pdu_ingress_run(const struct nf_mpdu_rx_pdu_ingress_input *in,
                              struct nf_mpdu_rx_pdu_ingress_result *out,
                              uint32_t result_capacity);
#endif
