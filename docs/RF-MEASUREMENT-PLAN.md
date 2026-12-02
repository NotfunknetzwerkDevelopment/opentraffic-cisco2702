# Entscheidungsplan für spätere RF-/DMA-Messungen

Dieser Plan konkretisiert die nächsten Fragen. **Er ist keine Hardwarefreigabe und wird nicht automatisch ausgeführt.** Aktuell bleiben COM15, Firmwaretransfer, AP-Neustart und Push ausgeschlossen. Er ergänzt keine Zugriffssoftware, RF-/Kanaländerung, SSU-Ausführung oder neuen MMIO-/local-/memory-Zugriffe.

## 0. Zunächst nur den bestehenden Zustand lesen

Nach einer späteren ausdrücklichen Freigabe wäre der erste Umfang ausschließlich Bestandsaufnahme im unverändert bereits laufenden Original-IOS. Dafür nur bereits belegte, vollständig zuordenbare Statuslesepfade verwenden; keine neue Diagnose-/Capture-API voraussetzen.

Die drei Entscheidungsfragen sind:

1. Welche vorhandene Ausgabe beschreibt wirksame Frequenz/Breite sowie RX, TX, Beacons und automatische Antworten? Konfigurations-/MIB-Werte getrennt von belegter Hardwarewirkung festhalten. Ein unbekannter TX-Zustand darf Ergebnis der Bestandsaufnahme sein; er verhindert nicht die dafür notwendige reine Lektüre.
2. Gibt es überhaupt eine vorhandene nichtmutierende Erfassung, die frische zusammengehörige Done-/Status-/Längenmetadaten **und** eine exklusive unveränderliche vollständige Bytekopie liefert? Diese Möglichkeit ist bisher nicht nachgewiesen. Keine Slotclear-/Dequeue-/Referenzoperation oder unbekannte Capturefunktion als Lektüre ausgeben.
3. Könnten solche echten Bytes einer unabhängig beobachteten, bereits vorhandenen Funkreferenz zugeordnet werden? Welche zusätzliche Beobachtung würde wirksame Frequenz, PHY-Breite und gegebenenfalls Sampletakt jeweils separat bestätigen?

Reine Radio-up-, Zähler-, PCI-Busmaster-, MIB- oder SUCCESS-Meldungen reichen für diese Entscheidungen nicht. Insbesondere ist der [externe 10-MHz-Hostpfad](RF-10MHZ-SOURCE.md) kein bestätigter Cisco-RF-Zustand.

## Getrennte Nachweisgrenzen

| Stufe | Erforderlicher Nachweis vor einer weitergehenden Aussage |
| --- | --- |
| Weitere Empfangs-/RF-Tests | wirksamer passiver Zustand: RX an, TX/Beacon/Autoantworten aus; bei fehlendem Beleg keine eigenmächtige Abschalt-/Startaktion |
| Transport | echte frische zusammengehörige Completion, Status/Länge und stabile exklusive Kopie; Ringzähler allein genügen nicht |
| Frame | tatsächliches Format/Präfix/FCS-Vorhandensein gebunden; vollständige syntaktisch plausible MPDU und gegebenenfalls korrekte FCS |
| RF | reproduzierbare Zuordnung dieser echten Bytes zu einer unabhängigen externen Funkbeobachtung |
| 5900 MHz / 10 MHz | tatsächliche Mittenfrequenz und wirksame PHY-Breite separat und unabhängig bestätigt; ein Erfolg auf einem Bestandskanal beweist die Zielparameter nicht |
| Sampletakt | eigene nachvollziehbare Takt-/Samplezählbindung; nominelle Decoderwerte oder Latenzzähler reichen nicht |

Fehlt der passive Zustand oder eine geeignete Erfassungsmöglichkeit, bleibt die nächste Stufe offen. Der Plan umgeht diese Lücke nicht und sieht keine Kanal-/Breitenumkonfiguration oder zusätzliche Sender vor.

## Frische Zustandsbelege und Abbruch

Vor einer späteren Sitzung sind Original-IOS, Original-BOOT, beide bekannten Image-MD5s, Bootzustandsflags, Funkinterfaces und privater aktueller Sicherungsbezug frisch zu belegen. `startup-config`-Abwesenheit und `config.txt` mit 0 Byte bleiben getrennte Beobachtungen. Historischer Bezugspunkt ist [Original-Recovery 3.299b](NATIVE-COMBINED.md), kein Ersatz für neue Messungen.

Nur ein Prozess darf COM15 benutzen. Ein unbekannter/mehrdeutiger Dialog, Timeout, unvollständige Antwort oder nicht zuordenbares Echo beendet die Sitzung: keine Folgeprobes, kein Return-Fallback, kein automatischer Reload oder Firmwaretransfer. Nur eindeutig bekannte Abschlussaktionen sind zulässig; bei unklarem Zustand keine erfolgreiche Recovery behaupten und erforderliche Mitwirkung gezielt anfordern. User EXEC und Portschluss sowie der unveränderte Originalzustand sind anschließend frisch zu prüfen.

Die [Arbeitsregeln](../AGENTS.md) und die dort korrigierten historischen Fehler bleiben maßgeblich. Es gibt derzeit weder eine bestätigte passive Capture-API noch einen freigegebenen eigenen Live-Empfänger. Dieser Plan schafft einen begrenzten später überprüfbaren Auftrag, keine implizite Erlaubnis zu seiner Ausführung.
