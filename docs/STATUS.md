# Entwicklungsstand 3.190

Der eigene begrenzte SRAM-Lesekanal wurde auf dem AP erfolgreich ausgeführt. Die Original-Firmware ist vollständig wiederhergestellt und nachgeprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Datenrecords | 1476 Byte / 6 |
| DMA-Operationen / Streambytes / CRC-Retries | 13 / 1612 / 0 |
| Kontextstufen / deren ACKs | 49 / 49 |
| Eigene Anfragen / Request-Registerreadbacks | 4 / 4 |
| Empfangene eigene Musterdatenwörter | 8 |
| Erwartete Fehlerantworten | 2, für ungültigen Bereich und ungültige Anzahl |
| Zusätzliche Antwort-ACKs / alle ACKs | 13 / 62 |
| Statusfolge der vier Anfragen | `0 / 0 / 2 / 1` |
| Original-IOS, BOOT, beide Interfaces | vollständig nachgeprüft |
| User EXEC / COM15 | restauriert / geschlossen |

Image: `notfunk-owned-reader-host-3.183.mzip`, 9472 Byte.
Auf dem AP zurückgelesene MD5: `a9cd22b6408f327b92f89c0ddee78827`.
[Nativer Beleg](../evidence/native-owned-reader-3.189.json).

## Eigener Datenkanal

Der Host übermittelt Sequenz, Wortoffset und Anzahl. ARM akzeptiert nur den eigenen Acht-Wort-Puffer und maximal vier Wörter pro Anfrage. Die beiden gültigen Anfragen liefern zusammen acht Wörter, darunter null und `0xffffffff`. Die beiden ungültigen Anfragen liefern die erwarteten Fehlerstatus. Ein beliebiger Hochadress- oder Peripheriezugriff ist nicht Teil des eigenen Dienstes. [Protokoll und Grenzen](OWNED-READER.md).

1.795 ARM-Modellfälle und 110 Fälle mit dem kompilierten PPC/ARM-Pfad bestanden, insgesamt 68.926.517 modellierte PPC-Schritte. Verlorene oder unverbrauchte Requests/ACKs, beschädigte Daten und falsche Statuswerte sind als Modellfehlerfälle geprüft. Die unabhängige statische Codeprüfung fand keinen belastbaren neuen Programmfehler.

Zwei frühere Modell-/Checkerfehler wurden korrigiert und mit ihren Quellen und Fehlberichten erhalten. Sie betrafen die Verknüpfung älterer Flagmodelle und eine zu weit reichende NZCV-Annahme nach neuen Vergleichen. Die Firmware wurde dafür nicht verändert. [Modellentwicklung](../evidence/owned-reader-model-evolution-3.184.json).

## Referenz aus dem Originalbetrieb

Der IOS-Befehl `local` verwendet den ursprünglichen Firmwarecommand 5. Der getrennte Befehl `memory` liest über einen PPC-Aperturpfad. Vier kleine Codekontrollen aus niedrigen und hohen Adressen passen zum Originalabbild. Die hohe Adresse `0xd1032028` liefert über `local` im Originalbetrieb null; sie liegt in der zuvor belegten ursprünglichen Nullfüllspanne.

Die statische Callback-/Handlerprüfung bindet den `local`-Befehl an einen konkreten ARM-LDR bei `0x1784`. Handlerwörter und Dispatcherslot wurden zusätzlich resident zurückgelesen. Eine gemessene ARM-PC-Spur liegt nicht vor. Der eigene Resetkontext kann sich weiterhin vom initialisierten Originalbetrieb unterscheiden. [Originalbeobachtung](../evidence/stock-local-memory-3.181.json), [Backendbeleg](../evidence/original-local-read-backend-3.189.json).

Die frühe Originalinitialisierung enthält geordnete Registeränderungen und feste Zählschleifen. Die nachfolgende symbolische Analyse erfasst 19 Reads, 81 Writes an 40 Registeradressen und 14 Zählschleifen. Daraus wird keine Bereitschaft oder Registerfunktion behauptet; unbekannte Initialisierungswrites wurden nicht übernommen.

## Offene Arbeit

- Speicherzugänglichkeit und Registerfunktionen im eigenen Startkontext klären.
- Passive RF-Initialisierung, Empfangs-DMA und echte Samples implementieren.
- Den eigenen Datenkanal an tatsächliche Empfangspuffer anbinden.
- 5,9 GHz / 10 MHz und physischen Sampletakt nachweisen.

Alle 49 vorherigen Checkpoints sind unverändert. Der [frühere Status 3.173](STATUS-3.173.md) bleibt erhalten.
