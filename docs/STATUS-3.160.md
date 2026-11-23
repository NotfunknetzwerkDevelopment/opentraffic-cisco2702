# Entwicklungsstand 3.160

## Auf dem AP bestätigt

| Prüfung | Ergebnis |
| --- | --- |
| Eigener Funkprozessor-Code | 984 Byte, vier Datenrecords |
| Host-Transfers | 9 Operationen, 1080 Byte, 0 CRC-Retries |
| Meldungen und zurückgelesene ACKs | 37 / 37 |
| Eigene Undefined-Ausnahme | Eintritt und Rückkehr bestätigt |
| Eigener Alignment-Datenfehler | DFSR `0x1`, DFAR `0x1` |
| Abort-Rücksprung | LR `0x224`, Fortsetzung `0x220` |
| SCTLR vor / während / nach Ausrichtungsprüfung | `0x00c50078` / `0x00c5007a` / `0x00c50078` |
| Eigenes SRAM vor und nach den Ausnahmen | `0xea00000e` |
| Original-IOS, BOOT und beide Interfaces nach Test | vollständig nachgeprüft |
| Benutzerberechtigung / serieller Port | zurückgesetzt / geschlossen |

Image: `notfunk-radio-alignment-host-3.146.mzip`, 7680 Byte.
Auf dem AP zurückgelesene MD5: `4d16532ae4ba4777eae590fe5cd635dc`.

## Modelle und unabhängige Prüfung

20 ARM- und 62 kombinierte PPC/ARM-Modellfälle bestanden vor dem Hardwaretest. Die zusätzliche unabhängige statische Prüfung fand keine belastbaren neuen Fehler. Die Modelle sind fokussierte eigene Modelle; ihre Registerfixtures sind keine Hardwaremessungen.

Der erste Checker-Prototyp mit veralteten Signaturen wurde erhalten. Der erste native Audit nahm außerdem fälschlich einen konstanten historischen TTBR1-Wert an. Gemessen wurde diesmal `0xb200000a` statt `0x02120048`; die Ursache ist offen, die eigene Firmware schreibt TTBR1 nicht und lässt das MMU-Enablebit aus. Die Abweichung ist dokumentiert; das Firmwareimage wurde dafür nicht verändert.

## Offene Arbeit

- Hohe Daten-/Instruktionsabbildung, insbesondere `0xd1032028`, ist ungeklärt.
- Die Funktion von `0x8000200c` ist nicht nachgewiesen; unbekannte Originalwrites werden nicht blind übernommen.
- RF-Empfangsinitialisierung, Empfangs-DMA und echte Samples fehlen.
- 5,9 GHz / 10 MHz und physischer Sampletakt sind noch nicht nachgewiesen.

Der Konsolenblocker wurde durch eine neue vollständige Nachprüfung geschlossen. Alte Fehlversuche bleiben im Entwicklungsbestand erhalten; im Repository stehen nur deren Hash-Provenienz und bereinigte Belege.

Manifest-SHA256 von 3.160:
`3d6edd95a3510f327feebf2654ad46fcc840e94f176335f8859535d22519b363`
