# Originalbetrieb nach Stromneustart bestätigt – Arbeitsstand 3.292

Nach dem vom Benutzer bestätigten Stromneustart wurde der Originalbetrieb mit der frischen lesenden Prüfung 3.289 am 25. November 2026 erneut nachgewiesen. Der fehlerhafte Versuch 3.280 bleibt unverändert dokumentiert. Der neue Nachweis bestätigt den jetzigen Zustand und beweist keinen Erhalt der damals ungespeicherten Laufzeitänderungen.

| Prüfung | Ergebnis |
| --- | --- |
| Original-BOOT | `flash:/ap3g2-k9w8-mx.153-3.JK8b/ap3g2-k9w8-mx.153-3.JK8b` |
| Bootmonitorzugang | Enable Break: yes; Manual Boot: no |
| Bisheriges eigenes Image 3.248 | MD5 `eaad5b934119c791e1b1729b8f578999`, unverändert |
| Dot11Radio0 / Dot11Radio1 | jeweils up, line protocol is up |
| Abschluss | User EXEC bestätigt, eigener serieller Port geschlossen |
| Neues Image 3.277 | weiterhin nicht übertragen oder nativ ausgeführt |

Die ersten Abfragen 3.284/285/287/288 blieben ohne vollständigen EXEC-Rahmen. 3.284 erfasste jedoch Bootmeldungen nach Power-on; 3.286 erfasste eine Anmeldeaufforderung. Daneben wurden asynchrone CAPWAP-/DNS-Ausgaben beobachtet. 3.289 behielt bereits gepufferte Anmeldebytes und den anschließenden Anmeldeablauf in einer Sitzung; alle vier erlaubten Leseabfragen wurden abgeschlossen. Daraus folgt keine eindeutige Ursache der früheren fehlenden Antworten.

Der [kuratierte Recovery-Beleg](../evidence/original-recovery-3.292.json) enthält numerische Ergebnisse sowie Hashes der lokalen Originalbelege. Private Zugangshelfer, Rohprotokolle, Adressen und Zugangsdaten werden nicht exportiert.

## Getrennter Wächter für den Reload-Abbruch

Der neue eigene [Dialogwächter](../src/analysis/reload_cancel_guard_3_290.py) besitzt keinen Gerätezugriff. Er verarbeitet einen frischen, befehlsbezogenen Antwortstrom und liefert ausschließlich negative Antworten:

1. Auf die vollständige Speicherfrage liefert er `n` plus CR. Danach wartet er auf die tatsächliche Folgefrage.
2. Auf `Proceed with reload? [confirm]` liefert er ausschließlich `n`, ohne angehängtes Return.
3. Erfolg wird erst nach einem exakten EXEC-Prompt und separat vom Aufrufer gemessener Leitungsruhe gemeldet. Unbekannte oder mehrdeutige Fragen, falsche Reihenfolge, Größenüberschreitung und Timeout berechtigen zu keiner weiteren Antwort. Beobachtete Neustartmarker sperren den Wächter.

Die [hardwarefreien Regressionen](../src/analysis/check_reload_cancel_guard_3_291.py) bestehen mit **1.817 Fällen und 12.506 Assertions**. Enthalten sind alle Zweiteilungen beider Fragen, byteweise Übertragung, die direkte Bestätigungsfrage, Kommandoecho mit scheinbarem Promptpräfix, fremde Prompts, doppelte Fragen, Neustartmarker und Grenzen. Eine beim ersten Testlauf gefundene Behandlung verbliebener Frage-Leerzeichen wurde vor dem erfolgreichen Abschluss korrigiert.

Die Trennung der beiden Fragen entspricht dem [Cisco-Laborbeispiel](https://www.cisco.com/E-Learning/bulk/public/tac/cim/cib/using_cisco_ios_software/lab6/lab_steps.htm). Ein `n` an der Reload-Bestätigung ist im [Cisco-IOS-Kommandoreferenzbeispiel](https://www.cisco.com/c/en/us/td/docs/ios/fundamentals/command/reference/cf_book/cf_r1.html) gezeigt. Diese Quellen und die eigenen Tests ersetzen keinen nativen Nachweis für diese AP-Version.

Der Wächter ist **noch nicht an einen neuen privaten Installationsablauf angeschlossen und nicht nativ am AP geprüft**. Er startet, speichert oder bestätigt keinen Reload. Der fehlgeschlagene Installer 3.280 wurde weder verändert noch reaktiviert. Vor einem neuen Transfer müssen Anbindung, frische Antwortzuordnung und reale Abbruchbestätigung geprüft werden. Kein pauschales Ctrl-C-plus-CR-Fallback verwenden.

## Unveränderte Entwicklungsgrenzen

Das kombinierte Image 3.277 besteht weiterhin die neun vollständigen Modellfälle mit 16.217 synthetischen C-CHECKs. Der letzte bestätigte eigene native AP-Test bleibt 3.255. Es wurde in diesem Stand weder ein neues Image installiert noch eigener Code auf dem AP gestartet. Konfigurations-, RF- und Debug-Gate-Änderungen wurden nicht vorgenommen.

Dies ist ein ergänzender Recovery- und Entwicklungsbefund, kein neuer eingefrorener Gesamtcheckpoint. Es bleiben 59 Gesamtcheckpoints bis 3.272. Ein neuer unabhängiger Review, Live-Pufferbesitz, Cache-/DMA-Kohärenz, hohe Speicherbereitschaft, echte RF-Daten und ein 5,9-GHz-/10-MHz-Empfänger bleiben offen.
