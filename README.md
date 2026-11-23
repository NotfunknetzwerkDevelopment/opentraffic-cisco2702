# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel: passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.245

- Zwei eigene Datenblöcke nativ übertragen: 16 korrekte Musterwörter und 75 ACK-Readbacks.
- Zweite Generation erst nach ARM-seitig gelesener Freigabe61; fortlaufende Requestsequenz und neue READY-Prüfung.
- 1846 ARM- und 169 kompilierte PPC/ARM-Modellfälle bestanden, einschließlich Freigabe-, Stale- und Storefehlern.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft. Hoher Speicher und echte RF-Daten bleiben offen.

[Aktueller Stand](docs/STATUS.md) · [Pufferübergabe](docs/BUFFER-HANDOFF.md) · [Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich.

Aktuelles Inventar: `evidence/export-inventory-3.245.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Eine belegte passive Datenquelle anbinden und für längere Läufe Generationen-/Abbruchregeln weiterentwickeln. Die aktuelle Übergabe umfasst genau zwei synthetische Generationen. Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**Cisco2702-Notfunk** is a private experimental receive-only firmware project for the Cisco AIR-CAP2702I-E-K9. At milestone **3.245**, two fixed synthetic buffer generations and 16 words were transferred natively. The producer waits for the first release ACK before overwriting; the consumer waits for the next READY sequence. Stock firmware and normal operation were restored and verified. Consumption of the final ACK74 was not independently demonstrated.

**This is not a working radio receiver.** The high-memory issue and register semantics remain unresolved. RF initialization, real receive samples, 5.9 GHz / 10 MHz operation and physical sampling remain unproven. The primary documentation is in German; historical evidence is preserved.
