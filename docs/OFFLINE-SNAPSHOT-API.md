# Offline-Arbeitsstand 3.310: eigene C-Schnittstelle für Snapshot-SHB

`nf_snapshot_shb_decode` bündelt die zuvor einzeln getestete Kette in einer eigenen Offline-C-Schnittstelle: Snapshot frisch parsen, vollständige Scratchkopie verlangen, ITS/GN frisch dekodieren und erst nach Gesamterfolg das Ergebnis ausgeben. **Der Aufrufer muss eine vollständige IEEE-802.11-MPDU und den FCS-Vertrag ausdrücklich deklarieren.** Das ist keine bestätigte Cisco-Payloadzuordnung und beschafft keinen Livebesitz.

Neu sind ausschließlich `src/its/notfunk_snapshot_shb.[ch]` sowie eigene Tests/Buildwerkzeuge. Die bisherigen Snapshot-/ITS-/GN-Bausteine, Engines, Diagnoseimages und eingefrorenen Belege bleiben unverändert. Es wurde kein AP-Image gebaut oder installiert.

## Request, Ausgabe und Speichervertrag

Der Request enthält Profil, Payloadart, FCS-Format, Vorher-/Nachher-Token, Snapshotstruktur, Scratchpointer und Kapazität. Er akzeptiert keine gespeicherte View. Quelle, Token und alle Eingabestrukturen bleiben während des gesamten Aufrufs gültig und unveränderlich. Scratch gehört exklusiv dem Aufruf und ist bereits ein eigener gültiger Puffer; die Funktion allokiert oder sperrt nichts.

Vor dem ersten Scratchstore wird die **gesamte deklarierte Kapazität**, einschließlich unbenutzter Reserve, gegen Request, Snapshotstruktur, sämtliche Snapshotbytes, beide Tokens und Ergebnis abgegrenzt. Auch das Ergebnis muss von allen Eingaben und Scratch getrennt sein. Nur lesende Eingaben dürfen sich überschneiden; identische Vorher-/Nachher-Tokenpointer sind ausdrücklich zulässig. Intervallvergleiche verwenden Differenzen statt überlaufender Endadressen.

Der Request ist eine native C-Struktur mit Pointern, kein Wireformat: 32 Byte auf PPC32, 56 Byte auf Windows x64. Das Ergebnis umfasst auf beiden Plattformen 128 Byte. Strukturobjekte müssen korrekt ausgerichtet sein; Snapshotbytes dürfen ungerade beginnen.

| Ergebnisbereich | Offsetbezug |
| --- | --- |
| `out.rx` | numerische Snapshotbeschreibung; Offsets relativ zum Snapshot |
| `out.packet.link` | Offsets relativ zur vollständigen Scratch-MPDU |
| `out.packet.gn` | Offsets relativ zum GN-Anfang innerhalb der MPDU |
| `out.application_offset_mpdu` | Anwendungsanfang relativ zu Scratch |

Der Anwendungsanfang im Snapshot ergibt sich aus `out.rx.payload_offset + out.application_offset_mpdu`. Beide Spannen werden vor Ausgabe begrenzt. Die Tests enthalten nichtnullige Pufferoffsets, damit dieser zusätzliche Anteil nicht verloren geht.

## Ablauf und Fehler

Jede vorhandene Unterfunktion muss 0 liefern. Insbesondere ist `NF_RX_EMPTY=1` ein Abbruch. Kapazität kleiner als die frisch gelesene Nutzdatenlänge wird vor Copy abgewiesen. Nach Copy müssen Status OK **und** kopierte Länge gleich Nutzdatenlänge sein; danach folgt der frische kombinierte ITS-/GN-Decode. Alle 32 Ergebniswörter werden erst nach den letzten Bereichsprüfungen über einzelne Memberstores übernommen. Dies ist keine atomare Veröffentlichung an andere Ausführer.

| Rückgabe | Bedeutung |
| --- | --- |
| 0 | erfolgreicher vollständiger Offline-Aufruf |
| −400 | fehlendes Argument, insbesondere NULL-Scratch auch bei Kapazität 0 |
| −401 | Payloadart nicht ausdrücklich `NF_SNAPSHOT_PAYLOAD_IEEE80211_MPDU` |
| −402 | Scratchkapazität für die vollständige Kopie zu klein |
| −403 | unerlaubte Überschneidung mit einer beschreibbaren Region |
| −404 / −405 | defensive Copy-/Bereichsabweichung |
| vorhandene NF_RX/NF_ITS/NF_GN-Codes | unverändert weitergereichte Unterfunktionsfehler; falsches FCS-Format liefert beispielsweise −201 |

Leere Snapshotpayload mit gültigem nichtnulligem Scratch wird vollständig als 0 Byte kopiert und vom bestehenden Decoder mit `NF_ITS_TRUNCATED` abgewiesen. NULL-Scratch liefert ausdrücklich ARGUMENT. COPY/RANGE sind defensive Prüfungen; die gültigen unveränderlichen Standard-Unterfunktionen lösen sie in den normalen Fixtures nicht aus. Vollständige Zweigabdeckung wird nicht behauptet.

**Jeder Nichtnullstatus erhält alle Ergebnisbytes. Scratch kann bei einem späteren Decodefehler bereits die neue vollständige MPDU enthalten.** Ein alter erfolgreicher Ergebnisblock beschreibt dann keine neue Scratchgeneration. Der Aufrufer muss den Rückgabestatus beachten; weder Ergebnis noch View sind Identitäts-, Generations- oder Haltetoken. Es gibt keinen Rollback von Scratch.

Ohne FCS-Trailer bleibt `fcs_verified=0`. Mit Trailer bestätigt 1 nur die Software-CRC der übergebenen Bytes. Keine Hardware-FCS-Prüfung, Absenderauthentizität, CAM/DENM-, Signatur- oder Frischeprüfung wird ergänzt.

## Reproduzierbare Tests

| Gruppe | Ergebnis |
| --- | --- |
| Neuer C-Selbsttest unter Windows x64 | 447 CHECKs, normaler Exit 0, Zählprogramm Exit 447 |
| Derselbe C-Selbsttest im unveränderten PPC-Modell | 447 CHECKs, 693.495 Schritte |
| PPC-ABI-Abfrage | Status 0, 15 Schritte; Layout 32/128 Byte |
| Zusätzliche Modellguards | 79 Fälle, 280 Assertions, 99.544 Schritte |
| Ungerade Modellzugriffe | 0 |
| Ungebundene ELF-Symbole | keine |

Der C-Selbsttest prüft alle 32 Ergebnisfelder, die acht Data/QoS-/FCS-/BTP-Kombinationen, tatsächliche Anwendungsbytes, Argumente, EMPTY, Sondermarker, Kapazitäten, Aliase und unveränderte alte Ergebnisblöcke. Die Guardfälle ergänzen schreibgeschützte exakte Quellen/Requests, normale Ergebnisse mit exakt 128 Byte, partielle Aliasgrenzen, zulässige Nachbarschaft und Aliase ausschließlich im unbenutzten Kapazitätsende.

18 Guardfälle sind Erfolge, 36 Aliasabweisungen und 25 andere Fehlerfälle. Die absichtlichen mathematischen Aliasproben dürfen auf RO- oder ungemappte Regionen zeigen; sie sind keine Behauptung gültiger normaler C-Ausgabeobjekte oder allgemeiner Speicherzugänglichkeit. Sie müssen vor jedem entsprechenden Schreibzugriff abgewiesen werden. Normale gültige Puffer und diese adversarialen Proben bleiben getrennt dokumentiert.

```powershell
node src/analysis/run_offline_3_310.mjs --zig "PFAD\zu\zig.exe" --out .build/mein-neuer-3.310-lauf
```

Node 26.13.1 und der verifizierte Zig 0.13.0, neuer Ausgabeordner innerhalb des Repositorys. Der Runner überschreibt keine alten Ausgaben, bindet Quellen/Compiler/Artefakte per SHA256 und erzeugt Windows-Programme und ein eigenes freestanding PPC-Test-ELF. Neue ELF-Symbole werden aus dem frischen Link gelesen; die alten Funktionsadressen aus 3.302 werden nicht übernommen. Request-/Ergebnis-ABI und GPRs r2/r13..31, SP und CR2..4 werden geprüft.

Der erste Entwurf bestand den Windowslauf, stoppte im PPC-Modell aber an einer nicht unterstützten, vom Compiler erzeugten Instruktion der eigenen Wire-Fixture. Explizite volatile Byte-Stores korrigieren ausschließlich die Testhilfen; die alte Engine wurde nicht erweitert. [Erstfehler](../evidence/offline-failure-a-3.310.json), [erhaltene erste Testquelle](../evidence/test-snapshot-shb-initial-3.310.c.snapshot), [Korrektur und Grenzen](../evidence/test-correction-3.310.json). Dies war kein AP-Test oder gemessener Hardwarefehler.

[Build-/Testbericht](../evidence/offline-tests-3.310.json) · [unabhängiger Review](../evidence/independent-review-3.310.json) · [Erhaltung](../evidence/preservation-3.310.json).

Die bisherigen 19.483 C-Selbsttests wurden nicht erneut ausgeführt; 447 CHECKs sind der neue eigene Umfang und kein nativer PPC-/AP-Nachweis. Alle 60 Gesamtcheckpoints, 256 Exportdateien und bisherigen Ergänzungen bleiben erhalten. Keine COM15-/Hardware-/MMIO-Nutzung, Firmwareübertragung, AP-Neustart oder Push. Letzte eigene native AP-Ausführung bleibt 3.298, vollständige Original-Recovery 3.299b. Sichere Livekopie, Cache/DMA, hohe Speicherbereitschaft, reale Statusherkunft, RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
