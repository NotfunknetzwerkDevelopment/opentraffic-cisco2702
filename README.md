# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

## Aktueller Arbeitsstand: 3.292

**Originalbetrieb wieder bestätigt:** Nach dem Stromneustart wurden in 3.289 der Original-BOOT, beide Funkinterfaces up, User EXEC und der geschlossene serielle Port frisch geprüft. Das neue Image wurde weiterhin nicht übertragen oder gestartet. [Recovery-Nachweis und Abbruchwächter](docs/ORIGINAL-RECOVERY.md).

- Neues eigenes Diagnoseimage 3.277 gebaut: 6.656 Byte, beide C-Selbsttests gemeinsam verlinkt.
- Neun vollständige Modellläufe bestanden, darunter 16.217 synthetische CHECKs sowie Einstiegsschutz und UART-Fehlerpfade.
- Native Ausführung des neuen Images fehlt. Der Versuch scheiterte vor der Übertragung; eine fehlerhafte Abbruchsequenz löste trotzdem einen Originalneustart aus.
- Neuer geräteloser Abbruchwächter: Speicher- und Reloadfrage getrennt; 1.817 Offline-Fälle mit 12.506 Assertions bestanden. Anbindung an einen neuen Installer und nativer Abbruchtest stehen aus; Installer 3.280 bleibt stillgelegt.
- [Kandidat, Build, Versuchsausgang und Grenzen](docs/RX-COMBINED-IMAGE.md). Der letzte eingefrorene Gesamtcheckpoint bleibt 3.272 mit 59 Checkpoints.

## Eingefrorener Gesamtstand 3.272 und weitere Analysen

- Eigenen C-Decoder für die konkrete RX-Ringbeschreibung ergänzt: Adressen, 256 Slots, Bereiche und inklusive/exklusive Ringenden werden geprüft.
- Die Verbindung zwischen ursprünglicher Host-Anfrage und ARM-Lesefeldern mit 20 PPC- und 20 ARM-Ankern statisch belegt.
- 2.085 CHECKs nativ unter Windows und im kompilierten PPC-Modell bestanden; null ungerade Modellzugriffe.
- Kein neues AP-Image gestartet. Der neue Decoder liefert numerische Beschreibungen; echter Funkempfang bleibt offen.
- Arbeitsbefund 3.276: Stackbereichsabfrage und aufgeschobene Paketfreigabe bis zu den benannten Grenzen verbunden; 84 neue Assertions bestanden. Der generische vorhandene Objektpool ist gebunden, die konkrete Live-Belegung bleibt offen.

[Aktueller Stand](docs/STATUS.md) · [RX-Ringbeschreibung](docs/RX-LAYOUT.md) · [Pufferbesitz](docs/RX-OWNERSHIP.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

[Paketlebensdauer](docs/RX-LIFETIME.md) · [Standardfunktionen des Paketpools](docs/RX-POOL-CALLBACKS.md) · [Rückgabe- und Freigabepfade](docs/RX-RETURN-PATHS.md).

[Aufgeschobene Freigabe und Stackbereich](docs/RX-DEFERRED-RELEASE.md).

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. Die Dateien `native_*_entry.c` sind ausschließlich Windows-Testentries.

Aktuelles Inventar: `evidence/export-inventory-3.292.json` mit 245 bytegenauen Snapshots. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Der Originalbetrieb ist wieder bestätigt. Als Nächstes sind die Anbindung des getrennten Dialogwächters, frische Antwortzuordnung und der reale Abbruchnachweis zu prüfen, bevor das neue Diagnoseimage übertragen wird. Paketlebensdauer, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik und echte RF-Daten bleiben zu klären.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental receive-only project for the Cisco AIR-CAP2702I-E-K9. Milestone **3.272** adds a bounds-checked C reader for the original RX ring description. Static host/ARM anchors bind the pointer fields and 256-slot count. Its 2,085-check C self-test passes natively on Windows and in the focused PPC model. No new custom image was booted on the AP. A new independent review remains outstanding.

Working notes **3.273–3.276** bind the default pool callbacks, release boundaries and stack-based deferral. The latest model adds 84 assertions and links the destructor entry to named boundaries under synthetic conditions. The stack predicate checks an address range rather than an interrupt-mask bit. Actual free, lock and queue operations remain outside execution. Live pool values and a synchronized copy contract remain unverified. The last frozen checkpoint is still 3.272.

Working state **3.283** includes a new 6,656-byte combined C diagnostic image and nine passing full-image model runs. Its 16,217 checks are synthetic. The hardware attempt stopped before transfer; a defective cancellation sequence nevertheless triggered a stock reboot. Stock operation has not yet been reconfirmed. No native execution of the new image is claimed.

Working state **3.292** reconfirms stock operation after a user power cycle: original boot path, both radio interfaces up, User EXEC and closed serial port. A separate cancellation guard passes 1,817 offline cases and 12,506 assertions; installer integration and native cancellation validation remain pending. The new image has still not been transferred or executed on the AP. The effect on unsaved changes from before attempt 3.280 remains unverified.

**This is not a working radio receiver.** Live ownership, cache/DMA synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz and physical sampling remain unresolved. German is the primary documentation language; historical evidence is preserved.
