# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.265

- RX-Publikation und Rückgabe mit 39 weiteren Originalankern eingegrenzt; SYNC/ISYNC vor der Slotveröffentlichung belegt.
- Frühe Trackingwiederverwendung von tatsächlicher Paket-/Pufferfreigabe getrennt; der Paketdatenzeiger ist phasenabhängig.
- Lesendes Original-IOS-Inventar erfasst: 512 gemeinsam verwaltete Puffer, RX-Ring-Fehlerzähler0/0/0. Diese Werte beweisen keinen eigenen RF-Empfang.
- Fünf abstrakte Lebensdauerfälle geprüft. Der eigene native Parsertest bleibt unverändert auf 3.255 mit 14.132 Prüfungen; kein neuer eigener Firmwareboot.

[Aktueller Stand](docs/STATUS.md) · [RX-Pufferbesitz](docs/RX-OWNERSHIP.md) · [RX-Snapshotadapter](docs/RX-SNAPSHOT.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. `src/rx/native_rx_entry.c` ist ausschließlich der Windows-Testentry.

Aktuelles Inventar: `evidence/export-inventory-3.265.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Den tatsächlichen Paketfreigabepfad und die firmwareseitige Done-Publikation verfolgen. Vor einer passiven Live-Kopie müssen Pufferbesitz und Cache-/DMA-Synchronisation belegt sein. Hoher Speicher, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental receive-only project for the Cisco AIR-CAP2702I-E-K9. Milestone **3.265** adds 39 pinned host-side RX ownership anchors and bounded stock-IOS counters. It distinguishes early tracking reuse from actual packet-buffer release. Five abstract lifetime cases illustrate remaining capture constraints. No new custom image was booted; the last native synthetic C self-test remains milestone 3.255 with 14,132 checks. Stock operation remained intact.

**This is not a working radio receiver.** Packet-buffer lifetime, firmware publication, DMA/cache synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz and physical sampling remain unresolved. The primary documentation is in German; historical evidence is preserved.
