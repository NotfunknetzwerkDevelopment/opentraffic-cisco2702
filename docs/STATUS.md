# Entwicklungsstand 3.204

Letzter nativer Prüfstand: 3.202. Die eigene feste Registerdiagnose wurde vollständig auf dem AP ausgeführt. Die Originalfirmware ist wiederhergestellt und nachgeprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Datenrecords | 1608 Byte / 7 |
| DMA-Operationen / Streambytes / CRC-Retries | 15 / 1764 / 0 |
| Kontextstufen und deren ACKs | 49 |
| Eigene SRAM-Anfragen / Musterdatenwörter / Fehlerantworten | 4 / 8 / 2 |
| Neue feste Register-LDRs / zusätzliche ACKs samt Cookie | 5 / 6 |
| Alle ACK-Readbacks / Request-Readbacks | 68 / 4 |
| ARM-Modellfälle / kompilierte PPC-ARM-Fälle | 1805 / 130 |
| Modellierte PPC-Schritte | 93.233.080 |
| Original-IOS, BOOT, beide Interfaces, User EXEC, Portschluss | vollständig nachgeprüft |

Image `notfunk-init-compare-host-3.195.mzip`, 10368 Byte; auf dem AP bestätigte MD5 `6ddcc8037482822c0b94129aadb76d60`. [Nativer Beleg](../evidence/native-init-compare-3.201.json).

Vier der fünf Registerwerte unterscheiden sich vom Originalbetrieb. [Vergleich, Tabellenreferenz und Grenzen](REGISTER-COMPARISON.md). Die neue Firmware ergänzt feste Lesungen; keine unbekannten Initialisierungswrites, MMU-Aktivierung oder Sendekommandos wurden hinzugefügt. Die hohe Adresse `d1032028` wurde in diesem eigenen Lauf nicht erneut gelesen.

Die unabhängige statische Prüfung fand keinen neuen belastbaren Programmfehler. Eine erste Checkerannahme ließ die zusätzliche absichtlich injizierte DataAbort-Ausnahme nicht zu. Sie wurde korrigiert; exakte frühere Kontextrestaurierung bleibt geprüft. Erster Checker und Fehlbericht sind im Archiv erhalten, die Firmware blieb dafür unverändert. [Modellentwicklung](../evidence/init-compare-model-evolution-3.196.json). Die Modelle verwenden eigene fokussierte Instruktionsmodelle und synthetische Registerwerte, keine unabhängige CPU-Emulation.

Offen sind Registerfunktionen, Voraussetzungen des hohen Speichers, passive RF-Initialisierung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.

Der anschließende Offlinebefund 3.203 belegt einen weiteren Original-OR-`80`-Store an `80002040` bei `1d990`, statisch aus dem Startup über `ff8 → 1da30 → 1da48 → 1d980` erreichbar. Er ergänzt das zuvor fehlende Bit in der hypothetischen Rechnung. Der Call liegt nach der hohen Nullfüllung und dem späteren MMU-Setup; er allein beweist keine Voraussetzung der früheren Nullfüllung. Registerfunktion, tatsächliche Ausführung und Hardwarewirkung sind weiterhin offen. Kein zusätzlicher Hardwarezugriff oder Registerwrite. [Statischer Beleg](../evidence/late-bit7-writer-3.203.json).

Alle 51 vorherigen Checkpoints sind unverändert. [Vorheriger Status 3.202](STATUS-3.202.md).
