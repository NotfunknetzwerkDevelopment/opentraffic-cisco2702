# Eigene native Cache-Statusprobe 3.356

Das neue eigene 896-Byte-Diagnoseimage wurde auf dem AP ausgeführt. Der Hauptagent beobachtete sieben bestätigte CRC16-XMODEM-Blöcke, den vollständigen eigenen 43-Byte-Frame und die Rückkehr zum Bootmonitor. Dies ist eine begrenzte CPU-Diagnose, keine laufende Empfängerfirmware. [Hardwarebeleg](../evidence/cache-status-hardware-3.356.json), [eigener Frame](../evidence/cache-status-frame-3.356.bin), [eigenes Image](../firmware/notfunk-cache-status-3.356.mzip).

Der Frame `NFCSR356:` enthält vier rohe 32-Bit-Werte als je acht große ASCII-Hexzeichen, anschließend CRLF:

| Wert | Beobachtete eigene Ausgabe |
| --- | --- |
| PVR | `80212151` |
| MSR | `02001200` |
| L1CSR0 | `00010000` |
| L1CSR1 | `00010001` |

Die primärgebundene unabhängige Frameprüfung verwendet für beide Cache-Enablefelder die Maske 1: Das Daten-Cache-Enablebit ist bei dieser Probe 0, das Instruktions-Cache-Enablebit 1. Ein nichtnuller Gesamtwert von L1CSR0 bedeutet somit nicht automatisch „Cache eingeschaltet“. Die Register werden nacheinander im vom Bootmonitor übernommenen Zustand nach dem eigenen Startup gelesen. Daraus folgt weder ein atomarer Zustand noch eine Aussage zum laufenden IOS, früheren Invalidierungen, physischer Abbildung, TLB/WIMG oder DMA-Kohärenz.

Die eigenen Quellen [Assembler](../src/host/notfunk_boot_cache_probe.S), [Header](../src/host/notfunk_boot_cache_probe.h) und [Main](../src/host/notfunk_boot_cache_main.c) verwenden den erhaltenen Startup-/UARTpfad. Der neue Leaf liest zusätzlich nur SPR1010/1011; er schreibt keine Cache-/TLB-Steuerregister und startet keine Radio-/PCI-/ARM-/DMA-Funktion. Auch die normale Ausführung kann vorhandene Caches benutzen. Supervisoraufruf und gültiger exklusiver Ausgabespeicher bleiben Voraussetzungen; echte Exceptions werden nicht abgefangen. Ein vollständiger Frame oder die Monitorrückkehr messen nicht sämtliche nativen GPR-/CR-/SP-/LR-Erhaltungsregeln.

Der Softwarestand wurde vor dem Boot getrennt geprüft: zwei Autorenbauten mit jeweils 121 gezielten Assertions und bytegleichen Image-/ELF-Dateien; unabhängiger Binärreview mit 2.363 Prüfungen und zwei synthetischen Ausführungen; danach 24 unabhängige Kontrollen des gespeicherten eigenen Frames und seiner Pins. Der spätere [Nachbau aus öffentlichen Quellen](../evidence/cache-status-build-3.356.json) besteht separat 120 Assertions und erzeugt dasselbe Image und ELF. Bei der Veröffentlichung wurden nur Statuskommentare in Assembler und Main aktualisiert; ihre Code-Tokens und der vollständige Header sind erhalten. Diese Prüfungen sind keine zweite physische Beobachtung. Die tatsächliche Hardwareherkunft und Monitorrückkehr beruhen auf der Beobachtung des Hauptagenten.

Reproduzierbar unter Windows mit dem gepinnten Zig 0.13.0 und einem neuen Projektordner:

```powershell
node src/analysis/build_cache_status_3_356.mjs --zig "C:\Pfad\zig.exe" --out build/cache-status3.356/nachbau-1
```

Der [Builder](../src/analysis/build_cache_status_3_356.mjs) prüft eigene ELF-/MZIP-Bytes und begrenzte synthetische Modellfälle; er öffnet keine Hardware. Erwartete Image-SHA256: `cb120be5ed3ea2078a59aa98c259e019323a190068699d8247fd50502b544f01`. Ein Nachbau führt keinen Transfer oder Boot aus.

Der erste native Automatikbeleg bleibt trotz empfangenem Frame bei `phase_ok:false`: Seine nachgelagerte IOS-Prompterkennung lief in einen Timeout, ohne unbekannte Ersatzeingabe. Erst die getrennten späteren Prüfungen bestätigen die vollständige Original-Recovery. Der Hauptagent attestiert Modell/IOS, alle sechs BOOT-Einstellungen, alte und neue Diagnose-MD5s, leere config.txt und fehlende Startup-Konfiguration, beide ursprünglichen Funkinterfaces up, ursprüngliche Debugflags, Terminal 24/80, zurückgestellte lokale CLI-Freigabe, User EXEC und geschlossenen Port. Ebenso attestiert er die semantisch erhaltene Konfiguration mit fünf gleichwertigen Kennwortkodierungen; hier werden keine privaten Konfigurationswerte oder Rohprotokolle veröffentlicht. Diese Recovery wurde nicht unabhängig physisch beobachtet.

Kein echter MPDU-Provider, keine sichere Laufzeitinstallation im IOS, keine Puffer-Lease oder Cache/DMA-Bindung, keine vollständige RX-erhaltende Sendeunterdrückung und kein physischer Empfang bei 5900 MHz/10 MHz wurden damit nachgewiesen. Es wurden keine echten ITS-G5-Pakete oder OpenTraffic-Zustellungen belegt. Das frühere Diagnoseimage 3.353 und sämtliche eingefrorenen 3.355-Dateien bleiben unverändert.
