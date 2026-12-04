# Offline-Arbeitsstand 3.309: vollständige Snapshotkopie bis GN/BTP

Die vorhandenen eigenen C-Funktionen sind erstmals in dieser Testkomposition verbunden: Snapshot frisch parsen, vollständige Kopie verlangen, tatsächliche Zielbytes übernehmen und die kombinierte ITS-/GN-Funktion frisch aufrufen. **Acht synthetische Positivkombinationen bestehen bis zu den tatsächlich verglichenen Anwendungsbytes.** Es wurde kein Produktionsadapter oder Livehook ergänzt.

Jede Fixture deklariert ausdrücklich `payload_kind=ieee80211_mpdu` und genau `NF_ITS_MPDU_WITH_FCS` oder `NF_ITS_MPDU_WITHOUT_FCS`. Diese Annahmen stammen aus der selbst erzeugten Fixture, nicht aus Cisco-Profil, Marker 0, Modus 0 oder erfolgreichem Snapshotparse. Eine reale Cisco-MPDU-Zuordnung bleibt unbewiesen.

## Gates zwischen den vorhandenen Funktionen

1. Fehlender oder unbekannter MPDU-/FCS-Vertrag stoppt die Test-Orchestrierung vor jedem C-Aufruf.
2. `nf_rx_snapshot_parse` muss OK liefern. Auch `NF_RX_EMPTY=1` bricht die Kette ab.
3. Die Zielkapazität muss mindestens der frisch gelesenen Nutzdatenlänge entsprechen.
4. `nf_rx_snapshot_copy_prefix` muss OK **und** `copied == view.payload_length` liefern. Ein alter Zählerwert darf einen Fehler nicht überdecken.
5. Nur die tatsächlich aus dem Modellziel gelesenen Bytes gehen an `nf_its_g5_shb_decode`. Es wird kein zweites Exemplar aus den ursprünglichen JS-Fixturebytes neu aufgebaut.

Parse und Copy verwenden dieselbe durchgehend schreibgeschützte Snapshotregion. Die View ist nach Parse ebenfalls schreibgeschützt. Die ELF-Artefakte liegen beide bei `40000000`; deshalb laufen Snapshot und ITS/GN nacheinander in **getrennten Modellräumen**. Der zweite Raum enthält ausschließlich die exakt kopierte MPDU als neue RO-Eingaberegion, nicht den Snapshotquellraum. Ein Reservebyte hinter dem Kopierziel wird nicht weitergereicht.

Diese Sequenz beschafft keine Lease oder Generationsidentität. Sie setzt die exklusiven unveränderlichen eigenen Kopien bereits voraus und prüft nur ihre vertragsgemäße Verarbeitung. Die in 3.308 nachgewiesene View-Grenze bleibt bestehen.

## Positivfälle und Offsets

Die acht Fälle kombinieren Data/QoS-Data, FCS vorhanden/ausdrücklich ohne Trailer und BTP-A/B. Jede Anwendung besteht aus sechs erkennbaren eigenen Bytes. Node `zlib.crc32` berechnet die vorhandene FCS unabhängig von der eigenen C-Bitrechnung.

| Bezug | Data | QoS-Data |
| --- | --- | --- |
| GN-Beginn relativ zur MPDU | 32 | 34 |
| Anwendung relativ zum GN-Beginn | 44 | 44 |
| Anwendung relativ zur MPDU | 76 | 78 |
| Anwendung relativ zum Snapshot bei Nutzbeginn 128 | 204 | 206 |

Die Testkette prüft die tatsächlichen Anwendungsbytes sowohl im zweiten Modellraum als auch an der zugehörigen Snapshotposition. BTP-Zielport, Quellport beziehungsweise Zielportinformation, Lifetime-Rohdekodierung und FCS-Status werden zusätzlich geprüft. LPV, Anwendungssyntax, Frische, Signaturen und CAM/DENM werden dadurch nicht validiert.

Bei `WITHOUT_FCS` bleibt `fcs_verified=0`. Das heißt weder Hardwareprüfung noch nachgewiesene Entfernung eines realen Trailers. Bei `WITH_FCS` bestätigt 1 ausschließlich den Software-CRC-Vergleich der übergebenen synthetischen Bytes; FCS ist kein Herkunfts- oder Authentizitätsnachweis.

## Negative Abbrüche

| Fälle | Ergebnis und Grenze |
| --- | --- |
| Vier fehlende/ungültige Fixtureverträge | Hoststopp vor allen C-Aufrufen |
| Instabiler Slot, leerer Slot, Sondermarker, abgeschnittener Snapshot | Bestehende Parsecodes −3/1/−7/−5, kein Copy/Decode |
| Kapazität 0 oder N−1 | Hoststopp vor Copy/Decode |
| Erfolgreich angeforderter Teilpräfix 85/86 Byte bei ausreichend großem Ziel | Copy OK, aber keine vollständige Kopie und kein Decode |
| Copyalias mit altem Zähler 86 | Copy −8; auch die scheinbar vollständige alte Länge öffnet das Gate nicht |
| Falsche FCS, gesicherte GN-Hülle, falsche FCS-Deklaration, falsche GN-Länge | Vorhandene ITS-/GN-Fehler, gesamte 96-Byte-Decodeausgabe erhalten |

Die Hoststufen sind Zustände des Tests, keine neuen Produktionsfehlercodes. Eine Decodeablehnung macht eine zuvor erfolgreiche Bytekopie nicht rückgängig. Bei Parse-/Copyfehlern werden die jeweiligen Fehlerausgaben geprüft; bei Decodefehlern bleibt das komplette Decodeobjekt unverändert.

Die feste Fixture mit echter FCS, aber Deklaration „ohne FCS“, ergibt GN-LENGTH −307. Die Fixture ohne Trailer mit Deklaration „mit FCS“ ergibt FCS −206. Daraus folgt keine automatische Formaterkennung. Bei der gesicherten Hülle wird die FCS nach der GN-Änderung korrekt neu berechnet; der Decoder weist sie dennoch mit SECURED −303 ab.

## Nachbau und geprüfter Umfang

**25 Kettenfälle, 169 Assertions, 49 eigene C-Modellaufrufe und 44.601 PPC-Schritte bestehen.** Die unabhängige Spur bestätigt 21 Parse-, 15 Copy- und 13 kombinierte Decode-Einstiege; alle 13 Handoffs enthalten exakt die tatsächlichen vollständigen Copyzielbytes. r2/r13..31, SP und CR2..4 bleiben erhalten, null ungerade Modellzugriffe.

```powershell
node src/analysis/check_snapshot_gn_chain_3_309.mjs "PFAD\zum\snapshot.elf" "PFAD\zum\gn-shb.elf" "NEUER-BELEG.json"
```

Node 26.13.1 aus der Repositorywurzel; `-` als Ausgabe prüft ausschließlich lesend. Die eigenen unveränderten 3.302-Artefakte sind gegen den erhaltenen Testbericht gebunden:

| Artefakt | Byte | SHA256 |
| --- | --- | --- |
| snapshot.elf | 73.804 | `a2299a567e153d41b9cf6cdbe9020585639810a157351fb0cd41b31c950d0649` |
| gn-shb.elf | 82.900 | `e71eb10f6e5027a17a5a0d0ab0efccc4b14d26d08a1007f2ce3169213cd04ec4` |

Für einen frischen ELF-Nachbau den unveränderten Runner 3.302 mit Zig 0.13.0 und neuem Ausgabeordner verwenden. Hier wurden weder Produktions-C noch Engines geändert oder die historischen Selbsttests neu ausgeführt. Die neue Prüfung führt ausschließlich gezielte C-Funktionsaufrufe im vorhandenen eigenen PPC-Modell aus, nicht nativ auf Windows oder dem AP.

[Kettenbericht](../evidence/snapshot-gn-chain-3.309.json) · [unabhängiger Review](../evidence/independent-review-3.309.json) · [Erhaltung](../evidence/preservation-3.309.json).

Alle 60 Gesamtcheckpoints, 256 Exportdateien und bisherigen Ergänzungen bleiben erhalten. Kein COM15-/Hardwarezugriff, Firmwaretransfer, AP-Neustart oder Push. Letzte eigene native AP-Ausführung 3.298, vollständige Original-Recovery 3.299b. Reale Statusherkunft, sichere Livekopie, Cache/DMA, hohe Speicherbereitschaft, RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
