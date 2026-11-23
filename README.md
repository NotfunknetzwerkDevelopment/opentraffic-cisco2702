# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel: passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.235

- Eigener beschreibbarer niedriger SRAM-Puffer nativ geprüft: acht Laufzeit-Stores und acht korrekt zurückgelesene Wörter, alle von den Startbytes des Images verschieden.
- Begrenzter A5-Lesedienst unverändert: vier Requests, zwei erwartete Fehlerantworten und insgesamt 62 ACK-Readbacks.
- 1819 ARM- und 138 kompilierte PPC/ARM-Modellfälle bestanden; keine unbekannten Registerwrites hinzugefügt.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft. Der hohe Speicherzugriff bleibt ungeklärt.

[Aktueller Stand](docs/STATUS.md) · [Beschreibbarer Puffer](docs/MUTABLE-BUFFER.md) · [Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich.

Aktuelles Inventar: `evidence/export-inventory-3.235.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Begrenzte laufende Pufferübergabe entwickeln und tatsächliche Speicherbereitschaft sowie Registerfunktionen weiter belegen. Anschließend eine reale passive RF-Datenquelle, Empfangs-DMA und echte Samples anbinden. 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**Cisco2702-Notfunk** is a private experimental project investigating custom, receive-only emergency-radio firmware for the Cisco AIR-CAP2702I-E-K9. At milestone **3.235**, an owned low-SRAM buffer is written at runtime and its eight expected words are returned correctly; every returned word differs from its initial image data. Stock firmware and normal operation were restored and verified. The earlier high-memory timeout remains unresolved.

**This is not a working radio receiver.** The buffer uses synthetic data. RF initialization, real receive samples, 5.9 GHz operation, 10 MHz channel bandwidth and physical sampling remain unproven. The primary documentation is in German; historical evidence is preserved.
