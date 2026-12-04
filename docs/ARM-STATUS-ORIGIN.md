# Offline-Arbeitsstand 3.307: Queue-4-Spannen und Statusherkunft

Hohe ursprüngliche Initialisierungsfragmente binden für Queue 4 jeweils 256 Request- und Statusslots. Ein getrennter statischer Decoderbeleg zeigt neun Indexbits für die spätere Requestauswahl. Das Feld bestimmt nicht die Statusringkapazität. **Diese Dekodierbreite beweist weder die Gültigkeit aller 512 Werte noch einen Originalfehler.** Es ist eine Vertrauensgrenze zum Statusproduzenten, dessen echte Ausgaben weiterhin nicht beobachtet sind.

Alle Adressen und Feldoffsets sind hexadezimal, Größen und Fallzahlen dezimal. `Q=308EC+4*0x60=30A6C`. R und L sind ausdrücklich synthetische Rückgabewerte der **nicht ausgeführten** Funktion `32F4`. Hohe Originalbytes beweisen keine Speicherbereitschaft im eigenen Minimalstart; der Lader bleibt unverändert.

## Ursprüngliche Bereichsfelder

| Feld | Gebundene Belegung für Queue 4 |
| --- | --- |
| Q+0 | Requestbeginn R+67E8 |
| Q+4 | letzter Requestslot R+83CC, inklusive |
| Q+28 | Statusbeginn L+ED8 |
| Q+2C | letzter Statusslot L+12D4, inklusive |
| Q+30 | anfänglicher Statuscursor aus Q+28 |
| Q+34 | numerischer Zeigerwert 9000A1D0 |
| Q+38 | numerischer Zeigerwert 9000A1B0 |

Die ursprünglichen Requestpräfixe fordern numerisch 37.480 Byte und den Argumentwert 16 an; die Statuspräfixe 5.320 Byte und 16. Allokationserfolg, Bedeutung des zweiten Arguments und tatsächliche Liveadressen werden nicht behauptet. Die vier Feldkonstruktorfälle beginnen anschließend jeweils in neuen synthetischen Registerkontexten. Queue-RAM ist anfangs mit A5 gefüllt; die Zielbereiche R/L werden nicht dereferenziert.

Requeststride `0x1C` und inklusive Grenze ergeben `(83CC−67E8)/1C+1 = 256` Slots, exklusives Ende R+83E8. Für Statusstride 4 ergibt sich `(12D4−ED8)/4+1 = 256`, exklusives Ende L+12D8. Das sind 7.168 beziehungsweise 1.024 Byte. Die gebundene Tabelle bei `2896C` enthält für Queues 0–6 dezimal `55,95,400,400,256,100,20` und bestätigt den Queue-4-Wert.

Diese Requesteinträge sind von den 32-Byte-Deskriptorarrays aus 3.304 zu unterscheiden. Auch die interne ARM-Statusstruktur wird nicht ohne weiteren Datenflussbeleg mit dem PPC-Done-Ring oder den IOS-Inventarzählern gleichgesetzt. Slotzahlen beweisen keine empfangenen Pakete oder Funkaktivität.

## Wrap und erste Statuslesegrenze

Der Requestblock `CD48..CD58` addiert `1C`, vergleicht mit dem letzten Slot und wählt bei unsigned höherem Wert den Beginn. Die 16 Fälle prüfen Beginn, vorletzten Slot, letzten Slot und einen ausdrücklich außerhalb liegenden numerischen Eingang.

Der Statusblock hat den ursprünglichen Postindexstore bei `D14C`. Dieser wird hier **nicht ausgeführt**. Erst ab `D154` prüft ein neuer synthetischer Kontext den bereits vorgerückten Kandidaten gegen das inklusive Ende. 16 Fälle prüfen die Grenze und den Wrap. Ein berechneter Nachfolger ist keine ausgeführte Cursorpublikation oder Statusfreigabe.

Der echte Präfix `D020..D048` wird separat ausgeführt: Er berechnet Q und lädt Q+30. Der Lauf hält vor dem ersten Read von `8000A600`. Die folgenden Originalanker zeigen statisch einen zweiten Read derselben Adresse; die erste Zahl wird nach `30CD0` geschrieben, die zweite nach Q+40. Weder diese Reads noch die Stores werden im Modell ausgeführt.

## Statische Statusauswahl

Die festen Originalwörter bei `D060..D0D0` beschreiben folgenden begrenzten Kontrollfluss:

1. Q+34 laden, darüber ein Wort lesen; bei 0 nach `D1DC` verzweigen.
2. Erst danach das Wort am zuvor geladenen Cursor lesen; bei nicht gesetztem Bit 31 nach `D184` verzweigen.
3. LSL 23 und LSR 23 lassen die unteren neun Indexbits stehen.
4. UBFX entnimmt die Queuebits 9..11. Bei ungleicher Queue folgt die Grenze `D0B4`, sonst `D0D0`.

Dieser Decoder wird **nur statisch interpretiert**. 60 Berichtzeilen dokumentieren eigene Gate-/Statuswörter und die numerisch daraus folgenden Zweiggrenzen; sie sind keine ausgeführten oder gemessenen Completions. Registerfunktion, Interruptbezug und Herkunft des Cursorworts bleiben offen.

| Index | Offset des 28-Byte-Eintrags | Vollständiger Eintrag innerhalb der gebundenen 256-Slot-Spanne |
| --- | --- | --- |
| 0 | 0 | ja |
| 1 | 28 | ja |
| 255 | 7.140 | ja |
| 256 | 7.168 | nein |
| 511 | 14.308 | nein |

Der untersuchte Decoderblock enthält keinen zusätzlichen Vergleich `Index<256`. Andere Erzeuger-/Schutzbedingungen sind dadurch nicht ausgeschlossen. Insbesondere bedeutet das weder einen stattgefundenen Zugriff außerhalb einer gültigen Spanne noch einen Fehler im Original. Die früheren 511-Fälle aus 3.305 bleiben unverändert als numerische Kontrollen erhalten; sie waren keine gültigen Queue-4-Liveindizes.

## Nachbau und Aussagegrenzen

**159 Assertions und 288 Original-Modellschritte bestehen:** zwei Allocatorpräfixe bis vor den Callee, vier getrennte Feldkonstruktionen, vier Statuspräfixe vor MMIO sowie jeweils 16 Request-/Statuswrapfälle. Hinzu kommen die ausdrücklich statischen Bereichs-, Bitfeld- und Statuszeilen. Die A32-Engine aus 3.304 bleibt bytegleich; es wird keine neue Instruktion implementiert.

```powershell
node src/analysis/check_arm_queue4_origin_3_307.mjs "PFAD\zum\cisco2702-main-8006" "NEUER-BELEG.json"
```

Node 26.13.1, Aufruf aus der Repositorywurzel. `-` als Ausgabe prüft ausschließlich lesend. Erforderlicher innerer Recordstream-SHA256: `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Der Loader prüft 4.327 Records/8.653 CRCs; vollständige Originalimages werden nicht exportiert.

[Modell und statischer Audit](../evidence/ARM-queue4-origin-3.307.json) · [unabhängiger Review](../evidence/independent-review-3.307.json) · [Erhaltung](../evidence/preservation-3.307.json).

Keine Allocatorfunktion, ursprüngliche MMIO-Lese-/Schreiboperation, Statuspostindexstore oder Decoderinstruktion ausgeführt. IRQ, MMU, Cache, DMA und Zeitverhalten werden nicht emuliert. Kein COM15-/Hardwarezugriff, Firmwaretransfer, AP-Neustart oder Push. Engines und C-Parser unverändert, keine neuen C-Tests. Alle 60 Gesamtcheckpoints und bisherigen Ergänzungen erhalten; letzte native AP-Ausführung 3.298, vollständige Original-Recovery 3.299b. Quellenlebensdauer, hohe Speicherbereitschaft, echte RF-Samples, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
