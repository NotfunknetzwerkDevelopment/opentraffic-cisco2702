# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel ist passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.**

## Aktueller Stand: 3.204

- Eigene ARM-/PowerPC-Diagnose auf dem AP getestet: fünf zusätzliche feste Registerlesungen und insgesamt 68 bestätigte Antworten.
- Der eigene SRAM-Kanal liefert weiterhin acht korrekte Musterdatenwörter und zwei erwartete Fehlerantworten.
- Vier Registerwerte unterscheiden sich vom Originalbetrieb. Registerfunktion und Ursache des hohen Speicherhängers bleiben offen.
- Ein zusätzlicher später Original-Bit-7-Schreiber ist statisch belegt. Er erklärt die letzte numerische Differenz unter ausdrücklich hypothetischer RW-Semantik.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft.

[Aktueller Stand](docs/STATUS.md) · [Registervergleich](docs/REGISTER-COMPARISON.md) · [Eigener Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

## Inhalt

- `src/`: Eigene getestete Programme und Lader.
- `firmware/`: Eigene Diagnoseimages mit nativen Belegen.
- `evidence/`: Numerische Messdaten, Modelle, Reviews und unveränderte Snapshot-Inventare.
- `archive/`: Kuratierte Entwicklungsstände samt Buildwerkzeugen und Modellabhängigkeiten.

Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. Aktuelles Inventar: `evidence/export-inventory-3.204.json`. Alle älteren Snapshots bleiben erhalten. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Registerfunktionen und Speicherinitialisierung klären. Danach passive RF-Steuerung, Empfangs-DMA und echte Samples anbinden. 5,9 GHz / 10 MHz und physischer Sampletakt sind noch unbewiesen.
