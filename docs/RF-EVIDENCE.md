# RF-Nachweisgrenzen nach der Offline-Prüfung 3.301

Für 5900 MHz, 10 MHz Kanalbreite und einen physischen Sampletakt liegt weiterhin kein Empfangsnachweis vor. Die neue Quellenprüfung begrenzt, welche öffentlichen Treiberinformationen überhaupt auf das Cisco-Gerät übertragbar sind.

| Fragestellung | Beleg | Offene Grenze |
| --- | --- | --- |
| Geräteidentität | Nativer archivierter PCI-Befund 3.56: 5-GHz-Gerät `11ab:b150`; in 3.70 erneut gebunden | Öffentliches mwlwifi-Profil MWL8864 verwendet `11ab:2a55`; keine belegte ABI-Gleichheit |
| 5900 MHz | Cisco nennt für E-Domain 5180–5320 und 5500–5700 MHz | Kein dokumentierter oder gemessener 5900-MHz-RX-Pfad |
| 10 MHz | Cisco dokumentiert 20/40/80 MHz; öffentlicher Kanalsteller hat Fälle für 20/40/80/160 MHz | Kein begründeter Cisco-10-MHz-Modus |
| Physischer Sampletakt | Älterer eigener OFDM-Decoder verwendet nominelle 10/20 MS/s | Keine gemessene Taktquelle oder Samplezuordnung |
| Passiver Empfang | Historischer eigener ARM-Lauf 3.98 ohne RF-Code und ohne Laufzeitbefehle | Kein vollständiger RX-Pfad mit nachgewiesener TX-Unterdrückung |
| Aktuelle Daten | C-Diagnose 3.300 und neue Tests 3.301 verwenden synthetische Kopien | Keine echten RF-Daten und kein Live-Besitznachweis |

Das [Cisco-Datenblatt](https://www.cisco.com/c/dam/global/en_my/solutions/smb/velocity/Downloads/ap2700_datasheet.pdf), Seiten 3 und 5, dokumentiert die genannten Kanalbreiten und E-Domain-Bereiche. Es beweist keine physikalische Unmöglichkeit anderer Betriebsarten.

Die öffentlichen mwlwifi-Dateien sind auf Commit `db97edf20fadea2617805006f5230665fadc6a8c` vom 6. Februar 2025 gebunden und wurden am 25. November 2026 gelesen: [PCI-Zuordnung](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/hif/pcie/pcie.c#L50), [Kanaltabelle](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/core.c#L64) und [Firmware-Kanalsteller](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/hif/fwcmd.c#L1530). Der untersuchte Kanalsteller weist unbekannte Breiten mit `-EINVAL` ab. Dieser Befund betrifft den veröffentlichten Treiber; er belegt weder Unterstützung noch Unmöglichkeit auf der Cisco-Firmware.

Die eigenen historischen Ausgangsbelege liegen unverändert im Archiv `archive/OpenTraffic-Nativer-Kombinationstest-3.300.zip`:

- `firmware-draft-3.56/actual-own-PCIe-boot-3.56.json`
- `firmware-draft-3.70/actual-radio-status-3.70.json`
- `firmware-draft-3.98/actual-own-radio-execution-3.98.json`
- `firmware-draft-2.27/notfunk_ofdm_rx.h`
- `firmware-draft-2.27/notfunk_sbc_snapshot.h`

Die [neue Erhaltungsprüfung](../evidence/offline-tests-3.301.json) bindet das komplette Archiv über die unveränderte Exportinventarzeile. Sie wiederholt keine damalige Hardwaremessung.

Aus Familiennamen, nominellen Decoderparametern, erfolgreichen FCS-Prüfungen oder Registerzahlen folgen keine RF-Provenienz, Kalibrierung oder Freigabe unbekannter Registerwrites. Der Nutzdatenbereich D+`80` ist vorerst ein Transportpayload. Weder sein Format als MPDU noch als I/Q-Stream ist bewiesen. Diese Offline-Arbeit ergänzt keine Sendebefehle, Radio-Startsequenz oder Hardwareinitialisierung.
