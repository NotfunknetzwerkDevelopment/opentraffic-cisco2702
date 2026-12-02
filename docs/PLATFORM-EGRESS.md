# Plattform und controllerunabhängige Ausgabe

Der bisher nativ belegte eigene Ausgabepfad ist `nf_boot_uart_putc(uint32_t)` aus `src/host/notfunk_rx_combined.S`. Sein begrenztes THRE/TEMT-Polling, die DLAB-Abweisung und der Bytewrite nach `sync` sind unverändert. Die neuen OTSH-/PCAPNG-Encoder schreiben zunächst eigene RAM-Puffer; weder ein UART-Streamingtest auf dem AP noch eigener Ethernetbetrieb ist damit nachgewiesen.

## Belegte CPUmerkmale und bedingter SoC-Kandidat

Der nativ bewährte Startup prüft die PVR-Oberbits `8021h`. Das bindet ein Coreprofil, keine eindeutige SoC-/Boardrevision. Im SHA256-gebundenen Original-PPC-Payload (`ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`) stehen folgende konkrete statische Anker; FILE bedeutet Dateioffset:

| FILE | Befund |
| --- | --- |
| `2591CF0`, `2592224` | P1023 und P1023-Treiberstruktur |
| `2591520`, `2591538` | dTSEC-Treiberstruktur und Parameter |
| `210F2A8`, `210F2C0`, `210F2D8` | QMAN-/BMAN-/FMAN-Fehlerinterrupttexte |
| `2585318` | Diagnose eines alten geladenen FMan-Controlcodes |
| `1EE01D0..1EE01D4` | Instruktionsreferenz auf den Treiberstrukturtext |
| `1EE4FA8` | Originalcall nach `1EE07C8` zur Chiprevision |
| `1EE07EC..1EE080C` | Basis aus Objekt+112Ch, Addition E0000h, Leseraufruf und SoC-Konstantenverarbeitung |

Diese Befunde liefern die P1023-/DPAA-/FMan-Spur. Tatsächlich verbaute Revision, adressierte MAC-/PHY-Instanz und ihr Livezustand sind noch nicht unabhängig gemessen. Ein P1020-/Gianfar-Treiber wäre aus dem UARTregister oder einem Core-PVR allein nicht begründbar.

## Konkreter Treiberkandidat

NXP ordnet P1023 der DPAA-Familie zu. Der ursprüngliche Freescale-U-Boot-Patch beschreibt P1023 mit einem FMan und zwei 1G-MACs sowie **Independent Mode**, der keinen vollständigen QMan-/BMan-Paketpfad benötigt. Das ist die gezielte Grundlage für einen späteren eigenen Ethernet-Sink, kein ausgeführter Treiber. [NXP P1023](https://www.nxp.com/products/P1023), [ursprünglicher U-Boot-Patch](https://lists.u-boot-project.org/pipermail/u-boot/2011-August/097593.html).

Vor Übernahme sind ein konkreter historischer Treiberstand und die folgenden Cisco-Bordervoraussetzungen zu binden:

- SoC-/FMan-Revision, Registerbasis, Portnummer und DMA-Adressabbildung.
- Clock, Reset, Pinmux und SerDes-/TBI-Konfiguration.
- Tatsächlicher PHY mit MDIO-Adresse, Interfaceart, Resetleitung und Verzögerungen. Referenzboard-Bestückung ist kein Cisco-Nachweis.
- Passender FMan-Microcode, Ladezustand, MURAM-Aufteilung und eigene Descriptor-/Datenpuffer.
- Cache-/DMA-Kohärenz und exklusiver Besitz über die ganze Ausgabe.

Aktuelles Linux bietet keinen nachgewiesenen fertigen P1023-Ethernetpfad: Der Mainline-FMan-Code behandelt die Versionen 2/3/6; der dTSEC-Code grenzt P1017/P1023 ausdrücklich aus. Deshalb werden keine Registerwrites oder ein vermeintlich passender Linux-Treiber gestartet. [Linux FMan](https://github.com/torvalds/linux/blob/master/drivers/net/ethernet/freescale/fman/fman.c), [Linux dTSEC](https://github.com/torvalds/linux/blob/master/drivers/net/ethernet/freescale/fman/fman_dtsec.c).

U-Boot-FMan trägt GPL-2.0+, Linux-FMan BSD-3-Clause oder GPL-2.0-or-later. Microcode hat separate Bedingungen; passende Binärdatei und Weitergabe sind vor einem Installationspaket gesondert zu prüfen. Cisco-IOS- und Radioimages bleiben lokale proprietäre Eingaben. [FMan-Initialisierung](https://github.com/u-boot/u-boot/blob/master/drivers/net/fm/fm.c), [NXP-Binary-EULA](https://github.com/nxp-qoriq/qoriq-fm-ucode/blob/integration/NXP-Binary-EULA.txt).

Nächster statischer Schritt ist der tatsächliche Getter `1EE07C8` zusammen mit Boardauswahl, PHY-Konfiguration und Microcode-Lader. Erst danach lässt sich ein begrenzter, prüfbarer Ethernet-Implementierungsauftrag ableiten. Kein Ethernet-, RF- oder Installationsnachweis aus diesen Text-/Codeankern.
