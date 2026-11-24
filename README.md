# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.272

- Eigenen C-Decoder für die konkrete RX-Ringbeschreibung ergänzt: Adressen, 256 Slots, Bereiche und inklusive/exklusive Ringenden werden geprüft.
- Die Verbindung zwischen ursprünglicher Host-Anfrage und ARM-Lesefeldern mit 20 PPC- und 20 ARM-Ankern statisch belegt.
- 2.085 CHECKs nativ unter Windows und im kompilierten PPC-Modell bestanden; null ungerade Modellzugriffe.
- Kein neues AP-Image gestartet. Der neue Decoder liefert numerische Beschreibungen; echter Funkempfang bleibt offen.
- Arbeitsbefund 3.273: Paketcache, Referenzvergleich und RX-Adressbildung mit 42 Originalankern und 69 Modellprüfungen eingegrenzt. Die indirekten Poolfunktionen und der sichere Live-Besitz bleiben offen.
- Arbeitsbefund 3.274: Standardbelegung der Poolfunktionen gebunden. Die Entnahme einschließlich Referenzerhöhung besteht 95 Modellprüfungen; der Rücklauf ergibt unter dieser Belegung `1 → 0 → 1`.

[Aktueller Stand](docs/STATUS.md) · [RX-Ringbeschreibung](docs/RX-LAYOUT.md) · [Pufferbesitz](docs/RX-OWNERSHIP.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

[Neuer Arbeitsbefund zur Paketlebensdauer](docs/RX-LIFETIME.md).

[Ergänzung zu den Standardfunktionen des Paketpools](docs/RX-POOL-CALLBACKS.md).

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. Die Dateien `native_*_entry.c` sind ausschließlich Windows-Testentries.

Aktuelles Inventar: `evidence/export-inventory-3.274.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Die numerische Ringbeschreibung an eine begründet synchronisierte Pufferverwaltung anbinden. Paketlebensdauer, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik und echte RF-Daten bleiben zu klären.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental receive-only project for the Cisco AIR-CAP2702I-E-K9. Milestone **3.272** adds a bounds-checked C reader for the original RX ring description. Static host/ARM anchors bind the pointer fields and 256-slot count. Its 2,085-check C self-test passes natively on Windows and in the focused PPC model. No new custom image was booted on the AP. A new independent review remains outstanding.

Working note **3.273** adds a focused packet-cache analysis with 42 original anchors and 69 model assertions. The indirect pool callbacks and live buffer ownership remain unresolved. The last frozen checkpoint is still 3.272.

Working note **3.274** binds the default callback table and models the pop through the reference increment: 95 assertions pass. This establishes a conditional default-path result; actual live pool values and the full return chain remain unverified.

**This is not a working radio receiver.** Live ownership, cache/DMA synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz and physical sampling remain unresolved. German is the primary documentation language; historical evidence is preserved.
