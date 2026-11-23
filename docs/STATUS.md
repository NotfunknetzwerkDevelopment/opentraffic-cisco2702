# Entwicklungsstand 3.255

Ein eigener lesender C-Adapter für das statisch belegte normale Cisco-RX-Transportlayout ist erstellt und mit synthetischen Snapshots geprüft. Der PPC-Parsertest hat auf dem AP 14.132 Prüfungen bestanden. Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss sind danach vollständig geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Ursprüngliche Ringe / Originalanker | 2 × 256 LE32-Zeiger / 27 |
| Normales Layout | Marker BE32+40, Länge LE16+60, Nutzdaten+80; Offsets hex |
| Native C-Tests | Windows Exit0 / Kontroll17; AP 14.132 CHECKs |
| PPC-Modell | 5 Fälle, 14.132 CHECKs im Hauptfall, 2.517.291 Schritte |
| Ungerade Modellzugriffe | 0 nach expliziten Bytezugriffen |
| Eigener Test | nur PPC/Privatspeicher/UART; kein ARM/DMA/Radio-Setup |
| Image / native Flash-MD5 | 4864 Byte / `eaad5b934119c791e1b1729b8f578999` |

[Adapter und Grenzen](RX-SNAPSHOT.md) · [Nativer Beleg](../evidence/native-rx-snapshot-3.254.json) · [Vorherige Pufferübergabe](BUFFER-HANDOFF.md).

Die Boot-Automatik252 verwarf den vorhandenen Ergebnisframe wegen LF/CR vor der Zeile. Audit254 korrigiert die Auswertung transparent; der Fehlerbeleg bleibt unverändert. Nach einem frühen fehlgeschlagenen Readback253 bestätigt Readback256 die vollständige Wiederherstellung. Es gab einen nativen Bootversuch des finalen Images.

Der Adapter arbeitet ausschließlich mit exklusiven unveränderlichen Kopien und berechnet begrenzte Ausschnitte. Gleiche Token sind kein ABA-Schutz. Die zwei Sondermarker werden abgewiesen. Kein Live-Ringtreiber, keine Slotfreigabe, kein Framegültigkeits- oder RF-Nachweis. Die frühere Zwei-Generationen-Übergabe bleibt separat erhalten.

Weiter fehlen belegte passive Datenerfassung, RX-DMA-Besitz und Publikationsordnung, Cache-Synchronisation, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. Hoher Speicher und Registersemantik bleiben ungelöst. **Noch kein funktionsfähiger Notfunk-Empfänger.** Alle 56 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.245.md).
