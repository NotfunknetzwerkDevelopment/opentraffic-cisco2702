# Arbeitsregeln für das Cisco2702-Notfunk-Projekt

Dieses Repository dokumentiert die Entwicklung eigener, experimenteller Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9. Ein funktionsfähiger RF-Empfänger, die Nutzung von 5,9 GHz bei 10 MHz Kanalbreite und ein physischer Sampletakt sind noch nicht nachgewiesen.

## Sprache und Dokumentation

- **Deutsch ist die Hauptsprache** für README, aktuelle Entwicklungs- und Statusberichte, neue Erläuterungen, Reviews und künftige Commit-Nachrichten.
- Die README enthält zusätzlich eine kurze englische Projektzusammenfassung. Eine vollständig zweisprachige Dokumentation ist nicht erforderlich.
- Technische Kennungen, Code-Symbole, Protokollfelder, Schnittstellen, JSON-Schlüssel, Dateinamen und übliche Fachbegriffe dürfen Englisch bleiben; keine funktionslosen Umbenennungen.
- Historische Checkpoints, eingefrorene Archive, Prüfsummen, Messdaten und unveränderte Originalbelege **nicht rückwirkend übersetzen oder umschreiben**. Neue verständliche Erklärungen separat ergänzen.
- Vor Änderungen `README.md`, `docs/STATUS.md` und `docs/PROGRESS.md` lesen. Bei Veröffentlichungsarbeiten auch `docs/PUBLICATION.md` beachten.

## GitHub und Nachvollziehbarkeit

- Das vom Benutzer neu angegebene Repository ist `https://github.com/NotfunknetzwerkDevelopment/opentraffic-cisco2702`. `origin` verwendet diese Adresse. Die GitHub-Integration hat die Sichtbarkeit als **privat** und den Standardbranch als `main` bestätigt; vor künftigen Veröffentlichungen neu prüfen. Kein Duplikat erstellen.
- Vor Veröffentlichungen Sichtbarkeit, Standardbranch und aktuellen Remote-Stand prüfen. Ein eingetragener lokaler Remote beweist keinen erfolgreichen Upload. Änderungen anderer erhalten; niemals Force-Push verwenden.
- Jeden abgeschlossenen Meilenstein mit überprüfbaren Belegen und eigenem Commit dokumentieren. Modellprüfungen, statische Analysen, native Hardwaremessungen und offene Annahmen klar voneinander unterscheiden. Auch historische Fehler und eingefrorene Archive bewahren; neue Versionen hinzufügen, statt Belege zu überschreiben.
- Snapshot-Bytes und Hashes erhalten. `.gitattributes` deaktiviert die automatische Textkonvertierung bewusst.
- Keine privaten seriellen Zugriffsskripte, Rohprotokolle der Konsole, Zugangsdaten, Tokens oder vollständigen Original-Cisco-Firmwareimages hochladen. Kuratierter eigener Code, eigene Diagnoseimages, numerische Belege und Hash-Herkunft sind ausdrücklich vorgesehen.

## Schutz der Hardware

- **Aktueller offener Zustand nach 3.280:** Die Abbruchsequenz Ctrl-C plus CR bei der Speicherfrage löste trotzdem einen Originalneustart aus. Das neue Image wurde nicht übertragen oder gestartet. Originalbetrieb anschließend nicht bestätigt; Stromneustart beim Benutzer angefragt. Vor weiteren Bootversuchen Original-BOOT, beide Funkinterfaces, User EXEC und Portschluss frisch prüfen. Den fehlgeschlagenen privaten Installer nicht wiederholen oder durch Löschen seiner Belege reaktivieren. Behandlung der Speicher-/Reloadfragen zuerst korrigieren. Erhalt ungespeicherter Laufzeitänderungen nicht behaupten.

- Arbeiten an GitHub und Dokumentation benötigen keinen Zugriff auf den Access Point. Dafür keine seriellen Schnittstellen oder Hardware-Installationsprogramme starten.
- Nur bei ausdrücklich angeforderten Hardwareaufgaben arbeiten; jeweils nur ein Prozess darf COM15 verwenden. Der bisherige Firmware-Ansatz ist ausschliesslich empfangend: keine unbekannten Peripherie-Schreibzugriffe und keine RF-Sendebefehle hinzufügen.
- Nach Hardwaretests Original-BOOT und Original-IOS wiederherstellen und beide ursprünglichen Funkinterfaces, User EXEC sowie den geschlossenen seriellen Port kontrollieren.
- Delegierte Codeprüfungen ausschliesslich lesend durchführen; keine Hardware und keine privaten Zugriffsmittel verwenden. Eine Prüfung ohne Befund beweist keine RF-Funktionalität.

## Technischer Bezugspunkt: Stand 3.272

- `docs/RESET-CORRECTION.md` sowie die Belege 3.167/3.172 korrigieren die historische Behauptung eines direkten Resets. Eingefrorene Originaldateien unverändert lassen. Das vollständige Inventar `evidence/export-inventory-3.283.json` und die früheren erhaltenen Inventare prüfen.
- Der eigene A5-SRAM-Dienst liest ausschliesslich einen verlinkten synthetischen Puffer. Das Original-IOS verwendet bei `local` den ursprünglichen Firmware-Befehl 5; `memory` greift über eine andere PPC-Apertur zu. Synthetische Wörter nicht als RF-Samples beschreiben.
- Feste Registervergleiche und hypothetische Bitrechnung beweisen keine Registerfunktionen und rechtfertigen keine unbekannten Schreibzugriffe. Die Interpretation ursprünglicher Tabellen bleibt bedingt; die Grenze zwischen virtuellem und physischem Lesen und die belegte späte Reihenfolge der MMU-Aktivierung erhalten.
- Der ursprüngliche Bit-7-Store bei `1d990` wird statisch über einen späteren Startup-Aufruf erreicht, nach der hohen Nullfüllung. Er liefert nur einen hypothetischen Rechenoperanden und beweist weder eine frühe High-Memory-Voraussetzung noch eine Registerfunktion. Stand 3.204 ergänzte ausschliesslich Offline-Belege; die neueste native Messung stammt aus 3.255.
- Der begrenzte Prefill-Trace 3.205 deckt `cd0..dc8` ab. Er zeigt eine ursprüngliche STRB-Nullfüllung und 96 unbedingte MMIO-Stores einschliesslich zweier analysierter Unterfunktionen; keiner dieser Stores wurde nachgespielt.
- Eigene Registerwerte aus 3.214 belegen noch keine Semantik. Hohe Records werden vom eigenen Initial-Lader übersprungen. Ihr einfaches Anhängen darf nicht als unterstützte Bankinitialisierung ausgelegt werden.

**Unverändert offen:** Registersemantik, begründete minimale Speicherinitialisierung, passive RF-Steuerung, Empfangs-DMA, echte Samples, 5,9 GHz / 10 MHz und physischer Sampletakt. Es gibt weiterhin keinen funktionsfähigen Notfunk-Empfänger.

- Der Breitentest 3.225 bleibt unvollständig: niedrige Bytekontrolle `0e` bestätigt, PRE63 für D1032028@8 mit Status -704, insgesamt 63 ACKs. Weder einen erfolgreichen hohen Bytezugriff noch ausgeführte spätere Probes behaupten. `ok` im Beleg bezeichnet geprüfte Messung und Wiederherstellung; ein vollständiger Cookie-Abschluss ist separat ausgewiesen. Keine DFSR-, Bus- oder PC-Ursache wurde gemessen.

- Stand 3.235 ergänzt acht feste CPU-Stores ausschließlich im eigenen niedrigen Puffer `[610,630)`, mit invertierten Startdaten und DSB vor READY. Der A5-Dienst bietet weiterhin keine beliebigen Schreibzugriffe. Native Rückgabewerte sind synthetisch; keine physische Store-/PC-Spur und kein RX-DMA-Ring. Hoher Speicherzugriff und frühe Registersemantik bleiben offen.

- Stand3.245 verwendet zwei feste Generationen in `[648,668)`,Sequenz0..7,Cookies61/74. Gen1-Stores erst nach ARM-konsumierter ACK61;Host wartetREADY4. 16 Musterwörter/75ACKs nativ. Endstage75 beweist allein keine Konsumierung vonACK74. Kein unbegrenzter Stream oder echterRX;die bisherige Register-/High-Speichergrenze bleibt erhalten.

- Stand 3.255: statisch belegtes normales 8006-RX-Transportlayout, zwei 256-LE32-Zeigerringe. Eigener Snapshotparser ausschließlich für exklusive unveränderliche Kopien; kein ABA-Schutz, Live-DMA, Slotclear oder Framegültigkeitsbeweis. Native PPC-C-Prüfung mit 14.132 CHECKs, Image 3.248, 4864 Byte. Automatik252 meldete trotz vorhandenem Frame einen LF/CR-Regexfehler; Audit254 korrigiert die Auswertung, Originalbeleg bleibt. Vollständiger frischer Readback256 bestätigt Originalbetrieb. Eigener Test ohne PCI-/ARM-/DMA-/RF-Start.

- Stand3.265 ergänzt39Originalanker:SYNC924A30/ISYNC924A34 vor LE32-Publish924A64. T wird früh freigegeben und nachgefüllt;das beweist keine sofortige alte P/D-Wiederverwendung. P+24 ist phasenabhängig D/D+80. Ordervergleich letzteKennung+1 modulo2^32. Inventar512/0/0/0 sind nur IOS-Zähler,keineRX-Puffer-/Aktivitäts-/RF-Beweise. Fünf abstrakte Lebensdauerfälle sind keineCPU-/DMA-Emulation. Kein neuer eigenerBoot/Install;neuester eigener nativer Firmwaretest bleibt3.255. Private258/259Fehler erhalten,263Kurzabfragen vollständig;Originalzustand/UserEXEC/Portschluss bestätigt.

- Stand3.272 bindet die ursprünglichen Requestfelder statisch:Command3,44Requestbytes/4Replybytes,LE32+C=Freebus und+10=Donebus,LE16+16=256(STH-PPC1 ergibtBytes0001). ARM-Ende inklusive,PPC exklusiv. Neuer C-Decoder nur für exklusiveSnapshots,ohne Sender/numerischeDereferenzen/Hardware.2085CHECKs Windows/PPC-Modell,0unaligned;keine neuenAP-Tests. Eigene Artefaktprüfung abgeschlossen,neuer unabhängigerReview nichtabgeschlossen. Letzte eigene nativeAP-Ausführung bleibt3.255.

- Arbeitsbefund 3.273: Paketcache mit 42 Originalankern und 69 Assertions bei 235 Schritten im eigenen begrenzten PPC-Modell. Vor indirektem Entnahmeaufruf `Pool+18` ist die Referenz im getesteten Rücklauf noch 0; Callback und Wirkung bleiben offen. Pop entfernt den alten Arrayzeiger nicht. Allokationspool `[[H+1058]+16C]` und Freigabepool `[P+B0]` noch nicht als identisch belegt. D wird aus `P+20`, globalem 16-Bit-Wert und `H+4BE0` neu gebildet. Kein Live-Kopierhook, keine IRQ-/Cache-/DMA-Emulation, kein neuer AP-Test. Letzter eingefrorener Gesamtstand bleibt 3.272, insgesamt 59 Checkpoints.

- Arbeitsbefund 3.274 bindet die Standardtabelle VA04733D74: Konstruktor kopiert 36 Byte nach Pool+8; Pool+18 zeigt danach auf FILE2FD268, Pool+14 auf3007D4. Der Standard-Referenzaufruf ist im Modell bis zur Rückkehr ausgeführt: Referenz1→0→1, andere Paketbytes unverändert. 36 Instruktionsanker, neun Tabellenwörter, 95 Assertions/676 Modellschritte. Konstruktorfragmente mit synthetischem Allokationserfolg, keine vollständige Allokation. Spätere Callbackänderungen und Live-Poolwerte bleiben offen; 3007D4 enthält weitere indirekte Aufrufe. Keine atomare Halte- oder Live-Kopierfreigabe ableiten. Keine Hardware; neuer unabhängiger Review weiterhin offen. Letzter eingefrorener Gesamtstand bleibt3.272.

- Arbeitsbefund 3.275 trennt Listenrückgabe von Destruktor/Fremdhook. 35 Originalanker; 110 Assertions, davon40 für16 eigene ISEL-Fälle, sowie837 Original-Modellschritte. Alte Engine2.69 bleibt bytegleich; eigenes separates ISEL-Modul ergänzt Auswahl und RA=0. Dateianfangswerte globaler Callbacks sind keine Livewerte; Debugschalter VA0563A358 im Modell synthetisch0, nicht aus der Datei gelesen. Separate Destruktorblöcke übergeben P+20-4 und P an den Freigabewrapper; echte Freigabe, Listeneinreihen und fremder Hook bleiben unausgeführt. P+20/P+24 unverändert bedeutet nicht weiter gültig. Vollständige IRQ-/Callback-/Speicherkette offen. Kein AP-Zugriff, kein neuer unabhängiger Review, letzter eingefrorener Gesamtstand3.272.

- Arbeitsbefund 3.276: Standardziel4075D8 prüft eine lokale Stackadresse gegen VA04740860/864, unsigned [L,U); keine MSR-/Interruptmaskenabfrage daraus machen. Registrierungsname „Interrupt Stack“. Vom Destruktoreinstieg2FF100 sind Aufschub395764, markierter Rücklauf (P+A8 Bit40000h ->80000h setzen) und Freigabegrenzen unter synthetischen Bedingungen verbunden. AufschublistePool+4C und späterer Destruktorwiederaufruf nur über benannte Abschnitte; Schutz-/Sperrhelfer, Queue und echte Freigabe bleiben unausgeführt. Generischer vorhandener globaler Pool0563F4D8 wird nachObjekt+16C kopiert; das beweist noch keine Live-RX-Poolgleichheit. 44 Anker,84 Assertions,702 Schritte. Engines bytegleich, kein AP-Zugriff, neuer unabhängiger Review offen, Gesamtcheckpoint weiterhin3.272.

- Arbeitsstand 3.283 enthält Image3.277 mit6.656Byte/81.920Byte privatem Umfang, MD5 078a4e6da80ba9fcdab7ff07891724b1. Neun vollständige Modellläufe mit16.217synthetischenCHECKs, kein neuer nativer Erfolg. Positiver Originalzustand279 gilt nicht als Recovery nach dem tatsächlichen Neustart280. Kuratierter Fehlversuch enthält nur Hashes/Prüfwerte; private Rohprotokolle/Installer bleiben ausgeschlossen. Ergänzungspaket3.283 benötigt Basis3.272, überschreibt keine Basisdateien und ist kein neuer Gesamtcheckpoint. Wiederherstellung hat Vorrang vor weiteren Entwicklungsboots.
