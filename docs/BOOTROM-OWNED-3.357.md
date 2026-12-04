# Eigener begrenzter BootROM-Transport 3.357

Der neue [C-Kern](../src/host/notfunk_bootrom_owned_357.c) ergänzt den unveränderten `notfunk_radio_fwdl`-Parser um getrennte vorgefüllte Slots, einen expliziten Commit und ein strengeres ACK-Profil. Der [PPC-Adapter](../src/host/notfunk_bootrom_owned_357_ppc.c) verwendet konkrete eigene PPC-Zugriffe; im Standardbuild ist er gesperrt. [API und Lebensdauervertrag](../src/host/notfunk_bootrom_owned_357.h), [Softwarebeleg](../evidence/bootrom-owned-tests-3.357.json), [unabhängiger Review](../evidence/bootrom-owned-public-source-review-3.357.json).

## Eingabe und Speicher

| Grenze | Vertrag |
| --- | --- |
| Originalparser-Eingabe | Vollständiger eigener dekomprimierter 8006-Container, höchstens 4 MiB und 65.536 **Gesamtrecords**, einschließlich übersprungener Records. |
| Auswahl | Höchstens 32 ausgewählte Records einschließlich Terminal; höchstens 63 Publikationsslots. Übersprungene Records behalten die bisherigen Parser-/CRC-Prüfungen. |
| Ausgewählte Bodies | 4…512 Byte einschließlich vier CRC-Bytes, gerade Länge, niemals 16 Byte. Die gesamte ausgewählte Datenmenge ohne CRC muss nichtleer sein. |
| Datenziele | Start höchstens `0x3ffff`, exklusives Datenende höchstens `0x40000`, keine Überlappung ausgewählter Nutzdatenspannen. |
| Staging | 32 Headerplätze à 32 Byte und 31 Bodyplätze à 512 Byte: 16.896 Byte, jeder Slot auf 32 Byte ausgerichtet. |
| PPC-Kontext | 18.272 Byte, Ausrichtung 32. Der zusätzliche 512-Byte-Prüfpuffer ist ausschließlich CPU-Scratch und niemals DMA-Quelle. |

Kontext und vollständiges Image müssen gültige, exklusive, disjunkte C-Objekte sein; das Image bleibt während der Sitzung unveränderlich. Zeigerprüfungen beweisen diesen Besitz nicht. `plan` validiert und erstellt Metadaten, ohne Staging zu beschreiben. `stage` füllt die ausgewählten Slots einschließlich ihrer Tails. Der Adapter versucht zuvor BME auszuschalten und Pending0 zu erreichen und reinigt danach alle Staging-Cachelines vor der ersten Publikation. Das ist kein bewiesener physischer Reclaim- oder Kohärenzvertrag.

## Commit, Terminal und dauerhafte Bindung

`commit` vergleicht vorbereitete Bytes mit dem jeweiligen eigenen Slot und setzt den Publikationszähler **vor** den echten Zeiger-/Doorbellwrites. Gewöhnliche Annahme verlangt Cause0, CRCclear und den exakt erwarteten Wechsel zwischen Headerlänge 16 und davon verschiedener Bodylänge. Cause ist im eigenen Profil ausschließlich 0 oder 2; andere Werte sind Fehler. Es gibt keine CRC-Wiederholung.

Für das Terminal muss nach dessen Commit Cause2 tatsächlich beobachtet werden, anschließend Cause0 bei CRCclear. Ohne diese frische Busy-Beobachtung bleibt die Software in `PENDING_TERMINAL_ACK`; ein Terminaltimeout liefert keinen Erfolg. Ein zusätzlicher Scratch0-Wert oder ein NF-Cookie wird nicht erfunden. Erfolgreicher Abschluss heißt ausschließlich `BLOCKS_DONE_PENDING_MODE` und belässt den alten Parser in `FINISH_WAIT`: kein Uploadmoduswort `0xA5`, kein nachträglich erfundenes READY.

Nach dem ersten Publikationscommit bleiben der gesamte Kontext und alle Slots bis zum physischen Geräte-/AP-Reset gebunden, auch bei Fehler oder DONE. Der konkrete Adapter kehrt dann nicht zurück: Er versucht BMEoff/Pending0, gibt numerischen Status aus und bleibt resident. Kein Freigeben, Wiederverwenden, BSS-Neuinitialisieren oder Monitorreload als Ersatz für Reset. Die reine C-Zustandsmaschine kann Statuswerte zurückgeben; daraus folgt keine Hardware-Freigabe. Bus-/SPR-/Storefaults liegen außerhalb der C-Fehlerbehandlung; ein `noreturn`-Quellpfad ist kein bewiesener Hardware-Trapvertrag.

Aktive Kompilierung erfordert zusätzlich `NF_BOOTROM_357_ENABLE_ACTIVE=1` und Callerflags **exakt 15**: exklusive kalte BootROM-Sitzung, Residency bis Reset, kontrollierte HF-Bedingungen und eigenes unveränderliches Image. Diese Flags sind Aufruferbehauptungen, keine gemessenen Nachweise. Kein vorhandener Startup/Main ruft den Adapter auf. Ein Transfer kann auch ohne Uploadmodus `0xA5` Firmware-/Funkwirkung haben; daraus folgt keine RF-Stille oder TX-Sicherheit.

## Reproduzieren und Prüfumfang

Unter Windows x64 mit vorhandenem gepinntem Zig 0.13.0, aus dem Repository in einen neuen Ordner:

```powershell
node src/analysis/run_bootrom_owned_3_357.mjs --zig "C:\Pfad\zig.exe" --out build/bootrom-owned-3.357/nachbau-1
```

Der öffentliche Runner benötigt keine privaten Inputs, Originalfirmware oder Downloads. Ausgabe, Cache und TMP bleiben im neuen Projektordner. **Der unveränderte `notfunk_radio_fwdl.c` muss in diesem PPC-Build mit `-O0` gebaut werden**; neuer Kern und Adapter verwenden `-O2`, die neuen Bytezugriffe `volatile uint8_t`. Pauschales PPC-O2 erzeugte bei alten Bytehelpern unaligned Loads. Der gepinnte erfolgreiche Compilervertrag ist daher Bestandteil des Nachbaus, keine allgemeine Portabilitätszusage. Windows-O2 ersetzt keinen PPC-Alignmentbeweis.

Der frühere unabhängige Review umfasst 90 eigene Windows-C-Prüfungen des Kerns mit dem alten Parser und 107 statische Source-/ELF-/Arena-/Residencyprüfungen. Der separate tatsächliche Root-CLI-Nachbau besteht je 230 C-Prüfungen unter Windows und im PPC-Modell, 27 Observerassertions sowie 10.201.456 PPC-Modellschritte mit null unaligned Zugriffen. Diese Umfänge werden nicht addiert. Modelliert wurde nur der gesperrte Defaultadapter (`−1810`, zwei Schritte vor MMIO); aktive Adapteraufrufe: **0**. Die drei Produktions-ELFs sind bytegleich zum geprüften Vorstand; der Root-Bericht ist im öffentlichen Softwarebeleg mit SHA256 `895c24b6d295cd29ec7b242ae3a46220e01954ea91b7b5a7a0234ac126518372` gebunden.

Die ELFs sind normale C-Einstiege ohne Startup-/MZIP-/Installationsimage. Es gab für diesen Baustein keinen AP-Boot, keinen echten BootROM-ACK, keine Session-/DMA-/Reclaimmessung und keinen RF-/TXsafe-/RX-/5900-MHz-/10-MHz- oder OpenTraffic-Zustellnachweis.

## Eigener ARM-ELF-Packer

Die neue [Library](../src/analysis/owned_arm_8006_3_357.mjs) erzeugt aus ausdrücklich eigenen ELF-Dateien den eingeschränkten 8006-Container sowie reine Daten-C/H-Dateien: `const uint8_t`-Array und Länge, ohne Hostmain, Cookiepump, Boot- oder MZIP-Logik. [CLI](../src/analysis/pack_owned_arm_8006_3_357.mjs), [Tests](../src/analysis/test_owned_arm_8006_3_357.mjs), [Golden-Metadaten](../src/analysis/owned_arm_context_golden_3_357.json), [Ergebnisse](../evidence/owned-arm-8006-3.357.json), [unabhängiger Review](../evidence/owned-arm-generator-independent-review.3.357.json).

Das Profil verlangt ELF32LE/ARM/EXEC/EABI5 mit Entry0, identischen physischen/virtuellen LOAD-Adressen und vollständig dateigestützten LOADs. BSS/Zero-Fill, LOAD-Überlappungen im Ziel oder in der Datei, W+X, Relocations/Dynamic/TLS, undefinierte/COMMON-Symbole und Thumb-Funktionen sind ausgeschlossen. Gaps bleiben ausgelassen, sie werden nicht mit Nullbytes gefüllt. RW-GNU_STACK-Metadaten reservieren hier keinen Speicher. Grenzen: 4 MiB ELF, 64 Programm-/128 Sektionsheader, global 4.096 Symbole und 128 Byte je Symbolname; eine geprüfte benannte Definition ist Pflicht. Das prüft Struktur, nicht ARM-Verhalten oder Authentizität.

Datenchunks sind 252 oder 508 Byte plus vier CRC-Bytes. Ein Datenrest von zwölf Byte würde den verbotenen Body16 erzeugen: Er wird ohne Padding in 4+8 geteilt oder durch vier Byte weniger im Vorgänger zu einem 16-Byte-Datentail umverteilt. Bytes und Zieladressen bleiben erhalten; Recordbudgets werden danach erneut geprüft. `--declare-own` ist zwingend, aber nur eine Aufrufererklärung. Die CLI verlangt einen neuen Ausgabeordner; sie überschreibt keine Dateien. Kürzester Nachbau allein aus öffentlichen eigenen Quellen und dem vorhandenen gepinnten Compiler:

```powershell
node src/analysis/pack_owned_arm_8006_3_357.mjs --declare-own --golden-context --zig "C:\Pfad\zig.exe" --out build/owned-arm-8006-3.357/nachbau-1
```

Der tatsächliche Root-CLI-Lauf reproduziert aus der eigenen Kontextquelle ELF-SHA256 `a23113b7…` und bytegleich den früheren eigenen Container: 1.624 Byte, sechs Records, SHA256 `be3968503dd67267c9772c200a31aa3cc974c69b3927ae402893e8c1d69b3272`. Der getrennte Root-Testbericht `02c033f9…` besteht 199 Assertions, 29 erwartete Ablehnungen und neun echte C-Aufrufe im PPC-Modell mit 639.628 Schritten. Der Peer prüft separat 476 Assertions, acht positive ELF-Profile, 46 Ablehnungen und sieben Windows-C-Init/Plan-Kompositionen. Diese Umfänge werden nicht addiert. Das kompilierte Datenobjekt enthält null Funktionen/undefinierte Symbole und exakt die Containerbytes. Kein Publish-/Adapter-/ARM-Aufruf wurde daraus ausgeführt. Das Goldenprogramm selbst verändert bei Ausführung CP15-/Exceptionzustand, liest MMIO und wartet auf Mailbox-ACKs; seine unveränderten Bytes wurden hier nur gebaut und verpackt.

## CPU-ID und historische Buildziele

Der bereits vorhandene native Kontextlauf 3.171 meldet MIDR `0x413FC090`; der erste Wert stammt aus einem echten MIDR-Read vor der späteren Guard-Konstante. Die [gebundene Identitätsevidenz](../evidence/radio-cpu-identity-3.357.json) ordnet ihn Cortex-A9 r3p0 zu. [Arm DDI0388G §4.3.1/Table4-28](https://documentation-service.arm.com/static/5f0370fccafe527e86f5bfb2#page=67) bindet Part `C09` und Variant/Revision; auch das [NXP-88W8864-Factsheet, Seite 2](https://www.nxp.com/docs/en/fact-sheet/88W8864-FACT-SHEET.pdf) nennt Cortex-A9. Cortex-A5 war ein historisches Offline-Buildtarget, keine gemessene Hardwareidentität. Uploadmodus `0xA5` ist eine getrennte Protokollkennung. Der neue Generator führt weder diese alte Messung noch neuen ARM-Code aus; CPU-ID und Compilerziel belegen keine aktuelle MMU-/Cache-/DMA-/RF-Semantik.

## Begrenzte CPU-RX-Beobachtung im Original-IOS

Der getrennte [Hardwarebeleg](../evidence/ios-cpu-rx-observer-3.357.json) dokumentiert Root als einzigen physischen Beobachter: Nach dem selektiven Store-Trace-Befehl für Radio1 wurde dessen CPU-Maskenwort `00000002` bei Printmaske0 gelesen; beide Radio0-Masken blieben in den beprobten Antworten0. Die konfigurierte Wartezeit betrug fünf Sekunden; die gesamte Aktivierungsdauer wurde nicht gemessen. Die erste Phase bleibt wegen fehlender passender Kommandoecho-Rahmung fehlgeschlagen. Ihr gesendeter Off-Auftrag gilt nicht als Rückstellbestätigung. Eine frühere Kuration hatte für den Aktivwert versehentlich die erste Null-Baseline statt der letzten Antwort gewählt; der Vorstand bleibt erhalten. Für diese damalige reine Kurationskorrektur wurde die Messung nicht wiederholt.

Eine separate Rückstellphase bestätigt positive selektive Off-Befehle für Radio1 und Radio0, vier Null-Masken sowie die genannten globalen Steuerwerte0. Originalimage-MD5s, sechs BOOT-Felder, ursprüngliche Debugflags, Radios up/up, Terminal24/80, CLI-Gate aus, User EXEC und Portschluss sind Root-Attestationen aus dieser Phase. Der unabhängige Review prüft ausschließlich Quellen und kuratierte Metadaten, keine zweite physische Beobachtung oder privaten Rohaufnahmen.

Head und Readpointer standen in den beprobten Endpunkten auf Poolstart; am ersten Eintrag waren Owner, Maske und Typ0. Daraus ist kein RX-Tracefortschritt nachgewiesen; es ist auch kein Nachweis ausbleibenden gesamten Funkempfangs. Vierbyte-Abfragen mit dazwischenliegender Ausgabe liefern weder atomaren Ring-Snapshot noch Objektlease. Paketheader und Paketbody wurden nicht gelesen. Diese IOS-Beobachtung führt den neuen BootROM-Adapter oder neuen ARM-Code nicht aus und belegt keinen vollständigen MPDU-/FCS-, RF-/5900-MHz-/10-MHz-, TXsafe-, ITS-G5- oder OpenTraffic-Zustellerfolg.

Die anschließende vollständige Wiederholung besteht laut demselben Root-Beleg in einer Phase mit 74 abgeschlossenen Befehlsantworten und 48 Vierbyte-Abfragen (192 Quellbyte-Beobachtungen): nach Store Radio0=0/0 und Radio1=2/0, nach positivem Off alle Masken und genannten globalen Steuerwerte0; Radios up/up und Bedienzustand samt Portschluss sind bestätigt. Die fünf Sekunden bleiben konfigurierte Wartezeit, keine exakt gemessene Aktivierungsdauer. Alte Fehlerphasen bleiben erhalten; auch dieser Durchlauf weist keinen RX-Tracefortschritt oder Paket-/RF-/OpenTraffic-Erfolg nach.
