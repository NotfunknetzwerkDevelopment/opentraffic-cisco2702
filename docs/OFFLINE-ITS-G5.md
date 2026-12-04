# Offline-Arbeitsstand 3.301: MPDU-Klassifikation und reproduzierbare Tests

Der neue eigene C-Baustein `nf_its_g5_classify` klassifiziert ausdrücklich deklarierte, vollständige MPDU-Kopien anhand von MAC-Header und LLC/SNAP. Er ist unter Windows und als kompilierter PPC-Code im eigenen Ganzzahlmodell geprüft. Ein Hardwarezugriff oder neues AP-Image gehört nicht zu diesem Arbeitsstand.

## Eingabevertrag und Ergebnis

Der Aufrufer übergibt eine exklusive, unveränderliche Bytekopie und wählt ausdrücklich `NF_ITS_MPDU_WITH_FCS` oder `NF_ITS_MPDU_WITHOUT_FCS`. Bei enthaltener FCS prüft der Decoder CRC32 und die Little-Endian-FCS. Ohne FCS bleibt `fcs_verified=0`; ein Integritätsnachweis entsteht dadurch nicht. Eine fehlende FCS wird nicht automatisch erkannt.

Das bewusst enge Profil akzeptiert Data oder QoS-Data mit drei Adressen. DS, Fragmentierung, Protected, Order/HT-Control, A-MSDU und Mesh-Control werden abgewiesen. Die MAC-Headerlänge ist 24 beziehungsweise 26 Byte. LLC/SNAP muss `AA AA 03 00 00 00` mit EtherType BE16 `8947` enthalten. Ausgabealiase werden abgewiesen; Fehler lassen das Ausgabeobjekt unverändert. Sämtliche Wirefelder werden byteweise gelesen, auch bei ungeraden Eingaben.

`NF_ITS_OK` bedeutet ausschließlich: **Der geprüfte Link-Layer-Header kündigt GeoNetworking an.** Der folgende Bereich darf leer oder ungültig sein. GN-Header, Sicherheitsumschläge, Signaturen, BTP, CAM und DENM werden noch nicht dekodiert oder validiert. MAC-Adressen werden nicht authentifiziert. Der Baustein definiert keine neue OpenTraffic-Anwendungs-API.

Die Protokollbezüge sind [ETSI EN 302 663 V1.3.1, Abschnitt 4.3.3](https://www.etsi.org/deliver/etsi_en/302600_302699/302663/01.03.01_60/en_302663v010301p.pdf), [ETSI EN 302 636-4-1 V1.3.1, Abschnitt 9.2.2](https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.03.01_60/en_3026360401v010301p.pdf) und [RFC 9542, Abschnitt 3](https://www.rfc-editor.org/rfc/rfc9542.html#section-3). Diese Quellen begründen LLC/SNAP und EtherType; daraus folgt keine Gültigkeit des nachfolgenden Pakets.

## Verbindung zum bisherigen RX-Parser

Das normale Cisco-8006-Layout belegt lediglich die Transportnutzbytes ab D+`80`. Ihre Identität als MPDU oder PSDU einschließlich FCS ist weiterhin offen. Der neue Classifier wird deshalb nicht automatisch an reale Cisco-Nutzbytes angebunden.

Der Integrationstest konstruiert ausdrücklich eine eigene 8006-Hülle mit einer synthetischen MPDU. Er parst die Hülle, kopiert die vollständigen Nutzbytes und prüft anschließend die enthaltene FCS. `nf_rx_snapshot_copy_prefix` bleibt unverändert: Auch eine gekürzte Präfixkopie liefert erfolgreich `NF_RX_OK`. Vor der Klassifikation muss deshalb `copied == view.payload_length` gelten. Der Test weist die um ein Byte zu kleine Kopie gesondert aus.

Der ältere OFDM-Callback `nf_rx_packet_callback(context, packet, psdu_including_fcs)` im Archiv 3.300 hat einen anderen Vertrag: FCS-geprüfte PSDU, nur während des Callbacks gültig. Weder dieser Vertrag noch der neue Classifier beweisen einen sicheren Live-Kopierpunkt im Cisco-Treiber. [Pufferbesitz und Kohärenzgrenzen](RX-OWNERSHIP.md) gelten weiter.

## Ausgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| Unveränderter Snapshot-Selbsttest | 14.132 CHECKs unter Windows und im PPC-Modell |
| Unveränderter Layout-Selbsttest | 2.085 CHECKs unter Windows und im PPC-Modell |
| Neuer MPDU-/SNAP-/FCS-Selbsttest | 1.019 CHECKs unter Windows und im PPC-Modell |
| Summe je Ausführungsart | 17.236 synthetische C-CHECKs |
| Zusätzliche PPC-Eingabegrenzen | 168 Fälle; beide MAC-Header und beide FCS-Formate |
| Ungerade Modellzugriffe | 0 im erfolgreichen Lauf |
| ABI-Sentinels je Modellaufruf | r2, r13..r31, SP und CR2..4 erhalten |
| Native Rückgabekontrolle | CHECK-Zähler als Exitcode; separater Kontrollbuild mit Exitcode 17 |
| Erhaltene Exportbasis | 256 Dateien frisch längen-/SHA256-geprüft, 0 Abweichungen |

Die neue Testreihe umfasst alle 256 FC-Lowbytes und alle 256 Flagbytes, Fragmentnummern 1..15, QoS-TIDs, Aggregation/Mesh, SNAP/OUI, falsche EtherTypes, vertauschte FCS-Bytes, jeden einzelnen Bitfehler der festen 42-Byte-Fixture, Ausgabealiase und unveränderte Fehlerausgaben. Die feste FCS `1081f531` für 38 Datenbytes ist zusätzlich mit der unabhängigen Implementierung `node:zlib.crc32` gebunden.

Bei den 168 zusätzlichen Modellfällen ist ausschließlich die angegebene Eingabelänge als lesbarer Bereich gemappt; bei Länge 0 gibt es überhaupt kein Eingabemapping. Ein Zugriff hinter das deklarierte Ende würde den Lauf abbrechen. Das eigene PPC32-Modell ist weiterhin keine unabhängig validierte CPU-Emulation und bildet keine IRQ-, Cache-, DMA- oder RF-Hardware nach. Diese ABI-Prüfung betrifft die C-Testaufrufe, nicht einen neu gebauten Bootmonitor-Wrapper.

Die erste Testfassung wurde wegen 1.562 ungerader Modellstores durch zusammengefasste Fixture-Zuweisungen verworfen; die vorhandenen Windows-Tests lieferten Exit0 und CHECK-Zähler1019. Der Produktionsdecoder las bereits byteweise. Die Testschreiber verwenden nun explizite volatile Bytezugriffe; [Korrekturbeleg](../evidence/offline-test-correction-3.301.json) und fehlgeschlagene Läufe bleiben getrennt erhalten. [Vollständiger erfolgreicher Build-/Testbericht](../evidence/offline-tests-3.301.json).

## Nachrechnen

Erforderlich sind Windows, Node.js mit `node:zlib.crc32` und der bereits verifizierte Zig-Compiler 0.13.0. Der ausgeführte Lauf verwendete Node 26.13.1. SHA256 der Compilerdatei: `2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84`.

Aus der Repositorywurzel:

```powershell
node src/analysis/run_offline_3_301.mjs --zig "PFAD\zu\zig.exe" --out .build/mein-neuer-lauf
```

Der Ausgabeordner darf noch nicht existieren. Quellen und historische Artefakte werden nicht überschrieben. Caches, Windows-Testprogramme, PPC-Objekte, ELF-Dateien und Bericht entstehen im neuen Ausgabeordner. Es wird kein bootfähiges AP-Image erzeugt. Der Runner benötigt weder vollständige Cisco-Originalimages noch private Zugangshilfen. Historische Buildskripte behalten ihre ursprünglichen Archivpfade; der neue Runner verwendet direkt die Repositoryquellen.

## Inventarkorrektur und nächster Schritt

Das erhaltene Inventar 3.300 trägt noch die veralteten Felder `last_frozen_checkpoint=3.272` und `checkpoint_count=59`. Sein Manifest und seine Kette ergeben dagegen **59 Vorgänger plus 3.300, also 60 Gesamtcheckpoints**. Die neue Prüfung korrigiert diese Interpretation separat. Das ursprüngliche Inventar und alle Snapshotbytes bleiben unverändert. Arbeitsstand 3.301 ist eine Ergänzung mit eigenem Commit, kein neuer vollständiger Archivcheckpoint.

Fünf spezialisierte Unteragenten arbeiteten ausschließlich lesend; der Hauptagent implementierte und integrierte. Der unabhängige Reviewumfang ist [separat dokumentiert](../evidence/independent-review-3.301.json). Er ersetzt keine unabhängige Prüfung sämtlicher historischer Firmwarepfade.

Als nächster Offline-Schritt sind GN-Header und Sicherheitsumschläge anhand ausdrücklich typisierter Kopien getrennt zu behandeln. Parallel bleiben die ursprüngliche Done-Publikation, tatsächlicher P/D-Besitz und Cache-/DMA-Synchronisation zu verfolgen. [RF-Nachweismatrix](RF-EVIDENCE.md). Letzte eigene native AP-Ausführung bleibt 3.298; vollständige Original-Recovery bleibt 3.299b. Kein funktionsfähiger OpenTraffic-Funkempfänger.
