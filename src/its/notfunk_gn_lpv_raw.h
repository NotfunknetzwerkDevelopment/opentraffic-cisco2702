#ifndef NOTFUNK_GN_LPV_RAW_H
#define NOTFUNK_GN_LPV_RAW_H
#include <stdint.h>

enum {
    NF_GN_LPV_RAW_V1 = 1,
    NF_GN_LPV_RAW_FIELDS_PARSED = 0,
    NF_GN_LPV_RAW_BYTES = 24,
    NF_GN_LPV_RAW_MAX_CAPACITY = 65535
};
enum nf_gn_lpv_raw_error {
    NF_GN_LPV_RAW_ARGUMENT = -1500,
    NF_GN_LPV_RAW_RANGE = -1501,
    NF_GN_LPV_RAW_ALIGNMENT = -1502,
    NF_GN_LPV_RAW_ALIAS = -1503,
    NF_GN_LPV_RAW_BUDGET = -1504,
    NF_GN_LPV_RAW_CAPACITY = -1505,
    NF_GN_LPV_RAW_PROFILE = -1506,
    NF_GN_LPV_RAW_LENGTH = -1507
};
enum nf_gn_lpv_raw_observation {
    NF_GN_LPV_RAW_LAT_OUTSIDE_GEOGRAPHIC_RANGE = 1,
    NF_GN_LPV_RAW_LON_OUTSIDE_GEOGRAPHIC_RANGE = 2,
    NF_GN_LPV_RAW_HEADING_NONCANONICAL = 4
};
enum nf_gn_lpv_raw_sentinel_policy {
    NF_GN_LPV_RAW_WIRE_SENTINELS_UNSPECIFIED = 0
};
struct nf_gn_lpv_raw_view {
    uint32_t gn_addr_hi, gn_addr_lo;
    uint32_t tst_tai_ms_mod32;
    int32_t latitude_1e7, longitude_1e7;
    uint32_t pai, speed_raw15;
    int32_t speed_signed_cms;
    uint32_t heading_raw_deci_degrees;
    uint32_t observations, sentinel_policy;
};

/* Explizit deklarierter GNv1-LPV-Rohkopf, exakt24Bytes nach
 * EN302636-4-1 V1.4.1,9.5.2/Table2. GN_ADDR bleibt2xBE32 mit allen Bits;
 * keine Adresskonformitaet/UUID. TST bleibt der rohe TAI-ms-Zaehler modulo2^32,
 * keine Era/UTC-/Leap-second-/Frischeableitung. Lat/Lon sind signed32 in
 * 1e-7Grad, S ist signed15 in0.01m/s und bleibt zusaetzlich raw15 erhalten.
 * PAI ist ein Bit und KEINE Genauigkeit in Metern. H bleibt uint16 in0.1Grad.
 * Negative S-Werte erhalten keine Fahrtrichtungs-/Kinematikinterpretation.
 *
 * ALLE24Byte-Muster sind bei gueltigem Speichervertrag dekodierbar. Eigene
 * Diagnosebits markieren Lat ausserhalb+-90e7, Lon ausserhalb+-180e7 und
 * H>=3600 als nichtkanonisch; diese Werte werden weder ersetzt noch verworfen.
 * Das sind keine behaupteten GN-Normfehler oder Unavailable-Codes.
 * WIRE_SENTINELS_UNSPECIFIED betrifft die eindeutige Wirezuordnung inTable2:
 * keine CDD-Sentineluebernahme, kein0/7FFF/3600/3601/FFFF-Normalisieren.
 * 8.2.3 kennt lokale EPV-Startnull alsunknown, aber stationaere S/H ebenfalls0;
 * daraus folgt kein eindeutig erkennbarer Wire-Nullsentinel/Verfuegbarkeitswert.
 *
 * Gueltige C-Objekte, lpv exklusiv/unveraenderlich bis Rueckkehr und ganze
 * out_capacity exklusiv. Byteinput darf unaligned sein; out muss align4 sein.
 * Volle Spannen inklusive Outtail sind disjunkt. Null->Range->Alignment->Alias
 * ->Budget->Capacity->Profile->exakteLaenge, alles VOR erstem Inputread/Store.
 * bytes/out_capacity<=65535, bytes==24, out_capacity>=44. Fehler erhalten ALLE
 * Ausgabebytes. Erfolg schreibt11uint32-breite Felder/44Bytes, Tail bleibt.
 * Keine atomare Publish-/Storereihenfolgezusage. Guards beweisen keinen Besitz.
 * Kein GN-/CAM-/Security-/Identitaets-/GPS-/RF-Erkennungs- oder Reporteradapter,
 * keine Peripherie/Allokation/Uhr/Netzverbindung, kein Live-Lease/DMA/Cache/IRQ.
 */
int nf_gn_lpv_raw_decode(uint32_t profile,const uint8_t *lpv,uint32_t bytes,
                         struct nf_gn_lpv_raw_view *out,uint32_t out_capacity);
#endif
