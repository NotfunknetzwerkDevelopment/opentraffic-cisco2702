# Offline-Arbeitsstand 3.302: GN-SHB und BTP-A/B

Die neue Funktion `nf_gn_shb_decode` liest eine vollständige exklusive GN-Kopie. `nf_its_g5_shb_decode` verbindet sie mit dem bisherigen MPDU-/SNAP-/FCS-Classifier. Die Kette klassifiziert den Eingang bei jedem Aufruf neu; gespeicherte Link-Views werden nicht als Eingabe akzeptiert. Kein Live-Cisco-Adapter und kein AP-Image wurden ergänzt.

## Bewusst enges Protokollprofil

Grundlage sind [ETSI EN 302 636-4-1 V1.3.1, Abschnitte 9.6–9.8.4](https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.03.01_60/en_3026360401v010301p.pdf) und [ETSI EN 302 636-5-1 V2.1.1, Abschnitt 7](https://www.etsi.org/deliver/etsi_en/302600_302699/3026360501/02.01.01_60/en_3026360501v020101p.pdf). Der Decoder unterstützt GN-Version 1, explizit ungesicherte SHB-Pakete und BTP-A/B. Basic/Common/SHB umfassen 4/8/28 Byte. Zielport und zweites BTP-Feld sind BE16; bei A ist das zweite Feld Quellport, bei B Zielportinformation. GN+36..39 ist ein roher Medienwert und kein pauschal reserviertes Nullfeld.

Basic-NH 1 und RHL=MHL=1 sind eigene Profileinschränkungen. Normativ mögliche andere Varianten werden nicht allgemein für ungültig erklärt. Basic-NH 2 liefert bereits nach vier Bytes `NF_GN_SECURED`; ein Sicherheitsumschlag wird weder übersprungen noch als Klartext interpretiert.

Die GN-Payloadlänge muss exakt `bytes−40` entsprechen und mindestens vier BTP-Bytes umfassen. Nachlaufende Bytes werden nicht stillschweigend als Padding übernommen. Nur die dafür reservierten Headerbits müssen null sein. LPV bleibt ein opaker 24-Byte-Bereich; Positionen und DCC-Inhalte werden nicht geprüft. Lifetime wird numerisch in Millisekunden dekodiert, einschließlich 0, ohne Paketalter oder tatsächliche Frische festzustellen.

## Schnittstellen und Fehlervertrag

- `nf_gn_shb_decode(gn, bytes, out)`: numerische Metadaten und Offsets relativ zum GN-Anfang.
- `nf_its_g5_shb_decode(format, mpdu, bytes, out)`: Link-Metadaten relativ zur MPDU; enthaltene GN-Metadaten weiterhin relativ zum GN-Anfang. Der absolute Anwendungsanfang ergibt sich aus `link.network_offset + gn.application_offset`.

Die kombinierte Funktion prüft Ausgabealiase gegen die ganze MPDU einschließlich MAC/SNAP/FCS. Alle Zwischenresultate bleiben lokal; die Ausgabe wird erst nach vollständigem Erfolg geschrieben. Fehler erhalten das alte Ausgabeobjekt. Diese Ausgabe ist keine atomare Veröffentlichung an andere Threads. Exklusivität und Unveränderlichkeit müssen während des gesamten Aufrufs bestehen.

Alle Wirefelder werden byteweise gelesen. Numerische CPU-/Busadressen werden nicht dereferenziert. Der kombinierte Ausgabeblock verwendet feste Wortstores, damit der freistehende PPC-Build keine implizite `memcpy`-Abhängigkeit erhält. Der erste Linkversuch mit der ursprünglichen 96-Byte-Strukturzuweisung scheiterte genau daran; [Fehlversuch und Korrektur](../evidence/offline-test-correction-3.302.json) bleiben erhalten.

Die Ausgabe beschreibt **Struktur und Rohfelder**. Port 0 und leere Anwendungsdaten werden akzeptiert; das bestätigt keine Portregistrierung oder Facilities-Nachricht. FCS-Status bleibt getrennt. Weder FCS noch erfolgreicher GN-/BTP-Decode prüfen Signaturen, Absenderidentität, Position, Frische, CAM oder DENM.

## Ausgeführte Prüfungen

| Prüfung | Ergebnis je Ausführungsart |
| --- | --- |
| Unveränderte Snapshot-Suite | 14.132 C-CHECKs |
| Unveränderte Layout-Suite | 2.085 C-CHECKs |
| Unveränderte MPDU-Suite | 1.019 C-CHECKs |
| Neue GN-/BTP-Suite | 2.247 C-CHECKs |
| Summe unter Windows und jeweils im PPC-Modell | 19.483 C-CHECKs |
| Bisherige zusätzliche MPDU-Grenzfälle | 168 |
| Neue zusätzliche GN-/Kettengrenzfälle | 843 |
| Ungerade Modellzugriffe | 0 |

Die neue Suite prüft alle Basic- und Common-Nibbles, HT/HST-Werte, Flags, Lifetimewerte und Hopbytes sowie reservierte Bits, Längen, Portgrenzen, BTP-A/B-Unterscheidung, Aliase und unveränderte Fehlerausgaben. Ein Header mit BTP, aber ohne Anwendungsbytes, ist ausdrücklich abgedeckt. Die Integrationsfixtures enthalten unabhängig im Node-Guard berechnete FCS-Werte; auch eine FCS-korrekte gesicherte GN-Hülle wird abgewiesen.

Bei den neuen 843 Modellfällen sind Eingabe **und Ausgabe** exakt gemappt. Länge 0 hat kein Eingabemapping. Präfixe beider MPDU-Header und beider FCS-Verträge, manipulierte GN-Felder, Sicherheitsumschläge und direkte GN-Kopien werden separat geprüft. Der Fall mit 65.575 GN-Bytes prüft ausschließlich die numerische 16-Bit-Payloadgrenze. Er beweist keine zulässige GN-/ITS-G5-MTU oder übertragbare MPDU-Größe.

Die C-Modellaufrufe erhalten r2, r13..r31, SP und CR2..4. PPC32 bleibt ein eigenes begrenztes Ganzzahlmodell ohne Cache-/IRQ-/DMA-/RF-Emulation. Windows-C-Ausführung ist kein nativer AP-Test. [Build-/Testbericht](../evidence/offline-tests-3.302.json), [unabhängiger Review](../evidence/independent-review-3.302.json).

## Reproduzieren und erhaltene Basis

Aus der Repositorywurzel mit dem unveränderten verifizierten Zig 0.13.0 und Node 26.13.1:

```powershell
node src/analysis/run_offline_3_302.mjs --zig "PFAD\zu\zig.exe" --out .build/mein-neuer-gn-lauf
```

Der Ausgabeordner muss neu sein. Quellen, Caches und Compilerbindungen werden wie in 3.301 kontrolliert. Zusätzlich prüft der Runner das unveränderte Ergänzungsmanifest 3.301 und seine 22 aktuellen Artefakte. Die vier fortgeschriebenen Statusdokumente werden bytegenau aus Commit `8c9e6a48a4bcee65f84b5a577de372b43a2655c8` erhalten und separat gehasht. Alle 256 Exportdateien aus 3.300 bleiben unverändert. Keine pauschale Ausnahme für sonstige Dokumentation und keine Änderung eingefrorener Quellen.

## Metadaten sind kein Empfangsbeleg

Ein neuer statischer Audit bindet vier eigene OFDM-/SBC-Archivquellen über SHA256 und elf feste Anker. Im alten Decoder gehen nominelle 10/20 MS/s in Ergebnisbeschriftungen für Rate und CFO ein; physische Herkunft und Taktkalibrierung bleiben ausdrücklich 0. Auch SBC-Headerwerte und CRC erzeugen keine RF-Provenienz. Das ist eine statische Quellenprüfung, kein neuer IQ-Decodierlauf. Der maschinenlesbare Befund steht im Testbericht unter `nominal_provenance_audit`.

Arbeitsstand 3.302 ist eine weitere Ergänzung, kein vollständiger Gesamtcheckpoint. Die 60 Gesamtcheckpoints bis 3.300 bleiben erhalten. Letzter eigener nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. Echte RF-Daten, Live-Besitz, Cache/DMA, 5900 MHz/10 MHz und physischer Sampletakt bleiben unbewiesen. Nächster Schritt ist die getrennte Verarbeitung von Sicherheits- und Facilities-Schichten aus ausdrücklich typisierten Offline-Kopien; vor jeder Live-Anbindung bleibt der Cisco-Puffervertrag zu klären.
