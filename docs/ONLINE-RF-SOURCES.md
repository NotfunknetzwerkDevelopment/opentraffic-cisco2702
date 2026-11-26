# Primärquellen zum Empfangspfad – Recherche 3.323

Der Benutzer hat am 26. November 2026 zusätzlich Online-Arbeit erlaubt. Diese Recherche liest öffentliche Herstellerdokumentation und ursprünglichen Treibercode. COM15, Firmwareübertragung, AP-Neustart und Git-Push benötigen weiterhin gesonderte ausdrückliche Zustimmung. Es wurde kein Hardwarebefehl ausgeführt und kein heruntergeladenes Programm gestartet.

## Ein Enum ist noch kein ausführbarer 10-MHz-Pfad

Im ursprünglichen Repository `kaloz/mwlwifi`, festgehalten bei Commit `db97edf20fadea2617805006f5230665fadc6a8c`, steht `CH_10_MHZ_WIDTH=1` im [Kanalheader, Zeilen 99–109](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/hif/hostcmd.h#L99-L109). Die tatsächliche Funktion [mwl_fwcmd_set_rf_channel](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/hif/fwcmd.c#L1530-L1605) behandelt jedoch nur 20/40/80/160 MHz. Andere Breiten enden mit EINVAL, bevor die Firmware aufgerufen wird. Das Makro allein belegt daher keinen erreichbaren 10-MHz-Hostpfad dieser Version.

Der mwlwifi-Kanalbefehl verwendet zudem eine andere Requeststruktur und einen anderen Header als der bisher gebundene Cisco-Command 10. Die ältere lokale v7-Quelle aus 3.316 und dieses Repository dürfen weder gleichgesetzt noch direkt in die Cisco-ABI übertragen werden. Auch das Vorhandensein von 4,9-/5-GHz-Enums beweist keine 5900-MHz-Konfiguration des konkreten AP.

## Dokumentierter Original-Sniffer als spätere Messmöglichkeit

Cisco nennt die 2702-Serie ausdrücklich als Plattform für 802.11ac-OTA-Captures im Sniffermodus. Das ist ein Herstellerhinweis auf einen vorhandenen Empfangsexport, kein Messbeleg dieses Projekts. [Cisco-Dokument 200480, aktualisiert 14. Februar 2023](https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/200480-Troubleshooting-Guide-for-Wireless-Clien.html).

Ein zweites Cisco-Dokument beschreibt für autonome IOS-APs die Auswahl des Sniffermodus und einen UDP-Captureexport mit optionalem Wiresharkheader. Daraus ergibt sich eine mögliche spätere Referenzmessung gewöhnlicher 802.11-Frames, ohne zunächst einen eigenen unbekannten DMA-Pfad zu starten. Dies ist unsere Schlussfolgerung aus der Herstelleranleitung. [Cisco-Dokument 200527, aktualisiert 16. Januar 2024, Abschnitt Autonomous (IOS) AP](https://www.cisco.com/c/en/us/support/docs/wireless-mobility/80211/200527-Fundamentals-of-802-11-Wireless-Sniffing.html).

Ob das vorhandene konkrete IOS-Image diesen Pfad unterstützt, wie der Export gekapselt ist, welche FCS-Angabe gilt und ob der gewünschte vollständig passive Zustand erreichbar ist, bleibt zu prüfen. Die Anleitung belegt weder 5900 MHz noch 10 MHz, IQ-Samples oder einen physisch gemessenen Sampletakt. Es wird daraus kein ausführbarer AP-Arbeitsauftrag abgeleitet. Ein späterer Hardwareversuch braucht ausdrückliche Freigabe, frische Zustands-/Sicherungsbelege und vollständige Wiederherstellung.

## Anschluss an die lokale Analyse

Die Originalwerte `2400000/2500000` und `4900000/5900000` sowie Texte mit den Rollen `TuneLBE`, `TuneRBE` und `TuneStep` sind eine getrennte lokale Spur. Eine belastbare primäre Quelle für ihre Einheit oder eine Bindung an physische RF-Steuerung liegt bisher nicht vor. Die Zahl 5900000 wird deshalb weiter als Rohwert dokumentiert. Der nächste Modellschritt verfolgt Quellen, Kopien und Tabellenaufbau; keine unbekannten MMIO-Stores werden nachgespielt.

Recherchemetadaten: [Quellen und begrenzte Aussagen](../evidence/online-rf-sources-3.323.json). Primärquellen ändern nicht die weiterhin offene Empfangs-, Lease-, Cache-/DMA- und Hardwarelage.
