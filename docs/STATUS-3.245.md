# Entwicklungsstand 3.245

Zwei eigene Datenblöcke wurden nativ nacheinander übertragen. ARM verwendet denselben niedrigen SRAM-Puffer und überschreibt ihn erst nach konsumierter Freigabe61. Der Host wartet danach auf READY4 und prüft die zweite Generation. Original-IOS, BOOT, beide Interfaces, User EXEC und Portschluss sind anschließend vollständig geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Puffer | 1640 Byte / `[648,668)`, 32 Byte |
| Feste Generationen / korrekte Musterwörter | 2 / 16 |
| Requests / erwartete Fehlerantworten | 8 / 4 |
| Kontextstufen / Service-ACKs / alle ACKs | 49 / 26 / 75 |
| Request-Readbacks / Cookie-Stufen | 8 / 61, 74 |
| Host-Endstage / letzter ACK-Readback | 75 / 74 |
| DMA-Operationen / Streambytes / CRC-Retries | 15 / 1796 / 0 |
| ARM-Modellfälle / kompilierte PPC-ARM-Fälle | 1846 / 169 |
| Modellierte PPC-Schritte | 130.033.915 |

Image `notfunk-handoff-host-3.238.mzip`, 9728 Byte; native MD5 `385b2c9d2047b95aa0810de44c83177a`. [Nativer Beleg](../evidence/native-handoff-3.244.json), [Übergabe und Grenzen](BUFFER-HANDOFF.md).

Gen1 unterscheidet jedes Wort durch XOR `01000000`. Die fortlaufende Requestsequenz und das Warten auf ARM-seitig konsumierten Cookie-ACK61 sichern den Übergang. Acht statische Producer-Stores werden pro Generation ausgeführt; DSB liegt vor READY. Der Host prüft den ganzen Block, ARM die Freigabe. Die Konsumierung des letzten ACK74 ist ohne weiteres ARM-Signal ausdrücklich nicht nativ bewiesen.

Die unabhängige Quellenprüfung fand keinen Funktionsblocker. Zwei Beschreibungen wurden vor dem Einfrieren auf vier Requests pro Generation beziehungsweise acht insgesamt präzisiert. Das ältere Cookie-Feld ist als Generationsbasis markiert, der finale Cookie separat angegeben; keine Firmwareänderung dafür.

Kein allgemeines Schreibkommando, keine neuen MMIO-Freigaben, MCRs, High-Zugriffe oder RF-Kommandos. Zwei feste synthetische Generationen sind kein unbegrenzter Datenstrom, kein Empfangs-DMA-Ring und keine echte RF-Quelle. Hoher Speicher und Registersemantik bleiben offen.

Weiter fehlen belegte passive RF-Datenerfassung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. **Noch kein funktionsfähiger Notfunk-Empfänger.** Alle 55 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.235.md).
