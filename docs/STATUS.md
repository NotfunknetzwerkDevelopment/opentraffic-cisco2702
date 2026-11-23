# Entwicklungsstand 3.225

Die eigene Byte-/Wort-Diagnose wurde einmalig nativ ausgeführt. Die niedrige Bytekontrolle bestand; der hohe Byteversuch blieb unvollständig. Original-IOS, BOOT, beide Interfaces, User EXEC und Portschluss sind anschließend vollständig geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Datenrecords | 1608 Byte / 7 |
| DMA-Operationen / Streambytes / CRC-Retries | 15 / 1764 / 0 |
| Vollständige Kontextstufen | 49 |
| SRAM-Anfragen / Musterdatenwörter / erwartete Fehlerantworten | 4 / 8 / 2 |
| Niedrige LDRB-Kontrolle `0`, Stufe 62 | `0e`, korrekt, ACK 62 |
| LDRB-Probe `d1032028`, Stufe 63 | PRE beobachtet, kein Normalergebnis innerhalb der Hostgrenze |
| Hoststatus / alle ACK-Readbacks | `-704` / 63 |
| Spätere Probes 64–66 / CMP1 | nicht bestätigt / nicht erreicht |
| ARM-Modellfälle / kompilierte PPC-ARM-Fälle | 1805 / 130 |

Image `notfunk-init-compare-host-3.218.mzip`, 10368 Byte; native MD5 `45524bc5bb22e72ef06b0e4ab3fa6e67`. [Nativer Teilbefund](../evidence/native-width-probe-3.224.json). `ok` im Beleg bedeutet gültige Messungs-/Recovery-Evidenz; vollständiger Probeerfolg hat ein eigenes, hier **falsches** Feld.

Die hohe Adresse entspricht dem früheren Wort-LDR-Test. Ein Wechsel auf LDRB reicht unter diesem eigenen Startzustand noch nicht für ein Ergebnis. PRE belegt Fortschritt vor dem Load, keine physische Bustransaktion. Timeout liefert weder DFSR noch PC-/Busspur oder konkrete Ursache. Originale Stock-Wortnullen sind keine direkte eigene LDRB-Messung.

Alle Store-/MCR-Instruktionen und Schreibziele bleiben identisch zum vorigen Stand. Keine hohen Speicherstores, unbekannten Initialisierungswrites, MMU-Aktivierung oder RF-Kommandos wurden hinzugefügt. Der vollständige Systemreset nach dem begrenzten Timeout ist belegt; kein physischer Powercycle wird behauptet.

Die unabhängige Prüfung fand keinen Funktionsblocker. Modelle prüfen Byte-/Wortstufen derselben Adresse getrennt und maskieren LDRB auf acht Bit. Ihre vollständigen synthetischen Antwortfolgen beweisen keinen nativen Hochspeicherzugang. Kontrollwerte `0e/ea00000e` prüft die native Auswertung zusätzlich zum Hostprotokoll.

Offen bleiben tatsächliche Speicherbereitschaft, Registersemantik, Schreiben-vor-Lesen-/ECC-Hypothesen, passive RF-Steuerung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. **Noch kein funktionsfähiger Notfunk-Empfänger.**

Alle 53 vorherigen Checkpoints sind unverändert. [Vorheriger Stand 3.215](STATUS-3.215.md).
