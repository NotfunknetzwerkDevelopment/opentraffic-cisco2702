# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel ist passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.**

## Aktueller Stand: 3.173

- Neue eigene Kontextdiagnose auf dem AP ausgeführt: 49 Messstufen und 49 ACK-Rücklesungen, keine CRC-Retries.
- `ID_PFR1=0x11`, `SCR=0`, `MVBAR=0x22154220`, `NSACR=0xc000` nativ gelesen.
- Eigene UDF- und Alignment-DataAbort-Behandlung samt Rückkehr erneut bestätigt.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft.
- Frühere Reset-Interpretation korrigiert: Die hohe Problemadresse liegt innerhalb einer ursprünglichen Nullfüllspanne.

[Aktueller Stand](docs/STATUS.md) · [Fortschritt](docs/PROGRESS.md) · [Reset-Korrektur](docs/RESET-CORRECTION.md) · [Uploadstatus](docs/PUBLICATION.md)

## Inhalt

- `src/`: Referenzkopien der eigenen getesteten Diagnosen und Lader.
- `firmware/`: Eigene Diagnoseimages mit nativen Belegen, keine fertige Empfangsfirmware.
- `evidence/`: Numerische Messdaten, Modellberichte, Reviews, Prüfsummen und Exportinventare.
- `archive/`: Unveränderte kuratierte Entwicklungsstände samt eigenen Buildwerkzeugen und Modellabhängigkeiten.

Die Quellen ersetzen kein eigenständiges SDK. Zum Nachbauen die konsistenten Pfade und Abhängigkeiten im jeweiligen Archiv verwenden; Compiler und Hardwarezugang sind separat erforderlich. Die vollständigen letzten Snapshot-Prüfsummen stehen in `evidence/export-inventory-3.173.json`; das ältere Inventar bleibt erhalten.

Private Konsolenprotokolle, Zugangsdaten, private Serienwerkzeuge und vollständige originale Cisco-Firmwareimages gehören nicht zum Export.

## Weiterarbeit

Die ursprünglichen Initialisierungsschritte vor der hohen Nullfüllung begrenzt untersuchen und ihre Registerfunktionen belegen. Anschließend passive RF-Steuerung und tatsächliche Sample-Übertragung implementieren. Speicherabbildung, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt sind weiterhin offen.
