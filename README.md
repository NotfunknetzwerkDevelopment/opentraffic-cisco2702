# OpenTraffic auf Cisco Aironet 2702 – Entwicklungsprojekt

Experimentelles Projekt zur Untersuchung, ob sich der Cisco AIR-CAP2702I-E-K9 als Plattform für einen passiven OpenTraffic-Empfänger nutzen lässt. Entwicklungsziel ist der Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Eine funktionsfähige OpenTraffic-Portierung beziehungsweise ein einsatzfähiger Funkempfänger ist noch nicht vorhanden.**

## Aktuelle Weiterentwicklung: 3.362

Ein zusätzlicher statischer Callerpfad bindet ein numerisches Zielwort an den Mode-0-Request. Die berechnete `N`-Länge ist eine Transferanforderung, kein tatsächlich bestätigter Write-Extent. Die vier Byte Rundung und der bedingte Ersatzwert 500 belegen kein Füllen von `[E,E+8)`. ARM-Statusslot, HostDone-Token und geschützter `W+8`-Längenpfad bleiben getrennte Domänen. [Producergrenze und Beleg](docs/RX-PRODUCER-BOUNDARY-3.362.md).

Der kuratierte 3.362-Stand wurde in den bestehenden offenen Draft-PR #1 übertragen; bestätigter Head `b1021e4a88e83f221d4be59aeb3904ab5717b3d0`. [Uploadbeleg](evidence/github-publication-3.362.json).

## Vorheriger Stand: 3.361

Die statische Nachverfolgung des originalen RX-Kopierpfads bindet die Anfrage `P48+8`, ein separates Zwei-Byte-Vorlesen und die echte Byte-/Halfword-/Word-Copyroutine. Der Copyhelper schreibt nur gelesene Quellbytes; eine Füllung von `[E,E+8)` ist nicht nachgewiesen. Scatter-Fallback ändert die Quellgeometrie. Die bestehende Bedingung `Hdesc≤C` wird vom lokalen Clamp nicht allgemein garantiert; ein Unterlaufbeispiel ist rein rechnerisch, kein Livefehler. [Befund und Grenzen](docs/RX-COPY-TAIL-3.361.md).

Der kuratierte Stand 3.361 ist im bestehenden offenen Entwurfs-PR #1 enthalten; aktueller bestätigter Head `e1032a0aa4ae99473fc77b351691be33f2b2b404`. [Veröffentlichungsbeleg](evidence/github-publication-3.361.json).

## Vorheriger Stand: 3.360

Eine begrenzte statische Prüfung des originalen IOS-TLB-Schreibers bindet 416 Originalbytes und 104 Instruktionsanker. Die MAS0–MAS3-Operanden für beide lokalen Selectorpfade sind hergeleitet; MAS7 wird nicht geschrieben oder wiederhergestellt. Der korrigierte direkte Referenzscan findet im festgelegten ausgerichteten Quellbereich keinen Aufruf. Indirekte, ausgelagerte oder erzeugte Aufrufe bleiben möglich. Es gibt weiterhin keinen aktuellen IOS-Mapping-, DMA-, Cache-, Pufferbesitz- oder RF-Nachweis. [Befund und Grenzen](docs/TLB-WRITER-3.360.md).

Der vorherige Offline-CAM/PHY-Stand 3.359 ist nach ausdrücklicher Freigabe im offenen Entwurfs-PR #1 enthalten. [Veröffentlichungsstand](docs/PUBLICATION.md).

## Vorheriger Stand: 3.359

Die neue eigene Offline-Komposition verarbeitet ein synthetisches 108-Byte-CAM-Paket durch GNU Radio, einen getrennten GR-Empfänger, einen unabhängigen Node-Decoder und CS8. Beide unabhängigen Dekodierungen liefern identische Paketbytes mit gültiger FCS. Die tatsächlich dekodierten Bytes erzeugen über den unveränderten lokalen C/WASM-Pfad exakt einen vorgegebenen simulierten OpenTraffic-Punkt. Die mitgelieferten eigenen Quellen und Software-IQ lassen sich mit einem Node-Aufruf nachprüfen; der erste Lauf besteht 72 Prüfungen. [Nachprüfung, Belege und Grenzen](docs/OFFLINE-CAM-PHY-3.359.md).

Das ist ein Softwaretest. Ein nachweislich empfangender Cisco-ITS-G5-Empfänger, vollständige RX-erhaltende TX-Sperre, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben offen. AP und HackRF wurden für diesen Stand nicht verwendet. Alle 302 gespeicherten Pausendateien sowie 60 Checkpoints und 256 Exporte sind erhalten.

Stand 3.359 wurde nach ausdrücklicher Freigabe in den bestehenden offenen Entwurfs-PR #1 hochgeladen; der bestätigte Head ist `c8219b75a1571c71fa310e9b030bffffae97700a`. Das Repository bleibt öffentlich, `main` unverändert, der PR ungemergt. [Veröffentlichungsstand](docs/PUBLICATION.md).

## Vorheriger Stand: 3.358

Das neue eigene Diagnoseimage mit 9.344 Byte besteht jetzt tatsächlich auf dem Cisco 230 synthetische C-Prüfungen im CPU-RAM, den realen gesperrten Adapteraufruf mit Rückgabe −1810 und die Rückkehr zum Bootmonitor. Quellen, vollständiges Bootmodell und ein unabhängiger bytegleicher Neubau sind geprüft. Das ist ein nativer CPU-Test des Transferkerns; ein produktiver Radio-BootROM-Transfer wurde nicht ausgeführt. [Image, Nachbau und kontrollierte Wiederherstellung](docs/NATIVE-CORE-RX-3.358.md).

Die erste Automatikphase behält ihren anschließenden IOS-Prompttimeout. Eine separate vollständige Recovery bestätigt Original-IOS, alle BOOT-Werte und Prüfsummen, beide ursprünglichen Funkinterfaces, Konfigurationsinhalt, ursprüngliche Debugflags, CLI-Sperre, Terminal 24/80, User EXEC und Portschluss. Die exakte Nachher-Konfiguration ist über 448 ausgelesene Snapshotbytes plus gepinnte Basis und Ganzdatei-MD5 belegt; Kopfzeit und fünf lokal geprüfte gleichwertige Zugangsdatenkodierungen sind die einzigen Unterschiede. [Kuratierter Hardwarebeleg](evidence/native-bootrom-diag-3.358.json).

Vor dem Neustart wurde die normale RX-Done-Kontextkette bis zu den CPU-Metadaten für Backing, Ende und Cursor gebunden: 256 Zellen zu vier Byte, beobachteter Index 108. Dieser Index beweist keinen Paketfortschritt. Kein IOMEM-Backing, keine Ringzelle und keine Paketbytes wurden gelesen. Aktive IOS-Abbildung, gefüllte MPDU-Spannen einschließlich P48+8, Cache/DMA und RX-erhaltende vollständige Sendeunterdrückung bleiben offen. [CPU-Metadaten](evidence/ios-rx-done-metadata-3.358.json) und [neue Treibergrenzen](evidence/rx-dma-tx-contracts-3.358.json).

**Eine installierbare, nachweislich empfangende ITS-G5-Firmware ist weiterhin nicht vorhanden.** Geeignete HF-Testbedingungen, vollständige TX-Sperre bei erhaltenem RX, 5900 MHz/10 MHz und echte OpenTraffic-Zustellung sind nicht nachgewiesen. Alle Originale, 60 Checkpoints, 256 Exporte und eingefrorenen Vorgänger bleiben erhalten; private Konfigurationen, Rohkonsole und Cisco-Originalfirmware werden nicht hochgeladen.

## Vorheriger Stand3.357

Der neue eigene BootROM-Transport besitzt getrennte vorgefüllte Slots, einen Commit vor der Zeigerpublikation und ein konservatives Terminal-ACK-Profil. Sein konkreter PPC-Adapter bleibt im Standardbuild gesperrt und wurde nicht auf dem AP ausgeführt. Der öffentliche Nachbau besteht je 230 C-Prüfungen unter Windows und im PPC-Modell; neue Quellen und alle drei Produktions-ELFs sind unabhängig geprüft. Feste MMIO-Werte oder Callerflags werden dadurch nicht zu gemessenen DMA-/RF-Verträgen.

Ein neuer eigener ARM-ELF→8006-/Daten-C-Generator schließt die reproduzierbare Bildvorbereitung ohne den alten monolithischen Hostmain. Der 1.624-Byte-Referenzcontainer aus 1.252 Byte eigenem ARM-Code ist bytegleich. 199 gezielte Prüfungen mit neun echten C-Plan/Stage-Aufrufen und ein getrennter unabhängiger Review mit 476 Prüfungen und sieben Windows-C-Kompositionen bestehen. Der Generator startet keinen ARM-Code, keinen Adapter und erzeugt kein MZIP. [Integration und Nachbau](docs/BOOTROM-OWNED-3.357.md).

Am laufenden Original-IOS wurde die begrenzte CPU-RAM-Beobachtung aufgebaut. Beide Radiomaskenpaare wurden zunächst als null gelesen; der positive Storebefehl änderte Radio1 auf Trace2/Print0, Radio0 blieb null. Die zuerst gescheiterte Antwortzuordnung und die getrennte vollständige Rückstellung bleiben getrennte Belege. Beide Maskenpaare und die globalen Gates sind wieder null; Originalprüfsummen, beide Interfaces up/up, ursprüngliche Debugflags, Terminal24/80, CLI-Sperre, User EXEC und Portschluss sind bestätigt. Es gab keinen Neustart, Firmwaretransfer oder experimentellen RF-Parameterwechsel. Der beprobte Ringzustand lieferte keinen RX-Tracefortschrittsnachweis; Paketheader und -körper wurden nicht ausgelesen. [Kuratierter CPU-Hardwarebeleg](evidence/ios-cpu-rx-observer-3.357.json).

Der bereits vorhandene native MIDR-Wert413FC090 benennt Cortex-A9r3p0. Frühere A5-Compilerziele und das A7-Softwaremodell identifizieren keine andere gemessene CPU; der Uploadmodus0xA5 bleibt davon getrennt. [CPU-Zuordnung](evidence/radio-cpu-identity-3.357.json).

**Eine installierbare, nachweislich empfangende ITS-G5-Firmware ist weiterhin nicht vorhanden.** Vollständige RX-erhaltende TX-Unterdrückung, geeignete HF-Testbedingungen, physischer5900-MHz-/10-MHz-Empfang, voller MPDU-/FCS-/Puffer-/Cache-/DMA-Vertrag und tatsächliche OpenTraffic-Zustellung sind unbewiesen. Die vorhandene Freigabe für AP/COM15/Transfer/Neustart und den geprüften privaten GitHub-Upload gilt weiter; sie ersetzt weder den TX-Nachweis noch die HF-Testbedingungen. Angaben zur vorhandenen HF-Testausrüstung sind angefragt und noch nicht beantwortet.

Alle 60 Checkpoints, 256 Exporte und eingefrorenen Vorgänger bleiben erhalten. Die Erhaltung pinnt das3.356-Manifest d8d2c2c4… im Commit cbe63b5… mit25 unveränderlichen Dateien und vier historischen Dokumentständen. Neue Arbeit und Cachedateien bleiben im Projekt; Rohkonsole, Konfigurationen, Zugangsdaten und Cisco-Originalfirmware bleiben privat.

Nachfolgende Abschnitte beschreiben frühere Arbeitsstände.

## Vorheriger Stand3.356

Der neue produktive Hostpfad verarbeitet lokale PCAPNG-Frames über den unveränderten C-Konverter als importfreies WebAssembly und schreibt dessen tatsächliche JSON-Bytes als NDJSON. Quellkennung, Unixzeit, Positionsverfügbarkeit und Genauigkeit bleiben ausdrücklich vorgegebene Policy. Autoren- und unabhängige Tests sowie ein eigener CLI-Integrationslauf bestehen; es wird kein Netzwerkziel erfunden. [Nutzung und Softwarebeleg](docs/PCAPNG-OTV2-CLI.md).

Die neue eigene Cache-Leseprobe wurde auf dem AP ausgeführt: 896 Byte, sieben bestätigte CRC16-XMODEM-Blöcke, ein vollständiger eigener 43-Byte-Frame und Rückkehr zum Bootmonitor. L1CSR0=00010000 und L1CSR1=00010001 bedeuten bei Enablemaske1 Daten-L1 aus und Instruktions-L1 an im übernommenen Bootkontext. Das ist keine Aussage über laufendes IOS, WIMG/TLB oder DMA-Kohärenz. Der Nachbau aus den eigenen Repoquellen erzeugt bytegleiches Image und ELF. [Cache-Diagnose, Nachbau und Recovery](docs/NATIVE-CACHE-STATUS-3.356.md).

Die getrennte Original-Recovery ist vollständig geprüft: erwartetes IOS und alle sechs BOOT-Werte, alte und neue Diagnose-MD5s, ursprüngliche Funkinterfaces, Debugflags, Terminal24/80, eingeschränkte CLI, User EXEC und geschlossener Port. Die vollständige 22.165-Byte-Konfiguration wurde gegen den AP-Dateihash rekonstruiert; nur Kopfzeit und fünf gleichwertige Zugangsdatenkodierungen unterscheiden sich. Der erste Automatikbeleg behält seinen Prompt-Timeoutstatus. Physische Beobachtung und private Konfigurationsprüfung führte root aus; andere Agenten prüften eigene Frames, Bild-/Quellpins und kuratierte Metadaten.

Die neue statische Treiberprüfung trennt Runtime-Commandsender und BootROM-Upload, begrenzt einen künftigen Transfer auf BLOCKS_DONE/PENDING_MODE vor A5 und benennt frische Quittungen sowie DMA-Besitz ausdrücklich als offene Liveverträge. Die RX-Geometrie braucht zusätzliche QoS- und Scatter-Fallbackbedingungen; P48+8 ist noch kein gefüllter MPDU-/FCS-Nachweis. Es wurde dafür keine generische MMIO-Hülle als fertiger Treiber ausgegeben. [Konkrete Treibergrenzen](docs/RADIO-DRIVER-GAPS-3.356.md).

**Ein einsatzfähiger ITS-G5-Empfänger ist weiterhin nicht vorhanden.** Vollständiger nativer RX-Provider, stabile Puffer-/Cache-/DMA-Verträge, vollständige RX-erhaltende Sendeunterdrückung, geeigneter HF-Aufbau, physischer Empfang bei 5900 MHz/10 MHz und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die umfassende Hardware- und private GitHub-Freigabe gilt; experimentelle Funkänderungen bleiben an TX-Sperrnachweis und geeignete Testbedingungen gebunden.

Der geprüfte Vorgänger 3.355 ist im bestehenden privaten Entwurfs-PR mit 1.155 bytegleichen Serverblobs bestätigt; main blieb erhalten. [Uploadbeleg 3.355](evidence/github-publication-3.355.json). Alle 60 Checkpoints, 256 Exporte und eingefrorenen Belege bleiben erhalten.

Nachfolgende Abschnitte beschreiben frühere Arbeitsstände.

## Vorheriger Stand 3.355

Das unveränderte eigene Diagnoseimage 3.353 wurde jetzt tatsächlich auf dem Cisco AIR-CAP2702I-E-K9 ausgeführt: 241 synthetische C-Prüfungen mit Statuswerten 0 und Zählern 52/69/97/23, ein vollständiger eigener 75-Byte-Frame und frische Rückkehr zum Bootmonitor. Die 20.480-Byte-Datei wurde über 160 CRC16-XMODEM-Blöcke übertragen und im Original-IOS mit MD5 604997f2bc0b735386a324b6b48d21dd bestätigt.

Der vollständige Reset zum Original-IOS JK8b ist abgeschlossen. Nach der zusätzlichen nurlesenden Funkstatusaufnahme bestätigen zwölf neue Befehlsantworten nochmals Originalidentität, alle sechs BOOT-Werte, die drei eigenen Image-MD5s, leere config.txt, fehlende Startup-Konfiguration, beide Funkinterfaces up/up, ursprüngliche Debugflags, ausgeschaltete lokale CLI-Freigabe und Terminal 24/80. User EXEC und geschlossener Port sind bestätigt. Die 22.165-Byte-Running-Konfiguration blieb semantisch erhalten: nur Kopfzeitstempel und fünf nachweislich gleichwertige Kennwortkodierungen unterscheiden sich; keine Konfigurationsrückspielung oder Startup-Speicherung war nötig.

Der neue reine XMODEM-Paketencoder besteht 1.390 Autoren- und 1.381 unabhängige Assertions mit je 335 Paketen; er führt keine Übertragung oder Hardwareaktion aus. Der echte eigene Frame und die numerische Hardwarekette sind unabhängig geprüft. Private Konfigurationsinhalte und Rohaufnahmen blieben beim Hauptagenten; andere Agenten prüften diese Dateien nur über Größe/Hashes sowie das Vergleichsverfahren mit öffentlichen synthetischen Beispielen. Fehlgeschlagene serielle Automationsphasen behalten ihren Fehlerstatus; die abschließende Original-Recovery ist separat belegt. [Hardwarebelege, Wiederholungsablauf und Recovery](docs/NATIVE-HARDWARE-3.355.md).

Das Image ist eine auf dem AP geprüfte Softwarediagnose. Ein einsatzfähiger Funkempfänger ist noch nicht vorhanden. Vollständiger echter MPDU-Provider mit Pufferbesitz und Cache/DMA, RX-erhaltende vollständige Sendeunterdrückung, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die nurlesenden IOS-Anzeigen 2412 MHz/20 MHz und 5300 MHz/40 MHz sind keine HF-Messung; die zweite große Controllerantwort ist ausdrücklich unvollständig.

Nachfolgende Abschnitte beschreiben frühere Arbeitsstände.

### Vorheriger Stand 3.354

COM15 ist erneut als bekannter ATEN-Anschluss und in der aktuellen seriellen Geräteliste bestätigt. Zwei neue begrenzte Sitzungen liefern zuerst ein isoliertes IPv4-Fragment und danach frische Cisco-CAPWAP-Meldungen, aber keinen vollständigen Bedienprompt: null abgeschlossene IOS-Abfragen. Der einmalige Abbruch-/Neuzeichnenversuch sendete XON, Ctrl-C und Ctrl-R ohne Return. Beide Sitzungen sind beendet; eine manuelle Beobachtung der Tastaturbedienbarkeit ist angefragt.

Zwei neue reine JS-Auswerter unterscheiden Konsolenzustände und den 75-Byte-Diagnoseframe des unveränderten Images 3.353. Konsolen-Tests: 88 Fälle/846 Assertions, unabhängig 25.182 Assertions. Frame-Tests: 127 benannte Fälle/922 Assertions, unabhängig 384 Fälle/2.598 Assertions. Beide portablen eigenen Testaufrufe sind tatsächlich bestanden. Die gespeicherten echten Negativaufnahmen ergeben weder Promptkandidat noch Diagnoseframe; die Replayläufe öffnen keinen Port. [Schnittstellen, Nachbau und Hardwaregrenzen](docs/CONSOLE-DIAG-3.354.md).

Die umfassende Hardwarefreigabe gilt weiter. Ein frischer Originalzustands-/Backupnachweis und ein nutzbarer Konsolenprompt fehlen. Es gab keinen Firmwaretransfer, Neustart oder neuen nativen Diagnoseboot. Das bestehende 241-Check-Image 3.353 bleibt bytegleich und ist kein funktionsfähiger Funkempfänger. Vollständige Sendeunterdrückung bei erhaltenem RX, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen.

Nachfolgende Abschnitte beschreiben frühere Arbeitsstände.

### Vorheriger Stand 3.353

Der neue freestanding C-Pfad verarbeitet eine vollständige exklusive MPDU über GN-SHB und den rohen 24-Byte-LPV bis zum OpenTraffic-v2-JSON-Punkt. Quellzuordnung, Unixzeit, Positionsverfügbarkeit und Genauigkeit müssen ausdrücklich vom Aufrufer vorliegen. Fehlende Angaben erzeugen keinen Punkt. Die Rohdatenweiterleitung 3.348 bleibt erhalten.

Die neuen Bausteine bestehen je 69, 97 und 23 C-CHECKs unter Windows und im PPC-Modell. Drei unabhängige Prüfungen mit jeweils zwölf Produktionsaufrufen bestehen 227, 447 und 229 Assertions. Das reproduzierbare eigene Diagnosebootimage umfasst insgesamt 241 synthetische C-CHECKs; neun Bootmodellfälle bestehen. Es wurde noch nicht auf dem AP ausgeführt. [Code, Nachbau und Grenzen](docs/NATIVE-OPENTRAFFIC-3.353.md).

Die umfassende Benutzerfreigabe für COM15, Firmwareübertragung, Neustarts und sämtliche AP-Hardwareänderungen liegt vor. Drei begrenzte Konsolenversuche empfangen Cisco-Meldungen, erreichen aber keinen vollständigen authentifizierten Bedienprompt; keine IOS-Abfrage wurde abgeschlossen. COM15 ist geschlossen und für die angefragte persönliche Konsolenaktivierung frei. Kein Transfer, Neustart oder neuer nativer Boot fand statt; der aktuelle Originalzustand ist nicht frisch bestätigt. Echter Cisco-MPDU-Provider, stabile Pufferlebensdauer und Cache/DMA, vollständige RX-erhaltende TX-/ACK-/CTS-/Beacon-Unterdrückung sowie physischer Empfang bei 5900 MHz/10 MHz bleiben unbewiesen. AP und Konsole sind vorhanden; geeignete HF-Isolation und Messeinrichtung sind nicht bestätigt. Der OpenTraffic-Reporter-Quellvertrag ist gebunden, eine laufende Zielinstanz und tatsächliche Zustellung sind nicht verifiziert. Das Projekt ist kein funktionsfähiger Funkempfänger.

Nachfolgende Abschnitte dokumentieren frühere Arbeitsstände mit ihren damaligen Beschränkungen und Testergebnissen. Die aktuelle Hardwarefreigabe und die oben beschriebenen Grenzen haben Vorrang.

### Vorheriger Stand 3.348

Der neue eigene C-Koordinator verbindet vollständige exklusive MPDU-Kopien mit der GN-/PDU-Empfangsdiagnostik und der bestehenden PCAPNG-/Stream-Ausgabe. Analysefehler filtern keine Rohdaten. Volle äußere Kapazitäten werden vor Analyse, Stores und Callbacks geprüft; 140 Ergebnisbytes werden erst nach der beendeten Transferstufe geschrieben. Je 52 C-CHECKs unter Windows und im PPC-Modell sowie 25 Produktionsfälle mit 277 Assertions bestehen. Elf unabhängige Aufrufe bestehen 333 Assertions. Der direkte Vergleich mit 3.344 liefert beim gleichen synthetischen RHL1/MHL10-Frame exakt dieselben 164 Callbackbytes und ergänzt die neue GN-/PDU-Diagnostik. Drei Produktionsbuilds sind bytegleich. [Native Empfangsdiagnostik und Nachbau](docs/NATIVE-MPDU-RX-PDU-3.348.md).

### Vorheriger Stand 3.347

Neue eigene C-Bausteine verarbeiten GN-SHB-Beobachtungen und den ausdrücklich gewählten ITS-PDU-Header. Die native Komposition ruft beide Decoder im selben CPU-Kontext auf und schreibt ihre92 Ergebnisbytes erst nach beiden Erfolgen. Rohe Hop-Felder bleiben erhalten; Abweichungen vom bisherigen1/1-Senderprofil werden gekennzeichnet. Alte Parser und Transportmodule bleiben unverändert. Zehn unveränderte öffentliche GN-Referenzen durchlaufen die native Komposition bis zum PDU-Header;37 Altversionspakete bleiben abgewiesen. Die unabhängigen Tests bestätigen336 Corpusassertions und die nativen C-Aufrufgrenzen. Das ist keine Cisco-Funkmessung, CAM-Bodyvalidierung oder tatsächliche OpenTraffic-Zustellung. [Native GN-/PDU-Komposition](docs/NATIVE-GN-PDU-3.347.md), [Decoder-/Kopierverträge](docs/NATIVE-RX-CONTRACT-3.346.md).

Der neue freestanding C-Koordinator verbindet eine ausdrücklich vollständige, exklusive MPDU-Kopie mit optionaler ITS-/GN-Analyse, PCAPNG und dem typisierten Stream-Sink. Analysefehler filtern keine Rohframes. Ganze Kapazitäten und Aliase werden vor Schreibzugriffen geprüft; bei Sinkfehler bleibt der bestätigte Prefix getrennt vom vollständig vorbereiteten Record. 126 C-CHECKs je Windows/PPC sowie zehn unabhängige Produktionsfälle bestehen. Drei tatsächliche synthetische C-Ausgaben erreichen im getrennten Hosttest bytegleich einen lokalen TLS-/MQTT-Testserver; das ist kein Funk- oder OpenTraffic-Nachweis. [Nativer Datenpfad und Grenzen](docs/NATIVE-MPDU-INGRESS-3.344.md).

Eigener freestanding C-Decoder für exklusive ARM-RX-Statuskopien ergänzt. Windows/PPC bestehen je92 C-CHECKs;41 Original-ARM/C-Paare und14 zusätzliche C-Schutzfälle bestehen795 Assertions. Der unveränderte Cortex-A5-Zielbuild führt in Unicorns Cortex-A7-Softwaremodell16 Fälle mit247 Assertions und2.511 Instruktionsereignissen aus; ein unabhängiger Neubau reproduziert alle Ergebnisse bis auf den Zeitstempel exakt. Das bestätigt Softwareverhalten, keinen A5-/Cisco-/DMA-/Funkempfang. ARM-Statusslot und Hosttokenring bleiben getrennte Schnittstellen. [Code, Testarten und Nachbau](docs/ARM-RX-STATUS-3.343.md).

Der fortlaufende Hostpfad hat 18.102.060 Byte PCAPNG-Eingabe verarbeitet; am lokalen TLS-/MQTT-Testserver wurden 133.665 synthetische Frames geprüft. Queue, Backpressure und korrigierte Partialdeadline sind unabhängig geprüft. Standard ist die Vorschau; es gibt keinen voreingestellten öffentlichen Broker. QoS0-Schreibabschluss ist keine Zustellbestätigung durch OpenTraffic.

Die native Analyse bindet weitere Status-/Ring-/MAC-/PHY-Pfade. Der Snifferstatus beeinflusst ein konkretes MAC-Registeroperandbit; ein anderer ursprünglicher Writer kann es wieder löschen. Bitbedeutung und alle TX-/ACK-/CTS-/Beacon-Sperren sind weiterhin ungeklärt. Getrennte RAM-Modellabschnitte ersetzen weder DMA-Ausführung noch Live-Pufferbesitz.

Es gibt weiterhin keine installierbare funktionsfähige Empfängerfirmware und keinen Nachweis echter Cisco-ITS-G5-Pakete bei 5900 MHz/10 MHz. Kein AP-Zugriff, Firmwaretransfer, Neustart oder Push. Originale und frühere Checkpoints bleiben erhalten. [Umfang, API und native Grenzen](docs/CONTINUOUS-RELAY-3.340.md).

Zusatzstand 3.341 prüft zwei öffentliche CAM-Beispieldateien gegen unveränderte C-Parser. Ihre Ethernetcontainer bleiben unverändert; das enge GN-Profil weist sie korrekt ab. Zehn separate PDU-Headeroperationen sind unter explizitem Aufruferschema geprüft. Die neue statische RF-Aufrufanalyse klärt weitere Grenzen, keinen vollständigen TX-Sperrvertrag. Für den nächsten echten Funknachweis sind Angaben zur verfügbaren Prüfumgebung angefragt. [Fortsetzungsstand und notwendige Nachweise](docs/RESUME-3.341.md).

## Letzter vollständig bestätigter Original-Recoverystand: 3.300

**Das neue eigene Diagnoseimage ist auf dem AP ausgeführt und geprüft.** Beide C-Selbsttests bestehen gemeinsam mit 16.217 CHECKs. Anschließend wurde der Originalbetrieb vollständig nachgewiesen.

- 6.656-Byte-Image übertragen, 14.132 Snapshot- und 2.085 Ringlayoutprüfungen nativ bestanden, Rückkehr zum Bootmonitor bestätigt.
- Sechs frische Original-IOS-Abfragen bestätigen beide Image-Prüfsummen, Original-BOOT, unveränderte 0-Byte-Bootkonfiguration und beide Funkinterfaces up. User EXEC und Portschluss geprüft.
- Getrennter Reload-Abbruch zunächst in 1.817 Offline-Fällen / 12.506 Assertions und danach am echten IOS-Dialog erfolgreich geprüft. Der fehlerhafte Installer 3.280 bleibt stillgelegt.
- [Nativer Kombinationstest und Grenzen](docs/NATIVE-COMBINED.md). Vollständiges Archiv 3.300, 60 gesicherte Gesamtcheckpoints. Synthetische C-Eingaben, noch kein echter Funkempfang.

## Eingefrorener Gesamtstand 3.272 und weitere Analysen

- Eigenen C-Decoder für die konkrete RX-Ringbeschreibung ergänzt: Adressen, 256 Slots, Bereiche und inklusive/exklusive Ringenden werden geprüft.
- Die Verbindung zwischen ursprünglicher Host-Anfrage und ARM-Lesefeldern mit 20 PPC- und 20 ARM-Ankern statisch belegt.
- 2.085 CHECKs nativ unter Windows und im kompilierten PPC-Modell bestanden; null ungerade Modellzugriffe.
- Kein neues AP-Image gestartet. Der neue Decoder liefert numerische Beschreibungen; echter Funkempfang bleibt offen.
- Arbeitsbefund 3.276: Stackbereichsabfrage und aufgeschobene Paketfreigabe bis zu den benannten Grenzen verbunden; 84 neue Assertions bestanden. Der generische vorhandene Objektpool ist gebunden, die konkrete Live-Belegung bleibt offen.

[Aktueller Stand](docs/STATUS.md) · [RX-Ringbeschreibung](docs/RX-LAYOUT.md) · [Pufferbesitz](docs/RX-OWNERSHIP.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

[Paketlebensdauer](docs/RX-LIFETIME.md) · [Standardfunktionen des Paketpools](docs/RX-POOL-CALLBACKS.md) · [Rückgabe- und Freigabepfade](docs/RX-RETURN-PATHS.md).

[Aufgeschobene Freigabe und Stackbereich](docs/RX-DEFERRED-RELEASE.md).

`src/` enthält eigene Programme, `firmware/` Diagnoseimages, `evidence/` numerische Belege und `archive/` kuratierte Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich. Die Dateien `native_*_entry.c` sind ausschließlich Windows-Testentries.

Aktuelles Inventar: `evidence/export-inventory-3.300.json` mit 256 bytegenauen Snapshots. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, serielle Zugangshelfer und vollständige Original-Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Die nativ geprüften Parserbausteine an begründeten Live-Pufferbesitz anbinden. Passive Kopiergrenzen, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik und echte RF-Daten weiter klären. Aus dem synthetischen Selbsttest keine Freigabe für Radio-Startbefehle oder unbekannte Registerzugriffe ableiten.

## Dokumentationssprache

Die aktuelle Projektdokumentation und neue Commit-Nachrichten werden auf Deutsch geführt. Technische Bezeichner, Dateinamen, Schnittstellen und maschinenlesbare Belege behalten ihre bestehende Form. Historische Protokolle, Messwerte und Archivstände werden nicht rückwirkend übersetzt oder verändert. Die Regeln für weitere Arbeiten stehen in [AGENTS.md](AGENTS.md).

## English summary

**OpenTraffic on Cisco Aironet 2702** is a private experimental receive-only project for the Cisco AIR-CAP2702I-E-K9. Milestone **3.300** boots the own combined C diagnostic image on the AP and passes 16,217 synthetic checks: 14,132 snapshot-parser and 2,085 ring-layout checks. The code returns to the boot monitor. Six fresh stock-IOS queries verify both image digests, the original boot path, both radio interfaces up, User EXEC and a closed serial port.

The separate reload-cancellation guard passes 1,817 offline cases and a real negative IOS dialogue. The retired faulty installer remains unchanged. All 59 earlier checkpoints are preserved; 3.300 is checkpoint 60. The independent review of the complete historical firmware remains outstanding.

Offline work **3.301** adds an explicitly profiled MPDU/LLC-SNAP classifier and a repository-native test runner: 17,236 synthetic C checks on Windows and in the bounded PPC model, plus 168 guarded input cases. No AP access or push. The new code has a separate independent review; this does not establish a live Cisco frame ABI or validate GeoNetworking packets.

Offline work **3.302** adds a narrow unsecured GN-SHB/BTP-A/B decoder: 19,483 C checks per execution platform, plus 843 new guarded cases. Secured envelopes are rejected. Positions, freshness, signatures and CAM/DENM remain unvalidated.

Offline work **3.303** studies original PPC release boundaries and ARM Done-slot reservation: 294 path cases, 165 scalar MSR controls and 8,653 record CRCs. A cursor advance does not prove completed publication. No original release callee, ARM/DMA or hardware was executed.

Offline work **3.304** binds the second descriptor to a four-byte source at `Obj+2C`. Bounded ARM models and a separate PPC range check pass; mode 1 follows a special-marker path rejected by the normal parser. DMA completion, live ownership and high-memory readiness remain unproven.

Offline work **3.305** links a type-3 request to the registered callback under separately injected completion inputs. All nonzero modes set the special marker; zero mode preserves existing marker bytes. 2,173 assertions pass. Synthetic alias cases show why source lifetime remains unresolved; no DMA or hardware completion is claimed.

**This is not a working radio receiver.** Live ownership, cache/DMA synchronization, high-memory readiness, RF reception, 5.9 GHz / 10 MHz and physical sampling remain unresolved. German is the primary documentation language; historical evidence is preserved.
