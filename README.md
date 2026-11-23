# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel: passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.215

- Neue eigene ARM-/PowerPC-Diagnose auf dem AP erfolgreich getestet: fünf feste Registerlesungen und insgesamt 68 bestätigte Antworten.
- Frühe Registerunterschiede zum Originalbetrieb nativ gemessen; acht eigene SRAM-Musterdatenwörter und zwei Fehlerantworten weiterhin korrekt.
- Originalpfad vor der hohen Nullfüllung mit exakten Schreibbreiten eingegrenzt. Keine unbekannten Initialisierungswrites übernommen.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft.

[Aktueller Stand](docs/STATUS.md) · [Registervergleiche](docs/REGISTER-COMPARISON.md) · [Eigener Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` die Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände samt Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich.

Aktuelles Inventar: `evidence/export-inventory-3.215.json`. Alle älteren Snapshots bleiben erhalten. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Registerfunktionen und minimale Speicherinitialisierung belegen. Danach passive RF-Steuerung, Empfangs-DMA und echte Samples anbinden. 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.
