# Konsolenzugang und Diagnoseauswertung 3.354

COM15 ist erneut als bekannter ATEN-Anschluss und in der aktuellen seriellen Geräteliste bestätigt. Zwei neue begrenzte Sitzungen liefern zuerst ein isoliertes IPv4-Fragment und danach frische Cisco-CAPWAP-Meldungen, aber keinen vollständigen Bedienprompt: null abgeschlossene IOS-Abfragen. Der einmalige Abbruch-/Neuzeichnenversuch sendete XON, Ctrl-C und Ctrl-R ohne Return. Beide Sitzungen sind beendet; eine manuelle Beobachtung der Tastaturbedienbarkeit ist angefragt.

Die umfassende Hardwarefreigabe gilt weiter. Ein frischer Originalzustands-/Backupnachweis und ein nutzbarer Konsolenprompt fehlen. Es gab keinen Firmwaretransfer, Neustart oder neuen nativen Diagnoseboot. Das bestehende 241-Check-Image 3.353 bleibt bytegleich und ist kein funktionsfähiger Funkempfänger. Vollständige Sendeunterdrückung bei erhaltenem RX, geeignete HF-Testbedingungen, physischer Empfang bei 5900 MHz/10 MHz und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen.

## Neue Auswerter

**ConsoleState354** verwendet je frischem Antwortfenster eine eigene Kontextkennung und eine ausdrücklich erwartete Zustandsart. IOS-Prompts benötigen den exakten erwarteten Hostnamen und den Modus > oder #. push() liefert nur einen vorläufigen Befund. settle({contextId, revision}) bindet eine ausdrücklich vom Aufrufer außerhalb des Moduls gemessene Ruhephase an die aktuelle Revision. Es misst weder Zeit noch Gerätefrische und beweist keine Authentifizierung. Alte Zustände, unbeantwortete Fragen, terminales LF sowie ANSI/Backspace/ungeklärtes CR liefern keine Freigabe. Das Modul erzeugt keinerlei Sendeaktion; returnPermitted bleibt immer false. Es ist kein vollständiger Befehlsantwort-Framer oder Terminalemulator.

**Diag353Stream.push()/finish()** und **evaluateDiag353()** erwarten genau einen vollständigen Zeilenframe NFALL353: mit 64 großen Hexzeichen und CRLF. Die acht uint32-Wörter enthalten vier Status-/Prüfzählerpaare; erwartet sind Status 0 und Zähler 52/69/97/23. Fragmente, beschädigte oder fremde Diagnosetags, überlange Kandidaten und auch identische Duplikate werden abgewiesen. Nichtnullstatus und falsche Zähler sind Fehler. Erfolgreiche Datenanalyse belegt weder echten AP-Boot, frisches Image, Monitorrückkehr noch Original-Recovery; native_execution_proven bleibt immer false.

## Tatsächliche Prüfumfänge

| Prüfung | Autorenfälle / Assertions | Unabhängige Prüfung |
| --- | --- | --- |
| Konsolenzustände | 88 / 846 | 25.182 Assertions, 1.754 Instanzen |
| Diagnoseframe | 127 benannte Fälle / 922 | 384 Fälle, 2.598 Assertions |

Beide neuen Auswerter wurden zusätzlich auf die beiden gespeicherten tatsächlichen Negativaufnahmen angewandt: kein Promptkandidat, kein Diagnoseframe. Beim zweiten Replay wurde ausschließlich die UTF8-Datei-BOM des privaten Textlogs entfernt: 167 ASCII-Eingabebytes aus einer 170-Byte-Logdatei, keine behauptete Messung roher UART-Drahtbytes. Es erfolgte keine Live-Ruheattestation. Private Aufnahmen, Adressen, Hostnamen und Zugriffsskripte bleiben unveröffentlicht. Die heutige serielle Bestandsaufnahme verwendete den bisherigen privaten Lesepfad; die neuen Parser sind noch kein installierender Hardwarecontroller.

## Reproduzierbare eigene synthetische Tests

Getestet mit lokalem Node.js 26.13.1. Aus dem Repository ohne Downloads, Hardware oder private Captures:

~~~powershell
node src/analysis/test_console_state_3_354.mjs
node src/analysis/test_diag_frame_3_354.mjs
~~~

Standardaufrufe schreiben keine Dateien. Die Frame-Suite kann zusätzlich mit --out build/diag-frame-3.354/NEUER-ORDNER einen neuen projektinternen Bericht erzeugen. Die unabhängigen Prüfungen verwendeten eigene Fälle; ihre Metadaten und Hashbindungen stehen im [aggregierten Review](../evidence/independent-review-3.354.json). Firmwarebau und ursprüngliche 241 synthetische C-Checks bleiben in [3.353](NATIVE-OPENTRAFFIC-3.353.md) dokumentiert.

Vor dem ersten Autorenlauf wurde die Diagnosevollständigkeit für eine Folge A,A,B korrigiert: identische und widersprüchliche Duplikate stehen beide in issues; der vorrangige FAIL-Befund war bereits zuvor widersprüchlich. Ein erhaltener Bytevorstand oder ausgeführter Vorfixfehlerbericht liegt dafür nicht vor. Separat ist ein anfänglicher Fehler im unabhängigen Inputlimit-/Unicode-Testorakel privat erhalten; er erforderte keine Moduländerung.

## Nächster Hardwareübergang

Nach Rückmeldung zum manuellen Konsolentest und geschlossenem Terminal übernimmt ausschließlich der Hauptagent COM15. Zuerst erfolgen aktuelle Geräteidentifikation, private Sicherung, BOOT-/Image-Prüfungen und ein konkretes begrenztes Wiederherstellungsverfahren. Installer 3.280 bleibt stillgelegt. Unbekannte Dialoge oder Timeouts lösen kein Return aus. Erst danach ist ein neuer Diagnoseboot sinnvoll; RF-Umschaltung benötigt zusätzlich einen belegten RX-erhaltenden TX-Sperrvertrag und geeignete HF-Testbedingungen.

[Tatsächliche Sitzungen](../evidence/hardware-console-followup-3.354.json) · [Konsolenreplay](../evidence/console-capture-replay-3.354.json) · [Framereplay](../evidence/diag-capture-replay-3.354.json).
