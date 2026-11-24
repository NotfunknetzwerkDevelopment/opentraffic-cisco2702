# RX-Pufferbesitz und Grenzen einer passiven Kopie

39 zusätzliche numerische Originalanker belegen den Hostpfad vor der RX-Pufferveröffentlichung und bei der Rückgabe. Sie ergänzen das [normale Transportlayout](RX-SNAPSHOT.md), ohne den bisherigen eigenen Snapshotparser oder das Diagnoseimage zu ändern.

Alle Offsets in diesem Text sind hexadezimal. `H` bezeichnet `[Consumerargument+1c]`, `P` das IOS-Paketobjekt, `D` den Puffer und `T` einen 16-Byte-Trackingeintrag.

| Feld | Belegte Bedeutung im untersuchten Pfad |
| --- | --- |
| `H+5BE8` | Kopf der freien Trackingeinträge |
| `T+0` / `T+4` / `T+8` / `T+C` | nächster Eintrag / Paket P / Puffer D / Hostkennung |
| `H+5BEC` / `H+5BF0` | fortlaufende Producer-Kennung / letzte konsumierte Kennung |
| `P+10` / `P+1A8` vor Veröffentlichung | T / `FACD1010` |
| `D−24` / `D−20` vor Veröffentlichung | zwei Verweise auf P |
| `P+24` | beim Producer D; bei späterer Consumeraufbereitung D+80 |

Der Host liest zunächst den freien Trackingeintrag und allokiert P bei `924A7C`. Erst danach nimmt er T bei `924A8C` aus der Liste. Er setzt die Paket-/Trackingfelder und den folgenden Free-Slot auf0. Nach den Schutzverweisen stehen ausdrücklich **SYNC bei `924A30` und ISYNC bei `924A34`**. Erst dann veröffentlicht `924A64` den LE32-Zeiger `D+20000000` im aktuellen Free-Slot.

Der Consumer leert den Completion-Slot und verschiebt den Cursor. Später setzt er `D−20=FEEDBAC2`, `P+1A8=0` und `P+10=FEEDBAC1`. Er vergleicht `T+C` mit der letzten konsumierten Kennung plus1 modulo2³², aktualisiert den Trackingzustand, hängt T wieder in die Freiliste und ruft unmittelbar Refill auf.

**Die frühe Wiederverwendung von T beweist keine sofortige Wiederverwendung des alten P oder D.** Das alte Paket kann noch verarbeitet werden, während T bereits ein anderes Paket beschreibt. Zudem ist `P+24` phasenabhängig. Ein Kopierer darf sich daher nicht allein auf einen Trackingeintrag oder einen ungeprüften Paketdatenzeiger verlassen.

Die drei begrenzten direkten Codeblöcke enthalten keine EIEIO- oder Cacheline-Operation. Das schließt solche Operationen in anderen Pfaden oder aufgerufenen Hilfsfunktionen nicht aus. SYNC/ISYNC allein beweisen weder DMA-Kohärenz noch eine sichere passive Live-Kopie. Die firmwareseitige Done-Publikation und der tatsächliche Paketfreigabepfad sind noch nicht vollständig geklärt. [Originalanker und Bereichshashes](../evidence/original-rx-ownership-3.257.json).

## Abstrakte Lebensdauerfälle

Fünf eigene kleine Modelle zeigen getrennt: Trackingwiederverwendung bei erhaltenem alten Paket; eine hypothetische gemischte Kopie trotz gleicher Slotwerte nach einem vollständigen Freigabe-/Neubelegungszyklus; erkennbaren Tokenwechsel; eine konsistente Kopie unter einer ausschließlich modellierten exklusiven Lease; und die fehlende dauerhafte Eindeutigkeit einer32-Bit-Kennung nach vollständigem Wrap.

Diese Fälle emulieren keine CPU, DMA oder Originaltreiber. Der angenommene komplette Freigabe-/Neubelegungszyklus ist ausdrücklich **kein am AP gemessener Ablauf**. Sie ändern den vorhandenen Parser nicht und belegen keinen Parserfehler: Seine Eingaben müssen bereits exklusiv und unveränderlich sein. Eine produktive Lease oder sichere Live-Kopierstelle ist damit noch nicht implementiert. [Modellbeleg](../evidence/rx-snapshot-lifetime-model-3.260.json). Der Modellquelltext liegt im Archiv unter `firmware-draft-3.260/`.

## Lesendes Original-IOS-Inventar

Die beiden kurzen Abfragen `show int d1 fwd-info | inc Ring|Buf` und `show controllers d1 | inc Ring|Buf` lieferten vollständig und ohne Pagerseiten:

| Gedruckter IOS-Wert | Beobachtung |
| --- | --- |
| Num Shared Buffers Current | 512 |
| RX Ring Errors: Pak / Order / Max | 0 / 0 / 0 |

Die Statistikdruckargumente sind statisch `H+5BFC`, `H+5BF8` und `H+5C00` zugeordnet. **512 wird nicht mit zweimal256 RX-Slots oder tatsächlich bereitgestellten RX-Puffern gleichgesetzt.** Null Fehler beweisen keine Ringaktivität, abgeschlossenen Pakete oder RF-Daten der eigenen Firmware. Es wurden keine Ringpointer oder Paketdaten erfasst. [Bereinigter Inventarbeleg](../evidence/original-IOS-RX-inventory-3.260.json).

Die ersten Abfragen258 stoppten an Pagergrenzen. Bei259 verhinderten lange umgebrochene Befehlsechos die Abschlusszuordnung. Die Fehlerbelege bleiben erhalten; die kurzen Abfragen263 waren vollständig. Jeder Leselauf prüfte unveränderten Original-BOOT, die bisherige Flash-MD5, beide Interfaces up sowie abschließend User EXEC und Portschluss. Es gab keinen neuen Firmwareboot, keine Installation und keine Radio-/Konfigurationsänderung. Private Konsolenprotokolle, Zugangshelfer und Netzwerk-/Paketdaten werden nicht exportiert.

Weiterarbeit: die echte Paket-/Pufferfreigabe bis zur D-Wiederverwendung und den firmwareseitigen Done-Publisher verfolgen. Vor einer eigenen Live-Anbindung müssen Besitz und Cache-/DMA-Synchronisation begründet sein. Hohe Speicherbereitschaft, Registersemantik, RF-Empfang,5,9GHz/10MHz und physischer Sampletakt bleiben offen.
