#ifndef NOTFUNK_STREAM_SINK_H
#define NOTFUNK_STREAM_SINK_H
#include <stdint.h>

enum { NF_STREAM_MAX_BYTES=1048576 };
enum nf_stream_result {
    NF_STREAM_OK=0, NF_STREAM_ARGUMENT=-700, NF_STREAM_RANGE=-701,
    NF_STREAM_ALIAS=-702, NF_STREAM_BUDGET=-703, NF_STREAM_SINK_ERROR=-704
};
typedef int (*nf_stream_put_byte)(void *context,uint32_t byte);
struct nf_stream_sink {
    nf_stream_put_byte put;
    void *context;
    uint32_t context_bytes;
};
/* Vollstaendig vorbereitete eigene OTSH-/PCAPNG-Bytes, kein Formatparser.
 * bytes und Sinkdeskriptor bleiben unveraenderlich bis Rueckkehr. Die gesamte
 * deklarierte mutable Kontextspanne muss von beiden Eingaben und sent getrennt
 * sein; sent auch von beiden Eingaben. Eingaben duerfen sich ueberlappen.
 * context=NULL erfordert context_bytes=0; sonst ist die volle gueltige mutable
 * Spanne anzugeben. Callback darf nur diese eigene Spanne aendern, keine der
 * Eingaben/sent, und darf den Transfer nicht mit denselben Objekten reentrieren.
 * Sink/uint32-Objekte sind korrekt ausgerichtet, byteinput darf ungerade sein.
 * Alle Argument-/Spannen-/Alias-/Budgetpruefungen passieren vor erstem Callback
 * und vor sent-Stores. Solche Fehler erhalten sent und den Kontext vollstaendig.
 * budget<=MAX und count<=budget; count=0 ist bei gueltigen Pointern erfolgreich.
 * Danach wird sent=0 und jede Callbackrueckgabe0 bestaetigt genau ein Byte.
 * Die erste Nichtnullrueckgabe beendet sofort mit SINK_ERROR und der Zahl aller
 * zuvor bestaetigten Bytes. Keine Wiederholung und kein Rollback. Der fehlende
 * Erfolg bestaetigt NICHT, dass der fehlerhafte Callback keine externe Wirkung
 * hatte. Callbacklaufzeit/physischer Empfang werden hier nicht garantiert.
 * Keine Pointercasts fuer Callbackziele, keine Allokation/Clock/Peripherie.
 */
int nf_stream_send(const struct nf_stream_sink *sink,const uint8_t *bytes,
                    uint32_t count,uint32_t budget,uint32_t *sent);

/* Separat zu linkender Adapter gegen den bestehenden Boot-UART-Helfer.
 * Dieser Wrapper wird im neuen Offline-Build nur gelinkt, nicht ausgefuehrt.
 * Er setzt keine Baudrate/Peripherie-/RF-Register und fuegt keinen Startup hinzu.
 */
int nf_stream_uart_send(const uint8_t *bytes,uint32_t count,
                         uint32_t budget,uint32_t *sent);
#endif
