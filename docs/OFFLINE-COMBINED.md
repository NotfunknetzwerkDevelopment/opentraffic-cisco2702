# Gemeinsamer Offline-C-Gesamttest – Stand 3.328

Ein neuer eigener C-Koordinator führt alle sechs bestehenden Selbsttests in einem gemeinsam gelinkten Programm nacheinander aus. **21.145 bestehende synthetische C-CHECKs pro vollständigem Lauf** bestehen unter Windows und im PowerPC-Modell. Dies sind erneut ausgeführte vorhandene Prüfungen, keine21.145 neuen unabhängigen Fälle oder Funkpakete.

Die bisherigen Decoder und Testdateien bleiben bytegleich und werden als getrennte Translation Units kompiliert. Der neue Weg verwendet den reinen Windows-Testentry und einen eigenen freestanding Modellentry. Der alte AP-Startup mit UART-/MSR-/Bootmonitorpfaden bleibt unberührt. Das neue ELF ist kein AP-Bootimage.

## Sechs echte C-Aufrufe

| Reihenfolge | Selbsttest | Erwartete CHECKs |
| --- | --- | --- |
| 1 | RX-Snapshot | 14132 |
| 2 | RX-Ringlayout | 2085 |
| 3 | ITS-G5-Klassifikation | 1019 |
| 4 | GN-SHB/BTP | 2247 |
| 5 | Snapshot-SHB-Kopie und Decoder | 447 |
| 6 | ITS-PDU-Rohkopf | 1215 |
| Gesamt | | **21145** |

Jede alte Suite setzt ihren Zähler selbst auf null. Der neue Koordinator verwendet deshalb einen eigenen lokalen Teilzähler je direktem C-Aufruf und eine getrennte Gesamtsumme. Er hält Sollzahl, beobachteten Zähler, Fehlerzeile und Teilzustand fest. Die Abschlussabfrage kopiert diese24Wörter als96Byte in eine eigene Ergebnisspanne.

Die Prüfreihenfolge wird im Modell an den tatsächlichen Suite-Einstiegen und den vom jeweiligen LR gebildeten Rückkehrpunkten verfolgt. Alle sechs Calls kehren wirklich zurück. Teilstatus0, erwartete Zähler, SP, r2/r13–31 und CR2–4 werden an jedem Call sowie am Gesamteinstieg geprüft. Keine C-Rückkehr wird vorgegeben.

Der Koordinator besitzt auch Fehler-/Zählerabweichungszweige mit Suite-/Fehlerkodierung. Diese sind bislang statisch geprüft; die erfolgreichen Gesamtläufe sind kein dynamischer Nachweis dieser Zweige. Ebenso wird der aktive Zwischenzustand1 nicht separat beobachtet. Dynamisch geprüft sind anfängliche NOBITS-Nullbytes und das finale Tableau mit Zustand4.

## Ein RAM über zwei Durchläufe

Das PPC-Modell erzeugt genau eine Speicherinstanz. Der Koordinator wird zweimal vollständig aufgerufen; nur die CPUregister werden je äußerem Einstieg neu gesetzt. Der Host lädt BSS, Stack oder Testbereiche zwischen den Läufen nicht neu. Die C-Suiten initialisieren ihre eigenen Daten weiterhin regulär, und der Koordinator setzt seine Ergebnistabelle und den Gesamtzähler zurück.

Beide Läufe bestehen mit je **7.620.068 Modellinstruktionen**. Die sechs beobachteten Suite-Schrittzahlen entsprechen ihren alten isolierten Läufen; der Koordinator benötigt175 zusätzliche Instruktionen. Die Ergebnisabfrage folgt separat und benötigt jeweils52 weitere Schritte. Diese Schrittzahlen sind keine physisch gemessenen CPU-Takte.

Windows-Erfolgs- und Zählerprogramme starten jeweils in eigenen Prozessen. Die Wiederverwendung desselben RAM betrifft ausdrücklich die zwei PPC-Modellläufe. Daraus folgt keine allgemeine Reentranz-, Parallelitäts-, beliebige Reihenfolgen- oder Generationseigenschaft.

## Speicher und Beobachtungsgrenzen

| Virtueller Bereich | Größe | Modellrechte und Zweck |
| --- | --- | --- |
| 40000000h | 44476Byte | RX, eigener C-Code |
| 4000B000h | 96Byte | RO, Konstanten |
| 4000C000h | 65676Byte | RW-NOBITS, anfangs null |
| 44000000h | 65536Byte | eigener Modellstack |
| 45000000h | 512Byte | Gesamtzähler, Query und Nachbarbytes |

NOBITS enthält den bestehenden statischen GN-Testpuffer mit65580Byte und die neue Ergebnisaufzeichnung mit96Byte. Dieser große Testpuffer bleibt im BSS und wird nicht auf den Stack verschoben. Code, Konstanten, BSS, Stack und Ergebnisbereich liegen getrennt; RO-Rechte werden erhalten.

Die größte beobachtete SP-Absenkung beträgt **2336Byte**, von4400FF00h bis4400F5E0h. SP-Grenzen werden nach jeder Hauptlauf-Instruktion geprüft. Das ist keine vollständige Messung sämtlicher Stack-Schreibadressen. Unterer64Byte- und oberer128Byte-Guard bleiben erhalten. Die Query wird über den bestehenden ABI-Helfer und abschließende Guards getrennt geprüft; ihre Schritte gehören nicht zum Hauptlaufzähler.

Ein [separater Abgleich](../evidence/combined-alignment-3.328.json) prüft29 Bedingungen zur16Byte-Ausrichtung der gespeicherten Anfangs-/Minimum-/Suiteentry-Werte und der bereits nachgewiesenen identischen Return-SPs. Er behauptet keine16Byte-Ausrichtung jedes Zwischenwertes.

Vollständige Endbytevergleiche bestätigen den Gesamtzähler und die96Querybytes sowie erhaltene Nachbarbytes in der512Byte-Spanne. Daraus folgt keine Store-Whitelist, kein Nachweis zwischenzeitlicher Unberührtheit und keine atomare Veröffentlichung.

## Nachbauen und Belege

```powershell
node src/analysis/run_offline_3_328.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out .build/repro-3.328
```

Der Ausgabeordner muss neu sein. Verwendet werden Node26.13.1 und der bereits gepinnte Zig0.13.0. Windows-Erfolg0, Zählexit21145 und Exitkontrolle17 bestehen; Compilerdiagnostik ist leer. Es wird nur ein Windows-Testentry eingebunden. Der Standalone-Schalter der alten RX-Suite bleibt ungesetzt.

Das [gesicherte eigene Modell-ELF](../firmware/offline-tests/combined-3.328.elf) besitzt116816Byte und SHA256 `0aa3e07d6957968287af216b8411f908ccf5e05f862383f9521f13eddb3705ba`. Es ist ELF32-BE/PowerPC ohne benannte undefinierte Symbole. Alle26 Quell-/Header-/Hilfsdateien sind gebunden. Die Windowsprogramme bleiben lokale Buildausgaben; ihre Hashes und alle Befehle stehen im [unveränderten Frischbuildbericht](../evidence/combined-offline-3.328.json).

Der Beobachter führt73 Struktur-/Ergebnisassertions aus; die pro Instruktion beobachteten SP-Grenzen werden als Schritte ausgewiesen und nicht als Millionen zusätzlicher C-CHECKs gezählt. Die unabhängige Qualitätssicherung wiederholt beide Modellläufe und die vorhandenen eigenen Windowsprogramme. [Review](../evidence/independent-review-3.328.json).

Die Dokumentation entstand nach dem Build. Dessen Bericht bleibt mit den damaligen vier laufenden Dokumenthashes erhalten; die [frische Erhaltung](../evidence/preservation-3.328.json) erfasst deren neuen Stand separat. 18 unveränderliche Dateien plus vier historische Dokumentversionen aus3.327, sämtliche älteren Belege,256 Exporte und60 Gesamtcheckpoints bleiben erhalten. Kein neuer Gesamtcheckpoint oder nativer AP-Test. Letzter eigener AP-Lauf3.298, vollständige Original-Recovery3.299b.

Die sechs Suiten verwenden eigene Arrays/Objekte; numerische Busadressen bleiben Daten. Ein erfolgreicher Gesamtlauf bestätigt die konkrete Softwaresequenz und ihre beobachteten ABI-/RAM-Grenzen. Live-Cisco-Datenherkunft, Besitz, Cache-/DMA-Kohärenz, passiver RF-Zustand,5900MHz/10MHz und physischer Sampletakt bleiben offen. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Online-Recherche bleibt erlaubt; dieser Build und seine Tests verwenden kein Netzwerk.
