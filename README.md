# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

Aktuelle Hardwarebeobachtung3.332: Original-IOS-Start überCOM15 beobachtet, interaktiver EXEC-Dialog noch nicht hergestellt. Kein Empfangstest erfolgt. [Details](docs/SERIAL-INVENTORY.md).

## Letzte abgeschlossene Weiterentwicklung: 3.331

Der B0-Profilbuilder läuft durchgehend von D3028438 bis D3028694: Ratenbytes 320/1/1, Originalpaar-Bounds, Schritt 1000/Fehler 0, Templatepointer und signed16-Gain 0/10240 entstehen aus Originalinstruktionen. Ein getrennter CPU-Kontext führt anschließend die echten vier Callerinstruktionen ab D302870C aus und übergibt denselben unveränderten Record im selben eigenen RAM an den Validator. **32 Fälle, 901 Assertions und 13.184 Original-Modellschritte** bestehen; acht Positivfälle publizieren, je acht Kontrollen erreichen Diagnose 3Bh/2Bh/37h.

W-Konfiguration, Boardbyte, Allokationsergebnis T, Paariteration sowie G/Head/Stack bleiben eigene Vorgaben. Der Abschnitt 8694..870C einschließlich Helfer D10046BC bleibt unbetreten; sein Erhalt der Recordbytes ist nicht bewiesen. Ohne Gainabschnitt sind die gleichen A5A5-Startwerte eine gezielte Abbruchkontrolle. Zwei weitere Kontrollen mutieren ausdrücklich E beziehungsweise Err. Kein vollständiger Funktionsrücklauf, wirksamer RF-Zustand oder physischer Einheitenbeweis. [Datenfluss und Nachbau](docs/PROFILE-TO-RADIO.md).

Vorentwurf, reproduzierter Abbruch und erste falsche Pointeroracle bleiben separat erhalten. Alle 14 unveränderlichen 3.330-Dateien und vier historischen Dokumentversionen sind gebunden; alle 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Fünf lesende Spezialreviews. Keine alte Engine-/C-/Imageänderung oder native AP-Ausführung. Lokale Tests ohne Netzwerk; Online-Primärrecherche weiterhin erlaubt. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b; echter Empfang bei 5900 MHz / 10 MHz, DMA, Livebesitz und Sampletakt bleiben offen.

[Radio-Validator 3.330](docs/RADIO-CHAIN.md) · [Replayimport](docs/REPLAY-IMPORT.md) · [Gemeinsamer C-Test](docs/OFFLINE-COMBINED.md).

## Letzter gesicherter Hardwarestand: 3.300

**Das neue eigene Diagnoseimage ist auf dem AP ausgeführt und geprüft.** Beide C-Selbsttests bestehen gemeinsam mit 16.217 CHECKs. Anschließend wurde der Originalbetrieb vollständig nachgewiesen.

- 6.656-Byte-Image übertragen, 14.132 Snapshot- und 2.085 Ringlayoutprüfungen nativ bestanden, Rückkehr zum Bootmonitor bestätigt.
- Sechs frische Original-IOS-Abfragen bestätigen beide Image-Prüfsummen, Original-BOOT, unveränderte 0-Byte-Bootkonfiguration und beide Funkinterfaces up. User EXEC und Portschluss geprüft.
- Getrennter Reload-Abbruch zunächst in 1.817 Offline-Fällen / 12.506 Assertions und danach am echten IOS-Dialog erfolgreich geprüft. Der fehlerhafte Installer 3.280 bleibt stillgelegt.
- [Nativer Kombinationstest und Grenzen](docs/NATIVE-COMBINED.md). Vollständiges Archiv 3.300, 60 gesicherte Gesamtcheckpoints. Synthetische C-Eingaben, noch kein echter Funkempfang.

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

Aktuelles Inventar: `evidence/export-inventory-3.300.json` mit 256 bytegenauen Snapshots. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Die nativ geprüften Parserbausteine an begründeten Live-Pufferbesitz anbinden. Passive Kopiergrenzen, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik und echte RF-Daten weiter klären. Aus dem synthetischen Selbsttest keine Freigabe für Radio-Startbefehle oder unbekannte Registerzugriffe ableiten.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental receive-only project for the Cisco AIR-CAP2702I-E-K9. Milestone **3.300** boots the own combined C diagnostic image on the AP and passes 16,217 synthetic checks: 14,132 snapshot-parser and 2,085 ring-layout checks. The code returns to the boot monitor. Six fresh stock-IOS queries verify both image digests, the original boot path, both radio interfaces up, User EXEC and a closed serial port.

The separate reload-cancellation guard passes 1,817 offline cases and a real negative IOS dialogue. The retired faulty installer remains unchanged. All 59 earlier checkpoints are preserved; 3.300 is checkpoint 60. The independent review of the complete historical firmware remains outstanding.

Offline work **3.301** adds an explicitly profiled MPDU/LLC-SNAP classifier and a repository-native test runner: 17,236 synthetic C checks on Windows and in the bounded PPC model, plus 168 guarded input cases. No AP access or push. The new code has a separate independent review; this does not establish a live Cisco frame ABI or validate GeoNetworking packets.

Offline work **3.302** adds a narrow unsecured GN-SHB/BTP-A/B decoder: 19,483 C checks per execution platform, plus 843 new guarded cases. Secured envelopes are rejected. Positions, freshness, signatures and CAM/DENM remain unvalidated.

Offline work **3.303** studies original PPC release boundaries and ARM Done-slot reservation: 294 path cases, 165 scalar MSR controls and 8,653 record CRCs. A cursor advance does not prove completed publication. No original release callee, ARM/DMA or hardware was executed.

Offline work **3.304** binds the second descriptor to a four-byte source at `Obj+2C`. Bounded ARM models and a separate PPC range check pass; mode 1 follows a special-marker path rejected by the normal parser. DMA completion, live ownership and high-memory readiness remain unproven.

Offline work **3.305** links a type-3 request to the registered callback under separately injected completion inputs. All nonzero modes set the special marker; zero mode preserves existing marker bytes. 2,173 assertions pass. Synthetic alias cases show why source lifetime remains unresolved; no DMA or hardware completion is claimed.

**This is not a working radio receiver.** Live ownership, cache/DMA synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz and physical sampling remain unresolved. German is the primary documentation language; historical evidence is preserved.
