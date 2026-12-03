#ifndef NOTFUNK_ITS_G5_OTV2_JSON_H
#define NOTFUNK_ITS_G5_OTV2_JSON_H
#include "notfunk_its_g5.h"
#include "notfunk_otv2_location_json.h"
enum nf_its_g5_otv2_error {
    NF_ITS_OTV2_ARGUMENT=-1700,
    NF_ITS_OTV2_RANGE=-1701,
    NF_ITS_OTV2_ALIGNMENT=-1702,
    NF_ITS_OTV2_ALIAS=-1703,
    NF_ITS_OTV2_BUDGET=-1704,
    NF_ITS_OTV2_SPAN=-1705
};
/* Vollstaendige exklusive unveraenderliche MPDU-Kopie, ausdrueckliches
 * ITS-FCSformat1present/2absent. Enges vorhandenes LLC/SNAP-Byteprofil fuer
 * Data/QoS3addrNoDS (non-NGVtypisch, keinePHY-/OCBpruefung), dann346GNv1/
 * unsecured/SHB/BTPAoderB mitRHL<=MHL und
 * BasicNH0/1. Keine CiscoD62/D80-/Ring-/Livequellenbindung oderRekonstruktion.
 * GN-Netzspanne und LPV24 werden erneut begrenzt, erst dann wird351 mit der
 * ORIGINALPolicy aufgerufen. BTP-App0 ist erlaubt; kein ItsPduHeader-/CAM-
 * oder Portschema ist Voraussetzung fuer die LPV im GN-Kopf.
 *
 * Policy/UUID/Unixzeit/Accuracy und known_mask EXAKT15 bleiben ausschliesslich
 * explizite Aufruferwerte nach351. Link/GN-Erfolg setzt keineknownFlags und
 * erzeugt weder UUID ausGN_ADDR noch UTC ausTST oder Genauigkeit ausPAI.
 * Erfolg heisst nur diese enge Feld-/Spannenpruefung und JSONserialisierung,
 * kein GPS-/Auth-/Frische-/CAM-/RF-/Zustell- oder vollstaendigerReceiverbeweis.
 * Der Rawexport348 bleibt getrennt: ein Punktfehler beweist keinenRawdrop.
 *
 * Gueltige C-Objekte; Inputs bisRueckkehr exklusiv/unveraenderlich. Policy
 * und written4 korrekt typed-aligned, MPDU/UUID/out-Bytes duerfen unaligned
 * beginnen. Readonlyspannen duerfen ueberlappen; ganzeOutcapacity undwritten4
 * muessen voneinander sowie GANZERMPDUspanne, ORIGINALPolicy und GANZER
 * UUIDspanne getrennt sein, inklusive MAC-/FCS-/Outtailbytes.
 * Precedence: Null -> initialeEndspannen -> typedAlignment -> ersteAliasmatrix
 * -> bytes/outcapBudget65535 -> FCSformat1/2 -> notwendigePolicyUUIDmetadaten
 * -> UUIDnull/Endspan/Alias vorjedemMPDUread -> echterLinkdecoder -> Netzbounds
 * -> echter346 -> LPVbounds -> echter351/350. UUIDlaenge/-alphabet, known,
 * Accuracy, Koordinaten und genaueJSONcapacity werden unveraendert351geprueft.
 * Keine vorzeitige JSON-Mindestcapacity; cap0..65535 kann351Capacityfehler sein.
 * JedeFehlerkante erhaelt GANZEOutcapacity UNDwritten4. Erfolg schreibt nur
 * exakteJSONbytes undwritten wie351, kein NUL/LF; Tail bleibt. Innerergebnis-
 * codes werden direkt durchgereicht; eigenePraeflightcodes oben, Format-201.
 * DefensiveSPANKanten sind unterehrlichenunchangedCallees algebraisch redundant.
 * Keine Allokation, Uhr, I/O, Netzwerk, MMIO, Live-Lease/Cache/DMA/IRQ oder
 * atomarePublikations-/Storereihenfolgezusage aus den Spannguards.
 */
int nf_its_g5_otv2_json(uint32_t format,const uint8_t *mpdu,uint32_t bytes,
                        const struct nf_otv2_location_policy *policy,
                        uint8_t *out,uint32_t out_capacity,uint32_t *written);
#endif
