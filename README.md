# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.255

- Ursprünglichen Cisco-RX-Transportpfad mit zwei 256-Slot-Zeigerringen statisch belegt.
- Eigenen lesenden C-Adapter für exklusive Bytekopien erstellt; Bereiche, Endianness, Aliase und Sonderformate geprüft.
- Parsertest mit 14.132 Prüfungen nativ auf dem AP bestanden; Windows-C und fünf PPC-Modellfälle ebenfalls erfolgreich.
- Originalbetrieb vollständig wiederhergestellt. Fehler in der Automatik-Zeilenauswertung offen dokumentiert und korrigiert.

[Aktueller Stand](docs/STATUS.md) · [RX-Snapshotadapter](docs/RX-SNAPSHOT.md) · [Pufferübergabe](docs/BUFFER-HANDOFF.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. `src/rx/native_rx_entry.c` ist ausschließlich der Windows-Testentry.

Aktuelles Inventar: `evidence/export-inventory-3.255.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Eine belegte passive Quelle mit begründeter Synchronisation an den Adapter anbinden. Aktuell werden ausschließlich synthetische unveränderliche Snapshots verarbeitet. Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental project investigating a receive-only OpenTraffic receiver based on the Cisco AIR-CAP2702I-E-K9. Milestone **3.255** adds a bounds-checked RX snapshot adapter. Its synthetic C self-test passed **14,132 checks on the AP**, with additional Windows C and focused PPC-model tests. Original Cisco operation was restored and verified. Historical failures and corrected test reports remain documented.

**This is not a working radio receiver.** Live-ring ownership, DMA/cache synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz operation and physical sampling remain unproven. The primary documentation is in German; historical evidence is preserved.
