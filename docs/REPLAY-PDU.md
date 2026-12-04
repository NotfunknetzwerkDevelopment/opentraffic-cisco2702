# OTSH-Replay mit ausdrücklich gewähltem ITS-Profil – Stand 3.327

Ein neues Offline-Werkzeug verbindet das bestehende OTSH-Replay mit dem eigenen ITS-Rohkopfleser aus3.325. Es verarbeitet gespeicherte eigene Recorddateien, liest den Header nur bei ausdrücklich gewähltem Profil und liefert eine zusätzliche Rohansicht. Die alten C-Decoder, die Replay-API3.311 und das OTSH-v1-Dateiformat bleiben bytegleich.

## Beispiel aus dem Repository

Das beigefügte synthetische Record und beide gesicherten eigenen Modell-ELFs laufen mit Node.js:

```powershell
node src/analysis/replay_snapshot_pdu_3_327.mjs --elf firmware/offline-tests/snapshot-shb-3.310.elf --pdu-elf firmware/offline-tests/its-pdu-header-3.325.elf --pdu-profile cdd-1.3.1-uper --input evidence/synthetic-pdu-record-3.327.otsh --out -
```

Das [Beispielergebnis](../evidence/pdu-record-replay-example-3.327.json) enthält rohe Version2, ID2, StationID25209855 und Bodylänge0. Diese Muster stammen aus einem synthetischen Test und validieren keine CAM-Nachricht. Ein neuer lokaler Dateipfad statt `-` schreibt das vollständige Ergebnis exklusiv neu; sein Verzeichnis muss bereits im Repository existieren.

| Eigener Decoder | Byteumfang | SHA256 |
| --- | --- | --- |
| Snapshot-/SHB-ELF3.310, nun zusätzlich archiviert | 83060 | ea0b2005119c7f271ab39af716373fe29e0d30678e86c35bd968c6cbb5b6803a |
| ITS-PDU-ELF3.325, unverändert | 79092 | 8925214a376f3e6341723e84a015c723f5582fdb8fc1c91c93db1edb8e8b6266 |

Die zusätzlichen Archive sind eigene freestanding Modelltests. Sie sind keine neuen AP-Bootimages. Es wurde kein neuer Compilerbuild benötigt.

## Explizites Profil und getrennte Ergebnisse

`--pdu-profile cdd-1.3.1-uper` ist Pflicht. Weder BTP-Port noch Version/ID wählen das Profil automatisch. OTSH bleibt Version1; seine reservierten Felder werden nicht umgewidmet. Ein fehlendes oder unbekanntes Profil ist ein Aufruffehler.

Die neue Ausgabe enthält das alte Resultat unverändert unter `snapshot_replay`. Unter `its_pdu_header` folgen Profildeklaration, Decoderhash, rohe Version/ID/StationID, Bodyspanne und eigene Modellmetadaten. Nachrichtenbody, Signaturen, Identität und Frische werden nicht validiert. Die Quellen- und Herkunftsfelder des alten Replay werden nicht aufgewertet.

| Feld | Bezug |
| --- | --- |
| snapshot_replay.application.offset_snapshot | Anfang des Snapshotteils, ohne48Byte-OTSH-Dateiheader |
| snapshot_replay.application.offset_mpdu | Anfang der vollständigen Scratch-MPDU |
| its_pdu_header.body_offset_application | Anfang der eigenen Appkopie; beim Profil stets6 |
| its_pdu_header.body_bytes | verbleibende rohe Bytes, ohne Interpretation |

Null bis fünf Appbytes können ein gültiges GN/BTP-Paket sein. Das neue Werkzeug meldet dann die spätere Fehlerstufe `its_pdu` mit C-Status−502; der frühere GN/BTP-Erfolg wird nicht rückwirkend geändert. Sechs Appbytes liefern einen Header mit leerem Body. Die neue CLI gibt ein Ergebnis erst nach beiden erfolgreichen Decodern aus.

## Kopien, Artefakte und Modellgrenzen

Der Adapter begrenzt den Eingabebuffer und kopiert ihn privat. Das alte Replay dekodiert diesen Record frisch und berechnet den Appdigest aus seiner tatsächlichen Scratchkopie. Eine zweite eigene Appkopie wird aus derselben privaten Recordspanne gewonnen und gegen Recordhash, Grenzen und diesen Digest abgeglichen. Sie ist keine herausgereichte alte Scratchreferenz und kein Generationstoken.

Das PDU-Modell mappt ausschließlich diese Appkopie als RO und eine frische24-Byte-Ausgabe als RW. Beide ELF-Handletypen besitzen eigene private WeakMaps; sichtbare eingefrorene Metadaten können die Handles nicht nachbilden. Beide Modellräume entstehen neu. Snapshot- und PDU-Budget sind getrennt auf höchstens10000000 beziehungsweise10000 Schritte begrenzt.

Alle Dateizugriffe übernehmen die bisherigen Grenzen für lokale reguläre Repositorydateien. Erfolg wird auf stdout oder in eine neue Datei geschrieben; Fehler bleiben auf stderr und erzeugen keine Teilausgabe. Die CLI verwendet Exit0 für Erfolg,1 für C-Decodierfehler,2 für Aufruf-/Record-/Dateifehler und3 für Artefakt-/Modellfehler. Ein zu großes vertauschtes ELF kann bereits am Dateilimit scheitern, bevor ein Hashvergleich erreicht wird.

## Gefundene und behobene SharedBuffer-Grenzen

Der Review zeigte zwei konkrete Lücken in der ersten neuen Adapterfassung: `instanceof SharedArrayBuffer` übersah Buffer aus einem fremden JavaScript-Kontext. Eine spätere reine Brandprüfung der gewöhnlichen Eigenschaft `input.buffer` ließ sich durch eine eigene Eigenschaft verdecken.

Die Schlussfassung bindet deshalb den intrinsischen TypedArray-buffer-Getter und prüft dessen tatsächlichen Backingstore mit `util.types.isSharedArrayBuffer`. Eigene Getter werden dabei nicht ausgeführt. Dieses Verfahren ist durch die [ECMAScript-Gettersemantik](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-get-%typedarray%.prototype.buffer) und die [Node.js-Typprüfung](https://nodejs.org/api/util.html) begründet und mit eigenen, fremden und überschatteten SharedBuffer-Fällen geprüft. [Korrekturen und erhaltene Vorstände](../evidence/replay-pdu-corrections-3.327.json).

Diese Korrektur gilt für den neuen Adapter. Die direkte historische JavaScript-API3.311 behält ihre damalige `buffer`-/`instanceof`-Prüfung; ihre Dateien wurden nicht rückwirkend geändert. Eine tatsächlich parallele Mutation, ein Hardware-DMA oder eine Live-Lease wurde nicht getestet.

## Reproduzierbare Tests

```powershell
node src/analysis/check_pdu_record_replay_3_327.mjs firmware/offline-tests/snapshot-shb-3.310.elf firmware/offline-tests/its-pdu-header-3.325.elf .build/repro-3.327
```

Der Ausgabeordner muss neu sein. Node26.13.1 prüft **19 Positivfälle,43 erwartete Abweisungen und neun CLI-Fälle mit196 Assertions**. Die Grundmatrix umfasst Data/QoS × FCS × BTP-A/B × App6/9; Quellenlabels sind dabei an BTP gekoppelt. Weitere Fälle prüfen unbekannte Rohwerte, Quellenänderung nach Rückkehr und einen gewöhnlichen Buffer mit werfendem eigenem Getter.

Gezielte Negativfälle prüfen App0..5, FCS-/GN-Abbruch vor dem Kopfleser, Profilpflicht, private Handles, ELF-Größe/Hash, getrennte Budgets und SharedBuffer-Grenzen. CLI-Fehler prüfen zusätzlich die unveränderten C-Statuswerte und das Fehlen einer Ergebnisdatei. Bestehende Ergebnisdateien bleiben bytegleich.

**66248 Snapshot- und988 PDU-Schritte** sind die Summe ausschließlich der19 erfolgreichen neuen Ketten. Zusätzliche alte Vergleichsaufrufe, Abweisungen, Budgettests und CLI-Wiederholungen sind darin nicht enthalten. [Schlussbericht](../evidence/pdu-record-replay-3.327.json), [Erstbericht](../evidence/pdu-record-replay-initial-3.327.json), [unabhängiger Review](../evidence/independent-review-3.327.json).

Die Dokumentation entstand nach dem Test. Der unveränderte Testbericht bewahrt die damaligen vier laufenden Dokumenthashes; die [frische Erhaltung](../evidence/preservation-3.327.json) bindet deren neuen Stand separat. Alle übrigen Erhaltungsfelder stimmen überein. 16 unveränderliche Dateien plus vier historische Dokumentversionen aus3.326, sämtliche älteren Belege,256 Exporte und60 Gesamtcheckpoints bleiben erhalten. Kein neuer Gesamtcheckpoint oder nativer AP-Test; letzter eigener AP-Lauf3.298, vollständige Original-Recovery3.299b. Online-Primärrecherche erlaubt; lokale Tests ohne Netzwerk. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Echter Empfang,5900MHz/10MHz, physischer Sampletakt und Livebesitz bleiben unbelegt.
