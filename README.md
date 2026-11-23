# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel: passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.225

- Eigene Byte-/Wort-Diagnose nativ ausgeführt: niedrige SRAM-Bytekontrolle korrekt, an der hohen Adresse `d1032028` blieb auch eine Byteantwort aus.
- Der Host erfasste den begrenzten Teilbefund mit Status `-704`; die vollständige Probe-/Cookie-Folge wurde nicht erreicht.
- 49 Kontextstufen und eigener SRAM-Dienst mit acht Musterdatenwörtern vollständig; insgesamt 63 ACK-Readbacks.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss anschließend vollständig geprüft.

[Aktueller Stand](docs/STATUS.md) · [Register- und Breitenvergleiche](docs/REGISTER-COMPARISON.md) · [Eigener Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` die Diagnoseimages, `evidence/` numerische Belege und `archive/` die kuratierten Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich.

Aktuelles Inventar: `evidence/export-inventory-3.225.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Speicherbereitschaft und Bedeutung der frühen Registerunterschiede belegen. Ein Byte-Lesewechsel allein liefert im getesteten eigenen Kontext noch kein Ergebnis. Danach minimale belegte Speicherinitialisierung, passive RF-Steuerung, Empfangs-DMA und echte Samples entwickeln. 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**Cisco2702-Notfunk** is a private experimental project investigating custom, receive-only emergency-radio firmware for the Cisco AIR-CAP2702I-E-K9. At milestone **3.225**, the native low-SRAM byte control passed, while a high-address byte probe timed out. The later probes and completion cookie were not confirmed. The original firmware and normal operation were restored and verified after testing.

**This is not a working radio receiver.** RF initialization, real receive samples, 5.9 GHz operation, 10 MHz channel bandwidth, and the physical sampling clock remain unproven. The primary documentation is in German; source identifiers and historical evidence are preserved.
