# Entwicklungsstand 3.215

Die neue eigene Registerdiagnose 206/207 wurde einmalig vollständig auf dem AP ausgeführt. Original-IOS, BOOT, beide Interfaces, User EXEC und Portschluss wurden anschließend vollständig geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| Eigener ARM-Code / Datenrecords | 1608 Byte / 7 |
| DMA-Operationen / Streambytes / CRC-Retries | 15 / 1764 / 0 |
| Kontextstufen / alle ACK-Readbacks | 49 / 68 |
| SRAM-Anfragen / Musterdatenwörter / erwartete Fehlerantworten | 4 / 8 / 2 |
| Feste Registerlesungen / Cookie | 5 / CMP1, Status 0 |
| ARM-Modellfälle / kompilierte PPC-ARM-Fälle | 1805 / 130 |
| Modellierte PPC-Schritte | 93.233.080 |

Image `notfunk-init-compare-host-3.207.mzip`, 10368 Byte; native MD5 `fc677bc20c1ba72fb841f40813fce70f`. [Nativer Beleg](../evidence/native-prefill-compare-3.214.json).

| Adresse | Eigener Reset | Originalbetrieb |
| --- | --- | --- |
| `80002024` | `00000000` | `0f000000` |
| `80002028` | `0a0a0a0a` | `f0f0f0f0` |
| `8000202c` | `0a0a0a0a` | `f0f0f0f0` |
| `80002048` | `0102383f` | `012e383f` |
| `80002030` | `00040c14` | `00041e74` |

Alle fünf Werte unterscheiden sich. Drei korrespondieren mit festen Stores im Original vor dessen hoher Nullfüllung. Das belegt unterschiedliche Zustände, noch keine Registerfunktion, Bereitschaft oder Ursache des alten Wortlesehängers. Gegen die vorherige eigene Firmware ändern sich ausschließlich acht MOVW/MOVT-Adressworte; STR/MCR und Hostablauf bleiben gleich. Keine unbekannten Initialisierungswrites, MMU-Aktivierung oder RF-Kommandos wurden ergänzt.

Der neue begrenzte Originaltrace erfasst sechs Calls und 96 unbedingte MMIO-Stores innerhalb von `cd0..dc8` einschließlich der zwei untersuchten Registerfunktionen. Der erste hohe Store ist ein **STRB**, 37580 Nullbytes in `[d103047c,d1039748)`. Der bisherige eigene Hänger betraf einen **Wort-LDR**. Zugriffbreite und Schreiben-vor-Lesen sind getrennte, ungetestete Ursachenhypothesen. [Statischer Trace](../evidence/prefill-path-3.205.json).

Einfach angehängte D1/D3-Records würden vom eigenen Initial-Lader übersprungen. Das Original verarbeitet hohe Records in einem späteren Commandpfad; daraus folgt keine frühe Bankinitialisierung. [Recordklassen](../evidence/initial-vs-postboot-records-3.214.json).

Die unabhängige Prüfung fand keinen Funktionsblocker. Zwei Berichtspräzisierungen sind vor dem Einfrieren erledigt: RAM-Adressbezeichnung `3009c` und Begrenzung des Bufferbereichs-Flags auf den SRAM-Requestservice. Historische Snapshots bleiben unverändert. Modelle enthalten synthetische Werte und sind keine unabhängige CPU-Emulation.

Offen bleiben Registersemantik, nachgewiesene minimale Speicherinitialisierung, passive RF-Steuerung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. **Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.**

Alle 52 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.204.md).
