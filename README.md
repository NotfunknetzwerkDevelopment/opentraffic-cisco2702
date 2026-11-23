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

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**Cisco2702-Notfunk** is a private experimental project investigating custom, receive-only emergency-radio firmware for the Cisco AIR-CAP2702I-E-K9. At milestone **3.215**, custom ARM/PowerPC diagnostic code has been exercised on the access point and selected early initialization registers have been compared with stock operation. The original firmware and normal operation were restored and verified after testing.

**This is not a working radio receiver.** RF initialization, real receive samples, 5.9 GHz operation, 10 MHz channel bandwidth, and the physical sampling clock remain unproven. The primary documentation is in German; source identifiers and historical evidence are preserved.
