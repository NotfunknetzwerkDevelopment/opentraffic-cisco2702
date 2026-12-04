# Native CPU-Diagnose und RX-Done-Metadaten 3.358

Das neue eigene Diagnoseimage wurde auf dem Cisco AIR-CAP2702I-E-K9 ausgeführt. Es besteht 230 synthetische C-Prüfungen des BootROM-Transferkerns im CPU-RAM, ruft den tatsächlich gelinkten gesperrten PPC-Adapter auf und kehrt zum Bootmonitor zurück. **Ein funktionsfähiger ITS-G5-Empfänger ist weiterhin nicht vorhanden.** Es wurde kein produktiver Radio-BootROM-Transfer ausgeführt.

## Nachweise und Nachbau

| Artefakt | Größe / SHA256 |
| --- | --- |
| [Eigenes Diagnoseimage](../firmware/notfunk-bootrom-core-diag-3.358.mzip) | 9.344 Byte / `486d801afce41f68495b1f019ba108344c0e2e119cb5cdf89c295557e2fe5eae` |
| Gelinktes ELF | 38.756 Byte / `f35ceda814aa4cba1f7ea398d08db3d2a5191faf81cfb125d99888291bc315ab` |
| Tatsächlich empfangener eigener Frame | 51 Byte / `741fb709fc1ec17c7a90998f841c42caec9da80f06034127e1572892d5675ac5` |

Die Image-MD5 `44a419477b08af5c6873b43a935dd4cf` wurde nach der Original-Recovery auch auf dem AP bestätigt. [Software- und Modellbeleg](../evidence/bootrom-diag-tests-3.358.json), [kuratierter Hardwarebeleg](../evidence/native-bootrom-diag-3.358.json), [Buildvertrag](../src/host/notfunk_bootrom_diag_3_358_BUILD.json).

Auf Windows mit dem gepinnten Zig 0.13.0, aus dem Repositoryverzeichnis:

```powershell
node src/analysis/build_bootrom_diag_3_358.mjs --zig C:\Werkzeuge\zig-0.13.0\zig.exe --out build/bootrom-diag-3.358/eigener-nachbau
```

Das Ausgabeverzeichnis muss neu sein. Compiler-SHA256: `2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84`. Der unveränderte `notfunk_radio_fwdl.c` wird zwingend mit O0 gebaut; neue C-Einheiten verwenden O2. Der Defaultadapter bleibt gesperrt und besteht im gelinkten ELF aus `li r3,-1810; blr`. Aktive PCIe-/DMA-/Radiozugriffsfunktionen und ein ARM-Image fehlen im Linkergebnis. Ein unabhängiger Neubau erzeugte ELF, Payload und MZIP vollständig bytegleich.

Der neue Startup speichert Monitor-SP/LR außerhalb der BSS, nullt die BSS und nutzt einen eigenen 64-KiB-Stack. Der feste Gesamtbereich ist auf 128 KiB begrenzt; 2.496 Byte bleiben vor dessen Ende frei. Main liest die BSS-Canary vor dem ersten Testaufruf. Der vollständige Bootmodelllauf umfasst 230 C-Prüfungen einmal, neun Modellfälle und 81 Assertions; ergänzende unabhängige Mini-Aufrufe prüfen andere Eintritts- und Fehlerbedingungen, ohne die alte 241er Suite zu wiederholen.

Die eingefrorenen O0-Parserfunktionen enthalten Compiler-Fehlertraps. Nicht abgefangene echte Bus-/SPR-/Ausnahmefehler und der vom Bootmonitor übernommene Cache-/Supervisorzustand bleiben Grenzen. Das Image wird über den MZIP-Loader des Bootmonitors gestartet; es ist kein freigegebener IOS-RAM-Copy-and-Jump-Einstieg. Die bekannte UART ist eine beabsichtigte Peripheriewirkung. Ein vollständiger physischer Frame wurde beobachtet; daraus folgt keine allgemeine UART-Timing- oder RF-Ruhegarantie.

## Tatsächlicher Ablauf und Wiederherstellung

Der AP bestätigte 73 CRC16-XMODEM-Blöcke mit jeweils 128 Nutzbytes. Der anschließend empfangene Frame lautet, gefolgt von CRLF:

```text
NFBRD358:0000000000000000000000E6FFFFF8EE00000000
```

Die fünf Worte bedeuten Gesamtstatus 0, C-Teststatus 0, 230 Prüfungen, Defaultadapter-Rückgabe −1810 und BSS-Canary 0 vor dem Test. Es sind echte AP-Instruktionen mit synthetischen RAMfällen. Weder ein Geräte-ACK noch DMA-, Radio-RX- oder ITS-G5-Daten wurden damit getestet. Die synthetischen Testkontexte dürfen zurückgesetzt werden; das ist keine Freigabe für produktiven DMA-Reclaim oder Monitorrückkehr nach einem echten Publikationscommit.

Die erste Automationsphase beobachtete den erfolgreichen Frame, die Monitorrückkehr und den bestätigten Original-Reset. Die anschließende automatische IOS-Prompterkennung lief in ein Timeout. **Diese Phase bleibt fehlgeschlagen.** Eine separate frische Sitzung bestätigt Original-IOS JK8b, alle sechs BOOT-Einstellungen, MX-/XX-Prüfsummen, beide ursprünglichen Funkinterfaces up/up, leere `config.txt`, fehlende Startup-Konfiguration und die neue Diagnose-MD5. Ursprüngliche Debugflags wurden zusätzlich über den Reset hinweg verglichen. CLI-Sperre, Terminal 24/80, User EXEC und geschlossener COM15 sind bestätigt.

Vor und nach dem Test sind exakte private 22.165-Byte-Konfigurationsdateien gesichert. Für die Nachherdatei wurden 448 unterschiedliche Snapshotbytes ausgelesen und in eine gepinnte exakte Basis eingesetzt. Die Ganzdatei-MD5 stimmt mit der AP-Datei überein; es wurde nicht behauptet, alle 22.165 Byte erneut vom AP gelesen zu haben. Der lokale Vergleich bestätigt ausschließlich geänderte Kopfzeit und fünf gleichwertige Zugangsdatenkodierungen. Alle übrigen Konfigurationsbytes bleiben gleich. Werte, Kodierungen und vollständige Konfigurationen werden nicht veröffentlicht; eine Rückspielung oder Startup-Speicherung war nicht erforderlich.

Zwischen den Sicherungsversuchen wechselte eine DHCP-Zeile zwischen zwei bereits exakt gesicherten Fassungen mit 22.148 und 22.165 Byte. Der neue Test startete erst nach einem Ganzdatei-Prüfsummennachweis der tatsächlich aktuellen Fassung. Frühere Größen-, Echo- und Automationsfehler bleiben erhalten. Unbekannte Dialoge erlauben keinen Return-Fallback.

Für einen erneuten kontrollierten Diagnosetest gilt dieser bereits erprobte Ablauf:

1. Frischen Originalzustand, BOOT-Werte, verfügbare Flashkapazität und eine exakte aktuelle Konfigurationssicherung prüfen. Nur ein Prozess verwendet die Konsole.
2. Imagegröße und Prüfsummen prüfen. Originaldateien und BOOT-Pfad erhalten. Unter einem bereits belegten Dateinamen keine neue Datei überschreiben.
3. Den Original-Neustart kontrolliert abbrechen. Ist die Zieldatei noch nicht vorhanden, am frischen Bootmonitor das eigene Image mit `copy xmodem: flash:/notfunk-bootrom-core-diag-3.358.mzip` übertragen; 73 bestätigte CRC16-Blöcke und Dateigröße prüfen. Eine bereits vorhandene Datei ausschließlich nach bestätigter Bytegleichheit verwenden.
4. Am frischen Bootmonitor `boot flash:/notfunk-bootrom-core-diag-3.358.mzip` ausführen. Genau einen vollständigen 51-Byte-Frame und die gesonderte Rückkehr zu `ap:` verlangen.
5. Am frischen Monitor `reset` ausführen und ausschließlich dessen genaue Rückfrage beantworten. Anschließend Original-IOS und die oben genannten BOOT-/Image-/Interface-/Konfigurations- und Konsolenmerkmale vollständig prüfen. Bei unbekanntem Zustand keine weiteren Eingaben raten.

Die privaten seriellen Zugangsmittel werden nicht publiziert. Der frühere Installer 3.280 und konsumierte Boot-/Reload-Handoffs bleiben stillgelegt. Dies ist ein installierbares Diagnoseimage, keine installierbare Empfängerfirmware.

## Neue tatsächliche RX-Metadaten

Vor dem nachfolgenden nativen Neustart wurde der normale RX-Kontext im laufenden Original-IOS beobachtet. [Kuratierter CPU-Metadatenbeleg](../evidence/ios-rx-done-metadata-3.358.json).

| Feld | Beobachtung |
| --- | --- |
| Radio1 Driver | `0AFBD358` |
| Funktionszeiger `Driver+F07A8` | `0192CBCC` |
| Kontext `N=[Driver+F09FC]` | `0AE2AA8C` |
| Backingwert `B=[N+1054]` | `1F315750` |
| Ringende `E=[N+4BF4]` | `1F3190CC` |
| Cursorwert `Q=[N+4BF0]` | `1F318E7C` |

Alle genannten Adressen und Offsets sind hexadezimal. Der Callback ist ein Codezeiger. Sein übergebener Kontext liegt inline bei `Driver+F09E0`; er ist kein Paketpointercache. Die Originalgeometrie ergibt Ringbeginn `B+357C=1F318CCC` und Ende `B+397C=1F3190CC`: 256 Zellen zu vier Byte. Der beobachtete Cursor entspricht Index 108. **Dieser Index ist kein Paketzähler oder Fortschrittsnachweis.**

Die erste Beobachtung stoppte nach 18 Vierbyteaufrufen, weil B außerhalb des erlaubten CPU-Heaps lag. Diese Phase bleibt als begrenzter Fehlstopp erhalten. Eine neue Sitzung las ausschließlich weitere Metadatenfelder im CPU-Heap und bestätigte die Ringarithmetik: 49 Phasenabfragen, darunter 27 Vierbyteaufrufe mit insgesamt 108 Quellbyte-Beobachtungen. Es gab keine Dereferenzierung von B, Q oder einer Ringzelle, keine Tokenfolge und keine Paketbytes. Die Trace-/Printmasken blieben null; alle Konsolenänderungen wurden zurückgestellt.

Gleiche Endpunktproben beweisen keine Atomizität, keinen Ausschluss von ABA und keine stabile Allokation oder RX-Lease. Nach dem Neustart gelten diese Zeiger nicht als aktuell und müssen vor neuen Zugriffen frisch gebunden werden.

## Unaufgelöste Treiberverträge

Die eng geprüften neuen Kanten und ihre getrennten Reviews stehen im [Vertragsbeleg](../evidence/rx-dma-tx-contracts-3.358.json):

- Ein bedingter Startup-TLB-Eintrag umfasst den numerischen IOMEM-Bereich. Ein tatsächlicher aktiver IOS-Daten-TLB einschließlich MAS7, SoC-RAM-/Bridge-Routing und aktuelle Cache-/DMA-Bedingungen sind nicht beobachtet. Regionsname und Poolklasse erlauben keinen Ringzugriff.
- Der Standard-Poolcallback erhöht einen Referenzzähler; er füllt keinen Paketkörper. Refill schreibt Verwaltungsfelder und publiziert einen Puffer. Die zusätzlichen acht Bytes hinter `P48` können als Kopieranforderung erhalten bleiben. Ein deviceproduzierter exklusiver gefüllter Endpunkt samt Completion-/Format-/Besitzvertrag fehlt.
- Der untersuchte Post-Sniffer-Pfad verwaltet eine Pendingliste und kann Deskriptoren publizieren. Das Belegungsbyte liegt nach korrigierter ARM-Dekodierung bei `S+0x83`. Die Kante belegt keine vollständige Sendeunterdrückung und kein RX-erhaltendes Auto-ACK-/CTS-Gate.

Vollständige passive Radioansteuerung, geeignete HF-Testbedingungen, nachgewiesener Empfang bei 5900 MHz mit 10 MHz Kanalbreite, echte ITS-G5-Pakete und tatsächliche OpenTraffic-Zustellung bleiben offen. Ohne geschlossenen RX-erhaltenden TX-Sperrnachweis und bestätigten HF-Aufbau werden keine experimentellen Funkparameter geschrieben. Ein weiterer synthetischer Selbsttest ersetzt diese Nachweise nicht.
