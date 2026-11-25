# Kombinierter eigener C-Selbsttest nativ bestanden – Stand 3.300

Das eigene Image `notfunk-rx-combined-3.277.mzip` wurde in Versuch 3.298 auf dem Cisco-AP ausgeführt. Beide C-Selbsttests bestehen gemeinsam mit **16.217 CHECKs**. Danach wurde der Originalbetrieb durch sechs vollständige Leseabfragen 3.299b frisch bestätigt.

| Befund | Nachgewiesenes Ergebnis |
| --- | --- |
| Eigenes Image | 6.656 Byte, MD5 `078a4e6da80ba9fcdab7ff07891724b1` |
| Übertragung | 52 bestätigte XMODEM-Blöcke und Dateigröße geprüft |
| Native Snapshot-Prüfung | Ergebnis 0, 14.132 CHECKs |
| Native Ringlayout-Prüfung | Ergebnis 0, 2.085 CHECKs |
| Diagnoserahmen | `[0,14132,0,2085,32774,44,0,0]` |
| Rückkehr | eigener Code kehrt zum Bootmonitor zurück |
| Original-Recovery | Original-BOOT, Enable Break yes, Manual Boot no |
| Beide Imageidentitäten | altes und neues eigenes Image MD5-gleich geprüft |
| Funkinterfaces | Dot11Radio0 und Dot11Radio1 up, line protocol up |
| Abschluss | User EXEC und geschlossener serieller Port |

Der [kuratierte native Beleg](../evidence/combined-native-C-and-recovery-3.300.json) bindet die lokalen Originalbelege über SHA-256. Private Zugangshilfen, Konsolenrohdaten und Konfigurationsinhalte bleiben lokal.

## Korrigierter Bootablauf

Der separate Abbruchwächter aus 3.290 wurde nach seinen 1.817 Offline-Fällen und 12.506 Assertions in 3.293 am tatsächlichen IOS-Dialog angebunden. Speicherfrage und Neustartfrage wurden getrennt mit `n` plus CR und anschließend ausschließlich `n` beantwortet. Ein frischer EXEC-Prompt sowie Originalzustand vor und nach dem Dialog bestätigten den Abbruch ohne Neustart. Der alte fehlerhafte Installer 3.280 bleibt unverändert stillgelegt.

Vor dem späteren autorisierten Diagnoseboot wurde die laufende Konfiguration privat gesichert. Die reguläre `startup-config` war nicht vorhanden; die im Original-BOOT genannte Datei `flash:/config.txt` wurde lesend als 0 Byte bestätigt. Der naive Vergleich mit der Abwesenheitsmeldung in 3.294 ist kein gültiger Konfigurationsänderungsnachweis. Beim temporären Boot wurde die Speicherfrage mit `n` plus CR beantwortet und erst die getrennte Neustartfrage bewusst bestätigt. Es wurde kein Konfigurationsspeicherbefehl gesendet. Die Boot-Konfigurationsdatei ist auch nach dem Originalstart 0 Byte; der Original-BOOT wurde nicht verändert. Der Effekt des historischen Versuchs 3.280 auf damals ungespeicherte Änderungen bleibt unbekannt.

Das neue private Installationsprogramm prüfte vor Gerätezugriff 21 Quell-/Objektbindungen, Imageformat, neun Modellfälle, den nativen negativen Abbruchbeleg und die privaten Sicherungsbelege. Sieben zusätzliche Parser-Fixtures prüfen frische Kommandoechos, beide Frageformen und Ablehnungen unbekannter Antworten. Private Programme werden nicht exportiert.

Der erste nachfolgende Leseversuch 3.299 erhielt ausdrücklich die Meldung, dass CAPWAP noch nicht gestartet sei. Er bleibt als fehlgeschlagener Vorlauf erhalten. Die spätere separate Sitzung 3.299b schloss alle sechs Abfragen ab; sie ist der vollständige Recovery-Nachweis.

## Reichweite und Nachbau

Die nativen C-CHECKs verwenden synthetische exklusive Kopien und prüfen Parser sowie numerische Ringbeschreibung. Das sind keine empfangenen Funkframes. Eigener Code nutzt den bekannten Konsolen-UART; PCI-, ARM-Firmware-, DMA- und RF-Start wurden nicht angefordert. Die Erhaltung der 18 nichtflüchtigen Register ist im Modell geprüft; ein nativer Registertrace wurde nicht gemessen.

Das vollständige Archiv 3.300 enthält die unveränderte Basis 3.272, die eigenen Zwischenmodelle, den Image-Build, den getrennten Dialogwächter und kuratierte native Ergebnisse. Die 59 früheren Gesamtcheckpoints bleiben erhalten; 3.300 ist der 60. Gesamtcheckpoint. Compiler und Hardwarezugang sind separat erforderlich. Rebuild-Ausgaben in einer frischen Arbeitskopie erzeugen; die eingefrorenen Belege und fertigen Buildausgaben nicht überschreiben. Build- und Modellaufrufe sowie ihre Abhängigkeiten sind im unveränderten Arbeitsbefund 3.283 dokumentiert.

Ein neuer unabhängiger Review ist nicht abgeschlossen. Live-Pufferbesitz, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen. **Dies ist ein auf dem AP getestetes Diagnoseimage, noch kein funktionsfähiger OpenTraffic-Empfänger.**
