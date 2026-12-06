# Eigener ARM-RX-Statusdecoder: C, Zielbuild und Emulation

Der eigene C-Decoder liest eine **exklusive unveränderliche Kopie** eines internen8-Byte-ARM-Statusslots. Er ist kein4-Byte-Hostringtokenparser. Bei gesetztem Readybit20 vergleicht er `(status >> 4) & FFFFh` mit den zwei explizit kopierten Längenbytes an der numerischen Adresse `arm_frame+60h`; Gleichheit und eine Länge bis2000h ergeben `FIELDS_MATCH`. Auch0/1 sind zulässig. Die numerische ARMadresse wird niemals direkt dereferenziert: gelesen wird ausschließlich aus dem angegebenen privaten Kopiefenster, das nur diese zwei Bytes enthalten darf.

Vier Slotbytes genügen für `NOT_READY`; Slot+4 und sämtliche Framefelder bleiben dann ungelesen. Request-/Ausgabemetadaten müssen weiterhin gültig sein. Zusätzliche C-Guards prüfen Zeigerendwrap, Ausrichtung, Größen, Kapazitäten, Budgets und Aliase über **ganze Kapazitätsspannen einschließlich Tails**. Nur `FIELDS_MATCH` schreibt die fünf Ausgabewörter. Alle Fehler und `NOT_READY` erhalten sämtliche Ausgabekapazitätsbytes; Erfolg erhält den unbenutzten Tail. Weder die einzelnen Stores noch der Feldvergleich beweisen atomare Publikation, zeitliche Kohärenz zwischen Kopien, Frameverfügbarkeit oder Livelease.

| Getrennter Nachweis | Tatsächlich geprüfter Umfang |
| --- | --- |
|3.342, Windows-natives C und PPC-C-Modell |Je92 C-CHECKs;290 zusätzliche Observerassertions für tatsächliche Produktionsaufrufe, Byteoracles, Fehlerpfade und ABI. Windows-Hostausführung ist keine native ARM-Ausführung. |
|3.342, Original-ARM-Präfix gegen eigenes PPC-C |41 Paare mit identischen unveränderlichen Slot-/Längenbytes, dazu14 zusätzliche C-only-Guardfälle;795 Assertions.374 Original-ARM- und10.440 PPC-C-Modellschritte. Originalnachfolger und MMIO bleiben unbetreten. |
|3.342, echter A32-Crossbuild |Eine eigene Produktions-C-Datei,258 statische Assertions,864 Byte/216 A32-Instruktionen. ELF32LE/ARM/EABI5/Softfloat; keine Undefineds, Runtimeaufrufe oder beschreibbaren LOAD-Segmente. ASM-Reassemblat, Objekt und ELF haben identische Textbytes. Dieser Buildrunner führt selbst keinen ARM-Code aus. |
|3.343, tatsächlicher eigener A32-Code in Unicorn |16 Produktionsfälle und2 getrennte Harnesskontrollen,247 Assertions und2.511 Codehookereignisse in den Produktionsfällen. Das sind Emulatorereignisse, keine Hardwarezyklen oder native Leistungswerte. |

Die C-Schutzregeln sind eigene API-Regeln und werden nicht als zusätzliche Guards des Original-ARM-Codes ausgegeben. Die32-Bit-ARM/PPC-ABI umfasst28 Requestbytes und20 Ausgabebytes; die native Win64-Struktur ist davon zu unterscheiden. Der Win64-Unicorn-Harness serialisiert ausdrücklich sieben LE32-Requestwörter statt Hostzeiger zu kürzen. [C-Build-/Guardbeleg](../evidence/arm-rx-status-final.3.342.json), [Original-/C-Parität](../evidence/arm-rx-status-parity-final.3.342.json), [A32-Crossbuildbeleg](../evidence/arm-rx-status-a32-final.3.342.json).

## Unicorn ist ein ISA-Testprofil

Der unabhängige Emulator führt unveränderten eigenen A32-Produktionscode aus dem66.948-Byte-ELF mit SHA256 `7756756b79b1687ff62b3f1ff727a6f2ca486871134b11a54c482ff714ad5ea3` aus. Unicorn2.1.4 bietet kein Cortex-A5-Modell; ausgewählt wird ausdrücklich **Cortex-A7 als ARMv7-A-Softwaremodell**. Der Cortex-A5-Zielbuild ist dadurch nicht auf A5-Silizium oder dessen Mikroarchitektur validiert. [Frischer Unicorn-Beleg](../evidence/arm-rx-status-unicorn-final.3.343.json).

Nur eigene RAM-/Code-/Stackseiten sind gemappt. Der Loader berücksichtigt, dass Text und lesbare `.ARM.exidx`-Metadaten dieselbe4-KiB-Seite teilen; Codehooks beschränken Ausführung auf die tatsächlichen864 Textbytes. Reads/Stores werden nach logischen Spannen und ganzen Endbytes geprüft. R4..R11 und SP müssen erhalten bleiben; PC muss den Rückkehrsentinel erreichen. LR und Bedingungsflags sind volatile, intern ist nicht an jeder Instruktion8-Byte-SP-Ausrichtung verlangt. Ein Instruktionsbudget-Stopp mit `UC_ERR_OK` wird ausdrücklich nicht mit natürlicher Rückkehr verwechselt. Die zweite Harnesskontrolle prüft einen absichtlich ungemappten Gastrequest; sie ist kein Nachweis nativer C-Objektgültigkeit oder eines echten MMIO-Reads.

Der ELFentry bei41000000h ist eine normale C-Funktion mit Request-/Ausgabe-/Kapazitätsargumenten, kein Reset-/Startupentry. Diese Linkadresse ist ein eigenes Offlineprofil und keine bewiesene A5-Liveadresse. Ein direktes Übertragen oder Anspringen auf dem AP ist nicht vorbereitet oder als installierbar nachgewiesen. [Details des Zielbuilds](ARM-RX-STATUS-A32-3.342.md).

## Lokal reproduzieren

Alle folgenden Ausgabeordner müssen neu sein. Zig0.13.0 ist an SHA256 `2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84` gebunden. Die Paritätsprüfung benötigt den eigenen lokalen Original-Recordstream mit SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`; dieser wird nicht veröffentlicht.

```powershell
node src/analysis/run_arm_rx_status_3_342.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/arm-rx-status-3.342/reproduce
node src/analysis/check_arm_rx_status_parity_3_342.mjs ..\cisco2702-main-8006 artifacts/offline/arm-rx-status-ppc-3.342.elf -
node src/analysis/run_arm_rx_status_a32_3_342.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/arm-rx-status-a32-3.342/reproduce
node src/analysis/run_arm_rx_status_unicorn_3_343.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/unicorn-arm-status-3.343/reproduce
```

Für den letzten Aufruf müssen Unicorn-DLL und Header bereits **privat** unter `private/tools/unicorn-2.1.4/core` liegen. Grundlage ist das Windows-amd64-Wheel `unicorn-2.1.4-py2-none-win_amd64.whl`, SHA256 `c1d53d2416d270cf8a6a6e38c2530ca436494d6c7f4377a03d5eb07b25d8dc27`. Die extrahierte DLL ist an SHA256 `010d85dce84b8f6ffaec3d5420f1b5f7768f859eb831be574c7da23e656ee8f1` gebunden; auch die benötigten API-Header werden gehasht. Der Runner lädt keine Abhängigkeiten herunter. Pythoninstallation, globale Bibliotheksinstallation und Truststoreänderung sind nicht erforderlich. Wheel, DLL und Drittanbieterheader werden nicht veröffentlicht; vorgesehen sind eigener Wrapper, eigene ELFs und numerische Belege. APIgrundlage sind die [offiziellen2.1.4-Header](https://github.com/unicorn-engine/unicorn/tree/2.1.4/include/unicorn).

Für eine neue lokale Vorbereitung gibt es den versionierten [Staginghelfer](../src/analysis/stage_unicorn_3_343.mjs). Das gepinnte Wheel muss bereits innerhalb des Projekts liegen, im folgenden Beispiel unter `private/reference`; der Zielordner darf noch nicht existieren und muss im privaten Projektbereich liegen. Archiv und Ziel werden deshalb an verschiedenen Pfaden bereitgestellt:

```powershell
node src/analysis/stage_unicorn_3_343.mjs --wheel private/reference/unicorn-2.1.4-py2-none-win_amd64.whl --out private/tools/unicorn-2.1.4
```

Der Helfer lädt nichts herunter, installiert nichts und lädt die extrahierte DLL nicht. Er prüft das festgepinnte Archiv und den DLL-Hash vor der ersten Ausgabe und schreibt ausschließlich zwölf API-Header, die DLL sowie ein eigenes Hashmanifest in das neue private Ziel. Ein vorhandenes Werkzeugverzeichnis wird verweigert; in einem bereits vorbereiteten Arbeitsstand ist kein erneutes Staging dorthin erforderlich. Ein unabhängiger frischer Lauf verglich alle13 Datei-Hashes mit der ursprünglichen Extraktion.107 Assertions bestätigen außerdem die Abweisung eines falschen Archivhashs, den unveränderten Inhalt samt Änderungszeiten eines vorhandenen Ziels und die Abweisung eines Ziels außerhalb von `private`. Der [Stagingreview](../evidence/unicorn-staging-review.3.343.json) enthält ausschließlich Metadaten, keine Drittanbieterdateiinhalte.

Frühere Fehler im Observer zur erfolgreichen Storefolge und im JSON-Schlüssel des Harness sind samt Vorständen getrennt erhalten; der Produktions-C-Code beziehungsweise das A32-ELF wurde dafür nicht geändert. [C-Observerkorrektur](../evidence/arm-rx-status-correction.3.342.json), [Harnesskorrektur](../evidence/unicorn-SP-key-correction.3.343.json).

Unverändert offen bleiben Originalproducer, sichere Livekopie, Generation/Lease, Cache/MMU/DMA/IRQ, Flag80, Frame-/Raw-MPDU-/FCS-Gültigkeit, vollständige Sendeunterdrückung, echter RF-Empfang und5900 MHz/10 MHz. Kein Hardwarezugriff, AP-Installations-, Firmwaretransfer-, Neustart- oder Zustellnachweis folgt aus diesen Softwareprüfungen.
