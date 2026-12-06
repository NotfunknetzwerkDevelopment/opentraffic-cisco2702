# Eigener Datenpfad und Plattformvorbereitung, Integration 3.334–3.336

Der eigene C-Datenpfad kann vorbereitete Framekopien als PCAPNG oder OTSH byteweise weitergeben. Die Ausgabe ist im PPC-Modell bis durch den vorhandenen eigenen UART-Assembler ausgeführt. Auf dem Host gibt es einen generischen MQTT-3.1.1-Export mit TLS. Diese Bausteine erhalten echte C-Ausgabebytes, verwenden in ihren Tests jedoch synthetische Frames und virtuelle Register. Sie gewinnen noch keine Funkpakete vom Cisco.

## Nachgewiesener Umfang

| Baustein | Prüfung | Grenze |
| --- | --- | --- |
| C-Stream-Sink | 552 C-CHECKs je Windows/PPC, 167 Abbruchpräfixe | Fehler stoppen weitere Callbackaufrufe; bereits erfolgte externe Wirkungen lassen sich nicht zurücknehmen |
| C-Export → Sink → Hostreader | 7 vollständige und 42 abgebrochene Übertragungen, 12.064 Assertions | Gepufferte Hostfragmentierung; kein echter serieller Transport |
| C-UART-Adapter → eigener Assembler | 22 Fälle, 45.982 Assertions, 6.408.869 PPC-Schritte | Ausschließlich drei virtuelle UART-Register; SYNC hat im Modell keine Hardwarewirkung |
| FMan-QEF-Prüfer | 684 C-CHECKs je Windows/PPC, 18 positive/103 negative Produktionsfälle | Prüft Format und CRC; lädt keinen Mikrocode und bestätigt keine Hardwareidentität |
| FMan-TX-BD-Vorbereitung | 464 C-CHECKs je Windows/PPC, 88 positive/50 negative Produktionsfälle | Schreibt genau 16 Bytes in exklusiven Offline-RAM; READY bleibt 0; keine Queue, kein DMA oder MMIO |

Die QEF-CRC verwendet reflektiertes Polynom EDB88320 mit Init=0 und Xorout=0. Die öffentliche NXP-Referenz wird separat und lokal unter `private/reference` gehalten. **QEF-Testprogramme enthalten diese Vendorreferenz und werden nicht als eigene Artefakte exportiert.** Das archivierte QEF-Produktions-ELF enthält nur den eigenen Prüfer. Integrität ist keine Herkunfts- oder Ausführungsfreigabe.

Das FMan-BD-Format und sein enges 32-Bit-Adressprofil sind an [U-Boot v2013.10](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/fm.h) gebunden. CPU-Zeiger und DMA-Adresse werden getrennt übergeben. Ein gültiges Byteformat belegt keine reale Cisco-DMA-Abbildung, Pufferlebensdauer oder Cachekohärenz. Die [Referenz-Publishfolge](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/eth.c#L445-L498) wird durch den eigenen Formatter ausdrücklich nicht ausgeführt.

## Lokaler Nachbau

Alle Ausgabeordner müssen neu sein. Aus dem Projektverzeichnis mit dem gepinnten Zig 0.13.0 bauen; dessen SHA256 steht in den jeweiligen Runnern und Belegen.

```powershell
node src/analysis/run_otsh_export_3_333.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/otsh-export-3.333/attempt-d
node src/analysis/run_stream_sink_3_334.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/stream-sink-3.334/rebuild
node src/analysis/check_stream_export_3_334.mjs artifacts/offline/stream-sink-3.334.elf -
node src/analysis/check_uart_export_3_335.mjs artifacts/offline/uart-stream-3.334.elf -
node src/analysis/run_fman_txbd_3_336.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/fman-txbd-3.336/rebuild
```

Die erste Zeile erzeugt die synthetischen OTSH-Testfixtures am von den Stream-/UART-Runnern verwendeten historischen Buildpfad. Bei einem bereits vorhandenen passenden Build ist sie nicht erneut nötig. Die kuratierten ursprünglichen Bytes bleiben zusätzlich unter `evidence/otsh-records-3.333` erhalten.

Der separate QEF-Nachbau benötigt zusätzlich die gepinnte öffentliche Datei `fsl_fman_ucode_p1023_r1.1_160_0_18.bin` im privaten Referenzordner. Der Runner lädt sie nicht herunter. Quelle, Lizenzlink und Prüfsummen stehen in `run_fman_qef_3_335.mjs`; Original-Cisco-Images werden dafür nicht benötigt.

```powershell
node src/analysis/run_fman_qef_3_335.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --reference private/reference/fman-qef-3.335/fsl_fman_ucode_p1023_r1.1_160_0_18.bin --out build/fman-qef-3.335/rebuild
```

Die ELFs unter `artifacts/offline` sind Offline-Test- beziehungsweise Funktionsartefakte. Sie haben keinen vollständigen AP-Start- oder Installationsweg. Ein solches ELF auf den AP zu übertragen wäre kein belegter Firmwarestart.

## Empfangs- und RF-Analyse

Die [Snifferanalyse](SNIFFER-FRAME-CONTRACT-3.334.md) bindet den variablen MAC-Header und den tatsächlichen Callbackübergang. [Headroom und SNAP](SNIFFER-CAPTURE-3.335.md) zeigen unter anderem, dass ein ursprünglicher Helfer denselben Paketzeiger zurückgeben kann. Daraus folgt keine exklusive Kopie. Die [RF-Numerik](RF-NUMERICS-3.335.md) führt echte ursprüngliche Divisionshelfer aus; die [Bandbreitenanalyse](RF-BANDWIDTH-3.336.md) verfolgt Softwarecodes bis vor ursprüngliche Registerstores. Weder Zahlenwerte noch Tabellennamen bestätigen eine physische Kanalbreite.

Der [zusätzliche Tailpfad](SNIFFER-TAIL-3.336.md) bindet einen bedingten Vierbytecopy vom bisherigen Bodyende nach Metadaten+22h..25h und die folgende Längenkürzung: 252 Fälle plus zwei Modellreadabweisungen, 3.543 Assertions. Das belegt keine FCS-Prüfung oder exklusive vollständige Framekopie.

Offen bleiben die native Plattforminitialisierung, eine gültige RX-Lease mit Cache-/DMA-Vertrag, die vollständige Sendeunterdrückung einschließlich Auto-ACK/CTS/Beacons, 5900 MHz bei 10 MHz sowie die tatsächliche Weiterleitung empfangener Pakete an das gewünschte OpenTraffic-System. Kein AP-Zugriff, keine Installation und kein öffentlicher Brokerkontakt gehören zu diesen Prüfungen.

## Generischer MQTT-Hostexport

Der Export benötigt Topic, portable Client-ID und explizite FCS-Behandlung. Ohne `--publish` öffnet er keinen Socket. Es gibt kein voreingestelltes öffentliches Ziel. TLS prüft immer Zertifikat und Hostname; eigene CA-Eingaben werden vor Netzwerkzugriff vollständig als PEM-Zertifikate geprüft. Ein Review fand und korrigierte eine zuvor zu permissive CA-Vorprüfung. Erstquellen und alter Bericht bleiben erhalten; [korrigierter Beleg](../evidence/mqtt-frame-publish-CA-final.3.336.json). Die Tests bestehen mit 150 Assertions und 37 ausschließlich lokalen TLS-Fällen.

```powershell
node src/bridge/mqtt_frame_publish.mjs --input evidence/export-chain-final-opaque-MAC-with-FCS.3.333.pcapng --topic its/example/packet --client-id localtest --fcs preserve
```

Das Beispiel verwendet eine vorhandene synthetische PCAPNG-Datei und bleibt ohne Netzwerk. Das Modul ist ein generischer MQTT-Exporter; das konkrete OpenTraffic-Ziel und dessen Backendvertrag sind noch nicht bestätigt. Es erzeugt keine erfundenen Legacy-Tailbytes und filtert keine GN-Sicherheitsumschläge heraus. Ein erfolgreicher QoS0-Socket-Schreibabschluss beweist keine Serververarbeitung.
