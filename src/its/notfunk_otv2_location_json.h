#ifndef NOTFUNK_OTV2_LOCATION_JSON_H
#define NOTFUNK_OTV2_LOCATION_JSON_H
#include <stdint.h>

enum {
    NF_OTV2_LOCATION_SERIALIZED = 0,
    NF_OTV2_LOCATION_POSITION_KNOWN = 1,
    NF_OTV2_LOCATION_ID_KNOWN = 2,
    NF_OTV2_LOCATION_TIME_KNOWN = 4,
    NF_OTV2_LOCATION_ACCURACY_KNOWN = 8,
    NF_OTV2_LOCATION_ALL_KNOWN = 15,
    NF_OTV2_LOCATION_UUID_MAX = 128,
    NF_OTV2_LOCATION_JSON_MAX = 216,
    NF_OTV2_LOCATION_MAX_CAPACITY = 65535
};
enum nf_otv2_location_error {
    NF_OTV2_LOCATION_ARGUMENT = -1600,
    NF_OTV2_LOCATION_RANGE = -1601,
    NF_OTV2_LOCATION_ALIGNMENT = -1602,
    NF_OTV2_LOCATION_ALIAS = -1603,
    NF_OTV2_LOCATION_BUDGET = -1604,
    NF_OTV2_LOCATION_LPV_LENGTH = -1605,
    NF_OTV2_LOCATION_UUID = -1606,
    NF_OTV2_LOCATION_POLICY = -1607,
    NF_OTV2_LOCATION_ACCURACY = -1608,
    NF_OTV2_LOCATION_COORDINATES = -1609,
    NF_OTV2_LOCATION_CAPACITY = -1610,
    NF_OTV2_LOCATION_INTERNAL = -1611
};
struct nf_otv2_location_policy {
    const uint8_t *uuid;
    uint32_t uuid_bytes;
    uint32_t unix_seconds;
    uint32_t accuracy_m;
    uint32_t known_mask;
};

/* Eigene FORMAT-Spezialisierung fuer explizit deklarierte GNv1-LPV24-Kopien.
 * Unveraenderter nf_gn_lpv_raw_decode(profile1) liefert lokal die44B-Rohview.
 * Ziel: opentraffic/reporter dabab9f9798d1f8a614e2853f87c3b7a0b79207a,
 * RawFormatter mit @json@uuid@lat@lon@time@accuracy (keine /report-Batch-API).
 * Policy ist native C-ABI, PPC32:20B/align4, Win64:24B/align8, KEIN Wireformat.
 *
 * Der Aufrufer bestaetigt mit known_mask EXAKT15 Position/ID/Unixzeit/Accuracy.
 * Keine fehlenden Werte oder unbekannten Bits. Unixsekunden0..UINT32_MAX und
 * Accuracy0..INT32_MAX Meter bleiben Callerwerte;0 ist bei explizitknown erlaubt.
 * UUID ist1..128 rohe ASCIIbytes aus [A-Za-z0-9._:-], ohne NUL-Terminator.
 * Andere Zeichen fuehren zur Ablehnung der ganzen Nachricht, keine Escapeexpansion;
 * keine RFCUUID-/Fahreridentitaet.
 * Keine GN_ADDR->UUID, TAI->UTC, PAI->Meter, Quelle-/Auth-/Frischeableitung.
 * Lat/Lon muessen innerhalb+-90e7/+-180e7 liegen, auch0 wird nicht automatisch
 * unknown. GN-Heading/Speed/PAI/TST ersetzen keines der expliziten Policyfelder.
 *
 * Ausgabe exakt {"uuid":"...","lat":...,...} in der Schluesselreihenfolge
 * uuid,lat,lon,time,accuracy, ohne Spaces/NUL/LF. Koordinaten exakt7 Dezimalen,
 * signed1e-7Grad ohne Float/Libc; Downstream RawFormatter verwendet float32 und
 * kann Praezision verlieren. Zeit/Accuracy sind unsigned Dezimalinteger.
 * Max216Bytes, lokaler JSON-Scratch256B plus separate44B-Decoder-View.
 * Erfolg0 heisst nur serialisiert, kein GPS-/Reporter-/Zustell-/RF-Nachweis.
 *
 * Alle Inputobjekte bis Rueckkehr unveraenderlich, ganze out_capacity und written4
 * exklusiv. Readonlyspannen duerfen ueberlappen. Beide mutableSpannen sind gegen
 * einander und ganze LPVbytes/Policysizeof/UUIDbytes disjunkt, inklusive Outtail.
 * Policy und written typed-aligned; LPV/UUID/out-Bytepointer duerfen unaligned sein.
 * Precedence: Null -> Spannen -> typedAlignment -> ersteAliasMatrix -> Budget
 * -> LPVlaenge24 -> notwendige Policy-Metadatenreads -> UUIDnull/Span/Alias
 * -> UUIDlaenge1..128 -> known_mask15 -> Accuracy -> UUIDalphabet -> echter350
 * -> Koordinatenbounds -> lokalesFormat -> genaueOutcapacity -> Commit.
 * UUID-/LPVbytes werden erst nach deren Range/Alias/Budgetguards gelesen.
 * uintptrExclusive-Endguard ist konservativ (kein exklusivesEnde2^32).
 * LPVbytes/out_capacity<=65535. Alle Fehler erhalten GANZE Outkapazitaet UND
 * written4. Erfolg schreibt erst exakteJSONbytes, dann written=Laenge; Tail bleibt.
 * Keine atomare Publikation/Thread-/Lebensdauerzusage aus diesen Guards.
 * Keine Allokation, Uhr, I/O, Netzwerk, MMIO, CAMbody-/Security-/Mapmatchingpruefung.
 */
int nf_otv2_location_json(const uint8_t *lpv,uint32_t lpv_bytes,
                         const struct nf_otv2_location_policy *policy,
                         uint8_t *out,uint32_t out_capacity,uint32_t *written);
#endif
