# RX-Producer-/Requestgrenze 3.362

Ein zusätzlicher ARM-Callerpfad bindet ein numerisches Zielwort an die Bildung der A-Requeststruktur. Mode 0 setzt `N` über Frame-/State-Längen, Vier-Byte-Rundung und bedingte Ersatzwerte; `N` bleibt die angeforderte Länge, nicht der gemessene Schreibumfang. Der ARM-Statusslot, der 4B-HostDone-Descriptor und die geschützte `W+8`-Längenänderung sind getrennte Pfade. Es fehlt eine durchgehende Producer→Completion-Bindung, die für denselben normalen RX-Frame gefüllte Bytes bis `[E,E+8)` bestätigt. Peerreview: 27 gezielte Prüfungen bestanden. [Befund](RX-PRODUCER-BOUNDARY-3.362.md), [kuratierter Beleg](../evidence/rx-producer-boundary-3.362.json).

Keine Hardware/CPU-Ausführung, COM15 oder alten Suiten. Kein gefüllter MPDU/FCS-, aktiver Mapping-, DMA-/Cache-, Besitz-, TX-Sperr- oder RF-Nachweis.

Stand3.362 wurde nach ausdrücklicher Freigabe als Fast-Forward in PR #1 übertragen; bestätigter Head `b1021e4a88e83f221d4be59aeb3904ab5717b3d0`, offen/draft/unmerged. [Uploadbeleg](../evidence/github-publication-3.362.json).

## Vorheriger Stand: 3.361

Der Originalpfad fordert `P48+8` an; tatsächliches Füllen der acht Bytes am Ende bleibt unbewiesen. Ein Zwei-Byte-Prefix wird vor der Scatterentscheidung aus `Desc+0x24` oder ersatzweise `Desc+0x28` angefordert. Die 296-Byte-Copyroutine kopiert exakt angeforderte Quellbytes und füllt keinen Tail. Scatter-Fallback ändert die Quellgeometrie. Der Headerclamp auf `C` wird von Zielvorlauf und `u16(C-Hdesc)` mit ungekürztem `Hdesc` gefolgt; `Hdesc≤C` bleibt Voraussetzung. Das Unterlaufbeispiel ist kein Liveinput und kein Gerätefehler. [Befund](RX-COPY-TAIL-3.361.md), [kuratierter Beleg](../evidence/rx-copy-tail-contract-3.361.json).

119 neue statische Prüfungen, 105 Instruktionsanker; Peer bestätigte 25 gezielte Prüfungen. Keine Hardware, CPU-Emulation, COM15, Builds oder alten Suiten. Kein gefüllter MPDU/FCS-, aktiver Mapping-, DMA-/Cache-, Besitz-, TX-Sperr- oder RF-Nachweis. Stand3.361 ist im bestehenden offenen Draft-PR #1 enthalten; bestätigter Head `e1032a0aa4ae99473fc77b351691be33f2b2b404`. [Uploadbeleg](../evidence/github-publication-3.361.json).

## Vorheriger Stand: 3.360

416 Originalbytes und104Instruktionsanker des Writers FILE005404CC–0054066B sind gebunden. Die getrennten Selectorpfade schreiben MAS0–MAS3; F-Bits4–7 werden nur in Scratchwerten abgelegt, MAS7 wird nicht geschrieben/wiederhergestellt. Ein korrigierter direkter Scan für relative FILE- und absolute VA-Sprungziele findet in der festgelegten aligned-IText-Suche null Referenzen; Pointerliteral- und begrenzte LIS-Paar-Suchen ebenfalls null. Das ist keine universelle Unerreichbarkeit. Der Nullpfad geht in Diagnosecallees und zurück in die Deskriptorbehandlung, kein sicherer lokaler Reject. [Befund, Korrekturhistorie und Grenzen](TLB-WRITER-3.360.md), [kuratierter Beleg](../evidence/tlb-writer-contract-3.360.json).

Keine CPU-Ausführung, Hardware, COM15, Builds oder alten Suiten. Aktuelle IOS-TLB-Zuordnung, MAS7, RAM-/Busabbildung, Cache/DMA, Pufferbesitz und RX-erhaltende TX-Unterdrückung bleiben offen. Der GitHub-Upload 3.359 in den bestehenden offenen Draft-PR ist separat bestätigt: [Veröffentlichungsstand](PUBLICATION.md).

## Vorheriger Stand: 3.359

Das neue synthetische108B-Paket durchläuft tatsächlich GNU Radio (4461Samples/35688CF32B), getrenntenGR-RX (104BohneFCS), unabhängigeNode-Dekodierung und8922B-CS8. Beide frischen unabhängigenDekodierungen ohne vorgegebenePayload ergeben identische108B einschließlich gültigerFCS. Anschließend erzeugen die tatsächlich dekodiertenBytes überPCAPNG und unverändertesC/WASM exakt einen simulierten106B-NDJSON-Punkt. Öffentliche eigeneQuell-/Daten-Snapshots und ein neuerNode-Checker sind lokal vorhanden; ersterNachprüflauf72Prüfungen. [Nachprüfung und Grenzen](OFFLINE-CAM-PHY-3.359.md).

Unabhängige Prüfungen: Paket63/11Abweisungen, PHY-/CS8-Actual18976Checks, Transport36/14Quellkontrollen und46Actualchecks. Autorprüfungen und unabhängigeReviews bleiben getrennt. KeineAP-/HackRF-/COM15-Nutzung, keineRF-Aussendung. Vollständiger nativerRX-/DMA-/Cache-/Puffervertrag, RX-erhaltendeTX-Sperre, geeigneterHF-Aufbau, physischer5900MHz/10MHz-Empfang und echteOpenTraffic-Zustellung bleiben offen.

302Pausendateien vollständig neu gehasht und unverändert;60Checkpoints/256Exporte erhalten. Nach ausdrücklicher Freigabe wurde Stand3.359 in den bestehenden PR1 übertragen. GitHub bestätigt Head c8219b75a1571c71fa310e9b030bffffae97700a; PR weiterhin offen/draft, Repository öffentlich, main unverändert. Fast-Forward, kein Merge/Force-Push und keine Sichtbarkeitsänderung. [Veröffentlichungsstand](PUBLICATION.md), [kuratierter Softwarebeleg](../evidence/offline-cam-phy-3.359.json).

Nachfolgende Abschnitte beschreiben frühere Stände.

# Native CPU-Diagnose, vollständige Recovery und RX-Metadaten3.358

Neues eigenes Diagnoseimage auf dem AP bestanden:9.344Byte,73CRC16-XMODEM-Blöcke,51-Byte-Frame mit Status0/0/230/FFFFF8EE/0 und frische Monitorrückkehr. Der tatsächlich gelinkte Defaultadapter bleibt bei−1810 gesperrt. Kein aktiver PCI-/Radio-/DMA-/ARM-Pfad wurde gestartet. Das vollständige neue Bootmodell und der unabhängige bytegleiche Neubau sind getrennte Softwarebelege. [Quellen, Image, Nachbau und Recovery](NATIVE-CORE-RX-3.358.md).

Die erste Automationsphase bleibt wegen nachfolgendem IOS-Prompttimeout fehlgeschlagen. Die getrennte31-Abfragen-Recovery bestätigt Original-JK8b, sechsBOOT-Werte, MX-/XX-/neueImage-MD5, beideInterfacesup/up, config.txt0/startupabsent, ursprünglicheDebugflags, CLIoff/TTY24_80/UserEXEC/COMclosed. Exakte22165B-Konfiguration durch448verschiedene Snapshotbytes+pinnedRest+GanzdateiMD5; Kopfzeit und fünf lokal gleichwertige Zugangsdatenkodierungen sind die einzigen Unterschiede. Keine Konfigurationsrückspielung oder Startup-Speicherung nötig. [Hardwarebeleg](../evidence/native-bootrom-diag-3.358.json).

Vor dem Neustart neue RX-CPU-Metadatenphase mit49Abfragen/27×4=108Quellbytes; erster getrennterFehlstopp18×4=72B bleibt erhalten. Hook→N→B/E/Q und256×4-Ringarithmetik/Index108 bestätigt; keine IOMEM-/Ringzellen-/Token-/Paketfolge. Endpunktgleichheit ist kein Lease-/ABA-/Atomizitätsnachweis; Zeiger nach Neustart nicht als aktuell verwenden. [Metadaten](../evidence/ios-rx-done-metadata-3.358.json).

Neue Originalanalysen schließen weder aktuellen IOS-TLB/MAS7/physRAM/Cache/DMA noch P48+8-Füllung oder RX-erhaltende vollständigeTX-Unterdrückung. Sourcekorrekturen S+0x83 und0475A904→0475A8C4 sind unabhängig geprüft; Erstfassungen bleiben erhalten. [Verträge und offene Kanten](../evidence/rx-dma-tx-contracts-3.358.json).

Das Projekt bleibt ohne nachgewiesenen5900MHz-/10MHz-/ITS-G5-/OpenTraffic-Empfang. Kein experimentellerRFwrite ohne vollständigenTX-Sperrnachweis und bestätigten geeignetenHF-Aufbau. Bestehende Hardware- und privateGitHubfreigaben gelten weiter, keinMerge/Force/Publictoggle. Alle Originale,60Checkpoints,256Exporte und eingefrorenen Vorgänger erhalten. Nachfolgende Abschnitte sind historische Stände.

# Eigener BootROM-Core, ARM-Packer und CPU-RX-Beobachtung3.357

Der neue eigene BootROM-Transport besitzt getrennte vorgefüllte Slots, einen Commit vor der Zeigerpublikation und ein konservatives Terminal-ACK-Profil. Sein konkreter PPC-Adapter bleibt im Standardbuild gesperrt und wurde nicht auf dem AP ausgeführt. Der öffentliche Nachbau besteht je 230 C-Prüfungen unter Windows und im PPC-Modell; neue Quellen und alle drei Produktions-ELFs sind unabhängig geprüft. Feste MMIO-Werte oder Callerflags werden dadurch nicht zu gemessenen DMA-/RF-Verträgen.

Ein neuer eigener ARM-ELF→8006-/Daten-C-Generator schließt die reproduzierbare Bildvorbereitung ohne den alten monolithischen Hostmain. Der 1.624-Byte-Referenzcontainer aus 1.252 Byte eigenem ARM-Code ist bytegleich. 199 gezielte Prüfungen mit neun echten C-Plan/Stage-Aufrufen und ein getrennter unabhängiger Review mit 476 Prüfungen und sieben Windows-C-Kompositionen bestehen. Der Generator startet keinen ARM-Code, keinen Adapter und erzeugt kein MZIP. [Integration und Nachbau](BOOTROM-OWNED-3.357.md).

Am laufenden Original-IOS wurde die begrenzte CPU-RAM-Beobachtung aufgebaut. Beide Radiomaskenpaare wurden zunächst als null gelesen; der positive Storebefehl änderte Radio1 auf Trace2/Print0, Radio0 blieb null. Die zuerst gescheiterte Antwortzuordnung und die getrennte vollständige Rückstellung bleiben getrennte Belege. Beide Maskenpaare und die globalen Gates sind wieder null; Originalprüfsummen, beide Interfaces up/up, ursprüngliche Debugflags, Terminal24/80, CLI-Sperre, User EXEC und Portschluss sind bestätigt. Es gab keinen Neustart, Firmwaretransfer oder experimentellen RF-Parameterwechsel. Der beprobte Ringzustand lieferte keinen RX-Tracefortschrittsnachweis; Paketheader und -körper wurden nicht ausgelesen. [Kuratierter CPU-Hardwarebeleg](../evidence/ios-cpu-rx-observer-3.357.json).

Der bereits vorhandene native MIDR-Wert413FC090 benennt Cortex-A9r3p0. Frühere A5-Compilerziele und das A7-Softwaremodell identifizieren keine andere gemessene CPU; der Uploadmodus0xA5 bleibt davon getrennt. [CPU-Zuordnung](../evidence/radio-cpu-identity-3.357.json).

**Eine installierbare, nachweislich empfangende ITS-G5-Firmware ist weiterhin nicht vorhanden.** Vollständige RX-erhaltende TX-Unterdrückung, geeignete HF-Testbedingungen, physischer5900-MHz-/10-MHz-Empfang, voller MPDU-/FCS-/Puffer-/Cache-/DMA-Vertrag und tatsächliche OpenTraffic-Zustellung sind unbewiesen. Die vorhandene Freigabe für AP/COM15/Transfer/Neustart und den geprüften privaten GitHub-Upload gilt weiter; sie ersetzt weder den TX-Nachweis noch die HF-Testbedingungen. Angaben zur vorhandenen HF-Testausrüstung sind angefragt und noch nicht beantwortet.

Alle 60 Checkpoints, 256 Exporte und eingefrorenen Vorgänger bleiben erhalten. Die Erhaltung pinnt das3.356-Manifest d8d2c2c4… im Commit cbe63b5… mit25 unveränderlichen Dateien und vier historischen Dokumentständen. Neue Arbeit und Cachedateien bleiben im Projekt; Rohkonsole, Konfigurationen, Zugangsdaten und Cisco-Originalfirmware bleiben privat.

Nachfolgende Abschnitte sind historische Stände.

# Native Cache-Messung und produktiver Hostkonverter 3.356

Der neue produktive Hostpfad verarbeitet lokale PCAPNG-Frames über den unveränderten C-Konverter als importfreies WebAssembly und schreibt dessen tatsächliche JSON-Bytes als NDJSON. Quellkennung, Unixzeit, Positionsverfügbarkeit und Genauigkeit bleiben ausdrücklich vorgegebene Policy. Autoren- und unabhängige Tests sowie ein eigener CLI-Integrationslauf bestehen; es wird kein Netzwerkziel erfunden. [Nutzung und Softwarebeleg](PCAPNG-OTV2-CLI.md).

Die neue eigene Cache-Leseprobe wurde auf dem AP ausgeführt: 896 Byte, sieben bestätigte CRC16-XMODEM-Blöcke, ein vollständiger eigener 43-Byte-Frame und Rückkehr zum Bootmonitor. L1CSR0=00010000 und L1CSR1=00010001 bedeuten bei Enablemaske1 Daten-L1 aus und Instruktions-L1 an im übernommenen Bootkontext. Das ist keine Aussage über laufendes IOS, WIMG/TLB oder DMA-Kohärenz. Der Nachbau aus den eigenen Repoquellen erzeugt bytegleiches Image und ELF. [Cache-Diagnose, Nachbau und Recovery](NATIVE-CACHE-STATUS-3.356.md).

Die getrennte Original-Recovery ist vollständig geprüft: erwartetes IOS und alle sechs BOOT-Werte, alte und neue Diagnose-MD5s, ursprüngliche Funkinterfaces, Debugflags, Terminal24/80, eingeschränkte CLI, User EXEC und geschlossener Port. Die vollständige 22.165-Byte-Konfiguration wurde gegen den AP-Dateihash rekonstruiert; nur Kopfzeit und fünf gleichwertige Zugangsdatenkodierungen unterscheiden sich. Der erste Automatikbeleg behält seinen Prompt-Timeoutstatus. Physische Beobachtung und private Konfigurationsprüfung führte root aus; andere Agenten prüften eigene Frames, Bild-/Quellpins und kuratierte Metadaten.

Die neue statische Treiberprüfung trennt Runtime-Commandsender und BootROM-Upload, begrenzt einen künftigen Transfer auf BLOCKS_DONE/PENDING_MODE vor A5 und benennt frische Quittungen sowie DMA-Besitz ausdrücklich als offene Liveverträge. Die RX-Geometrie braucht zusätzliche QoS- und Scatter-Fallbackbedingungen; P48+8 ist noch kein gefüllter MPDU-/FCS-Nachweis. Es wurde dafür keine generische MMIO-Hülle als fertiger Treiber ausgegeben. [Konkrete Treibergrenzen](RADIO-DRIVER-GAPS-3.356.md).

**Ein einsatzfähiger ITS-G5-Empfänger ist weiterhin nicht vorhanden.** Vollständiger nativer RX-Provider, stabile Puffer-/Cache-/DMA-Verträge, vollständige RX-erhaltende Sendeunterdrückung, geeigneter HF-Aufbau, physischer Empfang bei 5900 MHz/10 MHz und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die umfassende Hardware- und private GitHub-Freigabe gilt; experimentelle Funkänderungen bleiben an TX-Sperrnachweis und geeignete Testbedingungen gebunden.

Der geprüfte Vorgänger 3.355 ist im bestehenden privaten Entwurfs-PR mit 1.155 bytegleichen Serverblobs bestätigt; main blieb erhalten. [Uploadbeleg 3.355](../evidence/github-publication-3.355.json). Alle 60 Checkpoints, 256 Exporte und eingefrorenen Belege bleiben erhalten.

Nachfolgende Abschnitte sind historische Stände.

# Native C-Pipeline auf dem AP und vollständige Original-Recovery 3.355

Das unveränderte eigene Diagnoseimage 3.353 wurde jetzt tatsächlich auf dem Cisco AIR-CAP2702I-E-K9 ausgeführt: 241 synthetische C-Prüfungen mit Statuswerten 0 und Zählern 52/69/97/23, ein vollständiger eigener 75-Byte-Frame und frische Rückkehr zum Bootmonitor. Die 20.480-Byte-Datei wurde über 160 CRC16-XMODEM-Blöcke übertragen und im Original-IOS mit MD5 604997f2bc0b735386a324b6b48d21dd bestätigt.

Der vollständige Reset zum Original-IOS JK8b ist abgeschlossen. Nach der zusätzlichen nurlesenden Funkstatusaufnahme bestätigen zwölf neue Befehlsantworten nochmals Originalidentität, alle sechs BOOT-Werte, die drei eigenen Image-MD5s, leere config.txt, fehlende Startup-Konfiguration, beide Funkinterfaces up/up, ursprüngliche Debugflags, ausgeschaltete lokale CLI-Freigabe und Terminal 24/80. User EXEC und geschlossener Port sind bestätigt. Die 22.165-Byte-Running-Konfiguration blieb semantisch erhalten: nur Kopfzeitstempel und fünf nachweislich gleichwertige Kennwortkodierungen unterscheiden sich; keine Konfigurationsrückspielung oder Startup-Speicherung war nötig.

Der neue reine XMODEM-Paketencoder besteht 1.390 Autoren- und 1.381 unabhängige Assertions mit je 335 Paketen; er führt keine Übertragung oder Hardwareaktion aus. Der echte eigene Frame und die numerische Hardwarekette sind unabhängig geprüft. Private Konfigurationsinhalte und Rohaufnahmen blieben beim Hauptagenten; andere Agenten prüften diese Dateien nur über Größe/Hashes sowie das Vergleichsverfahren mit öffentlichen synthetischen Beispielen. Fehlgeschlagene serielle Automationsphasen behalten ihren Fehlerstatus; die abschließende Original-Recovery ist separat belegt. [Nachweise und Wiederholung](NATIVE-HARDWARE-3.355.md).

Das Image ist eine auf dem AP geprüfte Softwarediagnose. Ein einsatzfähiger Funkempfänger ist noch nicht vorhanden. Vollständiger echter MPDU-Provider mit Pufferbesitz und Cache/DMA, RX-erhaltende vollständige Sendeunterdrückung, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die nurlesenden IOS-Anzeigen 2412 MHz/20 MHz und 5300 MHz/40 MHz sind keine HF-Messung; die zweite große Controllerantwort ist ausdrücklich unvollständig.

Stand 3.354 ist im bestehenden privaten Entwurfs-PR mit 1.142 identischen Dateiblobs bestätigt; main blieb unverändert. [Uploadbeleg](../evidence/github-publication-3.354.json). Alle 60 Gesamtcheckpoints, 256 Exporte und historischen Dokumentstände bleiben erhalten.

Die umfassende Hardwarefreigabe und der Auftrag zum Upload geprüfter Fortschritte gelten weiter. Neue RF-Parameter bleiben an nachgewiesene TX-Unterdrückung und geeignete HF-Testbedingungen gebunden. Keine weitere Routinefreigabe für bereits autorisierte Arbeit verlangen. Nachfolgende Abschnitte beschreiben frühere Stände.

# Konsolenzugang und begrenzte Diagnoseauswertung 3.354

COM15 ist erneut als bekannter ATEN-Anschluss und in der aktuellen seriellen Geräteliste bestätigt. Zwei neue begrenzte Sitzungen liefern zuerst ein isoliertes IPv4-Fragment und danach frische Cisco-CAPWAP-Meldungen, aber keinen vollständigen Bedienprompt: null abgeschlossene IOS-Abfragen. Der einmalige Abbruch-/Neuzeichnenversuch sendete XON, Ctrl-C und Ctrl-R ohne Return. Beide Sitzungen sind beendet; eine manuelle Beobachtung der Tastaturbedienbarkeit ist angefragt.

Zwei neue reine JS-Auswerter unterscheiden Konsolenzustände und den 75-Byte-Diagnoseframe des unveränderten Images 3.353. Konsolen-Tests: 88 Fälle/846 Assertions, unabhängig 25.182 Assertions. Frame-Tests: 127 benannte Fälle/922 Assertions, unabhängig 384 Fälle/2.598 Assertions. Beide portablen eigenen Testaufrufe sind tatsächlich bestanden. Die gespeicherten echten Negativaufnahmen ergeben weder Promptkandidat noch Diagnoseframe; die Replayläufe öffnen keinen Port. [Verträge und reproduzierbare Tests](CONSOLE-DIAG-3.354.md).

Die umfassende Hardwarefreigabe gilt weiter. Ein frischer Originalzustands-/Backupnachweis und ein nutzbarer Konsolenprompt fehlen. Es gab keinen Firmwaretransfer, Neustart oder neuen nativen Diagnoseboot. Das bestehende 241-Check-Image 3.353 bleibt bytegleich und ist kein funktionsfähiger Funkempfänger. Vollständige Sendeunterdrückung bei erhaltenem RX, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen.

Stand 3.353 ist im bestehenden privaten Entwurfs-PR mit 1128 identischen Dateiblobs bestätigt; Server-main blieb unverändert. [Uploadbeleg](../evidence/github-publication-3.353.json). Alle 60 Gesamtcheckpoints und 256 Export-Snapshots sowie die historischen Statusdokumente bleiben erhalten. Nachfolgende Abschnitte beschreiben frühere Arbeitsstände.

# Nativer OpenTraffic-Punktpfad und Diagnoseimage 3.349–3.353

Der neue freestanding C-Pfad verarbeitet eine vollständige exklusive MPDU über GN-SHB und den rohen 24-Byte-LPV bis zum OpenTraffic-v2-JSON-Punkt. Quellzuordnung, Unixzeit, Positionsverfügbarkeit und Genauigkeit müssen ausdrücklich vom Aufrufer vorliegen. Fehlende Angaben erzeugen keinen Punkt. Die Rohdatenweiterleitung 3.348 bleibt erhalten.

Die neuen Bausteine bestehen je 69, 97 und 23 C-CHECKs unter Windows und im PPC-Modell. Drei unabhängige Prüfungen mit jeweils zwölf Produktionsaufrufen bestehen 227, 447 und 229 Assertions. Das reproduzierbare eigene Diagnosebootimage umfasst insgesamt 241 synthetische C-CHECKs; neun Bootmodellfälle bestehen. Es wurde noch nicht auf dem AP ausgeführt. [Nachbau, Quellvertrag und Testbelege](NATIVE-OPENTRAFFIC-3.353.md).

Die umfassende Benutzerfreigabe für COM15, Firmwareübertragung, Neustarts und sämtliche AP-Hardwareänderungen liegt vor. Drei begrenzte Konsolenversuche empfangen Cisco-Meldungen, erreichen aber keinen vollständigen authentifizierten Bedienprompt; keine IOS-Abfrage wurde abgeschlossen. COM15 ist geschlossen und für die angefragte persönliche Konsolenaktivierung frei. Kein Transfer, Neustart oder neuer nativer Boot fand statt; der aktuelle Originalzustand ist nicht frisch bestätigt.

Echter Cisco-MPDU-Provider, stabile Pufferlebensdauer und Cache/DMA, vollständige RX-erhaltende TX-/ACK-/CTS-/Beacon-Unterdrückung sowie physischer Empfang bei 5900 MHz/10 MHz bleiben unbewiesen. AP und Konsole sind vorhanden; geeignete HF-Isolation und Messeinrichtung sind nicht bestätigt. Der OpenTraffic-Reporter-Quellvertrag ist gebunden, eine laufende Zielinstanz und tatsächliche Zustellung sind nicht verifiziert. Das Projekt ist kein funktionsfähiger Funkempfänger.

Zehn unveränderte öffentliche GN-Referenzen durchlaufen den LPV-Decoder; ohne externe Policy bleiben alle zehn Punktausgaben gesperrt. Dieser Test verwendet getrennte CPU-Kontexte und belegt keine native MPDU-Gesamtkette. Der unabhängige Wiederholungslauf bestätigt 288 Assertions. Die synthetische native Gesamtkette ist separat geprüft.

Der vorherige Stand 3.348 ist im bestehenden privaten Entwurfs-PR mit 1065 identischen Dateiblobs bestätigt. [Uploadbeleg](../evidence/github-publication-3.348.json). Alle 60 Gesamtcheckpoints und 256 Export-Snapshots bleiben erhalten.

Nachfolgende Abschnitte dokumentieren frühere Arbeitsstände mit ihren damaligen Beschränkungen und Testergebnissen. Die aktuelle Hardwarefreigabe und die oben beschriebenen Grenzen haben Vorrang.

# Integrierte MPDU-/GN-/PDU-Empfangsdiagnostik 3.348

Der neue eigene C-Koordinator verbindet vollständige exklusive MPDU-Kopien mit der GN-/PDU-Empfangsdiagnostik und der bestehenden PCAPNG-/Stream-Ausgabe. Analysefehler filtern keine Rohdaten. Volle äußere Kapazitäten werden vor Analyse, Stores und Callbacks geprüft; 140 Ergebnisbytes werden erst nach der beendeten Transferstufe geschrieben.

Je 52 C-CHECKs unter Windows und im PPC-Modell sowie 25 Produktionsfälle mit 277 Assertions bestehen. Elf unabhängige Aufrufe bestehen 333 Assertions. Der direkte Vergleich mit 3.344 liefert beim gleichen synthetischen RHL1/MHL10-Frame exakt dieselben 164 Callbackbytes und ergänzt die neue GN-/PDU-Diagnostik. Drei Produktionsbuilds sind bytegleich. [Vertrag, Nachbau und getrennte Nachweise](NATIVE-MPDU-RX-PDU-3.348.md).

Echte Cisco-RX-Kopie mit FCS/QoS, Backing-Lebensdauer und Cache/DMA sowie RX-erhaltende vollständige Sendeunterdrückung und physische 5900 MHz/10 MHz bleiben unbewiesen. Die geprüften Scan-/CAC-/Antennen-/Fertigungsalternativen liefern keinen ausreichenden Steuervertrag. Der konkrete OpenTraffic-Backendvertrag ist weiterhin angefragt. Kein neuer AP-/COM15-Zugriff, Transfer, Neustart oder OpenTraffic-Zustellnachweis; das eigene ELF ist kein AP-Bootimage.

Der vorangehende Stand 3.347 ist im bestehenden privaten Entwurfs-PR mit 1045 identischen Dateiblobs bestätigt; main bleibt erhalten. [Uploadbeleg](../evidence/github-publication-3.347.json). Alle 60 Gesamtcheckpoints und 256 Export-Snapshots sind erhalten.

# Integrierte Softwareverträge und native GN-/PDU-Verarbeitung3.345–3.347

Neue eigene C-Bausteine verarbeiten GN-SHB-Beobachtungen und den ausdrücklich gewählten ITS-PDU-Header. Die native Komposition ruft beide Decoder im selben CPU-Kontext auf und schreibt ihre92 Ergebnisbytes erst nach beiden Erfolgen. Rohe Hop-Felder bleiben erhalten; Abweichungen vom bisherigen1/1-Senderprofil werden gekennzeichnet. Alte Parser und Transportmodule bleiben unverändert.

Der GN-Beobachter besteht je50 C-CHECKs unter Windows/PPC und35 Produktionsfälle mit218 Observerassertions. Die zusätzliche native Komposition besteht je31 C-CHECKs und28 Produktionsfälle mit302 Observerassertions;23 Ergebniswörter werden erst nach dem erfolgreichen GN- und PDU-Aufruf freigegeben. Fehler bewahren die gesamte Ausgabekapazität. Das Headerprofil ist ausdrücklich vom Aufrufer vorzugeben; Ports oder Nachrichtennamen wählen kein Schema aus.

Der tatsächliche347-Corpuslauf ruft für47 unveränderte öffentliche GN-Spannen jeweils einen nativen Kompositionseinstieg auf. Darin laufen47 GN- und10 PDU-Decoderaufrufe im selben CPU-Kontext:10 Erfolge,37 VERSION-Abweisungen,336 Assertions. Der unabhängige Bericht stimmt bis auf den Zeitstempel exakt überein. StationIDs, Positionen und Capturebytes werden nicht veröffentlicht. Der vorgelagerte346-Test koppelt zwei C-Aufrufe noch über den Host;347 schließt diese native Kopplungslücke. [API, Nachbau und Reviewbelege](NATIVE-GN-PDU-3.347.md).

Der ursprüngliche Kopiervertrag ist enger gebunden: In ausdrücklich inkompatiblen Gegenkontrollen können32 tatsächlich kopierte Bytes mit einer verbleibenden Metadatenlänge64 einhergehen. Unter den zusätzlich gebundenen Standardallokator-/NoWrapbedingungen wird dagegen die vollständige Kopiermenge hergeleitet. Weder P48 noch der Rückgabewert allein beweisen eine vollständige exklusive Kopie. Private Originalausschnitte und alle zugehörigen Assembler-/Objekt-/Cachedateien entstehen im neuen Werkzeug nun zwingend unter dem ignorierten privaten Projektpfad. [Abgegrenzte Decoder-, Kopier- und Formatverträge](NATIVE-RX-CONTRACT-3.346.md).

Der echte Cisco-RX-Provider bleibt offen: vollständige MPDU-/FCS-/QoS-Geometrie, gültige Sourcebounds, Besitz bis Kopierende sowie Cache-/DMA-Sichtbarkeit sind nicht hinreichend gebunden. Bedingte Pool-Nullinitialisierung und spätere erhaltende Frame54-Stores erklären den aktuellen Producerstatus nicht. Physische TX-/ACK-/CTS-/Beacon-Unterdrückung,5900MHz/10MHz und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Keine neue AP-/COM15-Aktion, Firmwareübertragung, Installation oder Neustart; eigene ELF-Bibliotheken sind keine AP-Bootimages. Die konkrete OpenTraffic-Zielanwendung/Backend-URL ist weiterhin angefragt.

# Integrierter nativer Softwarebaustein3.344

Der neue freestanding C-Koordinator verbindet eine ausdrücklich vollständige, exklusive MPDU-Kopie mit optionaler ITS-/GN-Analyse, PCAPNG und dem typisierten Stream-Sink. Analysefehler filtern keine Rohframes. Ganze Kapazitäten und Aliase werden vor Schreibzugriffen geprüft; bei Sinkfehler bleibt der bestätigte Prefix getrennt vom vollständig vorbereiteten Record.

Windows und das PPC-Modell bestehen je126 C-CHECKs;40 Produktionsfälle bestehen278 Observerassertions bei54.453 PPC-Schritten. Ein unabhängiger Review prüft zehn weitere Produktionsaufrufe mit293 Assertions und51.034 Modellschritten. Die neue C-Komposition ersetzt die bisher nur in JS-Modellrunnern ausgeführte Verbindung der bestehenden Bausteine.

Der getrennte Hosttest verarbeitet drei tatsächliche C-Callbackrecords:476 PCAPNGbytes,242 MPDUbytes. Protected-Daten und defekte FCS bleiben unverändert. Drei lokale TLS-/MQTT-Sitzungen empfangen drei synthetische MPDUs;56 Assertions und der unabhängige Wiederholungslauf stimmen bis auf den Erstellzeitpunkt exakt überein. Der79-Byte-Abbruch bleibt unvollständig; eine neue Section repariert den beschädigten Stream nicht. [Vertrag, Nachbau und Belege](NATIVE-MPDU-INGRESS-3.344.md).

Der Übergang vom echten Cisco-RX-Produzenten zur benötigten vollständigen exklusiven MPDU ist weiterhin offen. Der ARM-Statusdecoder prüft nur Längenfelder; D+80 ist nicht automatisch ein vollständiger MAC-Frame. Frame/FCS-Aufbau, Besitz bis Kopierende und Cache-/DMA-Sichtbarkeit sind nicht nachgewiesen. Die neue öffentliche Primärquellenprüfung liefert ebenfalls keinen8864-spezifischen vollständigen TX-/ACK-/CTS-/Beacon-Sperrvertrag oder5900-MHz-/10-MHz-RX-Vertrag. Ein Radar-Monitorbefehl oder Host-Monitorklon ersetzt diese Verträge nicht.

Keine neue AP-/COM15-Aktion, Installation, Firmwareübertragung oder Neustart. Echte Cisco-Funkpakete und tatsächliche OpenTraffic-Zustellung:0Nachweise. Eigene ELFs sind keine installierbare Empfängerfirmware. Der geprüfte Vorgänger3.343 ist auf dem bestehenden privaten Entwurfs-PR mit966 identischen Git-Dateiblobs bestätigt; die ursprüngliche lokale Commitgeschichte wurde mit übertragen. [Uploadbeleg3.343](../evidence/github-publication-3.343.json).

# Integrierter Softwarestand 3.342–3.343

Eigener freestanding C-Decoder für exklusive ARM-RX-Statuskopien ergänzt. Windows/PPC bestehen je92 C-CHECKs;41 Original-ARM/C-Paare und14 zusätzliche C-Schutzfälle bestehen795 Assertions. Der unveränderte Cortex-A5-Zielbuild führt in Unicorns Cortex-A7-Softwaremodell16 Fälle mit247 Assertions und2.511 Instruktionsereignissen aus; ein unabhängiger Neubau reproduziert alle Ergebnisse bis auf den Zeitstempel exakt. Das bestätigt Softwareverhalten, keinen A5-/Cisco-/DMA-/Funkempfang. ARM-Statusslot und Hosttokenring bleiben getrennte Schnittstellen.

Zwei eigene Produktions-ELFs und reproduzierbare Build-/Emulatorwerkzeuge sind kuratiert. Drittanbieter-DLL, Wheel und Header bleiben privat; der lokale Staginghelfer installiert nichts. Frühere fehlerhafte Teststände bleiben erhalten, die Produktions-C-Datei und das A32-ELF wurden für diese Harnesskorrekturen nicht geändert. [Details](ARM-RX-STATUS-3.343.md).

Der native C-Koordinator für MPDU-Analyse, PCAPNG und Streamausgabe ist als3.344 noch in Entwicklung und hier nicht als geprüft oder veröffentlicht enthalten. Vollständige Sendeunterdrückung, Livekopie/Cache/DMA,5900MHz/10MHz und echte OpenTraffic-Zustellung bleiben offen. Kein neuer AP-/COM15-Zugriff, Transfer oder Neustart. Der Benutzer hat den Upload der geprüften Fortschritte in das bestehende private GitHub-Projekt ausdrücklich beauftragt; Uploadbestätigung folgt separat.

# Integrierter Arbeitsstand 3.341

Zusatzstand 3.341 prüft zwei öffentliche CAM-Beispieldateien gegen unveränderte C-Parser. Ihre Ethernetcontainer bleiben unverändert; das enge GN-Profil weist sie korrekt ab. Zehn separate PDU-Headeroperationen sind unter explizitem Aufruferschema geprüft. Die neue statische RF-Aufrufanalyse klärt weitere Grenzen, keinen vollständigen TX-Sperrvertrag. Für den nächsten echten Funknachweis sind Angaben zur verfügbaren Prüfumgebung angefragt. [Fortsetzungsstand und notwendige Nachweise](RESUME-3.341.md).

Der fortlaufende Hosttransport aus3.340 bleibt unverändert geprüft; 18.102.060 Byte PCAPNG-Eingabe und133.665 synthetische Brokerframes sind getrennte Messwerte. Kein echter Cisco-Funkempfang, keine installierbare Empfängerfirmware oder OpenTraffic-Hardwarezustellung. Keine neue Hardwareaktion oder Veröffentlichung.

# Integrierter Offline-Arbeitsstand 3.340

Der fortlaufende Hostpfad hat 18.102.060 Byte PCAPNG-Eingabe verarbeitet; am lokalen TLS-/MQTT-Testserver wurden 133.665 synthetische Frames geprüft. Queue, Backpressure und korrigierte Partialdeadline sind unabhängig geprüft. Standard ist die Vorschau; es gibt keinen voreingestellten öffentlichen Broker. QoS0-Schreibabschluss ist keine Zustellbestätigung durch OpenTraffic.

Die native Analyse bindet weitere Status-/Ring-/MAC-/PHY-Pfade. Der Snifferstatus beeinflusst ein konkretes MAC-Registeroperandbit; ein anderer ursprünglicher Writer kann es wieder löschen. Bitbedeutung und alle TX-/ACK-/CTS-/Beacon-Sperren sind weiterhin ungeklärt. Getrennte RAM-Modellabschnitte ersetzen weder DMA-Ausführung noch Live-Pufferbesitz.

Es gibt weiterhin keine installierbare funktionsfähige Empfängerfirmware und keinen Nachweis echter Cisco-ITS-G5-Pakete bei 5900 MHz/10 MHz. Kein AP-Zugriff, Firmwaretransfer, Neustart oder Push. Originale und frühere Checkpoints bleiben erhalten. [Umfang, API und native Grenzen](CONTINUOUS-RELAY-3.340.md).

# Integrierter Offline-Arbeitsstand 3.337

Der neue Hostdecoder verarbeitet fortlaufende PCAPNG-Daten mit begrenztem Blockpuffer statt wachsender Framehistorie. 1.259 Assertions und ein Lauf über 17.860.752 Byte/153.972 Frames bestehen; ein im unabhängigen Review gefundener Promise-Randfall ist korrigiert. Der Decoder ist die Grundlage für die fortlaufende Weiterleitung, noch kein nativer UART- oder Funkempfänger.

Die ursprüngliche Softwaredivision 80/Contextindex und ihr erster Multiplikationsconsumer sind enger gebunden. Daraus folgt keine physische Kanalbreite. Weitere RX-Statusrouten und FMan-/MAC-/MDIO-Plattformadressen sind nachvollziehbar eingegrenzt; Live-Pufferbesitz, konkrete PHY-/Cache-/DMA-Werte und sämtliche Sendesperren bleiben offen. Eine historische MMIO-Handtranskription ist ausdrücklich korrigiert: Read1B118 adressiert8000A3F0. Historische Dateien bleiben unverändert erhalten.

Kein AP-Zugriff, Firmwaretransfer, Neustart, öffentlicher Brokerkontakt oder Push. Echter Empfang bei 5900 MHz/10 MHz, eine installierbare funktionsfähige Empfängerfirmware und echte OpenTraffic-Zustellung sind weiterhin nicht nachgewiesen. [Code, Benutzung und Grenzen](CONTINUOUS-STREAM-3.337.md).

# Integrierter Offline-Arbeitsstand 3.336

Eigener C-Export und Stream-Sink sind bis durch den vorhandenen eigenen UART-Assembler im PPC-Modell verbunden. Ein generischer Hostexport verarbeitet vollständige PCAPNG-Frames und kann sie per MQTT 3.1.1/TLS an ein ausdrücklich konfiguriertes Ziel senden. Standard ist die lokale Vorschau. Alle MQTT-Verbindungstests verwenden ausschließlich lokale Testserver; die korrigierte CA-Vorprüfung besteht 150 Assertions mit 37 Loopbackfällen. QoS0-Schreibabschluss bestätigt keine Brokerzustellung.

Für den nativen Ethernetpfad liegen ein eigener QEF-Format-/CRC-Prüfer und ein FMan-TX-Deskriptorformatter vor: 684 beziehungsweise 464 C-CHECKs je Windows/PPC, zusätzlich gezielte Produktionsfälle. Der Formatter schreibt ausschließlich Offline-RAM und setzt READY nicht. Die archivierten Produktions-ELFs enthalten eigene Implementierungen; QEF-Testbinaries mit öffentlicher NXP-Referenz bleiben im privaten Buildbereich. Sniffer- und RF-Analysen grenzen ursprüngliche Daten- und Softwarecodepfade weiter ein, einschließlich eines bedingten Vierbyte-Copys vom bisherigen Paketende.

Echter Empfang, vollständige Sendeunterdrückung, 5900 MHz bei 10 MHz, RX-Pufferbesitz/Cache/DMA, native Ethernetinitialisierung und Zustellung echter Pakete an OpenTraffic bleiben offen. Die neuen ELFs sind keine installierbaren AP-Bootimages. Es gab keinen AP-Zugriff, Firmwaretransfer, Neustart, öffentlichen Brokerkontakt oder Push. Originale und alte Checkpoints werden bytegenau erhalten. [Umfang, Nachbau und Grenzen](OFFLINE-TRANSPORT-3.336.md).

Die folgenden Abschnitte bewahren die historischen Aussagen ihrer jeweiligen Arbeitsstände.

# Aktueller Entwicklungsstand3.333

Eigene C-Exporter erzeugen jetzt das bestehende OTSH-v1 und standardisierte PCAPNG-Dateien aus explizit exklusiven Kopien. Eine echte C-Komposition verbindet OTSH-Ausgabe, unveränderten Reader, Snapshotparse/Vollkopie und PCAPNG; ein neuer Hostreader übernimmt daraus vollständige MAC-Frames. Als gesichert deklarierte GN-Daten, Managementframes und absichtlich schlechte FCS werden unverändert exportiert. Das ist ein funktionsfähiger Offline-Datenpfad, noch keine Gewinnung echter Funkframes.

OTSH:526.799 C-CHECKs Windows/PPC; PCAPNG:1.708 C-CHECKs Windows/PPC und188 zusätzlicheGuardfälle. Exportkette:7Positive/15Negative,264Assertions,72C-Aufrufe. Hostreader:283Assertions/211erwarteteAbweisungen. Original-RAM-Builder:32Fälle/624Assertions/21.120Schritte nun durchgehend mit echtem6Byte-Kopierhelper-Rücklauf; engeOpcodekontrolle1.082Fälle/5.357Assertions. Neuer RX-View-Nachlauf:72Fälle/1.171Assertions, keinePayloadkopie.

Der normale Cisco-Pfad trennt Header beiD+62 und Körper beiD+80. D+80 allein ist keine belegte vollständige MPDU. Exklusivität, Frameformat und FCS bleiben explizite Aufrufervoraussetzungen. RF-Anwendung, alleTX/ACK/CTS/Beacon-Sperren,5900MHz/10MHz, echtePayloadkopie/DMA und OpenTraffic-Serverzustellung bleiben unbewiesen. Kein neuer AP-Boot, Firmwaretransfer, RF-Eingriff oder Push. Der interaktive COM15-Dialog ist nach3.332 noch offen; alle eigenen Ports sind geschlossen. [Schnittstellen und Nachbau](EXCLUSIVE-FRAME-EXPORT.md).

# Hardwarebeobachtung3.332: Bestandsaufnahme unvollständig

COM15 lässt sich mit9600Baud/8N1 öffnen. Nach anfänglich leerer Leitung wurden der Start des Original-IOS15.3(3)JK8b, eine bestandene Image-Integritätsprüfung und Up-Ereignisse beider Funkinterfaces beobachtet. Der AP meldet wiederholt erfolglose WLC-Suche. Vier begrenzte Sitzungen erhielten keinen authentifizierten EXEC-Prompt; keine IOS-Statusabfrage wurde abgeschlossen. Alle eigenen Ports sind geschlossen. Dies ist eine unvollständige Bestandsaufnahme, kein Empfangstest.

Keine Firmwareübertragung, kein angeforderter AP-Neustart und keine RF-/Konfigurationsänderung. Bootursache unbekannt. Der letzte vollständige eigene native Test bleibt3.298 mitRecovery3.299b; aktuelle Original-BOOT-/Image-MD5-/Konfigurationswerte sind noch nicht frisch abgefragt. Serienmeldungen undRadio-up belegen weder Funkframes noch5900MHz/10MHz, passiven Zustand oder Sampletakt. Entwicklungsstand3.331 mit32Fällen/901Assertions bleibt unverändert. [Beobachtungen und Grenzen](SERIAL-INVENTORY.md).

# Abgeschlossener Entwicklungsstand3.331

Der B0-Profilbuilder läuft durchgehend von D3028438 bis D3028694: Ratenbytes 320/1/1, Originalpaar-Bounds, Schritt 1000/Fehler 0, Templatepointer und signed16-Gain 0/10240 entstehen aus Originalinstruktionen. Ein getrennter CPU-Kontext führt anschließend die echten vier Callerinstruktionen ab D302870C aus und übergibt denselben unveränderten Record im selben eigenen RAM an den Validator. **32 Fälle, 901 Assertions und 13.184 Original-Modellschritte** bestehen; acht Positivfälle publizieren, je acht Kontrollen erreichen Diagnose 3Bh/2Bh/37h.

W-Konfiguration, Boardbyte, Allokationsergebnis T, Paariteration sowie G/Head/Stack bleiben eigene Vorgaben. Der Abschnitt 8694..870C einschließlich Helfer D10046BC bleibt unbetreten; sein Erhalt der Recordbytes ist nicht bewiesen. Ohne Gainabschnitt sind die gleichen A5A5-Startwerte eine gezielte Abbruchkontrolle. Zwei weitere Kontrollen mutieren ausdrücklich E beziehungsweise Err. Kein vollständiger Funktionsrücklauf, wirksamer RF-Zustand oder physischer Einheitenbeweis. [Datenfluss und Nachbau](PROFILE-TO-RADIO.md).

Vorentwurf, reproduzierter Abbruch und erste falsche Pointeroracle bleiben separat erhalten. Alle 14 unveränderlichen 3.330-Dateien und vier historischen Dokumentversionen sind gebunden; alle 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Fünf lesende Spezialreviews. Keine alte Engine-/C-/Imageänderung oder native AP-Ausführung. Lokale Tests ohne Netzwerk; Online-Primärrecherche weiterhin erlaubt. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b; echter Empfang bei 5900 MHz / 10 MHz, DMA, Livebesitz und Sampletakt bleiben offen.

# Arbeitsstand 3.330

Der Original-Radio-Validator läuft vom Eintritt DBFC durch Bounds, G-Normalisierung, echte Quotienten-/Resthelfer, Schritt- und signierte Gainprüfung bis zur Headpublikation und zum unbetretenen Logger. **43 Pfadfälle, 423 Assertions, 14.319 Original-Modellschritte** bestehen. Frühe G-Stores und ihre Erhaltung bei späteren Diagnosen sind exakt geprüft; Wiederverwendung prüft nur 32-Bit-Produktgleichheit. Bewusst korrumpierte G-Vorgaben bleiben als synthetische Grenzen gekennzeichnet.

Zwei Handoffs mit je drei getrennten eigenen RAMobjekten erhalten die echten G-/Headbytes zwischen frischen CPU-Einstiegen. Kein Logger-/Funktionsrücklauf oder kontinuierlicher realer Aufruf bewiesen. Builderwerte 320/1/1 und Gain 0/10240 sind separat statisch gebunden, vollständige T-/G-/Headwerte synthetisch. Neue Klasse verbindet nur vorhandene RSB-/Divisionssemantik; alte Engines bleiben bytegleich. [Vertrag und Nachbau](RADIO-CHAIN.md).

Die erste falsche Oracle erwartete zusätzliche G-Stores auch ohne Halbierung; Originalzweig und korrigierter Schlusslauf sind getrennt belegt, Erstfehler und drei Quellstände erhalten. 16 unveränderliche Dateien plus vier historische Dokumentversionen aus 3.329, alle 256 Exporte und 60 Checkpoints erhalten. Kein C-/Imagebuild, AP-Test, COM15, Transfer, Neustart oder Push. Online-Recherche erlaubt, Modelle ohne Netzwerk. Echter Empfang, 5900 MHz / 10 MHz, physischer Sampletakt und Livebesitz bleiben offen; letzter nativer AP-Test 3.298, vollständige Recovery 3.299b.

# Arbeitsstand 3.329

Die Offline-Replay-CLI übernimmt Eingabebytes jetzt ohne eigene Konvertierungs-, Iterator- oder Längenhaken. Ein reproduzierter `valueOf()`-Fehler in 3.327 konnte einen anderen Record einschleusen; die neue Version 3.329 weist den Gegenfall korrekt ab. Direkter Standardprototyp, native Byteview-/SharedBuffer-Prüfung und intrinsische Kopie sichern die Quelle vor Optionsgettern. Veränderte Prototypen werden ausdrücklich abgewiesen.

19 bisherige Positive, 25 Importfälle, 54 erwartete Abweisungen und neun CLI-Fälle: **242 Assertions**. 35 erfasste erfolgreiche Ketten ergeben 94.168 Snapshot-/1.820 PDU-Modellschritte; abgewiesene Importfälle überlappen die Abweisungsgruppe. Alte Fehlerreproduktion und Quellstände bleiben erhalten. [Vertrag und Nachbau](REPLAY-IMPORT.md).

Elf unveränderliche Dateien plus vier historische Dokumentversionen aus 3.328, alle 256 Exporte und 60 Checkpoints erhalten. Keine C-/Engine-/Imageänderung oder native AP-Ausführung. Online-Recherche erlaubt, lokale Tests ohne Netzwerk. Kein COM15, Transfer, Neustart oder Push. Letzter nativer AP-Test 3.298, Original-Recovery 3.299b; RF/5900 MHz/10 MHz/Sampletakt und Livebesitz bleiben offen.

# Arbeitsstand 3.328

Neuer eigener Offline-C-Gesamteinstieg mit sechs echten direkten Suiteaufrufen und separaten Teilzählern. Alle **21.145 bestehenden synthetischen CHECKs** bestehen unter Windows sowie zweimal im selben PPC-Modell-RAM ohne Host-BSS-Reset. Die zwölf alten Decoder-/Test-C-Dateien sind unverändert. Der Koordinator setzt seine Ergebnistabelle und Gesamtsumme zurück; die Suiten initialisieren ihre eigenen Daten regulär. [Nachbau und Grenzen](OFFLINE-COMBINED.md).

Je Modelllauf 7.620.068 Hauptschritte und52 Queryschritte, sechs tatsächliche Suiteein-/austritte mit ABI-Prüfung,73 Observerassertions. Größte beobachtete SP-Absenkung: **2.336 Byte**. Ergebnisendbytes und Stackguards sind geprüft; keine Store-Whitelist oder vollständige Messung der Schreibadressen. Zusätzliche29 Ausrichtungsprüfungen gelten nur für gespeicherte Aufruf-/Minimum-SPs. ELF 116.816 Byte; Code44.476 Byte RX, Konstanten96 Byte RO, NOBITS65.676 Byte RW, disjunkt von Stack/Resultat. Keine benannten undefinierten Symbole. Windows-Rückgaben0/21145/17, keine Compilerdiagnostik.

Fehler-/Zählerabweichungszweige des neuen Koordinators sind statisch geprüft, nicht dynamisch ausgeführt. Zwei Wiederholungen erlauben keine allgemeine Parallel-/Reentranz-/Frischeaussage. Das neue ELF bleibt ein reiner Modelltest ohne AP-Startup. 18 unveränderliche Dateien plus vier historische Dokumentversionen aus3.327, alle256 Exporte und60 Checkpoints sind erhalten; fünf lesende Reviews. Der Frischbuildbericht vor Dokumentupdates bleibt unverändert, frische Erhaltung danach separat. Kein AP-Test, COM15, Transfer, Neustart oder Push; letzter nativer AP-Lauf3.298, vollständige Original-Recovery3.299b. RF/5900MHz/10MHz/Sampletakt und Livebesitz bleiben unbelegt.

# Arbeitsstand 3.327

Neue separate Offline-CLI für OTSH→Snapshot/GN/BTP→ITS-Rohkopf mit zwingendem Profil cdd-1.3.1-uper. Altes Replayobjekt unverändert eingebettet; zweite exklusive Appkopie aus demselben privaten Record gegen Grenzen/Recordhash/alten Scratch-Appdigest geprüft. Beide Modelle und ihre Budgets/Handles sind getrennt. Eigenes Snapshot-Test-ELF zusätzlich im Repository gesichert; synthetisches Beispiel ausführbar. [Nachbau und Vertrag](REPLAY-PDU.md).

19 Positive /43 erwartete Abweisungen /neun CLI-Fälle,196 Assertions. Positive Ketten summieren66248 Snapshot-/988 PDU-Schritte, ohne zusätzliche alte Vergleichs- oder CLI-Aufrufe. SharedBuffer-Gate nach zwei konkreten Reviewbefunden korrigiert: nativer Brandtest über gebundenen intrinsischen Backingstore-Getter; fremde Kontexte und verdeckte buffer-Eigenschaften geprüft. Vorquellen/Erstbericht erhalten. Die direkte alte3.311-API bleibt historisch unverändert.

16 unveränderliche Dateien plus vier historische Dokumentversionen aus3.326,alle256 Exporte/60 Checkpoints erhalten; fünf lesende Reviews. Testbeleg vor Dokumentupdates unverändert, frische Erhaltung danach separat. Keine C-/Engineänderung oder neue native AP-Ausführung. Quelle und Rohheader ohne CAM-/Authentizitäts-/RF-Aufwertung. Online-Primärquellen genutzt; Tests ohne Netzwerk. Kein COM15, Transfer, AP-Neustart oder Push; letzter nativer AP-Lauf3.298, vollständige Original-Recovery3.299b.

# Arbeitsstand 3.326

Radiofeldrollen LBE/TuneLBE/TuneRBE/RBE und TuneStep/TuneErr sind jetzt an Originalreads und Diagnoseargumente gebunden. Bounds bleiben unsigned, Spanne bis00555554h. Die A32-Helfer26FD4/270C8 berechnen Quotient/Rest tatsächlich mit Rückkehr, ohne Registerpresets; Nullteiler ist ein separat geprüfter Originalsonderpfad. Der Schrittabschnitt führt echte Helperaufrufe bisDE98 oder Diagnosekante aus. [Nachbau und Grenzen](RADIO-VALIDATOR.md).

630 Bounds / 480 Divisionen / 80 Schritt- / zwei Füllpräfixfälle: 5.746 Assertions / 34.858 Originalschritte. Neue separate LSR-/MUL-Erweiterung mit374 eigenen Fällen/1.012 Assertions; frühere Engines unverändert. Im Review gefundene illegale LDR/STR-Shiftform wird jetzt exakt abgewiesen, Vorstände erhalten. Frühe falsche r2-Oracle im unaligned Füllpräfix korrigiert; echte Callargumente werden davor gemessen. Richtiges Füllziel D10048FC, keine vollständige Füllung. Assertcallee bleibt unbetreten und beweist keinen Abbruch.

Bounds und Step starten getrennt; G-/Ratenzweige, letzte Kontrolle und Headpublikation bleiben offen. Statische Dwell-/Wrapperkanten enger gebunden, weiterhin keine durchgehend ausgeführte Kopier-/Callback-/Loggerkette oder J=T-Gleichsetzung. Zahlen ohne physische Einheit/RF-Wirkung. 14 unveränderliche Dateien plus vier historische Dokumentversionen aus3.325, alle256 Exporte und60 Checkpoints erhalten; fünf lesende Reviews. Keine C-/Imageänderung, Hardware, COM15, Transfer, AP-Neustart oder Push. Online-Primärrecherche erlaubt, Modell ohne Netzwerk; letzter nativer AP-Lauf3.298, vollständige Recovery3.299b.

# Arbeitsstand 3.325

Neuer eigener C-Leser für den expliziten UPER-ItsPduHeader aus CDD1.3.1: rohe Version/ID/Station-ID und Bodyspanne, 24-Byte-Ausgabe. Keine automatische Erkennung, Portheuristik oder Body-/CAM-/DENM-/Identitätsprüfung. Null → Profil → Ganzspannenalias → Länge vor sechs Byte-Reads; Fehlerausgaben bytegleich. [Vertrag, Primärquellen und Nachbau](ITS-PDU-HEADER.md).

1.215 C-CHECKs Windows-nativ und PPC-Modell, dort845.058 Schritte. 351 Guardfälle/2.079 Assertions/17.219 Schritte, alle Byteausrichtungen und48 Einzelbits, exakte Readgrenze, Alias/Angrenzen und ABI geprüft. 24 Snapshot→Scratch→GN/BTP→Header-Testkompositionen mit App0/6/9; App0 bleibt GN-erfolgreich und Header-trunkiert. Alte Decoder und Replaydateien unverändert, neues eigenes Modell-ELF79092Byte, keine neue AP-Firmwareausführung.

Sieben unveränderliche Dateien plus vier historische Dokumentversionen aus3.324, alle256 Exporte und60 Gesamtcheckpoints erhalten; fünf lesende Fachreviews. Buildbericht mit damaligen Dokumenthashes unverändert, frische Erhaltung nach den Dokumentänderungen separat. Online-Primärquellen genutzt, Build/Modell ohne Netzwerk. Neue kHz-Dwelltexte noch nicht mit den Radio-Tune-Objekten verbunden; Rohwerte weiter ohne Einheit. Keine Lease-/Cache-/DMA-/RF-/5900MHz-/10MHz-/Taktnachweise. Hardware/COM15/Transfer/AP-Neustart/Push bleiben ohne gesonderte Zustimmung ausgeschlossen; letzter nativer AP-Lauf3.298, vollständige Original-Recovery3.299b.

# Arbeitsstand 3.324

Ursprüngliche Rohpaare 2400000/2500000 und 4900000/5900000: Byte30352 wählt Pointer/Count, ein 56-Byte-Frame wird tatsächlich nach W=D34EFEF0 kopiert, ein frischer Prefix liest dessen Pointer/Count zurück. Drei Paddingbytes bleiben Startbytes; Kopierzeiger enden+48. Getrennter Builderstart nach unbetretenen Helfern liest die Originalpaare und den kopierten Revisionswert. B0 konstruiert vier Originaltemplatepointer, B3 endet vor seinem weiteren Zweig. [Nachbau und Grenzen](PROFILE-SOURCES.md).

24 Auswahlfälle, zwölf Kopien/Prefixe, 32 Builder-/Publikationsfälle und sechs Publikationskontrollen bestehen mit570 Assertions/3.272 Originalschritten. Exakte Quellread-/Zielstorefolgen und ganze Request-/Frame-/Ziel-/Objektbytes samt Guards geprüft. Publikation schreibt Next vor Head, besitzt lokal aber keinen Null-/Selbstlinkguard. Diese Modellkontrollen sind keine ungültigen Liveeingaben oder gemessenen Gerätefehler.

Zahlen und Q+C-Wörter bleiben ohne MHz-/Bandbreiteneinheit. Assertionstexte belegen hier nur ihre Anwesenheit, keine T-Offsetzuordnung. Keine vollständige Schleife, Helferrückkehr, K→C-/Apply-, Lease-, Cache-/DMA-, passiver RX- oder RF-Freigabe. Neun unveränderliche Dateien plus vier historische Dokumentversionen aus3.323, alle256 Exporte und60 Gesamtcheckpoints erhalten; vorhandene Engines/C/Images unverändert. Fünf lesende Fachreviews. Online-Recherche bleibt erlaubt, die [Primärbelege3.323](ONLINE-RF-SOURCES.md) erhalten; Modellprogramm ohne Netzwerk. Hardware/COM15/Transfer/AP-Neustart/Push benötigen weiterhin gesonderte Zustimmung. Letzter nativer Lauf3.298, vollständige Original-Recovery3.299b.

# Arbeitsstand 3.323

Record, Tabellenzeiger und erster Index sind durch die tatsächlichen frühen Contextstores und einen frisch gestarteten Apply-Lookup im selben eigenen RAM verbunden. 87 Konstruktorfälle / 50 Lookups bestehen mit 1.175 Assertions / 2.325 Original-Modellschritten. Nullkopf stoppt vor Stores, Mode2-Gate0 vor H-/Headreads. Der Kopf wird nicht entnommen; Mode1/2 enden vor ihrer weiteren Konstruktion. [Nachbau und Grenzen](CONTEXT-SOURCES.md).

C+1Ch ist gemappt, unverändert und ungelesen; S/G und Q-Daten sind ungemappt. Keine vollständige Applybereitschaft, K→C-, Lease-, Cache-/DMA- oder RF-Aussage. Elf unveränderliche Dateien plus vier historische Dokumentversionen aus3.322, alle 256 Exporte und 60 Gesamtcheckpoints erhalten. Fünf lesende Reviews; keine Änderung alter C-Quellen, Engines oder Images.

Online-Recherche wurde ausdrücklich erlaubt und durchgeführt. [Primärquellenbericht](ONLINE-RF-SOURCES.md): mwlwifi enthält ein10-MHz-Enum, aber in der geprüften Version keinen entsprechenden Kanal-Switchpfad. Cisco nennt2702 als Snifferplattform; die konkrete IOS-/Export-/Passivkompatibilität sowie5900MHz/10MHz bleiben ungeprüft. Die lokalen Tests selbst verwenden kein Netzwerk. COM15, Hardwarezugriff, Firmwaretransfer, AP-Neustart und Push bleiben ohne gesonderte ausdrückliche Zustimmung ausgeschlossen. Letzter nativer AP-Test3.298, vollständige Original-Recovery3.299b.

# Offline-Arbeitsstand 3.322

Der C-Linkpool ist mit zwölf nominalen Knoten und Stride 5EF8h gebunden; der A-Workerbereich umfasst nominal 128 Positionen mit Stride 978h. Reiner Linker und zwölf Pop-/Pushpräfixe sind geprüft. Head-/Linktopologie wird wiederhergestellt, Popstatus C+0Ch bleibt 1. Keine vollständige Contextinitialisierung oder Live-Aliasfreiheit abgeleitet. [Nachbau und Grenzen](CONTEXT-DOMAINS.md).

Separater Clampstart D302EB3C: State 5 überspringt A29/K7, sonst signiertes Minimum nach A28. Nichtnegative Fälle halten vor EB80; negative Fälle durchlaufen C44C und kehren echt bis EE08 zurück. Konsistente getrennte Listen sind Vorgabe. Ein Poolzyklus und 50 Clampfälle bestehen mit 520 Assertions / 1.018 Originalschritten; separate LDRSB-Kontrollen 40/70. Zwei zusätzliche statische Bereiche binden die A-Geometrie, ohne deren Instruktionen auszuführen. Kein ASR-/Tabellensprung oder späterer Workerpfad ausgeführt.

K→C/Apply, RF-/MHz-/Passiv-/DMA-/Taktfunktion bleiben offen. Alte C-Quellen, Engines, Images, Belege, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; fünf lesende Reviews. Keine Hardware, COM15, Netzwerkanfrage, Übertragung, Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b.

# Offline-Arbeitsstand 3.321

Der Caller D302A1F4 ist bis zur Abschnittsgrenze A3E4 oder dem ersten Logger-/Applycallee im RAM-Modell ausgeführt. C→T→Q wird vor den Flags gelesen; 400h hat Vorrang vor 80h. Kandidaten stammen aus C+1C oder S+28. Q+C wird als volles Wort verglichen und erst beim Store nach S+35 auf acht Bit gekürzt. [Nachbau und Grenzen](APPLY-PARAMETERS.md).

80 Hauptfälle, 13 signierte Hilfsfälle und ein fehlender Tabellenslot: 959 Assertions / 4.172 Originalschritte. Separate eigene MVN-/SXTH-/LDRSH-Erweiterung: 88 Fälle / 158 Assertions. Frühe Status-/G-Stores, exakte Bytezustände, aktiver 128-Byte-Frame und tatsächliche Apply-Rücklese nach r0/r1 sind geprüft. Kein Callee oder Funktionsrücklauf ausgeführt; der Tabellenfehler ist nur ein Modellfall. G besitzt Dateianfangsbytes, keine gemessenen Livewerte.

K ist nicht als C identifiziert. Keine RF-/MHz-/Passiv-/DMA-/Taktfunktion bewiesen. Alte C-Quellen, Engines, Images, Belege, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; fünf lesende Reviews. Keine Hardware, COM15, Netzwerkanfrage, Übertragung, Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b.

# Offline-Arbeitsstand 3.320

Ein eigener hoher Handoff ist gebunden: ReadybyteD3555A92, BenachrichtigungsargumentD35E9EB0 und40Byte-KopieD35A1E88→D34F1AAC. Er ist von Pending20h/2D0EC getrennt. Producer-Readyzweig, Workerpräfix, Gate und Kopie sind separate Modellkontexte; Thumb/C8-CPSR/vorherige Helfer bleiben unbetreten. [Nachbau und Grenzen](MIRROR-HANDOFF.md).

Fünf Gates, zwei Argumentpräfixe,16 stabile Kopien und fünf sequenzielle Quelländerungen bestehen mit339 Assertions/692 Original-Modellschritten. Neue separate IA-Erweiterung:32 eigene Fälle/64 Assertions. Ready wird vor der Kopie gelöscht,40Bytes in16+16+8 geladen/gespeichert, Zeiger enden+32. Kontrollierte Quelländerungen zeigen geladene alte Registerbytes, kein gemessenes Race oder Besitzvertrag.

KopiezielK ist nicht als Apply-StateS oder dessen ausgewählter Context identifiziert. Keine RF-/MHz-/Passiv-/DMA-/Taktfunktion bewiesen. Alte C/Engines/Images/Belege,256 Exportsnapshots und60 Gesamtcheckpoints erhalten; fünf lesende Reviews. Keine Hardware, COM15, Netzwerkanfrage, Übertragung, Neustart oder Push. Letzter nativer AP-Test3.298, vollständige Original-Recovery3.299b.

# Offline-Arbeitsstand 3.319

Die niedrige Benachrichtigung ist konkret gebunden: 1F7C→OR20h in2D0E8→Übernahme/Löschen→Bit20h-Handler4E58. Frühere Dispatchbits4/8/10 haben Vorrang; ihre Callees werden nicht übersprungen. Reine RAM-Abbruchpfade des Handlers kehren echt zurück, der aktive Pfad hält vor Read4ED8/8000A300. [Nachbau und Grenzen](COMMAND-NOTIFICATION.md).

40 Maskenszenarien, sechs Gatefälle und eine späte sequenzielle Injektion bestehen mit476 Assertions/1182 ARM-Schritten. Posting/Take/Dispatch starten separat nach beziehungsweise vor unbetretenen CPSR-/Thumb-/MMIO-Grenzen. Keine Atomizität, Weck-/Threadsemantik, Ereigniszählung oder Requestgeneration abgeleitet. Gatefelder30732/30731 gegenüber303D2/303D7 sind eigene Vorgaben, nicht die Hauptstores aus3.317.

Keine direkte20h→Apply-Kette, RF-/MHz-/Passiv-/DMA-/Taktfunktion bewiesen. Alte C/Engines/Images/Belege,256 Exportsnapshots und60 Gesamtcheckpoints erhalten; fünf lesende Reviews. Keine Hardware, COM15, Netzwerkanfrage, Übertragung, Neustart oder Push. Letzter nativer AP-Test3.298, vollständige Original-Recovery3.299b.

# Offline-Arbeitsstand 3.318

Eine konkrete bedingte Callbackkante verbindet RFmain mit dem Selektorleser: Installation E0=59EC, RF-Aufruf aus E0, B8-Eingang und D1002448→303D6→D10023D0. Vorherige Helfer und MMIO bleiben unbetreten; der Consumer startet separat. Das Installfragment setzt zugleich303D6=0. Mehrere spätere Schreiber verhindern eine dauerhafte Requestidentität. [Nachbau und Grenzen](RF-PARAMETER-CALLBACK.md).

Ein Installations-/Dispatchszenario,54 Selektorblätter und72 Consumerfälle bestehen mit553 Assertions/5963 ARM-Schritten. Eigene RO-Tabellen und Runtimewerte; normale Fälle halten nach drei Helferrecheninstruktionen vor Store1F8B8/A0004EF8. Erschöpfung verwendet bewusst zusätzlich gemappte Folgebytes; kein Abweisungs-/Boundsbeweis. Hoher Mirror und separater Apply-State bleiben getrennt, Loggertext ist kein Callback.

Keine neue Engine-/C-/Imageänderung oder native Ausführung. Alte Belege,256 Exportsnapshots und60 Gesamtcheckpoints erhalten; fünf lesende Reviews. Kein Hardware-/COM15-/Netzwerkzugriff, Transfer, Neustart oder Push. Wirksame RF-Parameter,5900/10MHz, Passivzustand, echte Daten/DMA/Kohärenz und Sampletakt bleiben offen. Letzter AP-Test3.298, vollständige Original-Recovery3.299b; kein funktionsfähiger Empfänger.

# Offline-Arbeitsstand 3.317

Die ursprüngliche Cisco-Command-10-Kette ist enger gebunden: PPC-Argumente für 16 Request-/4 Replybytes, tatsächliche Packstores und ARM-Dispatcher/Handler. Header und getrennte unveränderliche Transportkopie sind explizite Testvorgaben, der Wrapper bleibt unbetreten. Der alte Selektor kann eine Umschreibung des Requestbytes auf 4/3/0 auslösen; der spätere Klassifizierer liest den neuen Zustand. [Datenfluss und Nachbau](CISCO-RF-REQUEST.md).

192 Hauptfälle mit vollständigem Handler-Rücklauf und acht zusätzliche Grenz-/Trunkierungsfälle bestehen: 2.254 Hauptassertions, 6.988 PPC-/14.985 ARM-Schritte. Neue separate Register-Halfword-Erweiterung: 18 eigene Fälle/32 Assertions. Gleiche Waitwörter erlauben die echte Rückkehr aus 11478; sonst Halt vor MMIO C00001D4. Hoher Callee D302D748 und Steuerhelfer 11A04 bleiben unbetreten, vorherige RAM-Wirkungen sind geprüft.

Keine 10-MHz-/5900-MHz-Bedeutung aus Commandnummer oder Rohfeldern ableiten. Wirksames RF-Anwenden, passiver RX, echte Daten, DMA/Kohärenz und Sampletakt offen. Alte C/Engines/Images/Belege, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten. Fünf lesende Spezialreviews; Fehler und Korrekturen separat bewahrt. Keine Hardware, COM15, Übertragung, Neustart, Netzwerkanfrage oder Push. Letzter nativer AP-Test 3.298, Original-Recovery 3.299b. Weiterhin kein funktionsfähiger Funkempfänger.

# Offline-Arbeitsstand 3.316

Lokaler externer v7-Hostpfad für10MHz im vorgesehenenW8864-Zweig gebunden: Enum1, MIB-Setter und lokale ChannelFlags-Feldkopie; nurAUTO wird im geprüften Kanalsteller ersetzt. ZIP/Kommentarherkunft und alle153Dateien frisch gehasht;23Quellbereiche/10eigene skalare Kontrollen/419Auditassertions plus2Eingabeabweisungen. Kein C-/Kernelbuild oder Treiber-/Hardwarecommand ausgeführt. [Quellnachweis](RF-10MHZ-SOURCE.md).

MIB-/Shadowgetter sind keine wirksame RF-Rücklesung, Wrapper-SUCCESS keine Annahmegarantie. Bitfeld-/Endian-/Cisco-ABI, passiverRX,5900MHz und Sampletakt offen. SSU-Dump mutiert Speicher; externe DMA-/Deskriptorverträge sind nicht Cisco-D80. [Konkreter späterer Messplan](RF-MEASUREMENT-PLAN.md) trennt Bestandsaufnahme, Passivzustand, stabile reale Kopie, Frame und RF. Er erteilt keine Hardwarefreigabe.

Alte C/Engines/Images/Belege,256Exportsnapshots und60Gesamtcheckpoints erhalten; keine Hardware-/COM15-/Netzwerk-/Transfer-/Neustart-/Pushaktion. Letzter nativer AP-Test3.298, vollständige Original-Recovery3.299b. Weiterhin kein funktionsfähiger Funkempfänger. Historische Abschnitte bleiben erhalten.

# Offline-Arbeitsstand 3.315

Originalconsumer929BCC läuft unter eigenständigen synthetischen Done-Vorgaben bis vor BL92A274: Slotclear/Cursor, D-/P-Schutzverweise, Markerwechsel, Kennung und T-Rückgabe. Ref1 sowie P24/P34 bleiben im Präfix erhalten. Der Consumerframe bleibt aktiv; kein Nachfüller, vollständiger Consumer oder Headerdecode wird ausgeführt. [Nachweis](RX-DONE-TRACKING.md).

96 Hauptfälle, 16 Grenzen und zwei beschädigte T-Kontrollen bestehen mit1.209 Assertions/9.646 Schritten,0unaligned. T-Bereich inklusiveH4BF8..H5BD8 ergibt255 nominalePositionen gegenüber256 Done-Slots. Slotclear/Cursor vorP-Guards, FEEDBAC2 vorT-Guard; Fehler haben stufengenaue Vorwirkungen. Keine Free→Done-/ARM-/DMA-Annahme, D/Payload ungemappt.

Keine Lease-/RF-Freigabe. C/Engines/Images,256Exportsnapshots und60Gesamtcheckpoints erhalten; keine C-/nativen Tests, Hardware-/Netzwerk-/Pushaktion. Letzter nativer AP-Test3.298, Original-Recovery3.299b. Weitere Arbeit priorisiert RF-/DMA-Quellen und konkrete Messvoraussetzungen. Historische Abschnitte bleiben unverändert.

# Offline-Arbeitsstand 3.314

Nach gesondert gestarteter Cacheablage führt die ganze Originalfunktion `924988..924B30` im selben RAM Cache-Hits, Trackingentnahme, D-Neubildung und LE32-Free-Stores aus und kehrt über den echten äußeren BLR zurück. D=P20+Headroom+H4BE0+64h ersetzt P24; P34 behält den Cache-Hit-Wert. Nur zwei eigene Schutzwörter pro D sind gemappt, D/Payload bleiben ungemappt. [Details](RX-FREE-PUBLISH.md).

96 vollständige Ein-/Zweipaketszenarien, vier Schwellenfälle, sechs Grenzen und drei Cursorpräfixe bestehen: 4.370 Assertions/44.799 Schritte, null ungerade Zugriffe. Exakte RAM-Vergleiche, Clear-/Schutz-/Publishziele und LE32-Werte, Barrierenreihenfolge, Register und skalarer MSR sind geprüft. Der nachträgliche Kennungsabstandszähler ist kein Publishgate; Cursorpräfixe und FACD-Diagnose bleiben explizite Grenzen.

Free ist keine Done-Completion, keine physische Bus-/DMA-/RF- oder Livekopierfreigabe. C/Engines/Images, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; keine C-/nativen Tests, Hardware-/Netzwerk-/Pushaktion. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.313

Die Original-Cacheablage und vollständige Cache-Hit-Entnahme teilen unveränderten Modell-RAM zwischen getrennt gestarteten Callern. `8EE048→8EE050` und `924A78→61E010→924A80` führen die tatsächlichen Helfer-/Entnahmerücksprünge aus. Referenz1→0→1, Countn→n+1→n und Rückgabe desselben P; die äußeren RX-Funktionen bleiben unvollständig. [Nachlauf und Nachbau](RX-CACHE-CYCLE.md).

168 Grundzyklen, zwei vollständige LIFO-Sequenzen, 14 Grenzfälle, drei Countpräfixe und vier getrennte beschädigte Cachekontrollen bestehen: 4.499 Assertions/39.283 Schritte, null ungerade Zugriffe. `P+34=Basis+Headroom`; `P+24` kann danach durch Basis+Obj210 ersetzt werden. `P+B8` entsteht aus dem echten Prologrücksprungwort und ist VA924A7C. Arrayslots bleiben unverändert. Cachehit prüft weder Capacity noch Paketpoolgleichheit oder Ref0; gültige Invarianten sind ausdrücklich vorgegeben.

Keine Paketgeneration, Backing-Lebensdauer, Live-Lease oder CPU-Cache-/DMA-/RF-Funktion bewiesen. C/Engines/Diagnoseimages, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; keine neuen C-/nativen Tests, Hardware-/Netzwerk-/Pushaktion. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.312

Der ursprüngliche PPC-Pfad führt von der angenommenen Verarbeitungsrückkehr `8EE048` über `61D37C/61D114/61D0B0`, tatsächliche Referenz-/Reset-/Cache-Stores und echte Rücksprünge bis vor `8EE050`. Unter expliziten RAM-Vorgaben sinkt Referenz1→0, Array[Count] wird P und Count steigt. `8EE050` ist nur die Instruktion nach BL, kein vollständiger äußerer RX-Rücklauf. [Nachbau und Grenzen](RX-CACHE-RETURN.md).

112 Erfolge, 40 weitere Grenzfälle einschließlich zweier regulärer Nullpaketrückläufe, 28 skalare signierte Guards und drei explizite Count-Injektionen bestehen: 2.503 Assertions/19.046 Original-Modellschritte, null ungerade Zugriffe. Exakte Arrays, nichtnullige Resetstartmuster, vollständige Bytevergleiche und Storebreiten geprüft. Fremde Helfer/Callbacks bleiben unbetreten. Der Kapazitätsvergleich ist signiert, Count wird nach dem Referenzstore erneut gelesen; Schutz vor fremden Änderungen bleibt offen.

Backingzeiger bleiben ungemappte Zahlen. Keine Live-Lease, Kopierfreigabe, CPU-Cache-/DMA-/RF-Aussage. C/Engines/Diagnoseimages, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; keine neuen C-/nativen Tests. Kein Hardwarezugriff, Firmwaretransfer, Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.311

Eigener OTSH-v1-Dateidecoder mit 48-Byte-LE-Header und exakt einem begrenzten Snapshot. CPU-/Tokenwerte bleiben Metadaten; feste Modellpointer und getrennte RO-Eingaben/frische RW-Ausgaben werden selbst erzeugt. Die unveränderte Offline-C-API 3.310 läuft ausschließlich im PPC-Modell. Ein privater verifizierter Artefakthandle bindet das bekannte ELF. Erst C-Erfolg erlaubt JSON und Appdigest aus tatsächlichen Scratchbytes. [Format und Nachbau](OFFLINE-REPLAY.md).

19 Erfolge, 12 C-, 21 Record-, 3 Artefakt-, 3 Budget-, 15 Datei-/Pfadabweisungen und 9 separate CLI-Fälle bestehen: 244 Assertions. 3.007.896 Schritte betreffen nur die 19 direkten Erfolge. Maximal 65.536 Snapshotbytes/10 Millionen Schritte pro Record; Ressourcenlimits, keine RF-MTU. Fünf lesende Spezialreviews; zwei Vorfassungsfehler an Pfad- und ELF-Importgrenze korrigiert und separat dokumentiert.

OTSH ist eine eigene Testdatei, keine bestätigte Cisco- oder Capture-ABI. Quellenlabels, FCS und Digests liefern keinen Herkunfts-/Frische-/Leasebeweis. C-Quellen/Engines/Diagnoseimages und 60 Gesamtcheckpoints erhalten; keine native Ausführung oder alten C-Selbsttests wiederholt. Keine Hardware, Firmwareübertragung, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.310

Neue eigene Offline-C-API `nf_snapshot_shb_decode`: explizite MPDU-/FCS-Deklaration, frischer Snapshotparse, volle Kopie, frischer ITS/GN-Decode, Ergebnisausgabe erst nach Gesamterfolg. Scratch-/Ergebnisaliase werden vor dem ersten Schreibzugriff gegen alle Eingaben und einander geprüft, einschließlich unbenutzter Scratchkapazität. [API und Nachbau](OFFLINE-SNAPSHOT-API.md).

447 neue C-CHECKs bestehen unter Windows x64 und im unveränderten PPC-Modell; 693.495 Selbsttestschritte. 79 weitere Guards mit 280 Assertions/99.544 Schritten prüfen RO-Eingaben, exakte Normalgrenzen, partielle und Tailaliase. Null ungerade Zugriffe, kein ungebundenes libc-Symbol. Requestgröße PPC32/Windows64: 32/56 Byte, Ergebnis 128 Byte.

Jeder Fehler erhält das Ergebnisobjekt; Scratch darf nach späterem Decodefehler bereits verändert sein. Das alte Ergebnis beschreibt dann keine neue Scratchgeneration. Keine Lease, Cisco-MPDU-Identität oder RF-Funktion. Neue C-Dateien und Tests, alte Bausteine/Engines/Diagnoseimages unverändert; kein AP-Image oder Hardwarezugriff/Push. Alle 60 Gesamtcheckpoints erhalten. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.309

Die vorhandenen eigenen Snapshot-/ITS-/GN-Funktionen sind als synthetische Testkomposition verbunden. Acht Data/QoS×FCS×BTP-A/B-Fälle liefern die erwarteten Anwendungsbytes nach vollständiger Kopie; 17 negative Fälle prüfen Deklaration, Parse, Kapazität, Copy und Decode. 169 Assertions, 49 C-Modellaufrufe, 44.601 PPC-Schritte. Unabhängige Spur: 21 Parse-/15 Copy-/13 Decode-Einstiege, jeder GN-Eingang entspricht den tatsächlichen vollständigen Kopierbytes. [Details und Nachbau](OFFLINE-SNAPSHOT-GN.md).

MPDU-Art/FCS sind ausdrückliche Fixtureverträge; keine Cisco-/RF-Identität daraus abgeleitet. Parse+Copy teilen unveränderliche Snapshotbytes, GN erhält eine neue RO-Kopie in eigenem Modellraum. Erfolgreicher Teilpräfix und Copyfehler mit altem scheinbar vollständigem Zähler rufen GN nicht auf. Kein Produktadapter oder neue Lease; C-Quellen/Engines unverändert, keine native Ausführung oder historischen Selbsttests neu ausgeführt.

Alle alten Artefakte und 60 Gesamtcheckpoints erhalten, kein Hardwarezugriff oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.308

Die unveränderten C-Funktionen parse/copy_prefix sind in 28 neuen Vertragsfällen im PPC-Modell aufgerufen: 139 Assertions, 66 Aufrufe, 11.477 Schritte. Zwei getrennte unveränderliche Snapshots liefern gleiche Views und verschiedene Nutzbytes; View aus A erlaubt die Kopie aus B. Kapazität 0/1/15/16/17 bei 16 Nutzbytes zeigt: OK ist nicht automatisch vollständig. Fehler-/Aliasfälle erhalten ihre Ausgaben. [Details und Nachbau](SNAPSHOT-CONTRACT.md).

Keine Generation, Kopieidentität, sichere Live-Kopiergrenze oder RF-Herkunft bewiesen. Quellen ändern sich erst nach beendeten Aufrufen. Eigene C-Quellen und Engines unverändert; neue gezielte C-Modelltests, keine neue native Ausführung oder Wiederholung der bisherigen Selbsttests. Alle historischen Artefakte und 60 Gesamtcheckpoints erhalten, kein Hardwarezugriff oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b.

# Offline-Arbeitsstand 3.307

Queue-4-Request- und Statusspannen sind im hohen Originalcode an je 256 Slots gebunden, einschließlich tatsächlicher Strides und inklusiver Enden. Getrennte synthetische Initialisierungsfragmente, Cursor-/Gatezeiger und Wraps bestehen mit 159 Assertions/288 Original-Modellschritten. Der Statuspräfix hält vor dem Read bei 8000A600. [Details und Nachbau](ARM-STATUS-ORIGIN.md).

Der Decoder wird nur statisch gebunden: neun Bits für die Requestauswahl, Queuebits 9..11, kein zusätzlicher Index<256-Vergleich im untersuchten Block. 60 Berichtzeilen sind eigene statische Rechnungen, keine Completions. Keine ungültigen Livewerte oder Originalfehler bewiesen. Frühere 511-Kontrollen bleiben ausdrücklich numerisch. Kein Allocator/MMIO/Postindexstore/Decoder ausgeführt; hohe Speicherbereitschaft, Statusherkunft und Quellenlebensdauer offen.

Alle bisherigen Artefakte und historischen Statusbytes erhalten, 60 Gesamtcheckpoints unverändert. Engines/C-Parser nicht verändert, keine neuen C-Tests. Kein Hardwarezugriff oder Push. Letzte native AP-Ausführung 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.306

Der ursprüngliche PPC-Pfad ab `301FD8` führt unter synthetischen Callback-/Globalbedingungen den Referenzstore aus, darunter `2→1`. Der Stackleser, der Standard-BLR-Callback, der schnelle Niveauzweig und der einfache Globalleser werden tatsächlich bis zur Rückkehr modelliert; keine Helferrückkehr vorgegeben. Nichtnullpfade enden vor MMIO, fremden Calls oder Diagnoseabschnitten. 336 Haupt-, 9 Grenz-, 72 Niveau- und 6 isolierte Retainfälle bestehen: 3.301 Assertions, 22.929 Original-Modellschritte, 97 Dekremente. [Details und Nachbau](RX-REFERENCE-BODY.md).

Referenzen 0/8000/FFFF gelangen unter den getesteten Vorderpfadbedingungen nicht zum Dekrement. Das isolierte Inkrementblatt zeigt lediglich Modulo-16-Bit-Rechnung. Kein atomarer Halteerwerb, vollständiger nichtnulliger Freigaberücklauf, tatsächliche Sperrwirkung oder unveränderlicher Backing-Puffer bewiesen. Abwesende Datei-Globals sind ausdrücklich keine Nullwerte.

Alle früheren Artefakte und historischen Statusbytes erhalten, weiterhin 60 Gesamtcheckpoints. C-Parser und Engines unverändert, keine erneuten C-Tests. Kein Hardwarezugriff oder Push. Letzte eigene native AP-Ausführung 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.305

Typ-3-Request → Obj → Callback aus Obj+24 ist bis `1921C` und zur unbetretenen Submitgrenze im begrenzten ARM-Modell verbunden. Completionstatus und aktiver Request sind neue synthetische Eingänge; keine aus der Requestvorbereitung abgeleitete Hardwarecompletion. 120 Modus-/Format-, 54 Request- und 24 Completionfälle bestehen mit 1.198 Datenflussassertions plus 975 Teilmodellassertions, zusammen 2.173. 6.660 Original-Modellschritte. [Details und Nachbau](ARM-COMPLETION.md).

Jeder Nichtnullmodus setzt `0000ECEC` aus PPC-Sicht. Der Nullmodus erhält vorhandene Sondermarker; der gemeinsame Callback ist kein Normalformatnachweis. Getrennte Aliasfälle zeigen, dass Helfer-/Ringstores das Quellwort verändern können. Der B-Dispatch ist nur hinter explizit synthetischen Kontexten gebunden. Kein MMIO-Store, unbekannter Helfer, DSB oder Transfer ausgeführt.

Alle früheren Artefakte und historischen Statusversionen erhalten, unverändert 60 Gesamtcheckpoints. C-Parser und ihre Tests unverändert, keine erneute C-Ausführung. Kein Hardwarezugriff oder Push. Letzter eigener nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.304

Quelle und Länge des echten zweiten ARM-Deskriptors sind im hohen Originalcode gebunden: `[Obj+8]=B`, `[B+4]=Obj+2C`, LE16[B+0]=4. 266 Konstruktorfragmente und 64 Quellen-/Modusfälle bestehen mit insgesamt 3.640 Assertions einschließlich 671 Teilmodellkontrollen. Ein getrennter PPC-Guard besteht mit 16 Fällen/64 Assertions. [Details und Nachbau](ARM-DONE-DESCRIPTOR.md).

Nachaufrufzustände hinter `3270` und Callbackeinstiege bleiben synthetisch. Ein gebundener ursprünglicher Store schreibt den Moduswert 1. Unter dieser Belegung entsteht vor `CB1C` der Sondermarker `0000ECEC`; der Nullmodus ist ein separater Vergleich. Keine unbekannte Hilfsfunktion, DMA-Kopie oder ursprünglicher MMIO-Store wurde ausgeführt. Hohe Originalbytes beweisen keine Bereitschaft des hohen Speichers im eigenen Minimalstart.

Alle alten Artefakte und historischen Statusversionen erhalten, weiterhin 60 Gesamtcheckpoints. C-Parser unverändert und nicht neu getestet. Kein Hardwarezugriff oder Push. Letzter eigener nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Offline-Arbeitsstand 3.303

Neue begrenzte Originalanalyse statt weiterer Decodererweiterung: 294 PPC-Pfadfälle verbinden `8EE048→61D37C` mit den unbetretenen Grenzen `61D114`, `301FD8` und `530800`. 165 Kontrollen prüfen ausschließlich skalare MSR-Werttransfers. 3.585 Assertions und 10.735 ursprüngliche Modellschritte bestehen; kein tatsächliches Referenzdekrement oder Freigabecallee ausgeführt.

Der neue ARM-Recordaudit bestätigt 8.653 CRCs, 65 Instruktionsanker und die statische Reihenfolge von Done-Slotreservierung und späterem Deskriptorstore. Ein vorgerückter Cursor beweist keine abgeschlossene Publikation. Quelle/Länge des zweiten Deskriptors, Hardwarekopie und PPC-Sichtbarkeit bleiben offen. [Details und Nachbau](RX-RELEASE-ENTRY.md).

256 Exportdateien aus 3.300 und die unveränderten 3.301-/3.302-Artefakte sind frisch gehasht; alte Statusversionen bleiben in ihren Commits erhalten. 60 Gesamtcheckpoints unverändert. C-Parser nicht geändert, ihre 3.302-Tests nicht erneut ausgeführt. Kein Hardwarezugriff oder Push. Letzter eigener nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte erhalten ihre historischen Aussagen.

# Offline-Arbeitsstand 3.302

Der neue GN-/BTP-Baustein prüft ausschließlich vollständige ungesicherte GNv1-SHB-Kopien mit BTP-A/B. Die kombinierte MPDU-Kette klassifiziert jeden Eingang frisch. Sicherheitsumschläge werden schon nach dem Basic-Header abgewiesen. Positionen, DCC, Signaturen, tatsächliches Alter sowie CAM/DENM werden nicht validiert.

**19.483 C-CHECKs je Ausführungsart** bestehen unter Windows und im eigenen PPC-Modell, einschließlich 2.247 neuer Prüfungen. Hinzu kommen 168 bestehende und 843 neue Modellgrenzfälle; bei den neuen Fällen sind Ein- und Ausgabe exakt gemappt. Null ungerade Modellzugriffe. [Nachbau und Belege](OFFLINE-GN-SHB.md).

Alle 256 Exportdateien aus 3.300 sowie 22 unveränderte Artefakte aus 3.301 sind frisch gehasht. Vier fortgeschriebene Statusdokumente bleiben bytegenau im Commit 3.301 erhalten. Weiterhin 60 vollständige Checkpoints, kein neues Gesamtarchiv. Kein Hardwarezugriff oder Push. Letzter eigener nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Die folgenden Abschnitte erhalten ihre historischen Aussagen.

# Offline-Arbeitsstand 3.301

Neuer eigener MPDU-/LLC-SNAP-Classifier für ausdrücklich deklarierte exklusive Kopien. 14.132 bisherige Snapshot-, 2.085 Layout- und 1.019 neue C-CHECKs bestehen unter Windows sowie im eigenen PPC-Modell: **17.236 je Ausführungsart**. Zusätzlich bestehen 168 exakt begrenzte Eingabefälle; null ungerade Modellzugriffe. Register r2/r13..r31, SP und CR2..4 bleiben bei den C-Modellaufrufen erhalten.

Der unabhängige Review prüft den neuen Offline-Baustein und Testweg; er ist keine Prüfung aller historischen Firmwarepfade. Sämtliche 256 bisherigen Exportdateien sind erneut längen-/SHA256-geprüft. Die veralteten Inventarzähler 3.300 werden separat erklärt: weiterhin 60 vollständige Checkpoints bis 3.300, kein neues Gesamtarchiv. [Nachbau und Belege](OFFLINE-ITS-G5.md), [RF-Grenzen](RF-EVIDENCE.md).

Kein Hardwarezugriff, kein neues AP-Image, kein Neustart und kein Push. Letzte eigene native AP-Ausführung bleibt 3.298, vollständige Original-Recovery bleibt 3.299b. Cisco-Payloadidentität, Live-Besitz, Cache/DMA, echter Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen. EtherType8947 ist keine GN/BTP/CAM/DENM-Validierung. Die folgenden Abschnitte bewahren ihre historischen Aussagen.

# Gesicherter Stand 3.300: kombinierter C-Selbsttest nativ bestanden

Das eigene Diagnoseimage 3.277 wurde in Versuch 3.298 übertragen und auf dem AP ausgeführt. Beide Selbsttests bestehen gemeinsam: **14.132 Snapshot- plus 2.085 Layout-CHECKs = 16.217**. Der eigene Code kehrte zum Bootmonitor zurück. [Nativer Beleg und Reichweite](NATIVE-COMBINED.md).

**Originalbetrieb vollständig bestätigt:** Die separate Nachprüfung 3.299b schloss sechs Abfragen ab. Altes und neues Image sind MD5-gleich, Original-BOOT und Bootmonitorzugang korrekt, beide Funkinterfaces up. Die Boot-Konfigurationsdatei bleibt 0 Byte. User EXEC und geschlossener Port sind bestätigt. Der erste Vorlauf 3.299 kam vor CAPWAP-Bereitschaft; er bleibt unverändert erhalten.

Der neue Abbruchwächter ist nach 1.817 Offline-Fällen und 12.506 Assertions zusätzlich am echten IOS-Dialog geprüft: Speicherfrage und Bestätigungsfrage getrennt abgelehnt, kein Neustart, Originalzustand danach nachgewiesen. Für den später autorisierten Diagnoseboot wurden die Laufzeitkonfiguration privat gesichert, die Speicherfrage verneint und erst die getrennte Reloadfrage bewusst bestätigt. Kein Konfigurationsspeicherbefehl, keine Original-BOOT-Änderung. Der alte Installer 3.280 bleibt stillgelegt; die Wirkung jenes alten Versuchs auf damals ungespeicherte Änderungen bleibt unbekannt.

Aktuelles Inventar: **256 bytegenaue Snapshots, 60 Gesamtcheckpoints bis 3.300**. Neues vollständiges Archiv: 9.974.130 Byte und 2.265 Mitglieder. Alle 59 früheren Checkpoints sind unverändert geprüft. Letzte eigene native AP-Ausführung: 3.298; vollständige Original-Recovery: 3.299b. Neuer unabhängiger Review offen.

Die C-Eingaben sind synthetisch. Kein PCI-/ARM-/DMA-/RF-Start und kein funktionsfähiger 5,9-GHz-/10-MHz-Empfänger. Die folgenden Abschnitte halten die Aussagen ihrer früheren Arbeitsstände fest; der aktuelle Zustand steht oben.

## Historischer eingefrorener Gesamtstand 3.272

Ein neuer eigener C-Decoder liest und prüft die konkrete RX-Ringbeschreibung des normalen Cisco-8006-Startpfads. Die vorher offene Host-/ARM-Parameterzuordnung ist statisch belegt. Der Decoder ist unter Windows nativ und im PPC-Modell geprüft. In diesem Stand gab es keinen AP-Zugriff und keine neue Installation.

| Prüfung | Ergebnis |
| --- | --- |
| Neue Ringbeschreibung | 44-Byte-Snapshot, 2 Ringe mit je 256 Slots und 1024 Byte |
| Statische Host-/ARM-Anker | 20 / 20 |
| Originaler PPC-Storeblock offline | 3 synthetische Fälle, 99 Instruktionsschritte |
| Nativer Windows-C-Selbsttest | 2.085 CHECKs; Zählerbuild mit Exitcode2085 |
| Kompilierter PPC-C-Modelllauf | 1 Lauf, 2.085 CHECKs, 120.098 Schritte |
| Ungerade Modellzugriffe | 0 nach korrigierten Testbytewrites |
| Neue Hardware-/RF-Aktion | keine; Decoder erzeugt oder sendet keine Anfrage |
| Prüfumfang | eigene Quellen-/Artefaktprüfung; neuer unabhängiger Review noch nicht abgeschlossen |

[Ringbeschreibung und Grenzen](RX-LAYOUT.md) · [Eigener C-Decoder](../src/rx/notfunk_rx_layout.c) · [Statische Bindung](../evidence/rx-wire-binding-audit-3.268.json).

Wesentlich sind die Byteordnung der Slotzahl und die verschiedenen Ringenden: PPC speichert den Operanden1 als `00 01`, ARM liest daraus256; ARM verwendet ein inklusives letztes Slotende, PPC ein exklusives Ende. Der Decoder prüft Profil, Header, Bereiche, Ringrelation und Ausgabealias vor der Ausgabe. TX-Felder und tatsächliche Initialisierung werden nicht bestätigt.

Der letzte eigene native AP-Test bleibt 3.255 mit 14.132 synthetischen C-Prüfungen, das letzte lesende Original-IOS-Inventar 3.265. Der neue Baustein löst noch keinen Live-Besitz und keine Cache-/DMA-Synchronisation. Hoher Speicher, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen. **Noch kein funktionsfähiger OpenTraffic-Empfänger.** Alle 58 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.265.md).

## Ergänzender Arbeitsbefund 3.273

Die [Paketlebensdauer](RX-LIFETIME.md) ist weiter eingegrenzt: 42 Originalanker, 69 bestandene Assertions und 235 Schritte in fünf begrenzten PPC-Modellblöcken. Cacheentnahme und Rückgabe arbeiten im untersuchten Pfad in LIFO-Reihenfolge. Vor dem indirekten Entnahmeaufruf ist die Referenz im getesteten Rücklauf noch 0; die aufgerufene Funktion und ihre Wirkung sind offen. Ein veralteter Arrayzeiger allein belegt keinen Besitz. Die RX-Datenadresse wird aus `P+20` und zwei weiteren Größen neu gebildet.

Keine neue AP-Ausführung, keine Ausführung indirekter Originalfunktionen und keine Kohärenzsimulation. Das ist ein eigener fokussierter Modelltest. Die tatsächliche Poolgleichheit, der Live-Kopiervertrag und ein neuer unabhängiger Review bleiben offen. Der letzte eingefrorene Gesamtstand bleibt 3.272 mit 59 Checkpoints; das ergänzte Inventar enthält 211 bytegenaue Snapshots.

## Ergänzender Arbeitsbefund 3.274

Die [Standardfunktionen des Paketpools](RX-POOL-CALLBACKS.md) sind statisch gebunden. Der Konstruktor kopiert neun Tabellenwörter nach `Pool+8`. Unter dieser Belegung führt die Cacheentnahme über `Pool+18` zur ursprünglichen 16-Bit-Referenzerhöhung. Vier Rückläufe zeigen im Modell `1 → 0 → 1`, ohne weitere Änderungen der Paketbytes durch diese Erhöhung. Der Zwischenzustand aus 3.273 ist damit für den Standardpfad erklärt.

36 Instruktionsanker, neun Tabellenwörter und 95 Assertions bei 676 Modellschritten sind geprüft. Es werden getrennte Konstruktorfragmente mit synthetischem Allokationserfolg verwendet. Die Standardfunktion wird nur im Offline-Modell ausgeführt. Tatsächliche Live-Poolwerte, spätere Änderungen, die weitere Rückgabekette, IRQ-/Cache-/DMA-Wirkungen und ein sicherer Kopiervertrag bleiben offen. Kein AP-Zugriff. Aktuelles Inventar: 215 bytegenaue Snapshots; unverändert 59 eingefrorene Checkpoints bis 3.272.

## Ergänzender Arbeitsbefund 3.275

Die [Rückgabe- und Freigabepfade](RX-RETURN-PATHS.md) sind weiter getrennt: Die Standard-Rückgaberoutine erreicht unter den geprüften synthetischen Bedingungen entweder einen Listenaufruf, den Destruktor oder einen optionalen fremden Aufruf. Zwei separate Destruktorblöcke binden die Freigabeargumente `[P+20]−4` und P selbst. Listen- und Freigabefunktionen werden nicht ausgeführt. Unveränderte Zeigerwerte beweisen keine weitere Puffergültigkeit.

110 Assertions bestanden: 40 für 16 eigene ISEL-Fälle, 70 für die Pfadgrenzen. 35 Originalanker und 837 Original-Modellschritte sind gebunden. Die unveränderte Engine 2.69 verwendet eine neue eigene ISEL-Ergänzung. Initiale Globalwerte sind keine Live-Messungen; der Debugschalter ist ausdrücklich synthetisch 0. Vollständige IRQ-/Callback-/Listen-/Freigabekette und unabhängiger Review bleiben offen. Kein AP-Zugriff. Aktuelles Inventar: 220 bytegenaue Snapshots; weiterhin 59 eingefrorene Checkpoints bis 3.272.

## Ergänzender Arbeitsbefund 3.276

Der [Freigabeaufschub](RX-DEFERRED-RELEASE.md) ist vom ursprünglichen Destruktoreinstieg bis zu benannten Grenzen verbunden. Die Standardabfrage prüft eine lokale Stackadresse im registrierten halboffenen Bereich „Interrupt Stack“, kein MSR-/Interruptmaskenbit. Innerhalb wird umgeleitet. Außerhalb kann Paketflag `40000h` zunächst nur `80000h` setzen lassen und zurückkehren; ohne dieses Flag erreichen die geprüften synthetischen Fälle die Daten- oder Paketfreigabegrenze.

44 Instruktionsanker und 84 Assertions bei 702 Original-Modellschritten sind geprüft. Ein Wiederaufruf über die Aufschubliste `Pool+4C` und die generische Vorgabe eines bereits vorhandenen Pools nach `Objekt+16C` sind eingegrenzt. Schutz-/Sperrhelfer, Listenoperationen, Scheduler und tatsächliche Freigabe bleiben unausgeführt. Die konkreten Laufzeitwerte und ein sicherer Live-Kopiervertrag sind weiterhin offen. Kein AP-Zugriff und kein neuer unabhängiger Review. Aktuelles Inventar: 224 bytegenaue Snapshots; unverändert 59 eingefrorene Checkpoints bis 3.272.
