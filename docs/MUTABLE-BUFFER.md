# Eigener beschreibbarer SRAM-Puffer: Stand 3.235

Vor dem ersten READY schreibt ARM acht feste 32-Bit-Wörter in seinen verlinkten Datenpuffer `[0x610,0x630)`. Er liegt hinter dem Instruktionsbereich. Danach folgt DSB SY; erst anschließend veröffentlicht ARM die READY-Daten und Signatur. Der A5-Lesedienst bleibt unverändert und bietet kein allgemeines Schreibkommando.

Alle Startwörter im geladenen Image sind die bitweise Invertierung der später erwarteten Werte. Ein ausgelassener Store kann dadurch keinen alten Sollwert vortäuschen.

| Wort | Startbytes im geprüften Image | Nativ zurückerhalten |
| --- | --- | --- |
| 0 | `b1b9adbd` | `4e465242` |
| 1 | `fedcba98` | `01234567` |
| 2 | `76543210` | `89abcdef` |
| 3 | `ffffffff` | `00000000` |
| 4 | `00000000` | `ffffffff` |
| 5 | `7fffffff` | `80000000` |
| 6 | `eca86420` | `13579bdf` |
| 7 | `db97531f` | `2468ace0` |

Vier Requests, acht korrekte Rückgabewörter, zwei erwartete Fehlerantworten und 62 ACK-Readbacks wurden vollständig nativ bestätigt. [Beleg und Herkunft](../evidence/native-mutable-buffer-3.234.json). Die Startwerte wurden nicht zusätzlich vor dem Überschreiben separat nativ zum Host übertragen; eine PC-/Speicherbusspur wurde ebenfalls nicht erfasst. Der Beleg verknüpft die Startbytes des Images, die acht statisch genau begrenzten Stores und die anschließenden nativen Rückgabewerte.

1819 ARM- und 138 kompilierte PPC/ARM-Modellfälle bestanden. Alle acht Stores werden einzeln ausgelassen, beschädigt oder angehalten. Datenabweichungen liefern `-696`, Stillstand vor READY `-694`. Veränderliche Modellkopien teilen keine Daten mit dem validierten Input oder anderen Fällen. Die unabhängige Prüfung fand keinen Funktionsblocker.

Die Daten bleiben synthetisch. Dies ist ein fester eigener Pufferbaustein, kein RX-DMA-Ring und keine reale RF-Quelle. Die Registersemantik und der hohe Speicher-Timeout aus 3.225 bleiben getrennt offen. Es wurden keine neuen Peripherie-Schreibziele, hohen Speicherstores, MCRs oder RF-Kommandos ergänzt.

Die anschließende Zwei-Generationen-Übergabe aus Stand3.245 ist [separat dokumentiert](BUFFER-HANDOFF.md). Dieser Text beschreibt den früheren einmaligen Producer.
