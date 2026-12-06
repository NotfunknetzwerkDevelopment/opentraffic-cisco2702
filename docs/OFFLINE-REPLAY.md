# Offline-Arbeitsstand 3.311: eigener OTSH-Dateidecoder

Ein einzelner lokaler OTSH-Record lässt sich jetzt mit der unveränderten eigenen C-Schnittstelle aus 3.310 im PPC-Modell dekodieren. Der Dateidecoder verlangt explizite MPDU-/FCS-Deklarationen, erzeugt eigene Modellpointer und veröffentlicht JSON erst nach vollständigem C-Erfolg. Der Anwendungsdigest stammt aus den tatsächlich kopierten Scratchbytes. Es gibt keine Liveanbindung.

OTSH ist ein **eigenes Testdateiformat**, keine Cisco-, pcap- oder ITS-Capture-ABI. Auch `source_kind=synthetic` ist nur ein ungeprüftes Aufruferlabel. Erfolgreicher Decode, Recordhash, Apphash und Software-FCS bestätigen keine Aufnahmeherkunft, Authentizität, Frische oder reale Funkdaten.

## OTSH v1

Der Header umfasst genau 48 Byte. Alle Zahlenfelder sind unsigned Little-Endian; die vier Magicbytes sind exakt `4f 54 53 48`. Die Tokenfelder bleiben rohe LE32-Bytes für den vorhandenen Snapshotparser.

| Offset | Byte | Inhalt |
| --- | --- | --- |
| 0 | 4 | Magic `OTSH` |
| 4 | 2 | Version 1 |
| 6 | 2 | Headergröße 48 |
| 8 | 4 | Snapshotprofil `0x8006` |
| 12 | 4 | Payloadart 1: ausdrücklich als vollständige IEEE-802.11-MPDU deklariert |
| 16 | 4 | FCS-Vertrag: 1 mit Trailer, 2 ohne Trailer |
| 20 | 4 | numerische CPU-Basis des Snapshotvertrags |
| 24 | 4 | Vorher-Token, roh LE32 |
| 28 | 4 | Nachher-Token, roh LE32 |
| 32 | 4 | Snapshotgröße n, 1 bis 65.536 |
| 36 | 4 | Quellenlabel: 1 `synthetic`, 2 `unverified`; beide ungeprüft |
| 40 | 4 | reserviert, muss 0 sein |
| 44 | 4 | reserviert, muss 0 sein |
| 48 | n | eigene unveränderliche Snapshotbytes |

Die Datei muss exakt `48+n` Byte lang sein: ein Record, kein Nachlauf und keine automatische Erkennung einer anderen Byteordnung. 65.584 Dateibytes und 65.536 Snapshotbytes sind Ressourcenlimits dieses Werkzeugs, keine RF-MTU oder unterstützte Empfangsgröße. Das maximale synthetische Beispiel enthält 65.535 Wirebytes einschließlich des 128-Byte-Snapshotpräfixes und 65.327 Anwendungsbytes.

CPU-Basis und Tokens sind ausschließlich numerische Parsermetadaten. Keine Dateiwerte werden als Host- oder Modellpointer verwendet. Request und Ergebnis werden separat als PPC-BE32-Strukturen erzeugt beziehungsweise gelesen. Snapshot-, Token- und Requestregionen sind im Modell nur lesbar; jeder Aufruf erhält neue Scratch- und Ergebnisbereiche. Geteilte `SharedArrayBuffer`-Eingaben werden abgewiesen, normale Eingaben vor Verwendung kopiert.

## Aufruf und Ergebnis

```powershell
node src/analysis/replay_snapshot_3_311.mjs --elf .build/offline-3.310-e/snapshot-shb.elf --input .build/mein-3.311-test/positive-0-0-1-1.otsh --out .build/mein-3.311-ergebnis.json
```

`--out -` schreibt ausschließlich das erfolgreiche JSON nach stdout. Eine neue Ergebnisdatei wird exklusiv angelegt; vorhandene Dateien werden erhalten. Der Elternordner muss existieren. `--help` zeigt den Aufruf ohne Decoderlauf.

Eingaben, eigenes ELF und Ausgaben sind lokale reguläre Dateien innerhalb des Repositorys. Geräte-, UNC-, Stream-, laufwerkrelative und Symlinkpfade werden abgewiesen. Größenprüfung, begrenzte tatsächliche Lektüre, zusätzlicher EOF-Test und Metadatenvergleich verhindern unbegrenztes Einlesen; sie beweisen keine atomare Aufnahme bei konkurrierender Dateiveränderung. Der Vertrag setzt einen stabilen lokalen Arbeitsbereich voraus.

Das Werkzeug akzeptiert ausschließlich das eigene 83.060-Byte-ELF mit SHA256 `ea0b2005119c7f271ab39af716373fe29e0d30678e86c35bd968c6cbb5b6803a`. Abschnittsdaten und Symbole bleiben privat. Die Importfunktion `replayRecord` akzeptiert nur den gefrorenen Artefakthandle aus `loadReplayELF`; ein nachgebildetes Objekt oder anderes ELF reicht nicht. Pro Record gelten höchstens 10.000.000 Modellschritte. Das ELF wird ausschließlich im vorhandenen begrenzten Ganzzahlmodell ausgeführt, nicht nativ geladen.

Das JSON enthält Record-/ELFhash, deklarierte Quellenart und FCS-Form, numerische Snapshot-/Link-/GN-Felder sowie Anwendungsgröße, relative Offsets und SHA256. BTP-A hat `source_port`, BTP-B `destination_port_info`; das jeweils andere Feld ist `null`. Anwendungsrohbytes werden nicht exportiert. `software_fcs_verified=true` bestätigt nur die Software-CRC. `lifetime_ms_decoded` ist ein dekodierter Headerwert, keine reale Altersmessung. Quellen-, Hardware- und Livebesitzprüfung bleiben ausdrücklich `false`.

| Exit | Bedeutung |
| --- | --- |
| 0 | erfolgreicher Decode oder Hilfe |
| 1 | C-Abweisung; ursprünglicher `c_status` in stderr, einschließlich EMPTY=1 |
| 2 | Aufruf-, Pfad-, Dateilese- oder Recordfehler |
| 3 | falsche Artefaktbindung, Modellbudget-/Ausführungs- oder interner Fehler |

Bei Decodefehlern bleibt stdout leer und es entsteht keine Ergebnisdatei. stderr enthält ein getrenntes Fehlerobjekt. Ein später C-Fehler kann sein privates Scratch bereits verändert haben; es wird anschließend verworfen und weder Ergebnis noch Appdigest werden gelesen. Die API-Grenzen aus [3.310](OFFLINE-SNAPSHOT-API.md) bleiben erhalten.

## Reproduzierbare Prüfung

Node 26.13.1, neues Ausgabeverzeichnis im Repository, bereits hashgleiches eigenes 3.310-ELF:

```powershell
node src/analysis/check_record_replay_3_311.mjs .build/offline-3.310-e/snapshot-shb.elf .build/mein-3.311-test
node src/analysis/replay_snapshot_3_311.mjs --elf .build/offline-3.310-e/snapshot-shb.elf --input .build/mein-3.311-test/maximum-synthetic.otsh --out .build/mein-maximaler-decode.json
```

Falls das lokale ELF fehlt, beschreibt [3.310](OFFLINE-SNAPSHOT-API.md) den eigenen Build mit verifiziertem Zig 0.13.0. Nur das oben gebundene ELF wird akzeptiert; ein abweichender Build benötigt eine separate Prüfung. Die Testfixtures werden vollständig aus eigenem Code erzeugt, einschließlich unabhängiger Node-CRC. Bestehende Testordner werden nicht überschrieben.

| Prüfgruppe | Anzahl |
| --- | --- |
| Erfolgreiche C-Modellaufrufe | 19 |
| C-Abweisungen | 12 |
| Recordabweisungen | 21 |
| Ungeprüfte Artefakthandles | 3 |
| Modellbudgetfehler | 3 |
| Datei-/Pfadabweisungen | 15 |
| separate CLI-Fälle | 9 |
| Assertions | 244 |

Die 19 Erfolge umfassen die 16 Data/QoS×FCS×BTP-A/B×Quellenlabel-Kombinationen, leere Appdaten, die maximale numerische Fixture und einen frischen Erfolg nach Fehlern. **3.007.896 Schritte zählen nur diese 19 erfolgreichen direkten Modellaufrufe**, nicht C-Abweisungen, CLI-Wiederholungen oder den absichtlich abgebrochenen Budgetlauf. Schema-, Artefakt-, Modell- und C-Fehler bleiben getrennt. Die Pfadtests prüfen Namen ohne Geräte-I/O. Gleichzeitige Dateimutationen und sämtliche Symlink-Rennbedingungen werden nicht als vollständig getestet ausgegeben.

Fünf spezialisierte Agenten prüfen ausschließlich lesend. Zwei dabei gefundene Fehler der Vorfassung sind korrigiert: Windows-Doppelpunkt-/Laufwerkpfade und die zuvor ungebundene ELF-Importgrenze. [Korrekturen](../evidence/review-corrections-3.311.json), [Testbericht](../evidence/record-replay-tests-3.311.json), [unabhängiger Review](../evidence/independent-review-3.311.json), [Erhaltung](../evidence/preservation-3.311.json).

Die bestehenden C-Quellen, Engines, Diagnoseimages, 256 Exportsnapshots und 60 Gesamtcheckpoints bleiben unverändert; vier aktuelle Dokumente werden fortgeführt und ihre früheren Versionen aus Git geprüft. Keine neuen nativen C-Selbsttests oder AP-Images. Kein COM15-, Hardware- oder Netzwerkzugriff, keine Firmwareübertragung, kein Neustart oder Push. Letzter nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. Livebesitz, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
