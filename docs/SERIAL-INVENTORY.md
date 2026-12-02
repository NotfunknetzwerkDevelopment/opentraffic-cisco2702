# Serielle Bestandsaufnahme3.332 – noch ohne EXEC-Dialog

COM15 lässt sich mit9600Baud/8N1 öffnen. Nach anfänglich leerer Leitung wurden der Start des Original-IOS15.3(3)JK8b, eine bestandene Image-Integritätsprüfung und Up-Ereignisse beider Funkinterfaces beobachtet. Der AP meldet wiederholt erfolglose WLC-Suche. Vier begrenzte Sitzungen erhielten keinen authentifizierten EXEC-Prompt; keine IOS-Statusabfrage wurde abgeschlossen. Alle eigenen Ports sind geschlossen. Dies ist eine unvollständige Bestandsaufnahme, kein Empfangstest.

Keine Firmwareübertragung, kein angeforderter AP-Neustart und keine RF-/Konfigurationsänderung. Bootursache unbekannt. Der letzte vollständige eigene native Test bleibt3.298 mitRecovery3.299b; aktuelle Original-BOOT-/Image-MD5-/Konfigurationswerte sind noch nicht frisch abgefragt. Serienmeldungen undRadio-up belegen weder Funkframes noch5900MHz/10MHz, passiven Zustand oder Sampletakt. Entwicklungsstand3.331 mit32Fällen/901Assertions bleibt unverändert.

Der Benutzer hat COM15 für die besprochene lesende Bestandsaufnahme ausdrücklich freigegeben und einen erneuten Versuch angefordert. Diese Freigabe erweitert sich nicht auf Firmware-/RF-/Konfigurationsänderungen, Neustart oder Git-Push.

Die privaten Hilfsmittel und Rohprotokolle bleiben außerhalb des Repositorys. Der [kuratierte Nachweis](../evidence/serial-observation-3.332.json) enthält nur Einstellungen, Längen, Prüfsummen und beobachtete Ereignisse. Standard-Konsolensteuerzeichen wurden verwendet, darunter ein einmaliger Einstiegsversuch nach frisch beobachtetem Originalstart und ein Abbruchversuch einer erkannten Controller-DNS-Suche. Deren erfolgreiche Verarbeitung und ein interaktiver Dialog sind nicht belegt. Auf Zeitüberschreitung wurden die Sitzungen geschlossen; keine automatische Return-Eingabe im Cleanup.

Vor weiteren Tests sind der bidirektionale Konsolendialog und die aktuelle Controller-/Betriebsart zu klären. Ob ein WLC vorhanden ist, wurde beim Benutzer nachgefragt. Der dokumentierte Lightweight-Snifferpfad benötigt Controllerkonfiguration; er wurde nicht aktiviert. [Cisco-Captureverfahren](https://www.cisco.com/c/en/us/support/docs/wireless-mobility/80211/200527-Fundamentals-of-802-11-Wireless-Sniffing.html).

Alte Modellquellen, C-Dateien, Images und Belege bleiben unverändert. Die Erhaltung prüft16unveränderliche3.331Dateien und vier historische Dokumentversionen ausCommit61d296d sowie die gesamte bisherige Kette mit256Exporten/60Gesamtcheckpoints. Kein neuer Gesamtcheckpoint.
