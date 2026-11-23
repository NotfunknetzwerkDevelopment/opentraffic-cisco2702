# Entwicklungsstand 3.235

Der eigene beschreibbare niedrige SRAM-Puffer wurde einmalig auf dem AP geprüft. Die acht nativ zurückgelesenen Wörter entsprechen den eigenen Laufzeit-Stores und unterscheiden sich von allen Startwörtern des geladenen Images. Original-IOS, BOOT, beide Interfaces, User EXEC und Portschluss wurden anschließend vollständig geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / eigener Puffer | 1584 Byte / `[610,630)`, 32 Byte |
| Feste eigene SRAM-Stores / Barriere | 8 / DSB vor READY |
| DMA-Operationen / Streambytes / CRC-Retries | 15 / 1740 / 0 |
| Kontextstufen / alle ACK-Readbacks | 49 / 62 |
| Requests / korrekte Musterdatenwörter / Fehlerantworten | 4 / 8 / 2 |
| ARM-Modellfälle / kompilierte PPC-ARM-Fälle | 1819 / 138 |
| Modellierte PPC-Schritte | 95.251.819 |

Image `notfunk-mutable-buffer-host-3.228.mzip`, 9600 Byte; native MD5 `cd983e2d3bc966a0d65f6889ffbbfc25`. [Nativer Beleg](../evidence/native-mutable-buffer-3.234.json), [Pufferdaten und Grenzen](MUTABLE-BUFFER.md).

Die neuen CPU-Stores treffen ausschließlich den eigenen niedrigen Puffer hinter dem Code. Kein allgemeines Schreibkommando, keine neuen MMIO-Freigaben, MCRs, High-Zugriffe oder RF-Kommandos. Die acht Werte sind synthetisch; es gibt noch keinen Empfangs-DMA-Ring und keine echte RF-Datenquelle.

Die hohe Byteprobe aus 3.225 blieb ohne Antwort. Der neue Puffer behebt oder erklärt diese Blockade nicht. Die begrenzte weitere Originalanalyse fand keine belastbare DDR-/ECC-/Clock-/Power-Bezeichnung der frühen Register. Der Name `dram cached pool` wird erst nach dem hohen Nullfill benutzt und erklärt dessen Freigabe nicht. [Registerkontext](../evidence/register-context-3.226.json).

Die Modelle prüfen alle acht Stores einzeln auf Auslassen, Beschädigung und Stillstand. Der Host erkennt Datenfehler mit `-696` und fehlendes READY mit `-694`. Die unabhängige statische Prüfung fand keinen Funktionsblocker. Modelle sind eigene fokussierte Instruktionsmodelle mit synthetischen Fehlern, keine unabhängige Hardwareemulation.

Offen bleiben begrenzte laufende Pufferübergabe, hohe Speicherbereitschaft, Registersemantik, passive RF-Steuerung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. **Noch kein funktionsfähiger Notfunk-Empfänger.**

Alle 54 vorherigen Checkpoints sind unverändert. [Vorheriger Stand 3.225](STATUS-3.225.md).
