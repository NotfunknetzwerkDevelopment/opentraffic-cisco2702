# Fortsetzungsstand 3.341

Der fortlaufende Hosttransport ist funktionsfähig mit synthetischen Eingaben und lokalem TLS-/MQTT-Gegenempfänger. Der Langtest verarbeitet 18.102.060 Byte PCAPNG-Eingabe; 133.665 Frames wurden am Testserver geprüft. Die [Integration 3.340](CONTINUOUS-RELAY-3.340.md) beschreibt API, Backpressure, Timeout und die Grenzen dieses Nachweises.

Zwei öffentliche CAM-Referenzen sind nun zusätzlich gegen vorhandene unveränderte C-Funktionen geprüft. [Containertriage](PUBLIC-CAM-CONTAINER-3.341.md) und [C-Interop](PUBLIC-CAM-INTEROP-3.341.md) dokumentieren 81 beziehungsweise 103 Assertions. Die Ethernet-Captures werden nicht zu WLAN-Paketen umetikettiert. Alle 47 GN-Aufrufe werden im engen bisherigen Profil korrekt abgewiesen. Zehn separate Headeroperationen funktionieren unter ausdrücklich deklariertem Aufruferschema; sie sind keine erfolgreiche GN→PDU-Kette und keine Bestätigung des CAM-Bodys. Die öffentlichen Capturebytes bleiben privat und werden nicht mit dem Quellcode verteilt.

Die [neue statische Aufrufanalyse](RF-GATE-ORDER-3.341.md) bindet die Folge nach dem Sniffertabellenstore: Ein Helfer liest A300, löscht Bit3 vorübergehend und schreibt das gelesene Wort zurück. Geprüfte Unterfunktionen erhalten r10. Andere Defaultwriter gehören zu getrennten Zweigen; dauerhafte Erhaltung ab dem Folgehandler bleibt offen. Das liefert keinen vollständigen Sendesperrvertrag.

## Noch notwendige native Nachweise

| Grenze | Stand | Nächster belastbarer Nachweis |
| --- | --- | --- |
| RX bleibt aktiv, alle Sendepfade gesperrt | A300-Bit29 und alternative Writer numerisch gebunden; physische Bedeutung unbekannt | Vollständiger Registervertrag beziehungsweise geeignete unabhängige RF-Prüfung für Host-TX, Beacon/Probe und autonome ACK/CTS |
| Board und Ethernet | Bedingte CCSR-/FMan-/MAC-/MDIO-Pfade bekannt | Tatsächliche SVR-/Port-/PHY-Werte, Clock/Reset/Pinmux, passender Mikrocode und Cache-/DMA-Vertrag |
| Ganze RX-Framekopie | Descriptor-/Header-/Tailpfade und getrennte Ringdomänen eingegrenzt | Gültige Live-Lease, Quellformat und Sichtbarkeit über die gesamte Kopie |
| 5900 MHz / 10 MHz | Softwarezahlen und Consumer bekannt | Unabhängige physische Bestätigung bei belegter Sendeunterdrückung und geeigneten Testbedingungen |
| OpenTraffic | Generischer expliziter MQTT-Hostpfad geprüft | Bestätigter Ziel-/Backendvertrag und tatsächliche Verarbeitung echter Cisco-Empfangspakete |

Weitere numerische Registerannahmen ersetzen diese Nachweise nicht. Ein vollständiger öffentlich zugänglicher Bit29-Vertrag wurde in den untersuchten NXP-/Treiberquellen nicht gefunden. Die bekannten Alternativen einschließlich QuietMode, WMM-NoAck, MAC-Control-Namen und Host-Exportguards schließen die Lücke nicht. Ein installierbarer Empfänger wird deshalb noch nicht als fertig angeboten.

Der nächste echte Funknachweis benötigt Angaben zur verfügbaren abgeschirmten Prüfumgebung, 802.11p-Quelle und RF-Messtechnik. Diese Information ist angefragt. Sie ist keine Erlaubnis für Installation, Neustart, Firmwareübertragung oder experimentelle Funkänderungen. Vor solchen Aktionen gelten weiterhin die ausdrücklichen Freigabe- und Wiederherstellungsanforderungen des Benutzers. Eine Hardwareaktion wurde in 3.334–3.341 nicht ausgeführt.

## Weiterarbeiten

```powershell
node src/analysis/check_pcapng_mqtt_relay_3_338.mjs -
node src/analysis/check_public_cam_interop_3_341.mjs -
node src/analysis/check_mac_gate_order_3_341.mjs ../cisco2702-main-8006 -
```

Der zweite Aufruf benötigt die beiden gepinnten öffentlichen Dateien im privaten Referenzordner, der dritte den unveränderten lokalen Originalstream. Quellen, Prüfsummen und Datenschutzgrenzen stehen in den verlinkten Komponentenbeschreibungen. Testausgaben, Cache und Scratchdateien weiter ausschließlich im Projekt erzeugen. Der aktuelle Koordinationsstand liegt zusätzlich unter `private/work`; private Captures, serielle Zugangshelfer und Rohprotokolle bleiben ausgeschlossen.

60 frühere Gesamtcheckpoints und 256 Exportsnapshots sind weiter bytegleich erhalten. Letzter eigener nativer Diagnosetest bleibt 3.298, vollständige Original-Recovery 3.299b; die spätere serielle Bestandsaufnahme 3.332 war unvollständig. Kein neuer Firmwareboot und kein Git-Push. **Das Projekt ist nicht abgeschlossen.**
