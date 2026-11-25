# Offline-Arbeitsstand 3.308: View, Kopieidentität und Vollständigkeit

Die bestehende Snapshot-API prüft beschreibende Metadaten erneut, bindet aber keine bestimmte Kopie oder Generation. Zwei getrennte, unveränderliche Arrays A/B mit gleichen Headern und numerischen Adressen liefern gleiche Views. **`copy_prefix(viewA,B)` kopiert erfolgreich die Nutzbytes aus B.** Das ist der bestehende Vertrag, kein Parserfehler oder ausgeführter ABA-/DMA-Ablauf.

Der neue Nachweis ruft die unveränderten eigenen C-Funktionen aus dem bereits gebundenen PPC-ELF auf. Keine Produktionsquelle, Engine oder Firmware wurde geändert. Dies sind neue gezielte C-Modellaufrufe, keine erneute Ausführung der bisherigen 19.483 C-Selbsttests oder ein nativer AP-Test.

## Was die View bindet

Die sieben Felder enthalten Profil, numerische CPU-Adresse, Pufferoffset, Wirelänge, Nutzdatenoffset, Nutzdatenlänge und Marker. Snapshotpointer, Payloadinhalt, Hash und Generation gehören nicht dazu. Die Kopierfunktion prüft die Metadaten gegen den ihr tatsächlich übergebenen Snapshot. Eine gespeicherte View ist deshalb kein Identitäts- oder Haltetoken.

Die eigene Fixture verwendet zwei getrennte, exakt 144 Byte große, schreibgeschützte Puffer an ungeraden Modelladressen. Header und Token sind gleich, die 16 Nutzbytes unterschiedlich. Struktur-/Viewobjekte sind ausgerichtet. Während jedes Aufrufs sind beide Quellen unveränderlich; erst nach der vollständig beendeten Kopie verändert der Test die tatsächlich verwendete Quelle. Das Ziel bleibt unabhängig. Es werden keine gleichzeitigen Schreiber, Cacheeffekte oder Live-DMA modelliert.

| Kapazität bei 16 Nutzbytes | Rückgabe | kopierte Bytes | vollständige Übernahme |
| --- | --- | --- | --- |
| 0, NULL-Ziel | OK | 0 | nein |
| 1 | OK | 1 | nein |
| 15 | OK | 15 | nein |
| 16 | OK | 16 | ja |
| 17 | OK | 16 | ja; verbleibendes Zielbyte unverändert |

**OK allein bedeutet keine vollständige Kopie.** Erst `result == NF_RX_OK && copied == view.payload_length` bestätigt die vollständige Übernahme aus dem tatsächlich übergebenen Snapshot. Bei Fehler bleibt copied unverändert; ein alter Zählerwert darf nicht als neue Kopie gelten. Auch eine vollständige erfolgreiche Kopie beweist keine Herkunft aus A, Funkdaten oder Livebesitz.

## Fehler und Speichergrenzen

15 negative Fälle verändern einzeln Viewfelder oder B-Metadaten. Andere zulässige Marker und abweichende gültige Längen führen zu VIEW; Sondermarker zu FORMAT; Länge unter Präfix zu LENGTH; zu große Länge/abgeschnittene Spanne zu TRUNCATED. Eine vor die Basis verschobene CPU-Adresse kann schon POINTER ergeben. Kein pauschaler VIEW-Fehler für alle Revalidierungsfehler wird erwartet.

Drei Aliasfälle prüfen Ziel in B, Ausgabezähler in der View und überlappende Ziel-/Zählerobjekte. Die betroffenen Eingaben und Ausgaben bleiben erhalten. Das tatsächliche Ziel ist exakt auf die deklarierte Kapazität gemappt; bei Kapazität 0 bleibt es ungemappt. A/B und deren Strukturen sind während der Aufrufe schreibgeschützt. Datenzeiger werden nur als numerische Snapshotbeschreibung behandelt, nicht als reale Bus-/Hardwareadresse dereferenziert.

## Prüfung und Reproduktion

**28 Vertragsfälle, 139 Assertions, 66 eigene C-Modellaufrufe und 11.477 PPC-Schritte bestehen.** r2/r13..r31, SP und CR2..4 bleiben erhalten; null ungerade Modellzugriffe. Die Eingabepuffer selbst dürfen ungerade beginnen. Dies ist ein eigenes begrenztes Ganzzahlmodell, kein vollständiger CPU-/Cache-/DMA-Emulator.

```powershell
node src/analysis/check_snapshot_contract_3_308.mjs "PFAD\zum\snapshot.elf" "NEUER-BELEG.json"
```

Node 26.13.1 aus der Repositorywurzel; `-` als Ausgabe prüft ausschließlich lesend. Benötigt wird das eigene unveränderte Artefakt aus 3.302:

- `snapshot.elf`, 73.804 Byte, SHA256 `a2299a567e153d41b9cf6cdbe9020585639810a157351fb0cd41b31c950d0649`.
- `nf_rx_snapshot_parse` bei `40000000`, `nf_rx_snapshot_copy_prefix` bei `4000035C`.
- Der Hash ist zusätzlich gegen den erhaltenen Bericht `evidence/offline-tests-3.302.json` geprüft. Für einen frischen Nachbau den dort dokumentierten unveränderten Runner `run_offline_3_302.mjs` mit Zig 0.13.0 und einem neuen Ausgabeordner verwenden.

Der früheste Testentwurf veränderte nach dem Aufruf stets B, auch in den A-Kopierfällen. Die endgültige Fassung wählt die tatsächlich verwendete Quelle und protokolliert Quell-/Zielbyte nach Rückkehr; die Aussage über unabhängige Zielkopien ist damit für beide Richtungen geprüft. [Arbeitskorrektur](../evidence/test-correction-3.308.json).

[Vertragsbericht](../evidence/snapshot-contract-3.308.json) · [unabhängiger Review](../evidence/independent-review-3.308.json) · [Erhaltung](../evidence/preservation-3.308.json).

Kein Zugriff auf Original-IOS, COM15 oder andere Hardware, keine Firmwareübertragung, kein AP-Neustart oder Push. Alle 60 Gesamtcheckpoints, 256 Exportdateien und bisherigen Ergänzungen bleiben erhalten. Letzter eigener nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. Die API prüft keine ursprüngliche Statusherkunft, sichere Livekopierstelle, Cache-/DMA-Sichtbarkeit, MPDU-/IQ-Identität oder RF-Funktion.
