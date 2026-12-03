# Nativer Pipelinetest und Original-Recovery 3.355

Das eigene Diagnoseimage 3.353 wurde auf dem Cisco AIR-CAP2702I-E-K9 ausgeführt. Die vier C-Selbsttests bestehen mit den Ergebnis-/Zählerpaaren **[0,52,0,69,0,97,0,23]**: insgesamt **241 synthetische Prüfungen**. Der vollständige 75-Byte-UART-Rahmen mit Präfix `NFALL353:` und CRLF wurde empfangen; anschließend kehrte der eigene Code tatsächlich zum Bootmonitor zurück.

Das bestätigt die Ausführung der eigenen Softwaretests auf dem AP. Es ist kein Nachweis eines funktionsfähigen Funkempfängers oder echter ITS-G5-Pakete.

## Image und ausgeführter Umfang

| Merkmal | Gebundener Wert |
| --- | --- |
| Datei | `notfunk-pipeline-diag-3.353.mzip` |
| Übertragung | 20.480 Byte, 160 bestätigte XMODEM-Blöcke à 128 Byte, CRC16 |
| Image-SHA256 | `dcce8cd98821f7a98ebf4454f18d5b4d0224f625286fd85b7a006b65c2c81975` |
| Image-MD5 nach Original-Recovery | `604997f2bc0b735386a324b6b48d21dd` |
| Eigener RAM-Bereich | 110.592 Byte, unter dem gesetzten 128-KiB-Limit |
| Eigener Stack | 64 KiB |

Der [Diagnosemain](../src/host/notfunk_pipeline_diag_3_353.c) ruft die unveränderten Selbsttests für Roh-MPDU-/GN-/PDU-Weiterleitung, rohen LPV, OpenTraffic-v2-JSON und die native MPDU→GN→LPV→JSON-Komposition auf. Er druckt ausschließlich Status und Zähler. Die Eingaben und RAM-Sinks sind eigene synthetische Testdaten. Es werden keine RF-, PCI-, ARM- oder DMA-Starts hinzugefügt.

Der [Build-/Modellbeleg](../evidence/pipeline-diag-abi-final.3.353.json), der [bytegleiche Neubau](../evidence/pipeline-diag-abi-repro.3.353.json) und der [unabhängige Container-/Startupreview](../evidence/pipeline-diag-rx-review.3.353.json) bleiben erhalten. Der neue [XMODEM-Paketencoder](../src/analysis/xmodem_packet_3_355.mjs) und sein [portabler Test](../src/analysis/test_xmodem_packet_3_355.mjs) enthalten keinen Hardwarezugriff.

Der kuratierte [Hardwarebeleg 3.355](../evidence/native-pipeline-hardware-3.355.json) bindet den tatsächlichen Transfer, den [eigenen 75-Byte-Frame](../evidence/native-pipeline-frame-3.355.bin), die Monitorrückkehr und die getrennten Recoveryphasen. Im seriellen Kontrollprotokoll stehen 161 ACKs einschließlich Transferabschluss, ein NAK und kein CAN; das tatsächliche Image wurde anschließend zusätzlich im Original-IOS per MD5 geprüft.

## Original-Recovery und Konfiguration

Nach dem Diagnoseboot wurde ein vollständiger Reset in das Original-IOS JK8b ausgeführt. Die gesonderte abschließende Recoveryphase vom 3. Dezember 2026 um **16:16 UTC** bestand mit zwölf vollständig abgeschlossenen und akzeptierten Befehlsantworten. Die vollständige Bootschlüsselprüfung ergab sechs unveränderte Werte. Diese spätere Phase ist vom früheren Basisbeleg getrennt, der die vollständige Konfigurations-Recovery noch ausdrücklich als nicht bestätigt führte.

Die private Running-Konfiguration wurde vor dem Boot als exakte **22.165-Byte-Datei** gesichert und gegen die AP-Datei validiert. Der nachfolgende Vergleich derselben Dateilänge ergab ausschließlich einen geänderten Headerzeitstempel und fünf gleichwertige Kennwortneukodierungen. Die übrigen Konfigurationsbytes sind identisch. Eine Konfigurationsrückspielung war deshalb nicht erforderlich.

Vier geänderte Type-5-Felder wurden lokal mit dem [MD5crypt-Verfahren von OpenSSL](https://docs.openssl.org/3.5/man1/openssl-passwd/) jeweils gegen denselben bereits bekannten Wert geprüft. Für das Type-7-Feld wurden die privat dekodierten Bytefolgen nach dem dokumentierten [Passlib-Verfahren](https://passlib.readthedocs.io/en/stable/lib/passlib.hash.cisco_type7.html) verglichen.

Die privaten Inhaltsvergleiche führte ausschließlich der Hauptagent durch. Der ergänzende unabhängige Review prüfte Metadaten, Dateibindungen und kleine öffentliche beziehungsweise synthetische Primitive; er war keine zweite Einsicht in private Konfigurationsinhalte. Kennwortwerte, deren Kodierungen, Netzkennungen und Konfigurationsinhalte werden nicht veröffentlicht.

Fehlende `startup-config`, eine leere konfigurierte Bootdatei und die flüchtige Running-Konfiguration bleiben drei verschiedene Zustände. Eine Abwesenheitsmeldung ist keine Konfigurationsdatei; ein roher Zeilendifferenzzähler beweist keine semantische Änderung.

Einzelne serielle Automationsbelege behalten ihren Fehlerstatus. Sie werden durch einen späteren Erfolg nicht umgeschrieben. Der tatsächliche Diagnoseframe, die Monitorrückkehr und die gesondert bestandene Original-Recovery sind separat belegt.

Nach der zusätzlichen nurlesenden Bestandsaufnahme wurde der Originalzustand um **16:33 UTC** erneut mit zwölf vollständigen, akzeptierten Befehlsantworten bestätigt: alle sechs BOOT-Werte, die drei eigenen Image-MD5s, leere `config.txt`, fehlende Startup-Konfiguration, beide Radiointerfaces up/up, die ursprünglichen Debugflags, ausgeschaltete lokale CLI-Freigabe und Terminalmaße 24/80. User EXEC und Portschluss sind danach erneut bestätigt.

Die [Funkstatusaufnahme](../evidence/radio-status-3.355.json) zeigt im Original-IOS für Radio 0 2412 MHz/20 MHz und für Radio 1 5300 MHz/40 MHz. Die erste Controllerantwort wurde vollständig abgeschlossen; die zweite große Ausgabe erreichte das Zeitlimit. Ihre ersten vollständigen Frequenz-/Breitenfelder sind als Teilantwort gekennzeichnet. Beide ersten Interface-Statistikabfragen wurden abgeschlossen; der zweite Statistikstand wurde nicht mehr erreicht. Diese Angaben sind Softwarestatus und keine physische Frequenz-, Bandbreiten- oder Sendesperrmessung.

## Begrenzter Ablauf für einen erneuten Diagnoseboot

1. Nur ein Hauptagent besitzt den seriellen Port. Vor dem Boot aktuelle Originalidentität, vollständigen BOOT-Zustand, Originaldateien und Imageidentitäten prüfen. Running-Konfiguration privat als saubere, bytegeprüfte Datei sichern; konkreten Wiederherstellungsweg bereithalten. Original-BOOT und die konfigurierte Bootdatei nicht durch das Diagnoseimage ersetzen.
2. Vor jedem Transfer sicherstellen, dass der neue eigene Zieldateiname noch nicht vorhanden ist. Bestehende Originale und Diagnoseimages bleiben erhalten. Das vorhandene Image gegen die oben gebundenen Werte prüfen; der stillgelegte Installer 3.280 wird nicht reaktiviert.
3. Beim bekannten temporären Reload die tatsächlich zugeordnete Speicherfrage mit `n` plus CR beantworten. Erst die getrennte, frisch beobachtete Reload-Bestätigungsfrage mit CR bestätigen. Keine vorweggenommenen Antworten und kein blindes Return bei unbekanntem Dialog oder Timeout.
4. Im belegten Eintrittsfenster ausschließlich ESC bis zum echten Bootmonitorprompt verwenden und dort die Eingabefolge stoppen. Kein fortlaufender Tastatur- oder Return-Fallback.
5. Erst nach dem echten erwarteten Empfangszustand XMODEM mit 128-Byte-Blöcken und CRC16 durchführen: 160 bestätigte Blöcke, 20.480 Byte. ACK-Zahl allein ist kein Inhaltsdigest. Zielidentität und Dateiabschluss separat prüfen; die eigene Datei einmal über den bekannten Monitor-Bootpfad starten.
6. Ein neues begrenztes Empfangsfenster an genau diesen Boot binden. Genau einen vollständigen passenden 75-Byte-Frame und anschließend eine echte frische Monitorrückkehr verlangen. Der [reine Frameauswerter](../src/analysis/diag_frame_3_354.mjs) unterscheidet Partial-, Fremd- und Doppelrahmen; sein Datenurteil allein beweist keine native Ausführung oder Rückkehr.
7. Aus dem echten Monitorzustand den bekannten vollständigen Originalreset durchführen. Nur die diesem Reset zugeordnete frische `(y/n)?`-Frage mit `y` plus CR beantworten. Keine beliebigen gleich aussehenden Fragen bestätigen.
8. Nach Originalbereitschaft vollständige neue Readbacks für Originalidentität, BOOT, Images und Konfiguration abschließen. Konfiguration semantisch gegen den gesicherten Zustand prüfen; Radiozustände separat erfassen. Terminal auf 24 Zeilen/80 Spalten zurücksetzen, User EXEC und geschlossenen eigenen Port abschließend erneut bestätigen. Ein noch nicht bereiter oder abgeschnittener Antwortstrom ist kein vollständiger Readback.

Falls echte Konfigurationsdifferenzen bleiben, darf ein Merge nur aus der vorher verifizierten Sicherungsdatei und mit frischen, exakt zugeordneten Quell-/Zieldialogen erfolgen. Ein Merge nach `running-config` entfernt zusätzliche laufende Befehle oder Defaults nicht. Danach ist ein weiterer neuer Snapshot mit vollständigem Vergleich erforderlich. Kein automatisches `write memory`, kein Überschreiben von Startup-/Bootkonfiguration und kein unbelegter Ersatzablauf.

## Aussagegrenzen

Die 241 Prüfungen sind Softwarediagnose mit synthetischen Kopien. Sie belegen keine echte Cisco-MPDU-Quelle, keine Pufferlebensdauer oder Cache-/DMA-Kohärenz und keine vollständige TX-/ACK-/CTS-/Beacon-Unterdrückung bei erhaltenem Empfang.

Physischer Empfang bei 5900 MHz/10 MHz, echte ITS-G5-Pakete, geeignete HF-Testbedingungen und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die erfassten IOS-Kanalangaben bleiben Softwarestatus; aus Teilantworten entstehen keine vollständigen Radio- oder physischen Messnachweise. Das eigene Image bleibt eine installierbare Softwarediagnose, keine einsatzfähige Empfängerfirmware.
