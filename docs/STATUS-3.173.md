# Entwicklungsstand 3.173

Neue eigene Kontextdiagnose auf dem AP ausgeführt; die Original-Firmware ist vollständig wiederhergestellt und nachgeprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Datenrecords | 1252 Byte / 5 |
| DMA-Operationen / Streambytes / CRC-Retries | 11 / 1368 / 0 |
| Messstufen / ACK-Registerreadbacks | 49 / 49 |
| ID_PFR1 | `0x11` |
| SCR / MVBAR / NSACR | `0x0` / `0x22154220` / `0xc000` |
| Eigene UDF- und Alignment-Ausnahme | Eintritt und Rückkehr erneut bestätigt |
| SCTLR nach restaurierter Alignmentprüfung | `0x00c50078` |
| Eigenes SRAM vor und nach Diagnose | `0xea00000e` |
| Original-IOS, BOOT, beide Interfaces | vollständig nachgeprüft |
| User EXEC / COM15 | restauriert / geschlossen |

Image: `notfunk-radio-context-host-3.165.mzip`, 8064 Byte.
Auf dem AP zurückgelesene MD5: `b2576bb438179ae6e7a724b4a5fa4ef1`.
Beleg: [native-context-3.171.json](../evidence/native-context-3.171.json).

## Aussage und Grenzen der Kontextwerte

Alle optionalen CP15-Lesezugriffe waren direkt verfügbar. Die zusätzlichen exakt begrenzten UDF-Fallbacks sind in Modellen geprüft; sie wurden in diesem nativen Lauf nicht benötigt. Status und Rohwert sind getrennt. NSACR ist auch Non-secure lesbar und beweist allein keinen Secure-Zustand.

SCR.EA war in diesem erfassten Zustand null. Damit lag hier keine EA-Umleitung externer Aborts in den Monitor vor. Die Ursache früherer hoher Lese-Timeouts ist damit weiterhin offen; der hohe Zugriff wurde nicht wiederholt. Historische variable TTBR1-Werte bleiben Messkontext statt Erfolgskonstante.

19 ARM- und 96 Fälle mit dem kompilierten PPC/ARM-Pfad bestanden, insgesamt 58.444.400 modellierte PPC-Schritte. Die unabhängige statische Codeprüfung fand keinen belastbaren neuen Programmfehler. Modelle und Reviews sind getrennt von nativen Messungen zu bewerten.

## Korrigierte Originalanalyse

Der frühere direkte Reset-Sprung nach `0xd1032028` war falsch ausgewertet. Das A32-Literal bei `0x388` führt zunächst nach `0x4d0`. Der weiter statisch verfolgte Startup-Pfad füllt später `[0xd103047c,0xd1039748)` mit null; die Problemadresse liegt in dieser Spanne. Weitere Initialisierung liegt davor. [Korrektur und Grenzen](RESET-CORRECTION.md).

Die erste Nachprüfung nach dem Neustart traf auf noch unvollständigen CAPWAP-Start und wurde von IOS zurückgewiesen. Eine frische spätere Nachprüfung bestätigte alle Abschlussbedingungen. Der Fehlversuch bleibt über Hash-Provenienz dokumentiert.

## Offene Arbeit

- Initialisierung vor der hohen Nullfüllung und erforderliche Speicherabbildung klären.
- Funktion der unbekannten Register belegen; Originalwrites nicht blind übernehmen.
- Passive RF-Initialisierung, Empfangs-DMA und echte Samples implementieren.
- 5,9 GHz / 10 MHz sowie physischen Sampletakt nachweisen.

Manifest-SHA256 von 3.173: `c1e07e3f5af5346ea718b80fcbda11b722fb05c6ac0ba34ee869994731991f1d`.
Alle 48 vorherigen Checkpoints sind unverändert. Der [frühere Status 3.160](STATUS-3.160.md) bleibt erhalten.
