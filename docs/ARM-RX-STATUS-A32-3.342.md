# Eigener ARM-RX-Statusdecoder als A32-Produktionsbuild

Der neue Runner übersetzt ausschließlich das eigene Produktionsmodul `src/rx/notfunk_arm_rx_status.c` für **Cortex-A5, ARMv7-A/A32, LittleEndian, EABI5 und Softfloat**. Er erzeugt Objektdatei, Assemblerlisting und ELF. Es wird kein ARM-Maschinencode ausgeführt. Der Build ist weder ein Reset-/Startup-Programm noch ein installierbares AP-Image.

```powershell
node src/analysis/run_arm_rx_status_a32_3_342.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/arm-rx-status-a32-3.342/rebuild-1
```

Der Ausgabeordner muss neu sein. Alle Compiler-Caches, temporären Dateien, generierten ABI-Assertions, Linkerskripte und Artefakte liegen im Projekt unter diesem Ordner. Zig0.13.0 wird vor dem Build an SHA256 `2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84` gebunden. Die gesamten Quellhashes und konkreten Compilerargumente stehen im erzeugten `a32-build-report.json`.

## Tatsächlicher Artefaktumfang

| Prüfung | Ergebnis |
| --- | --- |
|ELFklasse/Maschine/Byteordnung |ELF32, ARM40, LittleEndian. |
|ELF-Flags |EABI5; ausführbares ELF mit Softfloatflag, ohne Hardfloatflag. |
|Produktionsfunktion |Nur `nf_arm_rx_status_decode`,864 Byte/216 A32-Instruktionen. |
|Abschnitte im Speicher |864 Byte RX-Text und16 Byte ausschließlich lesbare `.ARM.exidx`-Metadaten. Keine beschreibbaren LOAD-Segmente, keine `.data`-/`.bss`-Nutzdaten. |
|Externe Abhängigkeiten |Keine Undefined-Symbole, libc-/Compiler-Runtime-/Stackprotector-Aufrufe oder Syscalls. |
|Übersetzungseinheiten |Eine eigene Produktions-C-Datei; keine Tests oder Cisco-/Referenzbytes verlinkt. |
|Byteprüfung |Das erzeugte Listing wird erneut assembliert. Die tatsächlichen Textbytes von Produktionsobjekt, neu assembliertem Objekt und ELF stimmen vollständig überein. Jede Textwortposition ist vom geprüften A32-Listing abgedeckt. |

Compilezeit-Assertions binden32-Bit-Zeiger und32-Bit-Wörter sowie die echte C-ABI: Request28 Byte/Alignment4 mit Feldpositionen0/4/8/12/16/20/24; Ausgabe20 Byte/Alignment4 mit Feldpositionen0/4/8/12/16. Der numerische `arm_copy_base` und die numerische Frameadresse bleiben32-Bit-Werte. Daraus folgt keine Erlaubnis, diese Zahlen als Livezeiger zu dereferenzieren.

Die zwei frischen Builds `attempt-a` und `attempt-b` erzeugen dasselbe66.948-Byte-ELF mit SHA256 `7756756b79b1687ff62b3f1ff727a6f2ca486871134b11a54c482ff714ad5ea3`. Der vollständige Runnerstand besteht258 statische Assertions und prüft die15 unveränderlichen Dateien aus3.341 vor und nach dem Build ausschließlich anhand ihrer Längen/Hashes. Zentrale Dokumente und deren Historienerhalt betreut die übergeordnete Integration separat; alte Suiten werden nicht erneut ausgeführt.

## Softfloat und ISA-Grenzen

Bei Zig0.13 genügen die alleinigen Clangflags `-mfloat-abi=soft`/`-mfpu=none` in Verbindung mit dem Cortex-A5-CPUmodell hier nicht als Nachweis ausgeschalteter FP-/NEON-Codeerzeugung. Der Runner setzt zusätzlich ausdrücklich die Zig-Features `+soft_float` und `+strict_align` und entfernt die FP-/NEON-Register- und zugehörigen CPUfeatures. Der vollständige Featurestring ist im Bericht enthalten. Die tatsächlichen Zielmakros bestätigen A32,32-Bit-Pointer, LittleEndian und `__SOFTFP__`; `__ARM_FP`, NEON und PCS-VFP sind nicht aktiviert.

Die ARM-Attribute bestätigen `cortex-a5`, ARMv7-A, ARM-ISA und keine FP-/Advanced-SIMD-/HardFP-/VFP-Argumenttags10/12/27/28. Das Cortex-A5-Modell deklariert weiterhin seine Thumb2-Fähigkeit; die vorliegenden Mapping-Symbole und das vollständige Listing enthalten ausschließlich A32-Code, keinen Thumbcode.

ARMv7-A deklariert weiterhin das Integer-SIMD32-Architekturmakro sowie VFP-/FP-Formatmetadaten. Diese Metadaten werden ausdrücklich nicht mit tatsächlich verwendeten Einheiten gleichgesetzt. Das vollständig byteabgeglichene Produktionslisting enthält keine der geprüften FP-/NEON-/parallelen SIMD-/Coprocessor-/privilegierten Instruktionen und keine externen Aufrufe. Die `.ARM.exidx`-Einträge sind rein lesbare Toolchainmetadaten, kein ausgeführter Unwinder.

Eine ARM-Ausführung wäre eine eigene zusätzliche Prüfung. Das optimierte Listing enthält unter anderem CMN/MVN und einen nicht auf SP bezogenen STMIB; das bestehende enge Originalfragmentmodell deckt diese Produktionsfunktion nicht vollständig ab. Für diesen Crossbuild wurden weder ein breiter ISA-Ausbau noch ein Emulator-Download oder ein erfundener CPU-Erfolg vorgenommen. Separate Windows-/PPC-C- und Original-ARM-Differentialprüfungen sind von diesem statischen ARM-Zielbuild zu unterscheiden.

## Kein Boot- oder Hardwarevertrag

Der ELFentry bei `0x41000000` ist die **normale C-Funktion mit Request-/Ausgabe-/Kapazitätsargumenten**. Er benötigt einen korrekten Aufrufer, gültigen Stack und die im Header beschriebenen exklusiven unveränderlichen Kopien. Die Linkadresse ist ein eigenes Offline-Buildprofil und keine bewiesene A5-Liveadresse. Ein direktes Übertragen oder Anspringen auf dem AP ist nicht vorbereitet, autorisiert oder als installierbar nachgewiesen.

Das Modul besitzt keine feste MMIO-Bindung. Der Build liest keine Cisco-Firmware oder privaten Capturebytes, führt keine Peripherieaktion aus und ergänzt weder Slotfreigabe noch Cache-/IRQ-/DMA-/Funksteuerung. `FIELDS_MATCH` beschreibt nur die numerische Feldprüfung aus dem Produktionsheader, keine zeitliche Kohärenz, tatsächliche Frameverfügbarkeit, Livelease, gültige MPDU/FCS, TXsafe oder RF-Empfang bei5900 MHz/10 MHz.
