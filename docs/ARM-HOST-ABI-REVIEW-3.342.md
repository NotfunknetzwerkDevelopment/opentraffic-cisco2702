# ARM-Statusfelder sind keine Host-Snapshot-Eingabe, 3.342

Der unabhängige Radio-/Adapterreview bestätigt die neue Grenze: `NF_ARM_RX_STATUS_FIELDS_MATCH` bedeutet nur, dass die kopierten Längenfelder übereinstimmen und höchstens 2000h betragen. Die 20-Byte-Ausgabe ist weder eine kopierte Frameansicht noch die 28-Byte-Hostview `nf_rx_view`. Ein direkter Anschluss an den normalen 8006-Hostparser wäre falsch.

## Zwei verschiedene Eingabeverträge

| Eigenschaft | Neuer ARM-Statusdecoder | Bestehender normaler 8006-Hostparser |
| --- | --- | --- |
| Slot | 8 Bytes: LE32-Status, danach numerische ARM-Frameadresse. Nichtready benötigt nur 4 Bytes. | 4-Byte-LE32-Hosttoken, getrennte aufgezeichnete Before-/Afterwerte. |
| Adresse | `arm_frame` bleibt Metadatum; kein BUSbias oder numerisches Dereferenzieren. | Token minus 20000000h ergibt die numerische CPU-Adresse innerhalb der erklärten Snapshotkopie. |
| Benötigte Daten | Ein Fenster mit genau 2 Bytes bei `arm_frame+60h` kann genügen. | Mindestens 128 Bytes Cisco-Transportpräfix und die gesamte erklärte Wirelänge müssen im Snapshot liegen. |
| Länge | `(status>>4)&FFFFh == LE16[frame+60h]`, dann ≤2000h. Auch 0 und 1 bestehen. | Wirelänge ≥128; keine eigene Obergrenze 2000h. Vollständige Snapshotspanne erforderlich. |
| Marker | BE32[frame+40h] wird nicht gelesen. | ECECECEC/0000ECEC bei D+40h werden abgewiesen. |
| Ausgabe | 5 numerische u32: Status, ARM-Adresse, beide Längen, Offset des kopierten Längenfelds. | 7 u32 mit Profil, CPU-Adresse, Snapshotoffset, Wirelänge und Bodyoffset/-länge ab D+80h. |
| Return 0/1 | FIELDS_MATCH / NOT_READY. Bei NOT_READY keine gültige Ausgabeview. | OK / EMPTY. Leerer Hosttoken ist eine andere Bedingung. |

Die geprüften Produktionsquellen sind [ARM-C](../src/rx/notfunk_arm_rx_status.c), [ARM-Header](../src/rx/notfunk_arm_rx_status.h) und der unveränderte [Hostparser](../src/rx/notfunk_rx_snapshot.c). `length_copy_offset` bezeichnet den Index des zwei Bytes langen Längenfelds im Kopiefenster. Er ist kein Header-, Frame- oder Nutzdatenbeginn. Auch die C-Struktur aus fünf u32 ist kein definiertes Wireformat; A32-, PPC- und Hostspeicherordnung dürfen nicht durch bloßes Kopieren der Struktur gleichgesetzt werden.

## Konkrete Klassifikation statt impliziter Verbindung

Der neue gezielte Review kompiliert beide unveränderten C-Decoder gemeinsam für Windows64 und führt zusätzlich das ursprüngliche ARM-Präfix 1B15C..1B184 ausschließlich in eigenem RAM aus. 17 Fälle bestehen mit 85 nativen C-Assertions, 66 Reviewassertions und 162 Originalschritten. Die Originalquelle hat nur das 8-Byte-Slotobjekt und die 2 Längenbytes gemappt; Frame+40h/+54h/+62h/+80h sind nicht verfügbar. Kein MMIO-Abschluss.

- Gleiche Längen 0, 1, 97, 98 und 127 bestehen beim ARM-Feldvertrag. Der Hostparser weist sie als zu kurze normale Wirelänge ab. Die 128-Byte-Grenze ist ein Vertrag des Cisco-Hosttransportpräfixes, kein vom ARM-Längenguard bewiesener Mindest-MAC-Header.
- 8193 Bytes können den unabhängigen Hostparser bestehen, während ARM die Länge >2000h abweist. Die beiden Akzeptanzmengen sind deshalb nicht ineinander enthalten.
- Ein ARM-Ergebnis für 8192 Bytes besteht bereits mit einer 2-Byte-Kopie des Längenfelds. Weder ein 128-Byte-Präfix noch 8192 verfügbare Framebytes folgen daraus.
- Die beiden Sondermarker ändern das ARM-Feldergebnis nicht; der Hostparser weist sie ab. Der Nichtready-Fall ignoriert sämtliche Framefelder und ist kein Host-EMPTY-Beweis.

Ein falscher Anschluss wird nicht zuverlässig durch den alten Parser erkannt: Das ARM-Statuswort `A0100805` wurde im Test als Hosttoken fehlinterpretiert. Mit künstlicher Snapshotbasis `80100805`, 128 kopierten Bytes, Marker 0 und Wirelänge 128 liefert der unveränderte Host-C-Parser tatsächlich OK. Er gibt CPU-Adresse `80100805` aus, obwohl die unabhängige ARM-Frameadresse `61000000` lautet. Der Test behauptet keine solche reale Abbildung; er beweist, dass Parsererfolg den Domänenfehler nicht identifiziert.

Returncodes und Views müssen daher an ihren Eingabetyp gebunden bleiben. Numerische Gleichheit, ein FIELDS_MATCH-Ergebnis oder ein erfolgreiches erneutes Parsen machen aus einem ARM-Statuswort keinen Hosttoken. Die Before-/Aftergleichheit des alten Parsers würde auch keine temporale Stabilität, ABA-Freiheit oder Lease herstellen.

## Zulässige Adapterfolgerung

Die neue Ausgabe kann Diagnosefelder oder eine spätere Kopieranforderung beschreiben. Sie liefert allein **keine vollständige Eingabe** für `nf_rx_snapshot_parse`, OTSH-v1 oder einen MPDU-/PCAPNG-Export. Ein Adapter ist mit diesen fünf Wörtern noch unterbestimmt.

Vor einer solchen Verbindung fehlen eigenständige Voraussetzungen:

1. Eine vollständige exklusive unveränderliche Datenkopie mit nachgewiesener Spanne und Lebensdauer. Das zwei Bytes lange Längenfenster ersetzt sie nicht.
2. Eine belegte Abbildung der ARM-Adresse auf den tatsächlich verwendeten PPC-/Hostadressraum und eine belegte normale 8006-Transportansicht mit passenden Tokens/Markern. Bloßes Addieren von 20000000h ist kein Abbildungsbeweis und kann bei anderen 32-Bit-ARMadressen außerdem überlaufen.
3. Für einen anschließenden MAC-Export zusätzlich die tatsächliche Zusammensetzung und Verfügbarkeit der Header-/Bodybytes sowie eine ausdrückliche FCS-Deklaration. D+62h und D+80h, mögliche CRC-/FCS-Bits und Flag80 bei Frame+54h werden vom neuen Felderdecoder nicht geprüft. Ein normales 8006-Bodyview allein ist ebenfalls keine belegte vollständige MPDU.

Liegen später unabhängig ein gültiger vollständiger normaler 8006-Snapshot und die zugehörigen Hostmetadaten vor, kann der vorhandene Hostparser diese eigene Eingabe erneut prüfen. Das wäre eine zusätzliche typisierte Prüfung, keine automatische Übersetzung des neuen ARM-Outputs. Ein produktiver Adapter oder neuer Export wurde hier nicht implementiert.

## Reproduktion und Beleg

```powershell
node src/analysis/review_arm_host_domains_3_342.mjs --arm ../cisco2702-main-8006 --zig C:/Users/cler/Cisco2702-Backup/offline-analysis-20261116/tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/arm-host-domains-3.342/NEW --report -
```

Der neue Buildordner darf noch nicht existieren. Alle generierten C-/Compiler-/Cachedateien bleiben dort im Projekt. Der Schlussbeleg `evidence/arm-host-domains-final.3.342.json` hat SHA256 `25a93583e79bc947710e7f9ac87c4d6db94e0bad0521c2b0cd03aa5628845897`. Er bindet die endgültigen ARM-C/Headerhashes `f9c8b620aaacb111fa8071cca613da695b8572f0a4df5980891e44211c154ab6` und `5500b5105c2dbd25db9fb3cbbd3898daf15acd5c0968aae87f0b9c8d2f77746d`. Die native 64-Bit-Prüfung ersetzt keinen separaten A32-/PPC-ABI-Review.

Der erste Buildversuch A wurde während laufender Änderungen an den neuen C-Quellen ausgeführt. Die Nachlauf-Hashprüfung verweigerte deshalb korrekt einen Schlussbeleg. Nach der Stabilmeldung des Autors bestand der gezielte neue Versuch B; Arbeitsordner und erstes Testprogramm bleiben erhalten. Bei Nicht-Erfolgsresultaten enthalten die Review-JSON-Ausgabefelder Platzhalter, keine gültigen C-Views; NOT_READY ignoriert seine Framefelder.

Keine Hardware, COM15, Netzwerk-, Firmware-, RF-, Neustart- oder Pushaktion. Keine bestehende Produktionsquelle oder eingefrorene Datei wurde durch diesen Review verändert. FIELDS_MATCH belegt keine zeitliche Kohärenz, Lease, echte RF-Herkunft, 5900MHz/10MHz oder erfolgreiche Weiterleitung.
