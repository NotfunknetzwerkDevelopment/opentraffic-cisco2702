# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel ist passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite. Diese Fähigkeiten sind noch nicht nachgewiesen.
**Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.**

## Aktueller Stand: 3.160

- Eigener ARM-Code und eigener PowerPC-Lader wurden auf dem AP ausgeführt.
- Eigene Undefined- und Alignment-DataAbort-Behandlung samt korrekter Rückkehr sind nativ nachgewiesen.
- Alle 37 Messwerte und ACK-Registerreadbacks stimmen; keine DMA-Übertragungswiederholungen.
- Die Original-Firmware läuft wieder, ihr Startpfad ist unverändert und beide Funkinterfaces sind up.
- Keine unbekannten Peripherie-Schreibzugriffe und keine RF-Initialisierung oder Sendekommandos durch die eigene Firmware.

[Aktueller Stand](docs/STATUS.md) · [Alle gesicherten Meilensteine](docs/PROGRESS.md)

## Inhalt

- `src/`: Referenzkopien des zuletzt getesteten eigenen Selbsttests und Laders.
- `firmware/`: Das getestete eigene Diagnoseimage, keine fertige Empfangsfirmware.
- `evidence/`: Numerische Hardwarebelege, Prüfbericht, Prüfsummen und Inventar.
- `archive/`: Kuratierter Sicherungsstand mit früheren eigenen Entwicklungsartefakten und begrenzten Analysebelegen.

Die Quellcodekopien ersetzen noch kein eigenständiges SDK. Frühere Buildwerkzeuge und Abhängigkeiten sind im Sicherungsarchiv dokumentiert; Compiler und Hardwarezugang sind separat erforderlich.
Private Konsolenprotokolle, Zugangsdaten, private Serienwerkzeuge und vollständige originale Cisco-Firmwareimages gehören nicht zum Export.

## Weiterarbeit

Hohe Speicherabbildung und Registerfunktionen klären, anschließend reine Empfangssteuerung und tatsächliche Sample-Übertragung implementieren. Kontrollierte Alignmentfehler beweisen keine allgemeine Erholung von hängenden externen Buszugriffen.
