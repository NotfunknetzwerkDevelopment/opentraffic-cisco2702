# Gesicherter Entwicklungsfortschritt

Alle 60 gesicherten Checkpoints sind unten aufgeführt. Das Archiv enthält die früheren Entwicklungsartefakte; `checkpoint-history.json` hält Zeitpunkte und Manifestprüfsummen fest.

| Stand | Gesicherter Meilenstein |
| --- | --- |
| 2.25 | Drei Worker-/Dekoderfunktionen in eigene C-Uebersetzungseinheiten verschoben; |
| 2.26 | Die Nutzer-ZIP ist SHA256-/laengengeprueft und Zig0.13.0 lokal entpackt. |
| 2.27 | Vollstaendiger C-Empfangspfad inklusive musl-Mathematik und ausgewaehlter |
| 2.28 | Neu: gepruefte Startupinitialisierung eines caller-owned Speicherblocks. |
| 2.31 | Neue optionale periodische Worker-Integration: private Sperre und eigene |
| 2.33 | 2.32 ergänzt eine eigene, vor Task-Erzeugung veröffentlichte Startstruktur. |
| 2.35 | Zwei bedingte MAS-Pfade und 14 Bereichs-/Rechtemasken sind lokal geprüft. |
| 2.37 | 35/58 gelistete Originaldateien sind lokal vorhanden und SHA512-gleich; |
| 2.38 | Der Diagnosepfad mit der Beschriftung pvr zeigt gespeicherte OCM-Daten; |
| 2.39 | meldet keinen gespeicherten Ausnahme-Datensatz; vollständiger PVR weiter |
| 2.41 | 924 Relokationen, 242 erfolgreiche Abschnittsvergleiche. Modellbedarf für |
| 2.42 | 32 Instruktionen, 267 Wortmodellfälle, sieben Mutationskontrollen und fünf |
| 2.43 | 14 gemischte Zwischenzustände sind unter dem modellierten Vertrag für |
| 2.44 | Rumpf und 192 mit dem tatsächlichen kompletten Worker-Belegungsplan. |
| 2.46 | 12.749 Instruktionen, 924 Relokationen, 242 Abschnittsvergleiche und192 |
| 2.48 | Der gemeinsame Handler421ABC liest das Statuswort VA047420A0. Bei einem |
| 2.50 | 4.132 arithmetische Fälle,15 Folgen und sechs Rückgabe-/Markerfälle im |
| 2.53 | Bundle beginnt bei RW+128 hinter68 verwendeten statischen Bytes. RW-Ende |
| 2.55 | Acht strukturelle Initialisierungsfehler erhalten den Kontext unverändert. |
| 2.61 | Wurzel nf_worker_ios_prepare hat80 eigene Framebytes; größte konservative |
| 2.63 | FILE3AF120 schreibt10 anTCB+8C. Danach liest FILE3AF12C erneut den aktuellen |
| 2.64 | Benannte native Liste Sched Dead beiVA0567F8EC; ursprünglicher Bereinigungs- |
| 2.65 | Vier streng numerisch gefilterte Zeilen aus den früheren unvollständigen |
| 2.71 | Neun Besuche: deaktivierte Modellbindung, fremdes Radio, unvollständiger |
| 2.72 | Das separate ZIP Eigenes-PowerPC-Modell-zum-Nachrechnen-2.72.zip enthält 21 |
| 2.76 | Eigenes-PowerPC-Fehlerfallmodell-2.76.zip enthält20 Einträge und16 eigene |
| 2.78 | Der Helfer übernimmt eingehendes r3 zunächst nach r24, übergibt es wieder alsr3 |
| 2.88 | Vier bekannte Textwörter ab01003000 stimmen exakt mit dem Offline-Original. |
| 2.93 | neuer C-Lader weist zu kleinen dritten Bereich ohne Änderungen ab; gültiger |
| 2.96 | Modell geprüft. Vier gezielte Wege: Aliasablehnung vor Kopie, CRC-Ablehnung |
| 3.03 |  |
| 3.11 |  |
| 3.15 |  |
| 3.19 |  |
| 3.24 |  |
| 3.27 | 19 neue fokussierte Modellfaelle bestanden,189967729 modellierte PPC-Schritte. |
| 3.30 | 14 neue fokussierte Modellfaelle bestanden,89439733 PPC-Modellschritte. |
| 3.50 | Erster Hardware-Checkpoint mit wirklich ausgefuehrtem eigenem Code und eigenem Standalone-C-Dekoder. Eigenes Image ist bootgetesteter synthetischer Selbsttest,noch keine Funk-Empfangsfirmware. |
| 3.57 | Hardware-Checkpoint fuer eigenen nativen PCI-Zugriff und neue5GHz-Adressdifferenz;noch kein Funkempfaenger. |
| 3.71 | Gesicherter Hardwarestand:eigener C-Ladeadapter getestet,erster direkter Radio-Statuszugriff;DMA-Transfer und RX fehlen. |
| 3.82 | Gesicherter erster echter Firmwareprotokoll-DMA-Test;voller Radio-Bodytransfer und echter RX fehlen. |
| 3.89 | Gesicherter voller Daten-Staging-Test mit zurueckgehaltenem Endmarker;noch kein gestarteter Notfunk-Empfaenger. |
| 3.99 | Gesicherter Meilenstein:eigener Code auf beiden Prozessoren,noch kein echter Funkempfang. |
| 3.120 | Gesicherter Startzustand;Lesepfad noch nicht vollstaendig geklaert,kein Empfaenger. |
| 3.128 | Gesicherter Meilenstein:fehlenden ACK ausgeschlossen,hoher Datenzugriff eingegrenzt. |
| 3.136 | Gesicherter Meilenstein:eigener größerer Code startet,fünf Registerreads abgeschlossen. |
| 3.152 | Gesicherter UDF-Nativbeleg;Alignmenttest vorbereitet,Konsolenwiederherstellung offen. |
| 3.160 | Gesicherter nativer Fehlerbehandlungspfad und wiederhergestellter Originalbetrieb. |
| 3.173 | 49 native Kontextstufen/ACKs, Originalbetrieb nachgeprüft; Reset-Auswertung korrigiert und hohe Nullfüllspanne statisch belegt. |
| 3.190 | Eigener SRAM-Lesekanal nativ: vier Requests, acht Musterdatenwörter, zwei korrekte Fehlerantworten; Original-Lesebackends getrennt belegt. |
| 3.202 | Fünf zusätzliche feste Registerlesungen nativ, 68 ACKs; Original-Tabellenreferenz bedingt interpretiert, vollständige Original-Recovery. |
| 3.204 | Später Original-Bit7-Schreiber und lokaler Startup-Call statisch belegt; keine weiteren Hardwarezugriffe. |
| 3.215 | Frühere feste Registerwerte nativ verglichen, 68 ACKs; Original-STRB-Pfad und Initial-/Postboot-Recordklassen eingegrenzt. |
| 3.225 | Niedrige Bytekontrolle nativ korrekt; hohe Byteantwort blieb aus, Status-704; begrenzter Hostabschluss und vollständige Original-Recovery. |
| 3.235 | Eigener niedriger SRAM-Puffer nativ beschrieben und zurückgelesen; acht Werte von Image-Startdaten verschieden, vollständige Original-Recovery. |
| 3.245 | Zwei feste Puffer-Generationen nativ,16Wörter/75ACKs;Freigabe61 und READY4 geprüft,Originalbetrieb vollständig restauriert. |
| 3.255 | Cisco-RX-Transportlayout statisch belegt;eigener Snapshotparser mit14.132C-Prüfungen nativ,Originalbetrieb vollständig nachgeprüft. |
| 3.265 | RX-Publikation und Tracking mit39Originalankern eingegrenzt;lesendes IOS-Inventar512/0/0/0,Firmwareimage unverändert. |
|3.272|Eigener C-Decoder der statisch gebundenen RX-Ringbeschreibung;2085CHECKs unter Windows/PPC-Modell,keine neue AP-Ausführung.|
|3.300|Eigenes kombiniertes C-Diagnoseimage nativ:16217CHECKs,echter getrennter Reload-Abbruch und vollständige Original-Recovery3.299b;kein RF-Empfänger.|


## Ergänzender Arbeitsbefund 3.273

Der [Paketcache und die RX-Adressbildung](RX-LIFETIME.md) sind mit 42 festen Originalankern sowie 69 Assertions bei 235 PPC-Modellschritten eingegrenzt. Die direkten Cacheblöcke zeigen LIFO, Kapazitäts- und Referenzgrenzen sowie den Halt vor einem noch unaufgelösten indirekten Aufruf. Keine neue Hardwaremessung. Dies ist ein ergänzender Arbeitsbefund; die obigen 59 eingefrorenen Checkpoints bleiben unverändert.

## Ergänzender Arbeitsbefund 3.274

Die [Standardfunktionen des Paketpools](RX-POOL-CALLBACKS.md) sind vom Tabellenargument über die ursprüngliche Kopierroutine bis zum indirekten Entnahmeaufruf gebunden. 95 Assertions bei 676 PPC-Modellschritten bestanden. Die Referenz erreicht nach dem Standardaufruf wieder 1; weitere Paketbytes bleiben im geprüften Blattrumpf erhalten. Keine neue Hardwaremessung und kein neues Gesamtarchiv. Die tatsächliche Live-Belegung und weitere Rückgabeaufrufe bleiben offen.

## Ergänzender Arbeitsbefund 3.275

Die [Rückgabe- und Freigabepfade](RX-RETURN-PATHS.md) sind mit 35 Originalankern eingegrenzt. 110 Assertions bestanden, davon 40 für die neue eigene ISEL-Ergänzung. 837 Original-Modellschritte prüfen Verzweigungen sowie getrennte Daten-/Paketfreigabeargumente; vor den eigentlichen Listen-, Freigabe- oder fremden Aufrufen wird gestoppt. Keine neue Hardwaremessung und kein neues Gesamtarchiv. Die vollständige Laufzeitkette und ein synchronisierter Live-Kopiervertrag bleiben offen.

## Ergänzender Arbeitsbefund 3.276

Der [Freigabeaufschub](RX-DEFERRED-RELEASE.md) ist mit 44 Originalankern eingegrenzt. 84 Assertions bei 702 Original-Modellschritten prüfen die Stackbereichsabfrage, verbundene Destruktorwege, Wiederaufrufargumente und generische Objektpoolzuweisung. Die Standardabfrage misst eine lokale Stackadresse, kein Interruptmaskenbit. Sperr-/Listen-/Freigabeoperationen bleiben unausgeführt. Kein neuer AP-Test oder Gesamtcheckpoint; die tatsächlichen Laufzeitbindungen bleiben offen.

## Arbeitsstand 3.283: neues Image, fehlgeschlagener Bootversuch

Ein neues eigenes 6.656-Byte-Diagnoseimage verlinkt beide C-Selbsttests. Neun vollständige Modellläufe bestehen mit 16.217 synthetischen CHECKs; die Vorbelegung aller 18 nichtflüchtigen Register bleibt erhalten. Der Hardwareversuch 3.280 scheiterte vor der Übertragung. Eine fehlerhafte Abbruchsequenz bei der Konfigurationsfrage löste dennoch einen Originalneustart aus. Das neue Image lief nicht auf dem AP. Die anschließende Original-Recovery ist noch nicht bestätigt; der Benutzer wurde um einen Stromneustart gebeten. [Details und unveränderte Belege](RX-COMBINED-IMAGE.md). Kein neuer Gesamtcheckpoint; weiterhin 59 bis 3.272.

## Arbeitsstand 3.292: Original-Recovery und getrennter Abbruchwächter

Nach dem bestätigten Stromneustart ist der Originalbetrieb mit der frischen Prüfung 3.289 belegt: Original-BOOT, beide Funkinterfaces up, bisheriges Image MD5-gleich, User EXEC und geschlossener Port. Frühere fehlgeschlagene Anmelde-/Leseabfragen bleiben erhalten; der neue Beleg beweist keinen Erhalt ungespeicherter Änderungen vor 3.280.

Ein neuer geräteloser Dialogwächter behandelt Speicher- und Neustartfrage getrennt, sendet ausschließlich negative Antworten und meldet Abbruch erst nach exaktem EXEC-Prompt und separat gemessener Leitungsruhe. 1.817 Offline-Fälle mit 12.506 Assertions bestanden. Keine neue native Prüfung oder Installeranbindung; der fehlerhafte Installer bleibt stillgelegt. [Nachweise und Grenzen](ORIGINAL-RECOVERY.md). 245 bytegenaue Snapshots, weiterhin 59 eingefrorene Gesamtcheckpoints bis 3.272. Neues Diagnoseimage nicht übertragen oder gestartet.

## Gesamtcheckpoint 3.300: kombinierter C-Selbsttest auf dem AP

Das eigene 6.656-Byte-Image wurde in 52 XMODEM-Blöcken übertragen und nativ ausgeführt. 14.132 Snapshot- und 2.085 Layout-CHECKs bestanden gemeinsam, Rückkehr zum Bootmonitor bestätigt. Der separate Abbruchwächter ist zusätzlich am echten IOS-Dialog geprüft. Danach bestätigen sechs vollständige Leseabfragen beide Image-MD5s, Original-BOOT, beide Funkinterfaces up, User EXEC und Portschluss. [Nachweise, Korrekturen und Grenzen](NATIVE-COMBINED.md).

Alle 59 früheren Checkpoints bleiben erhalten. Neues vollständiges Archiv: 9.974.130 Byte / 2.265 Mitglieder; 256 bytegenaue Export-Snapshots. Letzte eigene native Prüfung3.298, Original-Recovery3.299b. Synthetische Testdaten, kein RF-Empfang und kein abgeschlossener neuer unabhängiger Review.

## Offline-Arbeitsstand 3.301: explizite MPDU-Klassifikation

Fünf spezialisierte Unteragenten prüften Firmware/PPC, RF-Zielgrenzen, Pufferlebensdauer, ITS-Verarbeitung und Qualität ausschließlich lesend. Der Hauptagent ergänzte einen engen eigenen MPDU-/LLC-SNAP-/FCS-Classifier sowie einen aus der Repositorywurzel ausführbaren Windows-/PPC-Testweg. 17.236 synthetische C-CHECKs je Ausführungsart und 168 zusätzlich begrenzte Eingabefälle bestehen. Die erste Fixture-Fassung erzeugte zusammengefasste ungerade Teststores; der getrennte Korrekturbeleg bewahrt den Befund, die korrigierte Fassung hat null ungerade Modellzugriffe.

Alle 256 bisherigen Exportdateien sind bytegleich. Veraltete Zählerfelder im Originalinventar werden separat korrigiert: 59 Vorgänger plus3.300 ergeben60 vollständige Checkpoints. 3.301 ist ein ergänzender Offline-Arbeitsstand mit eigenem Commit. Neuer unabhängiger Review nur für den benannten Umfang; keine Hardwareaktion oder Veröffentlichung. [Implementierung, Tests und Grenzen](OFFLINE-ITS-G5.md).

## Offline-Arbeitsstand 3.302: ungesichertes GN-SHB und BTP

Ein neuer eigener Decoder ergänzt das enge GNv1-SHB-Profil mit BTP-A/B sowie eine bei jedem Aufruf frisch klassifizierte MPDU-Kette. 2.247 neue und 19.483 gesamte synthetische C-CHECKs je Windows-/PPC-Ausführung bestehen; 843 neue exakt begrenzte Modellfälle ergänzen die 168 bisherigen. Der erste PPC-Linkversuch scheiterte an einer impliziten memcpy-Abhängigkeit der 96-Byte-Ausgabe; feste Stores lösen diese ohne libc. Der Fehlversuch bleibt separat erhalten.

Fünf spezialisierte Unteragenten prüften lesend. Ein neuer statischer Quellaudit trennt nominelle Samplefrequenz und CRC weiterhin von physischer Herkunft und Taktkalibrierung. 256 Exportdateien aus 3.300 und 22 Artefakte aus 3.301 bleiben bytegleich; die vier aktuellen Statusdokumente sind in ihrem alten Commit erhalten. Kein neuer Gesamtcheckpoint, Hardwarezugriff oder Push. [Details, Nachbau und Grenzen](OFFLINE-GN-SHB.md).

## Offline-Arbeitsstand 3.303: ursprüngliche RX-Rückgabe und Done-Reservierung

Ein neuer begrenzter PPC-Lauf beginnt nach der nur angenommenen Rückkehr des Verarbeitungsaufrufs und verbindet den Rückgabeeinstieg mit benannten Hilfsgrenzen. 294 Pfadfälle und 165 Kontrollen der separaten skalaren MSR-Ergänzung bestehen mit 3.585 Assertions. Referenz 1/2 führen unter den expliziten synthetischen Bedingungen zu unterschiedlichen Folgegrenzen; ein vollständiger Referenzdekrement-/Freigabepfad wird nicht behauptet.

Der ARM-Audit bindet 65 Anker und vier Bereiche an den ursprünglichen Recordstream. 8.653 CRCs und 97 Assertions bestehen. Done-Cursorerhöhung ist statisch eine Reservierung vor dem späteren Deskriptorstore; Quelle/Länge des zweiten Deskriptors und tatsächliche Publikation bleiben offen. Alte Artefakte erhalten, keine C-Änderung oder erneute C-Testbehauptung, kein Hardwarezugriff oder Push. [Belege und Grenzen](RX-RELEASE-ENTRY.md).

## Offline-Arbeitsstand 3.304: zweiter ARM-Deskriptor

Die echte Obj+8-Konstruktion wurde im hohen Originalcode gefunden und getrennt vom eingebetteten Deskriptorweg gebunden. Quelle Obj+2C, Länge 4 und Callback/Argument sind statisch und in synthetischen Nachaufrufzuständen geprüft. 266 Konstruktorfragmente, 64 Quellen-/Modusfälle und eigene A32-Kontrollen bestehen mit 3.640 Assertions; ein getrennter Hostguard ergänzt 16 Fälle/64 Assertions. Die QA korrigierte eine zu weit erlaubte Writeback-Form im neuen Teilmodell.

Wichtig ist die Modusschranke: Ein Store im selben Initialisierer schreibt den Moduswert 1; unter dieser Belegung entsteht `0000ECEC` und der Modelllauf hält vor `CB1C`. Der zuvor untersuchte Nullmodus ist kein automatisch anschließender Ablauf. Transferabschluss, Sichtbarkeit, Lebensdauer und hohe Speicherbereitschaft bleiben offen. Keine C-Änderung oder Hardwareaktion, alte Belege und 60 Gesamtcheckpoints erhalten. [Prüfungen und Grenzen](ARM-DONE-DESCRIPTOR.md).

## Offline-Arbeitsstand 3.305: Request und Completiongrenzen

Der Typ-3-Request bindet Obj und dessen registrierten Callback. Ein neuer synthetischer Completionzustand erreicht darüber 1921C und die bekannte Grenze vor Submit. 120 Modus-/Format-, 54 Request- und 24 Completionfälle bestehen, dazu Helfer-/Ringalias- und MMIO-Grenzkontrollen. 1.198 Datenflussassertions plus 975 Teilmodellassertions, insgesamt 2.173; 6.660 Original-Modellschritte. Die unveränderte A32-Engine wird ausschließlich durch eine neue RSB-Unterklasse ergänzt. Unabhängige Reviews prüfen die getrennten Abschnitte.

Die Formatgrenze ist präzisiert: alle Nichtnullmodi setzen den Sondermarker; Modus 0 erhält vorherige Marker. Numerische Frame- und A-Längen können auseinanderfallen. Synthetische Aliasfälle zeigen offene Quellenlebensdauer. Der Teststatus wurde auf Hinweis des Reviews passend zu Queue 4 und Index kodiert; dessen echte Herkunft bleibt offen. Keine unbekannten Callees, DSB, MMIO-Stores oder Transfers ausgeführt. Alte Artefakte und 60 Gesamtcheckpoints erhalten, kein C-Test oder Hardwarezugriff/Push. [Nachbau und Belege](ARM-COMPLETION.md).

## Offline-Arbeitsstand 3.306: verbundener Referenzstore

Die vorher offenen kurzen PPC-Helfer sind enger gebunden: Stack-Rückverweis, globaler Standard-BLR-Callback, signierter Niveauvergleich und einfacher Globalleser. Unter expliziten RAM-Vorgaben erreicht der ursprüngliche Pfad das Dekrement und anschließend eine MMIO-/Hookgrenze, ohne angenommene Helferrückkehr. 336 Haupt-, 9 Grenz-, 72 Helfer- und 6 isolierte Retainfälle bestehen mit 3.301 Assertions/22.929 Schritten; 97 Fälle führen den Store aus. Die Null-/negativen Referenzkontrollen nehmen andere Grenzen. Dateianfangswerte und fehlende Dateibytes bleiben von Livewerten getrennt.

Keine sichere Haltereferenz, atomare RMW-Wirkung, unveränderlicher Backing-Puffer oder vollständige Freigabe bewiesen. Alte Artefakte und 60 Gesamtcheckpoints erhalten, Engines/C-Parser unverändert, keine Hardwareaktion oder Push. [Nachbau und Belege](RX-REFERENCE-BODY.md).

## Offline-Arbeitsstand 3.307: Queue-4-Kapazität und Statusgrenze

Hohe Originalfelder binden 256 Requestslots zu 28 Byte und 256 Statusslots zu 4 Byte, mit inklusiven letzten Slots. Vier getrennte synthetische Feldkonstruktionen, zwei Allocatorpräfixe, vier Präfixe bis vor MMIO und 32 Wrapfälle bestehen: 159 Assertions/288 Original-Modellschritte. Die Queuekontexte beginnen mit A5; R/L-Rückgaben und Postindexzustände bleiben vorgegeben. Die alte A32-Engine bleibt bytegleich.

Der Statusdecoder ist nur statisch interpretiert: neun Bits für die Requestauswahl und Queuebits 9..11. Index 256/511 liegen numerisch außerhalb der gebundenen Requestspanne; ungültige Livewerte oder Originalfehler folgen daraus nicht. 60 eigene Statuszeilen sind keine gemessenen oder emulierten Completions. Hohe Speicherbereitschaft, MMIO-Wirkung, echter Abschluss und RF bleiben offen. Alle bisherigen Artefakte/60 Gesamtcheckpoints erhalten; keine C- oder Hardwareausführung/Push. [Nachbau und Belege](ARM-STATUS-ORIGIN.md).

## Offline-Arbeitsstand 3.308: Snapshot-Vertrag

28 neue API-Vertragsfälle führen das bestehende eigene Snapshot-ELF im unveränderten PPC-Modell aus: 139 Assertions, 66 C-Aufrufe, 11.477 Schritte. Gleiche sieben Viewfelder binden keine bestimmte Kopie; View aus A und Snapshot B liefern zulässig die B-Nutzbytes. Kapazitätsgrenzen, einzelne Metadatenänderungen und Aliase sind mit erhaltenen Fehlerausgaben geprüft. Die tatsächlich verwendete Quelle wird erst nach dem beendeten Copy verändert; Zielbytes bleiben unabhängig.

Kein Produktionscode oder Firmware verändert, kein nativer Test oder Hardware-/Pushzugriff. View/OK liefern keine Generation, vollständige Kopie oder Live-Lease. Alle alten Belege und 60 Gesamtcheckpoints erhalten. [Nachbau und Belege](SNAPSHOT-CONTRACT.md).

## Offline-Arbeitsstand 3.309: vollständige Kopie bis GN/BTP

Die unveränderten eigenen C-Artefakte sind als Testkomposition verbunden: Parse OK, volle Kapazität, Copy OK und vollständige Länge, tatsächliche Zielbytes in neuem Modellraum frisch dekodieren. Acht Positivkombinationen und 17 negative Abbrüche bestehen: 169 Assertions/49 C-Modellaufrufe/44.601 Schritte. Die unabhängige Spur bestätigt alle 13 vollständigen Byteübergaben; relative GN-/MPDU-/Snapshotoffsets und Appbytes passen. Erfolgreicher Teilpräfix und Aliasfehler mit altem vollem Zähler öffnen das Decodegate nicht.

Keine Produktions-C-/Engineänderung oder neuer Liveadapter. MPDU/FCS stammen aus expliziter synthetischer Deklaration; ohne FCS bleibt fcs_verified=0. Keine Lease, Cisco-MPDU-Identität, Cache/DMA oder RF bewiesen. Alle alten Belege/60 Gesamtcheckpoints erhalten, keine native Ausführung, Hardware oder Push. [Nachbau und Belege](OFFLINE-SNAPSHOT-GN.md).

## Offline-Arbeitsstand 3.310: eigene Offline-C-Schnittstelle

`nf_snapshot_shb_decode` bündelt die bewährten Bausteine ohne gespeicherte View: expliziter MPDU/FCS-Vertrag, frischer Parse, volle Scratchkopie und frischer Decode. Request, Snapshot, Tokens, Scratch und Ergebnis werden vor Writes auf unerlaubte Aliase geprüft; nur Gesamterfolg schreibt die 32 Ergebniswörter. Späte Fehler dürfen Scratch verändern, erhalten aber sämtliche Ergebnisbytes. Der alte Block ist dann keine neue Scratchgeneration.

447 neue C-CHECKs Windows/PPC und 79 Guards mit 280 Assertions bestehen, null ungerade Zugriffe. Tail-only-Aliase, angrenzende Nichtaliase und nichtnullige Snapshot-Bufferoffsets sind geprüft. Die erste eigene Wire-Fixture erzeugte einen im Modell unbekannten Store; Byte-Stores korrigieren die Tests, der Fehlbeleg bleibt erhalten. Keine Änderung alter Bausteine/Engines/Diagnoseimages, keine AP-/Hardwareausführung oder Push. Alle 60 Gesamtcheckpoints erhalten. [Nachbau und Belege](OFFLINE-SNAPSHOT-API.md).

## Offline-Arbeitsstand 3.311: begrenzter eigener Record-Replay

Ein eigenes pointerfreies OTSH-v1-Dateiformat führt über explizite MPDU-/FCS-Deklarationen zur unveränderten Offline-C-API 3.310. Lokale Dateilektüre und Modelllaufzeit sind begrenzt, Ergebnisbereiche pro Aufruf frisch; nur C-Erfolg veröffentlicht JSON und den Appdigest aus tatsächlichem Scratch. Quellenlabel und CRC bleiben ohne Herkunfts- oder Frischebeweis.

19 positive Modellaufrufe und getrennte C-/Record-/Artefakt-/Budget-/Datei-/CLI-Fälle bestehen mit 244 Assertions. Die 19 Erfolge benötigen zusammen 3.007.896 Schritte. Fünf ausschließlich lesende Reviews fanden zwei korrigierte Vorfassungsfehler: mehrdeutige Windows-Pfade und eine ungebundene ELF-Importgrenze. Privater Artefakthandle und neue Regressionen schließen die Lücken. Alte C-Quellen/Engines/Belege und 60 Gesamtcheckpoints erhalten; keine native C-Wiederholung, Hardware, Firmwareübertragung oder Push. [Format, Nachbau und Belege](OFFLINE-REPLAY.md).

## Offline-Arbeitsstand 3.312: verbundener Paketcache-Rücklauf

Die frühere Originalgrenze vor `61D114` ist unter expliziten RAM-Vorgaben geschlossen: letzte Referenz1→0, Paketresets, Arrayslot und Countstore, tatsächliche Helferrücksprünge und Rückkehr zur BL-Folgeinstruktion `8EE050`. Der vorherige Callback `8EE044` bleibt unbetreten; die äußere RX-Funktion wird nicht vollständig ausgeführt. 112 Cache-Rückläufe, 40 weitere Grenzfälle, 28 skalare Guards und drei eigene Count-Injektionen bestehen mit 2.503 Assertions/19.046 Schritten. Backingbytes sind nicht gemappt. Die frühe signierte Kapazitätsprüfung schützt ohne weitere Invariante nicht den späteren erneuten Countread.

Fünf lesende Spezialreviews begleiten die Analyse. Ein falscher erster BLR-Testanker und synthetische FILE-Zielangaben sind korrigiert; Initialquelle, Fehler und neue Belege bleiben erhalten. Keine C-/Engine-/Firmwareänderung oder neuen nativen Tests. 60 Gesamtcheckpoints erhalten, keine Hardware-/Netzwerk-/Pushaktion. Sichere Livekopie, CPU-Cache/DMA und RF bleiben offen. [Nachbau und Belege](RX-CACHE-RETURN.md).

## Offline-Arbeitsstand 3.313: vollständiger Cachezyklus

Die tatsächliche Ablagerückkehr und der komplette Cache-Hit-Caller sind mit erhaltenem RAM verbunden, aber getrennt gestartet. Ref1→0→1, Countbilanz und zwei vollständige LIFO-Sequenzen sind geprüft. Neu sind der gesamte Entnahmenachlauf mit Neubildung von P24/P34, echter Prologherkunft von PB8=VA924A7C und Reset von P17C. Die äußeren RX-Funktionen werden nicht vollständig ausgeführt; der alte3.274-Beleg bleibt ein Fragment.

168 Grundzyklen, zwei LIFO-Sequenzen, 14 Grenzfälle, drei vor Slotread angehaltene Countkontrollen und vier getrennte beschädigte Cachevorgaben bestehen mit 4.499 Assertions/39.283 Schritten. Fünf lesende Spezialreviews prüfen Quelle und Belege. Die neue Entnahme zeigt keine lokale Capacity-/Owner-/Ref0-Prüfung, keine Paketgeneration oder Livekopierfreigabe. Alte C/Engines/Images/Belege und 60 Gesamtcheckpoints erhalten, keine Hardware-/Netzwerk-/Pushaktion. [Nachbau und Belege](RX-CACHE-CYCLE.md).

## Offline-Arbeitsstand 3.314: kompletter Nachfüller und Free-Publikation

Die ganze Originalfunktion924988..924B30 führt nach Cacheablage mit erhaltenem RAM ein/zwei Cache-Hits, Trackingentnahmen, P24-Neubildung, zwei eigene D-Schutzwortstores und LE32-Free-Publikationen bis zum äußeren BLR aus. P34 bleibt erhalten, nächste Slots werden vorher gelöscht; Ring-/Kennungswraps und der erst nachträgliche Abstandszähler sind getrennt geprüft. FACD-Diagnose bleibt vor924AB0 unbetreten.

96 vollständige Szenarien, vier Schwellenfälle, sechs Grenzen und drei Cursorpräfixe:4.370 Assertions/44.799 Schritte. Fünf lesende Spezialreviews begleiten Quellen und Belege. Gültige Ring-/Tracking-/D-Metadatenbereiche sind synthetische Vorgaben; D/Payload bleiben ungemappt. Free ist weder Done noch RF. Alte C/Engines/Images/Belege und60 Gesamtcheckpoints erhalten, keine Hardware-/Netzwerk-/Pushaktion. [Nachbau](RX-FREE-PUBLISH.md).

## Offline-Arbeitsstand 3.315: Done-Präfix und frühe Trackingrückgabe

Der Originalconsumer ist von929BCC bis vor92A274 mit eigenständig injizierten Done-Metadaten verbunden. Slotclear/Cursor passieren vorP-Guards, FEEDBAC2 vorT-Guard; danach folgen Paketmarker, Kennung und frühe T-Rückgabe bei unveränderter Ref1.96 Hauptfälle/16Grenzen/2beschädigte T-Kontrollen:1.209 Assertions/9.646 Schritte. Keine angenommene Free→Done-Completion, kein Refill-/Consumerabschluss oder Payloaddecode.

Fünf Spezialagenten bleiben eingesetzt; nach Abschluss der CPU-Metadatenbelege liegt die neue Priorität auf RF-/DMA-Steuerung und konkreten lesenden Messvoraussetzungen. Alte C/Engines/Images/Belege und60Gesamtcheckpoints erhalten, keine Hardware-/Netzwerk-/Pushaktion. [Nachbau](RX-DONE-TRACKING.md).

## Offline-Arbeitsstand 3.316: RF-Quellpfad und messbarer Engpass

Die Arbeit priorisiert jetzt RF-/DMA-Fragen: Ein bytegebundener lokaler v7-Hostpfad enthält10MHz-Enum/MIB-Setter und W8864-Feldkopie mit lokaler AUTO-Ausnahme.153Dateien/4.755.276Byte, ZIP und Kommentarcommit sind frisch gehasht;23Bereiche/419Auditassertions und2Eingabeabweisungen bestehen. Kein Driverbuild oder Hardwarecommand. Getters/SUCCESS, C-Bitfelder, SSU und externe DMA-Layouts bleiben ausdrücklich ohne Cisco-/RF-Wirkungsnachweis.

Ein konkreter späterer Messplan benennt drei lesende Entscheidungsfragen und getrennte Passiv-/Transport-/Frame-/RF-/Zielparametergates. Fehlende Capturemöglichkeit wird nicht durch erfundene Kommandos ersetzt. Erste eigene Textanker wurden korrigiert und separat erhalten. Alte C/Engines/Images/Belege und60Gesamtcheckpoints unverändert, keine Hardware-/Netzwerk-/Pushaktion. [Quellaudit](RF-10MHZ-SOURCE.md) · [Messplan](RF-MEASUREMENT-PLAN.md).

## Offline-Arbeitsstand 3.317: Cisco-Request und veränderlicher Selektor

PPC-Command 10 mit 16 Request-/4 Antwortbytes ist über echte Packstores und den ARM-Dispatcher an Handler 5CE8 gebunden. Die Requestkopie und der Header sind ausdrücklich synthetisch; es gibt keinen ausgeführten Hostwrapper oder Hardwaretransport. Unter gleichen vorgegebenen Waitwörtern läuft der Handler über echte Helferrücksprünge bis 2A04. Alter Selektor und Kontrollword können das Eingangsbyte auf 4/3/0 verändern, danach wird mit dem neuen Selektor klassifiziert.

192 Hauptfälle und acht zusätzliche Grenzen: 2.254 Hauptassertions, 6.988 PPC-/14.985 ARM-Schritte. Eine separate eigene Register-Halfword-Erweiterung besteht 18 Fälle/32 Assertions; alte Engines bleiben bytegleich. Fünf lesende Spezialreviews prüfen die Kette. Zwei erste Runnerfehler sind mit Quellständen erhalten; ein Reviewbefund verschärfte die Kontrolle ungültiger Formen. Keine v7-/10-MHz-/5900-MHz- oder RF-Wirkung daraus ableiten. Alte C/Images/Belege, 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; keine Hardware, Netzwerkanfrage oder Push. [Nachbau und Grenzen](CISCO-RF-REQUEST.md).

## Offline-Arbeitsstand 3.318: bedingte RF-Callbackkante und Parameterbank

Installationsstore E0=59EC, RF-Aufruf und bedingter Parameterpfad zum aktuellen303D6 sind konkret gebunden. Der Consumer und das Selektorblatt laufen mit ausdrücklich synthetischen RAM-Tabellen bis vor dem ersten Store; vorherige Callbackhelfer bleiben unbetreten. Ein Installations-/Dispatchszenario,54 Blattfälle und72 Consumerfälle bestehen mit553 Assertions/5963 ARM-Schritten. Installation setzt den Selektor zugleich0. Sucherschöpfung verwendet Folgebytes; dies ist kein Bounds- oder Abweisungsnachweis.

Fünf lesende Spezialreviews prüfen Quelle, Tabellenoracles und Aussagegrenzen. Mirror D35A1E88 und Apply-State D35557F0 sind weiterhin verschiedene Datenquellen; Chan-/BW-Loggertext ist kein Callback oder MHz-Nachweis. Alte C/Engines/Images/Belege,256 Exportsnapshots und60 Gesamtcheckpoints erhalten. Keine Hardware, Netzwerkanfrage oder Push. [Nachbau und Grenzen](RF-PARAMETER-CALLBACK.md).

## Offline-Arbeitsstand 3.319: Pendingmaske und bedingter Handler

Die niedrige Meldung20h ist an Pendingwort2D0E8, dessen Übernahme/Löschung und Handler4E58 gebunden. Separate RAM-Fragmente prüfen OR, alte/neue Masken und echte Gate-Rücksprünge; aktive Wege stoppen vor MMIO. 40 Maskenszenarien, sechs Gatefälle und eine späte Injektion bestehen mit476 Assertions/1182 ARM-Schritten. Gleiche Bits koaleszieren rechnerisch; IRQ-/Wake-/Wait-/Atomizitäts- oder Requestidentitätsbeweise folgen daraus nicht.

Fünf lesende Spezialreviews prüfen die Kette. Korrekte Thumbziele26BED/26BA5 sind numerisch gebunden, Calls bleiben unbetreten. Kein durchgehender20h→RF-Apply-Nachweis. Alte C/Engines/Images/Belege und60 Gesamtcheckpoints erhalten, keine Hardware, Netzwerkanfrage oder Push. [Nachbau und Grenzen](COMMAND-NOTIFICATION.md).

## Offline-Arbeitsstand 3.320: hoher Handoff und 40-Byte-Kopie

Die hohe Übergabe ist als Ready-/Argument-/Datenkante gebunden: D3555A92 undD35E9EB0, danach getrennt gestartete Kopie40BytesD35A1E88→D34F1AAC. Die niedrige20h-Meldung ist ein anderer Pfad. Fünf Gates, zwei Argumentpräfixe,16 unveränderliche Kopien und fünf sequenzielle Quelländerungen bestehen mit339 Hauptassertions/692 Originalschritten. Die eigene enge IA-Blockerweiterung besteht32 Fälle/64 Assertions; alte Engines bleiben bytegleich.

Ready wird vor dem ersten Load gelöscht;16+16+8Bytes werden kopiert, Zeiger enden+32. Geladene Registerbytes bleiben bei kontrollierten Änderungen alt, ohne Race-/IRQ-/DMA-Behauptung. Fünf lesende Spezialreviews prüfen Quelle und Grenzen. Kopieziel und Apply-Context bleiben unverbunden; keine RF-/MHz-/Passiv-/Taktfunktion. Alte Belege und60 Gesamtcheckpoints erhalten; keine Hardware, Netzwerkanfrage oder Push. [Nachbau](MIRROR-HANDOFF.md).

## Offline-Arbeitsstand 3.321: konkrete Apply-Argumentherkunft

Der vollständige Callerpräfix ab D302A1F4 bindet den Tabellenread vor Flagtests, die 400h-/80h-Priorität, Kandidaten aus C+1C/S+28, den Wortvergleich vor dem Bytestore und die tatsächliche Rücklese S+4/S+35 vor dem BLX. Stopps bleiben A3E4, erster Logger oder Applyentry; kein Funktionsrücklauf. 80 Hauptfälle, 13 Hilfsfälle und ein fehlender Slot bestehen mit 959 Assertions / 4.172 Originalschritten. Separate eigene Opcodeerweiterung MVN/SXTH/LDRSH: 88 Fälle / 158 Assertions; alte Engine bytegleich.

Fünf lesende Spezialreviews prüfen Herkunft und Nebenwirkungen. G-Dateianfang ist kein Livewert; normale Inkrementgrenze 7FFEh→7FFFh, kein FFFF-Wrap erreichbar. Frühe S-/G-Stores und Wort-/Byteasymmetrie belegen keine atomare Paarveröffentlichung oder Generation. Mirror K→Context C und RF-Wirkung bleiben offen. Alte Belege und 60 Gesamtcheckpoints erhalten, keine Hardware, Netzwerkanfrage oder Push. [Nachbau](APPLY-PARAMETERS.md).

## Offline-Arbeitsstand 3.322: Contextbereiche und lokaler Listenrücklauf

Ein reiner C-Linker bildet zwölf Knoten im nominal vom A-Workerbereich getrennten Ursprungsbereich. Zwölf Pops und Pushs stellen die Linktopologie wieder her, behalten jedoch C+0Ch=1. Vollständige Initialisierung, Freigabe und Livezugehörigkeit sind nicht bewiesen. Ein separates Workerfragment bindet das signierte Minimum von A29/K7 an A28 und erreicht bei negativem Ergebnis den echten C44C-Listenrücklauf bis EE08; andere Pfade bleiben davor begrenzt.

Ein Poolzyklus und 50 Clampfälle bestehen mit 520 Hauptassertions / 1.018 Originalschritten. Separate eigene LDRSB-Ergänzung: 40 Fälle / 70 Assertions; alte Engine bytegleich. Der Review ergänzte zwei statische A-Geometriebereiche und sieben Anker; Erstbeleg mit 511 Assertions und Runnerbytes bleibt erhalten. Fünf lesende Reviews prüfen getrennte Regionen, gültige Listeninvarianten und Herkunftsgrenzen. Kein K→C-/RF-/MHz-/Capturebesitzbeweis. Alte Belege und 60 Gesamtcheckpoints erhalten, keine Hardware, Netzwerkanfrage oder Push. [Nachbau](CONTEXT-DOMAINS.md).

## Fortschritte künftig festhalten

Für jeden abgeschlossenen Meilenstein überprüfbare Belege ergänzen, den aktuellen Status aktualisieren und einen eigenen Commit erstellen. Modelltests, Hardwaretests und offene Annahmen getrennt ausweisen. Alte Belege und fehlgeschlagene Versuche nicht überschreiben.


## Arbeitsstand 3.323: Contextquellen und Online-Primaerrecherche

87 Konstruktorfaelle und 50 frisch gestartete fruehe Apply-Lookups bestehen mit 1.175 Assertions / 2.325 Original-Modellschritten. Record/Tabelle/Index gelangen tatsaechlich ueber die gerade konstruierten C-Felder zum Q-Zeiger. Mode0 endet nach dem ersten Indexstore, Mode1/2 vor weiterer Konstruktion; Nullkopf und Gate0 bleiben getrennt. H+24 wird nicht entnommen. C+1C ist gemappt, unveraendert und ungelesen, S/G/Q-Daten sind ungemappt. Keine vollstaendige Initialisierung, K-zu-C-, Lease-, Cache-/DMA- oder RF-Freigabe. [Details](CONTEXT-SOURCES.md).

Fuenf lesende Fachreviews; vier unabhaengige Modellwiederholungen. Alle alten C-/Engine-/Imagebytes, 256 Exporte, 60 Gesamtcheckpoints sowie elf unveraenderliche Dateien und vier historische Dokumentversionen aus3.322 erhalten. Kein neuer Gesamtcheckpoint oder nativer AP-Test.

Neu ausdruecklich erlaubte Online-Recherche: primaerer mwlwifi-Code unterscheidet das10-MHz-Makro vom tatsaechlichen20/40/80/160-Switch. Cisco dokumentiert2702-Sniffer und einen autonomen IOS-Captureexport. Konkretes Image, Exportformat, passiver Zustand und5900MHz/10MHz sind damit noch nicht nachgewiesen. [Quellen und Grenzen](ONLINE-RF-SOURCES.md). Keine Hardware, COM15, Uebertragung, Neustart oder Push.


## Arbeitsstand 3.324: Ursprüngliche Profilquellen

Die Originalrohpaare 2400000/2500000 und 4900000/5900000 sind bis Auswahlbyte30352, Pointer/Count im 56-Byte-Frame, echter Kopie nach W und frischem Prefix gebunden. Drei Paddingbytes bleiben Startbytes; 14 Quellreads und 14 Zielstores sind exakt geprüft, Kopierzeiger+48. Der getrennte Builder nach unbekannten Helfern liest Originalpaare und kopierten Revisionswert. B0 schreibt vier Original-Q-Pointer mit Dateiwörtern Q+C=0/1/2/3; B3 endet vor seinem weiteren Zweig. Zahlen und Q-Wörter bleiben ohne belegte Einheit oder RF-Wirkung. [Details](PROFILE-SOURCES.md).

24 Auswahlfälle, zwölf Kopien/Prefixe, 32 Builder-/Publikationsfälle und sechs Publikationskontrollen: 570 Assertions / 3272 Originalschritte. Zweites Paar und Publikationseingang sind explizite Harnessvorgaben. Nextstore vor Headstore ist kein atomarer Besitzvertrag; Selbstlink und Nullnode sind nur Modellkontrollen. Labelhashes belegen Stringanwesenheit, keine Offsetzuordnung. Keine vollständige Schleife, Helferrückkehr, C-/K-/Apply-/Lease-/Cache-/DMA-/RF-/Passiv-/MHz-/Taktfreigabe.

Fünf lesende Reviews; bestehende Engines/C/Images, neun unveränderliche Dateien plus vier historische Dokumentversionen aus3.323 sowie alle 256 Exporte und 60 Gesamtcheckpoints erhalten. Kein neuer Gesamtcheckpoint oder nativer AP-Test. Online-Recherche erlaubt, Primärbelege3.323 erhalten, lokales Modell ohne Netzwerk. Keine Hardware/COM15/Transfer/AP-Neustart/Push.


## Arbeitsstand 3.325: Eigener ITS-Rohkopfleser

Separater C-Baustein für das explizite UPER/CDD1.3.1-Profil; sechs Bytes liefern rohe Version/ID/Station-ID und Bodyspanne. 1215 C-CHECKs unter Windows und im PPC-Modell (845058 Schritte); 351 Guardfälle mit 2079 Assertions / 17219 Schritten. Exakte Quellspannen, alle Byteausrichtungen, 48 Feldbits, Alias/Angrenzen, Ausgabeguards und ABI geprüft. Windows-Erfolg0/Zählexit1215/Exitkontrolle17, keine Compilerwarnungen oder ungebundenen ELF-Symbole.

24 Testkompositionen verwenden die tatsächlichen Appbytes der vollständigen neuen Scratchkopie (Data/QoS, FCS, BTP-A/B, App0/6/9). App0 bleibt GN-erfolgreich und wird nur vom Kopfleser als TRUNCATED behandelt; App6/9 liefern Body0/3. Alte Decoder/Replaydateien unverändert. Keine automatische Erkennung oder CAM-/DENM-/Body-/Identitäts-/Signaturprüfung. [Vertrag und Nachbau](ITS-PDU-HEADER.md).

Eigenes Test-ELF mit79092Byte gesichert, kein AP-Bootimage. Buildbeleg vor Dokumentupdates erhalten; frische Erhaltung danach separat. Sieben unveränderliche Dateien plus vier historische Dokumentversionen aus3.324, alle256 Exporte und60 Gesamtcheckpoints erhalten. Fünf lesende Reviews. Online-Primärquellen genutzt; Build/Modell ohne Netzwerk. Neue Dwell-kHz-Originaltexte noch nicht mit Radio-Tune-Feldern verbunden; Rohwerte ohne belegte Einheit. Keine Hardware/COM15/Transfer/Neustart/Push, kein nativer AP-Test oder RF-/Lease-/DMA-/MHz-/Taktnachweis.


## Arbeitsstand 3.326: Radio-Validator und echte Rechenhelfer

Die bislang nur gehashten Rollentexte sind nun an ursprüngliche Feldreads und Diagnoseargumente gebunden. Unsigned Bounds und Spannenlimit werden getrennt vom Schritt-/Restabschnitt ausgeführt. 26FD4/270C8 sind A32-Einstiege; Quotient, Rest, Wrapperstack und Rückkehr stammen aus Originalinstruktionen. Der Original-Nullteilerpfad wird gesondert geprüft, ohne mathematische Division durch null.

630 Bounds-, 480 Divisions-, 80 Schritt- und zwei Füllpräfixfälle bestehen mit5746 Assertions/34858 Schritten. Separate LSR-/MUL-Erweiterung:374 eigene Opcodefälle/1012 Assertions. Der unabhängige Review fand eine unzulässig akzeptierte LDR/STR-Shiftform; enger Bit4-Guard und gemappte Gegenfälle beheben sie. Vorherige Modulbytes bleiben erhalten. Eine erste falsche Erwartung zum r2-Endpointer im unaligned Füllpräfix ist korrigiert; Erstfehler und Runnerbytes bleiben ebenfalls erhalten. Das echte Füllziel ist D10048FC, nicht der andere Callort D30438FC.

Die statische Dwell-Spur verbindet Produzent,72-Byte-Kopierargumente, Dispatcher und Wrapper+4 mit dem registrierten Callback. Eine zusammenhängend ausgeführte Allokations-/Kopier-/Loggerkette und J=T sind daraus nicht abgeleitet. Physische Einheit, RF,5900MHz/10MHz und Sampletakt bleiben offen. [Nachbau und Grenzen](RADIO-VALIDATOR.md).

Fünf lesende Fachreviews. Alle älteren Belege,14 unveränderliche Dateien plus vier historische Dokumentversionen aus3.325,256 Exporte und60 Gesamtcheckpoints erhalten. Keine Änderung alter C-/Engine-/Imagebytes oder native AP-Ausführung. Online-Primärrecherche erlaubt; Modellprogramme ohne Netzwerk. Kein COM15, Transfer, Neustart oder Push.


## Arbeitsstand 3.327: Nutzbares Offline-Replay mit Rohkopf

Neuer separater Adapter und CLI verknüpfen die bestehenden Modelle nur bei ausdrücklich deklariertem UPER/CDD-Profil. Ein privater Record speist das alte frische Replay; eine zweite eigene Appkopie aus derselben Snapshotspanne wird gegen Grenzen, Recordhash und den tatsächlichen Scratch-Appdigest abgeglichen. Alte Replayausgabe vollständig unverändert eingebettet, neue Rohansicht und Modellbudgets getrennt. Beide eigenen Modell-ELFs plus synthetisches Beispiel im Repository vorhanden. [Beispielaufruf](REPLAY-PDU.md).

19 Erfolge,43 erwartete Abweisungen und neun CLI-Fälle mit196 Assertions. Die19 positiven Ketten summieren66248 Snapshot-/988 PDU-Schritte; zusätzliche alte Vergleichsläufe und CLI-Aufrufe sind nicht darin enthalten. App0..5 bleiben GN-erfolgreich und ergeben erst am Rohkopf Trunkierung. Profile werden nicht aus Ports oder Version/ID gewählt. Kein CAM-/Body-/Authentizitätsnachweis.

Zwei konkrete Reviewbefunde am neuen SharedBuffer-Gate behoben: fremde JavaScript-Kontexte umgingen instanceof; eine eigene buffer-Eigenschaft konnte anschließend den Backingstore verdecken. Der gebundene intrinsische Getter und native Brandtest weisen diese Fälle jetzt vor Kopie ab, ohne eigene Getter auszuführen. Beide Vorstände, Ersttestscript und Erstbericht erhalten. Alte3.311-Dateien bleiben bytegleich und behalten ihre damalige direkte API-Grenze.

Fünf lesende Fachreviews; kein neuer Compilerbuild, keine C-/Engineänderung. Testbericht mit damaligen Dokumenthashes unverändert, frische Erhaltung nach Dokumentupdates separat. Alle16 unveränderlichen Dateien plus vier historischen Dokumentversionen aus3.326,256 Exporte und60 Checkpoints erhalten. Kein AP-Test, COM15, Transfer, Neustart oder Push. Online-Primärrecherche erlaubt, Modell-/CLI-Tests ohne Netzwerk; RF/5900MHz/10MHz/Sampletakt/Livebesitz weiterhin offen.


## Arbeitsstand 3.328: Gemeinsamer Offline-C-Gesamttest

Alle sechs bestehenden C-Selbsttests gemeinsam gelinkt und über einen neuen echten C-Einstieg sequenziell ausgeführt. Die zwölf alten Decoder-/Test-C-Dateien bleiben bytegleich und getrennte Translation Units. Eigene Teilzähler erfassen14132/2085/1019/2247/447/1215, Summe21145 bestehende synthetische CHECKs; keine neuen unabhängigen Testfälle behauptet. Windows-Erfolg0/Zählexit21145/Exitkontrolle17, keine Compilerdiagnostik.

PPC-Modell zweimal im selben Memoryobjekt ohne Host-BSS-Reset:je7620068 Hauptschritte und52 Queryschritte. Alle sechs echten Suiteein-/austritte samt Teilstatus/Zähler/ABI beobachtet;73 Struktur-/Endbyteassertions. Größte SP-Absenkung2336Byte, kein vollständiger Schreibfootprint.29 zusätzliche mod16-Abgleiche gespeicherter Aufruf-/Minimumwerte. Endbyte-/Guardoracles sind keine Store-Whitelist. Fehlerzweige des Koordinators bleiben statisch geprüft; beliebige Reihenfolge/Parallelität/Reentranz nicht abgeleitet. [Nachbau und Belege](OFFLINE-COMBINED.md).

Eigener ELF116816Byte gesichert; Code44476ByteRX,Konstanten96ByteRO und65676ByteRW-NOBITS (GNmaximum65580 plusResults96), getrennt vonStack/Resultat.26 Sourcebindungen und keine benannten undefinierten Symbole. Reiner Offline-Testweg ohne AP-Startup/UART/MSR/Bootmonitor. Keine neue native AP-Ausführung.

Fünf lesende Reviews. Buildbericht mit damaligen laufenden Dokumenthashes erhalten; frische Erhaltung danach separat. Alle18 unveränderlichen Dateien plus vier historische Dokumentversionen aus3.327,256 Exporte und60 Gesamtcheckpoints erhalten. Online-Recherche erlaubt; Build/Tests ohne Netzwerk. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. RF/5900MHz/10MHz/physischerSampletakt/Livebesitz bleiben offen.


## Arbeitsstand 3.329: Tatsächliche Replay-Eingabebytes sichern

Die Offline-Replay-CLI übernimmt Eingabebytes jetzt ohne eigene Konvertierungs-, Iterator- oder Längenhaken. Ein reproduzierter `valueOf()`-Fehler in 3.327 konnte einen anderen Record einschleusen; die neue Version 3.329 weist den Gegenfall korrekt ab. Direkter Standardprototyp, native Byteview-/SharedBuffer-Prüfung und intrinsische Kopie sichern die Quelle vor Optionsgettern. Veränderte Prototypen werden ausdrücklich abgewiesen.

19 bisherige Positive, 25 Importfälle, 54 erwartete Abweisungen und neun CLI-Fälle: **242 Assertions**. 35 erfasste erfolgreiche Ketten ergeben 94.168 Snapshot-/1.820 PDU-Modellschritte; abgewiesene Importfälle überlappen die Abweisungsgruppe. Alte Fehlerreproduktion und Quellstände bleiben erhalten. [Vertrag und Nachbau](REPLAY-IMPORT.md).

Elf unveränderliche Dateien plus vier historische Dokumentversionen aus 3.328, alle 256 Exporte und 60 Checkpoints erhalten. Keine C-/Engine-/Imageänderung oder native AP-Ausführung. Online-Recherche erlaubt, lokale Tests ohne Netzwerk. Kein COM15, Transfer, Neustart oder Push. Letzter nativer AP-Test 3.298, Original-Recovery 3.299b; RF/5900 MHz/10 MHz/Sampletakt und Livebesitz bleiben offen.


## Arbeitsstand 3.330: Verbundener Radio-Validator bis zur Publikation

Der Original-Radio-Validator läuft vom Eintritt DBFC durch Bounds, G-Normalisierung, echte Quotienten-/Resthelfer, Schritt- und signierte Gainprüfung bis zur Headpublikation und zum unbetretenen Logger. **43 Pfadfälle, 423 Assertions, 14.319 Original-Modellschritte** bestehen. Frühe G-Stores und ihre Erhaltung bei späteren Diagnosen sind exakt geprüft; Wiederverwendung prüft nur 32-Bit-Produktgleichheit. Bewusst korrumpierte G-Vorgaben bleiben als synthetische Grenzen gekennzeichnet.

Zwei Handoffs mit je drei getrennten eigenen RAMobjekten erhalten die echten G-/Headbytes zwischen frischen CPU-Einstiegen. Kein Logger-/Funktionsrücklauf oder kontinuierlicher realer Aufruf bewiesen. Builderwerte 320/1/1 und Gain 0/10240 sind separat statisch gebunden, vollständige T-/G-/Headwerte synthetisch. Neue Klasse verbindet nur vorhandene RSB-/Divisionssemantik; alte Engines bleiben bytegleich. [Vertrag und Nachbau](RADIO-CHAIN.md).

Die erste falsche Oracle erwartete zusätzliche G-Stores auch ohne Halbierung; Originalzweig und korrigierter Schlusslauf sind getrennt belegt, Erstfehler und drei Quellstände erhalten. 16 unveränderliche Dateien plus vier historische Dokumentversionen aus 3.329, alle 256 Exporte und 60 Checkpoints erhalten. Kein C-/Imagebuild, AP-Test, COM15, Transfer, Neustart oder Push. Online-Recherche erlaubt, Modelle ohne Netzwerk. Echter Empfang, 5900 MHz / 10 MHz, physischer Sampletakt und Livebesitz bleiben offen; letzter nativer AP-Test 3.298, vollständige Recovery 3.299b.


## Arbeitsstand 3.331: Echte Profilbytes an den Radio-Validator übergeben

Der B0-Profilbuilder läuft durchgehend von D3028438 bis D3028694: Ratenbytes 320/1/1, Originalpaar-Bounds, Schritt 1000/Fehler 0, Templatepointer und signed16-Gain 0/10240 entstehen aus Originalinstruktionen. Ein getrennter CPU-Kontext führt anschließend die echten vier Callerinstruktionen ab D302870C aus und übergibt denselben unveränderten Record im selben eigenen RAM an den Validator. **32 Fälle, 901 Assertions und 13.184 Original-Modellschritte** bestehen; acht Positivfälle publizieren, je acht Kontrollen erreichen Diagnose 3Bh/2Bh/37h.

W-Konfiguration, Boardbyte, Allokationsergebnis T, Paariteration sowie G/Head/Stack bleiben eigene Vorgaben. Der Abschnitt 8694..870C einschließlich Helfer D10046BC bleibt unbetreten; sein Erhalt der Recordbytes ist nicht bewiesen. Ohne Gainabschnitt sind die gleichen A5A5-Startwerte eine gezielte Abbruchkontrolle. Zwei weitere Kontrollen mutieren ausdrücklich E beziehungsweise Err. Kein vollständiger Funktionsrücklauf, wirksamer RF-Zustand oder physischer Einheitenbeweis. [Vertrag und Nachbau](PROFILE-TO-RADIO.md).

Vorentwurf, reproduzierter Abbruch und erste falsche Pointeroracle bleiben separat erhalten. Alle 14 unveränderlichen 3.330-Dateien und vier historischen Dokumentversionen sind gebunden; alle 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Fünf lesende Spezialreviews. Keine alte Engine-/C-/Imageänderung oder native AP-Ausführung. Lokale Tests ohne Netzwerk; Online-Primärrecherche weiterhin erlaubt. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b; echter Empfang bei 5900 MHz / 10 MHz, DMA, Livebesitz und Sampletakt bleiben offen.


## Hardwarebeobachtung3.332: Serielle Rückmeldungen, Bestandsaufnahme offen

COM15 lässt sich mit9600Baud/8N1 öffnen. Nach anfänglich leerer Leitung wurden der Start des Original-IOS15.3(3)JK8b, eine bestandene Image-Integritätsprüfung und Up-Ereignisse beider Funkinterfaces beobachtet. Der AP meldet wiederholt erfolglose WLC-Suche. Vier begrenzte Sitzungen erhielten keinen authentifizierten EXEC-Prompt; keine IOS-Statusabfrage wurde abgeschlossen. Alle eigenen Ports sind geschlossen. Dies ist eine unvollständige Bestandsaufnahme, kein Empfangstest.

Keine Firmwareübertragung, kein angeforderter AP-Neustart und keine RF-/Konfigurationsänderung. Bootursache unbekannt. Der letzte vollständige eigene native Test bleibt3.298 mitRecovery3.299b; aktuelle Original-BOOT-/Image-MD5-/Konfigurationswerte sind noch nicht frisch abgefragt. Serienmeldungen undRadio-up belegen weder Funkframes noch5900MHz/10MHz, passiven Zustand oder Sampletakt. Entwicklungsstand3.331 mit32Fällen/901Assertions bleibt unverändert. [Nachweis](SERIAL-INVENTORY.md).


## Entwicklungsstand3.333: EigeneFrameexporte und durchgehenderRAM-Builder

Eigene C-Exporter erzeugen jetzt das bestehende OTSH-v1 und standardisierte PCAPNG-Dateien aus explizit exklusiven Kopien. Eine echte C-Komposition verbindet OTSH-Ausgabe, unveränderten Reader, Snapshotparse/Vollkopie und PCAPNG; ein neuer Hostreader übernimmt daraus vollständige MAC-Frames. Als gesichert deklarierte GN-Daten, Managementframes und absichtlich schlechte FCS werden unverändert exportiert. Das ist ein funktionsfähiger Offline-Datenpfad, noch keine Gewinnung echter Funkframes.

OTSH:526.799 C-CHECKs Windows/PPC; PCAPNG:1.708 C-CHECKs Windows/PPC und188 zusätzlicheGuardfälle. Exportkette:7Positive/15Negative,264Assertions,72C-Aufrufe. Hostreader:283Assertions/211erwarteteAbweisungen. Original-RAM-Builder:32Fälle/624Assertions/21.120Schritte nun durchgehend mit echtem6Byte-Kopierhelper-Rücklauf; engeOpcodekontrolle1.082Fälle/5.357Assertions. Neuer RX-View-Nachlauf:72Fälle/1.171Assertions, keinePayloadkopie.

Der normale Cisco-Pfad trennt Header beiD+62 und Körper beiD+80. D+80 allein ist keine belegte vollständige MPDU. Exklusivität, Frameformat und FCS bleiben explizite Aufrufervoraussetzungen. RF-Anwendung, alleTX/ACK/CTS/Beacon-Sperren,5900MHz/10MHz, echtePayloadkopie/DMA und OpenTraffic-Serverzustellung bleiben unbewiesen. Kein neuer AP-Boot, Firmwaretransfer, RF-Eingriff oder Push. Der interaktive COM15-Dialog ist nach3.332 noch offen; alle eigenen Ports sind geschlossen. [Details](EXCLUSIVE-FRAME-EXPORT.md).


## Integration 3.334–3.336: Transport, Plattformvorbereitung und Originalpfade

Eigener C-Export und Stream-Sink sind bis durch den vorhandenen eigenen UART-Assembler im PPC-Modell verbunden. Ein generischer Hostexport verarbeitet vollständige PCAPNG-Frames und kann sie per MQTT 3.1.1/TLS an ein ausdrücklich konfiguriertes Ziel senden. Standard ist die lokale Vorschau. Alle MQTT-Verbindungstests verwenden ausschließlich lokale Testserver; die korrigierte CA-Vorprüfung besteht 150 Assertions mit 37 Loopbackfällen. QoS0-Schreibabschluss bestätigt keine Brokerzustellung.

Für den nativen Ethernetpfad liegen ein eigener QEF-Format-/CRC-Prüfer und ein FMan-TX-Deskriptorformatter vor: 684 beziehungsweise 464 C-CHECKs je Windows/PPC, zusätzlich gezielte Produktionsfälle. Der Formatter schreibt ausschließlich Offline-RAM und setzt READY nicht. Die archivierten Produktions-ELFs enthalten eigene Implementierungen; QEF-Testbinaries mit öffentlicher NXP-Referenz bleiben im privaten Buildbereich. Sniffer- und RF-Analysen grenzen ursprüngliche Daten- und Softwarecodepfade weiter ein, einschließlich eines bedingten Vierbyte-Copys vom bisherigen Paketende.

Echter Empfang, vollständige Sendeunterdrückung, 5900 MHz bei 10 MHz, RX-Pufferbesitz/Cache/DMA, native Ethernetinitialisierung und Zustellung echter Pakete an OpenTraffic bleiben offen. Die neuen ELFs sind keine installierbaren AP-Bootimages. Es gab keinen AP-Zugriff, Firmwaretransfer, Neustart, öffentlichen Brokerkontakt oder Push. Originale und alte Checkpoints werden bytegenau erhalten. [Umfang, Nachbau und Grenzen](OFFLINE-TRANSPORT-3.336.md).

Zwei unabhängige Reviews fanden korrigierbare Grenzen: ungültige CA-PEM-Blöcke wurden vor einem Verbindungsversuch nicht strikt abgewiesen; die neue Zertifikatsprüfung weist sie vollständig vor Netzwerkzugriff ab. Eine SNAP-Aussage lag hinter dem tatsächlichen Modellstopp; Beschreibung und Beleg sind auf den ausgeführten Bereich begrenzt. Erstquellen und alte Berichte bleiben separat erhalten.


## Arbeitsstand 3.337: Fortlaufender Stream und begrenzte Originalpfade

Der neue Hostdecoder verarbeitet fortlaufende PCAPNG-Daten mit begrenztem Blockpuffer statt wachsender Framehistorie. 1.259 Assertions und ein Lauf über 17.860.752 Byte/153.972 Frames bestehen; ein im unabhängigen Review gefundener Promise-Randfall ist korrigiert. Der Decoder ist die Grundlage für die fortlaufende Weiterleitung, noch kein nativer UART- oder Funkempfänger.

Die ursprüngliche Softwaredivision 80/Contextindex und ihr erster Multiplikationsconsumer sind enger gebunden. Daraus folgt keine physische Kanalbreite. Weitere RX-Statusrouten und FMan-/MAC-/MDIO-Plattformadressen sind nachvollziehbar eingegrenzt; Live-Pufferbesitz, konkrete PHY-/Cache-/DMA-Werte und sämtliche Sendesperren bleiben offen. Eine historische MMIO-Handtranskription ist ausdrücklich korrigiert: Read1B118 adressiert8000A3F0. Historische Dateien bleiben unverändert erhalten.

Kein AP-Zugriff, Firmwaretransfer, Neustart, öffentlicher Brokerkontakt oder Push. Echter Empfang bei 5900 MHz/10 MHz, eine installierbare funktionsfähige Empfängerfirmware und echte OpenTraffic-Zustellung sind weiterhin nicht nachgewiesen. [Code, Benutzung und Grenzen](CONTINUOUS-STREAM-3.337.md).


## Integration 3.338–3.340: Fortlaufender Hosttransport und native Grenzen

Der fortlaufende Hostpfad hat 18.102.060 Byte PCAPNG-Eingabe verarbeitet; am lokalen TLS-/MQTT-Testserver wurden 133.665 synthetische Frames geprüft. Queue, Backpressure und korrigierte Partialdeadline sind unabhängig geprüft. Standard ist die Vorschau; es gibt keinen voreingestellten öffentlichen Broker. QoS0-Schreibabschluss ist keine Zustellbestätigung durch OpenTraffic.

Die native Analyse bindet weitere Status-/Ring-/MAC-/PHY-Pfade. Der Snifferstatus beeinflusst ein konkretes MAC-Registeroperandbit; ein anderer ursprünglicher Writer kann es wieder löschen. Bitbedeutung und alle TX-/ACK-/CTS-/Beacon-Sperren sind weiterhin ungeklärt. Getrennte RAM-Modellabschnitte ersetzen weder DMA-Ausführung noch Live-Pufferbesitz.

Es gibt weiterhin keine installierbare funktionsfähige Empfängerfirmware und keinen Nachweis echter Cisco-ITS-G5-Pakete bei 5900 MHz/10 MHz. Kein AP-Zugriff, Firmwaretransfer, Neustart oder Push. Originale und frühere Checkpoints bleiben erhalten. [Umfang, API und native Grenzen](CONTINUOUS-RELAY-3.340.md).


## Arbeitsstand 3.341: Externe Referenzen und Fortsetzungsgrenzen

Zusatzstand 3.341 prüft zwei öffentliche CAM-Beispieldateien gegen unveränderte C-Parser. Ihre Ethernetcontainer bleiben unverändert; das enge GN-Profil weist sie korrekt ab. Zehn separate PDU-Headeroperationen sind unter explizitem Aufruferschema geprüft. Die neue statische RF-Aufrufanalyse klärt weitere Grenzen, keinen vollständigen TX-Sperrvertrag. Für den nächsten echten Funknachweis sind Angaben zur verfügbaren Prüfumgebung angefragt. [Fortsetzungsstand und notwendige Nachweise](RESUME-3.341.md).

47 GN-C-Aufrufe liefern10×HOPS−306 beziehungsweise37×VERSION−302;10 getrennte Headeraufrufe liefern nur freigegebene rohe Headerfelder. Keine GN→PDU-Erfolgskette, keine Capturebyte-/Identitätsausgabe,0TLS-Aufrufe. Weitere RF-Aufrufgrenzen mit54statischenAssertions gebunden. Hardware-, Sendeunterdrückungs-, Frequenz-/Breiten- und Live-DMA-Nachweise bleiben offen.


## Eigener nativer ARM-Statusbaustein und unabhängige ISA-Prüfung3.342–3.343

Eigener freestanding C-Decoder für exklusive ARM-RX-Statuskopien ergänzt. Windows/PPC bestehen je92 C-CHECKs;41 Original-ARM/C-Paare und14 zusätzliche C-Schutzfälle bestehen795 Assertions. Der unveränderte Cortex-A5-Zielbuild führt in Unicorns Cortex-A7-Softwaremodell16 Fälle mit247 Assertions und2.511 Instruktionsereignissen aus; ein unabhängiger Neubau reproduziert alle Ergebnisse bis auf den Zeitstempel exakt. Das bestätigt Softwareverhalten, keinen A5-/Cisco-/DMA-/Funkempfang. ARM-Statusslot und Hosttokenring bleiben getrennte Schnittstellen.

258 statische A32-Buildprüfungen; zusätzlicher unabhängiger C-/A32-Review. Das Testwerkzeug wird aus einem gepinnten lokalen offiziellen Wheel ausschließlich in einen neuen privaten Projektordner entpackt:13 identische Dateien,107 unabhängige Stagingassertions einschließlich Abweisungen. Keine Installation oder globale Sicherheitsänderung. Alle60 Gesamtcheckpoints und256 Exporte bleiben erhalten, Originaldateien unverändert. [Vertrag und Belege](ARM-RX-STATUS-3.343.md).


## Nativer MPDU-Koordinator und echte C-Byteweiterleitung3.344

Der neue freestanding C-Koordinator verbindet eine ausdrücklich vollständige, exklusive MPDU-Kopie mit optionaler ITS-/GN-Analyse, PCAPNG und dem typisierten Stream-Sink. Analysefehler filtern keine Rohframes. Ganze Kapazitäten und Aliase werden vor Schreibzugriffen geprüft; bei Sinkfehler bleibt der bestätigte Prefix getrennt vom vollständig vorbereiteten Record.

126 C-CHECKs jeWindows/PPC,40 Produktionsfälle/278 Assertions/54.453 PPC-Schritte; unabhängig zehn weitere Calls/293 Assertions/51.034 Schritte. Der genaue Storeaudit prüft28 unterschiedliche Resultwortadressen. Drei synthetische C-Ausgaben mit476 PCAPNG-/242 MPDUbytes bestehen56 Hostassertions und erreichen drei lokale TLS-/MQTT-Sitzungen bytegleich; unabhängiger Wiederholungslauf bis auf Zeitstempel identisch.79 bestätigte Prefixbytes sind kein vollständiger160-Byte-Record. Beide C-Testharnessfehler und die separate Sitzungszähler-Oraclekorrektur bleiben erhalten; alte Produktionsdateien und Engines unverändert. [Details](NATIVE-MPDU-INGRESS-3.344.md).

Die15 neuen öffentlichen Primärquellenbindungen trennen8864/8964-Dispatch, Radar-Monitoring und bereits entschlüsselte Host-Monitorklone.10MHz und5900MHz sind im geprüften Hostpfad nicht implementiert; daraus wird keine Hardware-Unmöglichkeit abgeleitet. Vollständiger RX-Provider, Livebesitz/Cache/DMA, physische TX-Sperren und echter Funk-/OpenTraffic-Erfolg bleiben offen. Alle60 Checkpoints/256 Exporte bleiben erhalten. Der343-Upload ist separat bestätigt; Originalfirmware, private Protokolle und lokale Vendorwerkzeuge wurden nicht übertragen.


## Native GN-/PDU-Feldverarbeitung und begründete Kopiergrenzen3.345–3.347

Neue eigene C-Bausteine verarbeiten GN-SHB-Beobachtungen und den ausdrücklich gewählten ITS-PDU-Header. Die native Komposition ruft beide Decoder im selben CPU-Kontext auf und schreibt ihre92 Ergebnisbytes erst nach beiden Erfolgen. Rohe Hop-Felder bleiben erhalten; Abweichungen vom bisherigen1/1-Senderprofil werden gekennzeichnet. Alte Parser und Transportmodule bleiben unverändert.

GN-Beobachter:50 C-CHECKs jeWindows/PPC,35 Produktionsfälle/218 Assertions/2526 Schritte; unabhängig13 Calls/161 Assertions/1476 Schritte. Komposition:31 C-CHECKs jeWindows/PPC,28 Produktionsfälle/302 Assertions/4622 Schritte; unabhängig8 Calls/145 Assertions/1520 Schritte. Im tatsächlichen347-Corpus laufen47 Kompositionsaufrufe mit47 GN-/10 PDU-Eintritten im selben CPU-Kontext;10 Erfolge und37 Versionsabweisungen,336 Assertions, unabhängig exakt außerZeitstempel. Keine GN-Normalisierung, künstlichen80211-Header, Capture-/Positions-/StationID-Ausgaben oder Body-/Authentizitätsbehauptungen. [Native API und Nachbau](NATIVE-GN-PDU-3.347.md).

Ursprüngliche Softwareverträge:10 Kopierfälle/184 Assertions/6641 Schritte, zusätzliche unabhängige3 Guards/25 Assertions/85 Schritte,144 statische Allokatorchecks. Unabhängige PPC-ISA-Probe80 Assertions/sechs Fälle sowie256 LLVM-Wortvergleiche; begrenzte Phasen sind keine volle Copyhelperausführung. Sniffer-Provenienz87 Fälle/556 Assertions/1739 Schritte plus statische ARM-Originbindung, keine RF-/FCS-Herkunftsfreigabe. Der neue Ausgabegrenzenwächter verhindert Original-/Assembler-/Cacheausgaben in einem beim frischen Clone ungeschützten Buildverzeichnis; frühere eigene Runner/Fehlerbelege bleiben erhalten. Alle60 Gesamtcheckpoints und256 Exporte erhalten, Originale unverändert.


## Native Empfangsdiagnostik im MPDU-Ausgabepfad 3.348

Der neue eigene C-Koordinator verbindet vollständige exklusive MPDU-Kopien mit der GN-/PDU-Empfangsdiagnostik und der bestehenden PCAPNG-/Stream-Ausgabe. Analysefehler filtern keine Rohdaten. Volle äußere Kapazitäten werden vor Analyse, Stores und Callbacks geprüft; 140 Ergebnisbytes werden erst nach der beendeten Transferstufe geschrieben. Je 52 C-CHECKs unter Windows und im PPC-Modell sowie 25 Produktionsfälle mit 277 Assertions bestehen. Elf unabhängige Aufrufe bestehen 333 Assertions. Der direkte Vergleich mit 3.344 liefert beim gleichen synthetischen RHL1/MHL10-Frame exakt dieselben 164 Callbackbytes und ergänzt die neue GN-/PDU-Diagnostik. Drei Produktionsbuilds sind bytegleich. Die 500 tatsächlichen C-Callbackbytes von drei Sections durchlaufen den bestehenden Hostdecoder; der 167-Byte-Teilrecord bleibt unvollständig. Testaufbauten und korrigierte API-/Buffer-/Adressoracles sind bewahrt, Produktions-C blieb unverändert. [Code, Ergebnisse und Grenzen](NATIVE-MPDU-RX-PDU-3.348.md). Echte Cisco-RX-Kopie mit FCS/QoS, Backing-Lebensdauer und Cache/DMA sowie RX-erhaltende vollständige Sendeunterdrückung und physische 5900 MHz/10 MHz bleiben unbewiesen. Die geprüften Scan-/CAC-/Antennen-/Fertigungsalternativen liefern keinen ausreichenden Steuervertrag. Der konkrete OpenTraffic-Backendvertrag ist weiterhin angefragt. Kein neuer AP-/COM15-Zugriff, Transfer, Neustart oder OpenTraffic-Zustellnachweis; das eigene ELF ist kein AP-Bootimage.


## Native Paketverarbeitung bis OpenTraffic und Diagnoseimage 3.349–3.353

Der neue freestanding C-Pfad verarbeitet eine vollständige exklusive MPDU über GN-SHB und den rohen 24-Byte-LPV bis zum OpenTraffic-v2-JSON-Punkt. Quellzuordnung, Unixzeit, Positionsverfügbarkeit und Genauigkeit müssen ausdrücklich vom Aufrufer vorliegen. Fehlende Angaben erzeugen keinen Punkt. Die Rohdatenweiterleitung 3.348 bleibt erhalten. Die neuen Bausteine bestehen je 69, 97 und 23 C-CHECKs unter Windows und im PPC-Modell. Drei unabhängige Prüfungen mit jeweils zwölf Produktionsaufrufen bestehen 227, 447 und 229 Assertions. Das reproduzierbare eigene Diagnosebootimage umfasst insgesamt 241 synthetische C-CHECKs; neun Bootmodellfälle bestehen. Es wurde noch nicht auf dem AP ausgeführt. Die unabhängig gefundenen Alignment- und Funktionsprototypfehler wurden korrigiert; vorherige Quellen und Fehlerbelege bleiben separat erhalten. [Quellen, Nachbau und Ergebnisse](NATIVE-OPENTRAFFIC-3.353.md).

Die umfassende Benutzerfreigabe für COM15, Firmwareübertragung, Neustarts und sämtliche AP-Hardwareänderungen liegt vor. Drei begrenzte Konsolenversuche empfangen Cisco-Meldungen, erreichen aber keinen vollständigen authentifizierten Bedienprompt; keine IOS-Abfrage wurde abgeschlossen. COM15 ist geschlossen und für die angefragte persönliche Konsolenaktivierung frei. Kein Transfer, Neustart oder neuer nativer Boot fand statt; der aktuelle Originalzustand ist nicht frisch bestätigt. Echter Cisco-MPDU-Provider, stabile Pufferlebensdauer und Cache/DMA, vollständige RX-erhaltende TX-/ACK-/CTS-/Beacon-Unterdrückung sowie physischer Empfang bei 5900 MHz/10 MHz bleiben unbewiesen. AP und Konsole sind vorhanden; geeignete HF-Isolation und Messeinrichtung sind nicht bestätigt. Der OpenTraffic-Reporter-Quellvertrag ist gebunden, eine laufende Zielinstanz und tatsächliche Zustellung sind nicht verifiziert. Das Projekt ist kein funktionsfähiger Funkempfänger. Alle 60 Checkpoints und 256 Exporte bleiben bytegenau erhalten.


## Konsolenzugang und Diagnoseauswertung 3.354

COM15 ist erneut als bekannter ATEN-Anschluss und in der aktuellen seriellen Geräteliste bestätigt. Zwei neue begrenzte Sitzungen liefern zuerst ein isoliertes IPv4-Fragment und danach frische Cisco-CAPWAP-Meldungen, aber keinen vollständigen Bedienprompt: null abgeschlossene IOS-Abfragen. Der einmalige Abbruch-/Neuzeichnenversuch sendete XON, Ctrl-C und Ctrl-R ohne Return. Beide Sitzungen sind beendet; eine manuelle Beobachtung der Tastaturbedienbarkeit ist angefragt. Zwei neue reine JS-Auswerter unterscheiden Konsolenzustände und den 75-Byte-Diagnoseframe des unveränderten Images 3.353. Konsolen-Tests: 88 Fälle/846 Assertions, unabhängig 25.182 Assertions. Frame-Tests: 127 benannte Fälle/922 Assertions, unabhängig 384 Fälle/2.598 Assertions. Beide portablen eigenen Testaufrufe sind tatsächlich bestanden. Die gespeicherten echten Negativaufnahmen ergeben weder Promptkandidat noch Diagnoseframe; die Replayläufe öffnen keinen Port. Die umfassende Hardwarefreigabe gilt weiter. Ein frischer Originalzustands-/Backupnachweis und ein nutzbarer Konsolenprompt fehlen. Es gab keinen Firmwaretransfer, Neustart oder neuen nativen Diagnoseboot. Das bestehende 241-Check-Image 3.353 bleibt bytegleich und ist kein funktionsfähiger Funkempfänger. Vollständige Sendeunterdrückung bei erhaltenem RX, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. [Quellen, Testaufrufe und Grenzen](CONSOLE-DIAG-3.354.md).


## Nativer Pipelinetest und Original-Recovery 3.355

Das unveränderte eigene Diagnoseimage 3.353 wurde jetzt tatsächlich auf dem Cisco AIR-CAP2702I-E-K9 ausgeführt: 241 synthetische C-Prüfungen mit Statuswerten 0 und Zählern 52/69/97/23, ein vollständiger eigener 75-Byte-Frame und frische Rückkehr zum Bootmonitor. Die 20.480-Byte-Datei wurde über 160 CRC16-XMODEM-Blöcke übertragen und im Original-IOS mit MD5 604997f2bc0b735386a324b6b48d21dd bestätigt. Der vollständige Reset zum Original-IOS JK8b ist abgeschlossen. Nach der zusätzlichen nurlesenden Funkstatusaufnahme bestätigen zwölf neue Befehlsantworten nochmals Originalidentität, alle sechs BOOT-Werte, die drei eigenen Image-MD5s, leere config.txt, fehlende Startup-Konfiguration, beide Funkinterfaces up/up, ursprüngliche Debugflags, ausgeschaltete lokale CLI-Freigabe und Terminal 24/80. User EXEC und geschlossener Port sind bestätigt. Die 22.165-Byte-Running-Konfiguration blieb semantisch erhalten: nur Kopfzeitstempel und fünf nachweislich gleichwertige Kennwortkodierungen unterscheiden sich; keine Konfigurationsrückspielung oder Startup-Speicherung war nötig.

Der neue reine XMODEM-Paketencoder besteht 1.390 Autoren- und 1.381 unabhängige Assertions mit je 335 Paketen; er führt keine Übertragung oder Hardwareaktion aus. Der echte eigene Frame und die numerische Hardwarekette sind unabhängig geprüft. Private Konfigurationsinhalte und Rohaufnahmen blieben beim Hauptagenten; andere Agenten prüften diese Dateien nur über Größe/Hashes sowie das Vergleichsverfahren mit öffentlichen synthetischen Beispielen. Fehlgeschlagene serielle Automationsphasen behalten ihren Fehlerstatus; die abschließende Original-Recovery ist separat belegt. Das Image ist eine auf dem AP geprüfte Softwarediagnose. Ein einsatzfähiger Funkempfänger ist noch nicht vorhanden. Vollständiger echter MPDU-Provider mit Pufferbesitz und Cache/DMA, RX-erhaltende vollständige Sendeunterdrückung, geeignete HF-Testbedingungen, physischer 5900-MHz-/10-MHz-Empfang und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die nurlesenden IOS-Anzeigen 2412 MHz/20 MHz und 5300 MHz/40 MHz sind keine HF-Messung; die zweite große Controllerantwort ist ausdrücklich unvollständig. [Belege und Wiederholungsablauf](NATIVE-HARDWARE-3.355.md).


## Reale Cache-Leseprobe, produktiver Hostpfad und engere Treiberverträge 3.356

Der neue produktive Hostpfad verarbeitet lokale PCAPNG-Frames über den unveränderten C-Konverter als importfreies WebAssembly und schreibt dessen tatsächliche JSON-Bytes als NDJSON. Quellkennung, Unixzeit, Positionsverfügbarkeit und Genauigkeit bleiben ausdrücklich vorgegebene Policy. Autoren- und unabhängige Tests sowie ein eigener CLI-Integrationslauf bestehen; es wird kein Netzwerkziel erfunden. [Nutzung und Softwarebeleg](PCAPNG-OTV2-CLI.md).

Die neue eigene Cache-Leseprobe wurde auf dem AP ausgeführt: 896 Byte, sieben bestätigte CRC16-XMODEM-Blöcke, ein vollständiger eigener 43-Byte-Frame und Rückkehr zum Bootmonitor. L1CSR0=00010000 und L1CSR1=00010001 bedeuten bei Enablemaske1 Daten-L1 aus und Instruktions-L1 an im übernommenen Bootkontext. Das ist keine Aussage über laufendes IOS, WIMG/TLB oder DMA-Kohärenz. Der Nachbau aus den eigenen Repoquellen erzeugt bytegleiches Image und ELF. [Cache-Diagnose, Nachbau und Recovery](NATIVE-CACHE-STATUS-3.356.md).

Die getrennte Original-Recovery ist vollständig geprüft: erwartetes IOS und alle sechs BOOT-Werte, alte und neue Diagnose-MD5s, ursprüngliche Funkinterfaces, Debugflags, Terminal24/80, eingeschränkte CLI, User EXEC und geschlossener Port. Die vollständige 22.165-Byte-Konfiguration wurde gegen den AP-Dateihash rekonstruiert; nur Kopfzeit und fünf gleichwertige Zugangsdatenkodierungen unterscheiden sich. Der erste Automatikbeleg behält seinen Prompt-Timeoutstatus. Physische Beobachtung und private Konfigurationsprüfung führte root aus; andere Agenten prüften eigene Frames, Bild-/Quellpins und kuratierte Metadaten.

Die neue statische Treiberprüfung trennt Runtime-Commandsender und BootROM-Upload, begrenzt einen künftigen Transfer auf BLOCKS_DONE/PENDING_MODE vor A5 und benennt frische Quittungen sowie DMA-Besitz ausdrücklich als offene Liveverträge. Die RX-Geometrie braucht zusätzliche QoS- und Scatter-Fallbackbedingungen; P48+8 ist noch kein gefüllter MPDU-/FCS-Nachweis. Es wurde dafür keine generische MMIO-Hülle als fertiger Treiber ausgegeben. [Konkrete Treibergrenzen](RADIO-DRIVER-GAPS-3.356.md).

**Ein einsatzfähiger ITS-G5-Empfänger ist weiterhin nicht vorhanden.** Vollständiger nativer RX-Provider, stabile Puffer-/Cache-/DMA-Verträge, vollständige RX-erhaltende Sendeunterdrückung, geeigneter HF-Aufbau, physischer Empfang bei 5900 MHz/10 MHz und tatsächliche OpenTraffic-Zustellung bleiben unbewiesen. Die umfassende Hardware- und private GitHub-Freigabe gilt; experimentelle Funkänderungen bleiben an TX-Sperrnachweis und geeignete Testbedingungen gebunden.

Der geprüfte Vorgänger 3.355 ist im bestehenden privaten Entwurfs-PR mit 1.155 bytegleichen Serverblobs bestätigt; main blieb erhalten. [Uploadbeleg 3.355](../evidence/github-publication-3.355.json). Alle 60 Checkpoints, 256 Exporte und eingefrorenen Belege bleiben erhalten.


## Weiterentwicklung3.357 – eigener Transferkern und reproduzierbare ARM-Daten

Der neue eigene BootROM-Transport besitzt getrennte vorgefüllte Slots, einen Commit vor der Zeigerpublikation und ein konservatives Terminal-ACK-Profil. Sein konkreter PPC-Adapter bleibt im Standardbuild gesperrt und wurde nicht auf dem AP ausgeführt. Der öffentliche Nachbau besteht je 230 C-Prüfungen unter Windows und im PPC-Modell; neue Quellen und alle drei Produktions-ELFs sind unabhängig geprüft. Feste MMIO-Werte oder Callerflags werden dadurch nicht zu gemessenen DMA-/RF-Verträgen.

Ein neuer eigener ARM-ELF→8006-/Daten-C-Generator schließt die reproduzierbare Bildvorbereitung ohne den alten monolithischen Hostmain. Der 1.624-Byte-Referenzcontainer aus 1.252 Byte eigenem ARM-Code ist bytegleich. 199 gezielte Prüfungen mit neun echten C-Plan/Stage-Aufrufen und ein getrennter unabhängiger Review mit 476 Prüfungen und sieben Windows-C-Kompositionen bestehen. Der Generator startet keinen ARM-Code, keinen Adapter und erzeugt kein MZIP. [Integration und Nachbau](BOOTROM-OWNED-3.357.md).

Am laufenden Original-IOS wurde die begrenzte CPU-RAM-Beobachtung aufgebaut. Beide Radiomaskenpaare wurden zunächst als null gelesen; der positive Storebefehl änderte Radio1 auf Trace2/Print0, Radio0 blieb null. Die zuerst gescheiterte Antwortzuordnung und die getrennte vollständige Rückstellung bleiben getrennte Belege. Beide Maskenpaare und die globalen Gates sind wieder null; Originalprüfsummen, beide Interfaces up/up, ursprüngliche Debugflags, Terminal24/80, CLI-Sperre, User EXEC und Portschluss sind bestätigt. Es gab keinen Neustart, Firmwaretransfer oder experimentellen RF-Parameterwechsel. Der beprobte Ringzustand lieferte keinen RX-Tracefortschrittsnachweis; Paketheader und -körper wurden nicht ausgelesen. [Kuratierter CPU-Hardwarebeleg](../evidence/ios-cpu-rx-observer-3.357.json).

Der bereits vorhandene native MIDR-Wert413FC090 benennt Cortex-A9r3p0. Frühere A5-Compilerziele und das A7-Softwaremodell identifizieren keine andere gemessene CPU; der Uploadmodus0xA5 bleibt davon getrennt. [CPU-Zuordnung](../evidence/radio-cpu-identity-3.357.json).

**Eine installierbare, nachweislich empfangende ITS-G5-Firmware ist weiterhin nicht vorhanden.** Vollständige RX-erhaltende TX-Unterdrückung, geeignete HF-Testbedingungen, physischer5900-MHz-/10-MHz-Empfang, voller MPDU-/FCS-/Puffer-/Cache-/DMA-Vertrag und tatsächliche OpenTraffic-Zustellung sind unbewiesen. Die vorhandene Freigabe für AP/COM15/Transfer/Neustart und den geprüften privaten GitHub-Upload gilt weiter; sie ersetzt weder den TX-Nachweis noch die HF-Testbedingungen. Angaben zur vorhandenen HF-Testausrüstung sind angefragt und noch nicht beantwortet.

Alle 60 Checkpoints, 256 Exporte und eingefrorenen Vorgänger bleiben erhalten. Die Erhaltung pinnt das3.356-Manifest d8d2c2c4… im Commit cbe63b5… mit25 unveränderlichen Dateien und vier historischen Dokumentständen. Neue Arbeit und Cachedateien bleiben im Projekt; Rohkonsole, Konfigurationen, Zugangsdaten und Cisco-Originalfirmware bleiben privat.


## Native CPU-Diagnose und RX-Done-Metadaten 3.358

Das neue eigene9.344B-Image wurde über73CRC16-Blöcke übertragen und besteht auf dem AP230synthetischeC-Prüfungen, den real gelinkten Standardsperrcode−1810, einen vollständigen51B-Frame und die Monitorrückkehr. NeueS/C/LD, öffentlicherBuilder und unabhängigerELF-/Payload-/MZIP-Neubau sind geprüft. Die erste Automationsphase bleibt wegen anschließendemIOS-Prompttimeout fehlgeschlagen; separate vollständigeOriginal-Recovery mit31Abfragen und privaterKonfigurationssemantik besteht.448ausgelesene Snapshotbytes plus gepinnteBasis und Ganzdatei-MD5 belegen die exakte22165B-Nachherdatei; Kopfzeit und fünf gleichwertige Zugangsdatenkodierungen sind die einzigen Unterschiede. Originale/BOOT bleiben erhalten, CLIoff/TTY24_80/UserEXEC/COMclosed bestätigt.

Neue RX-Metadaten vor diesemNeustart:27Vierbyteaufrufe/108B unter49Phasenabfragen, Hook→N→B/E/Q und256×4-Ring/Index108. Keine Ringzelle, kein IOMEM-Backing, keineToken-/Paketfolge; der vorherige begrenzteFehlstopp bleibt separat. NeueSourceprüfungen klären Pool-Ref16 und bedingtesStartupmapping, lassen echte gefüllteSpannen/P48+8/aktivenIOS-TLB/MAS7/Cache/DMA offen. Pendingpublikation belegt keine globaleTX-Sperre. Korrigierte ARM-Byteoffset-/signierteADDI-Befunde sind unabhängig bestätigt, Erstfassungen erhalten.

Kein Radio-BootROM-/RF-/5900MHz-/10MHz-/ITS-G5-/OpenTraffic-Erfolg. [Nachbau, Installation der Diagnose und Recovery](NATIVE-CORE-RX-3.358.md). Sämtliche60Checkpoints/256Exporte und eingefrorenen Vorgänger erhalten; eigeneprüfbareArbeitfür bestehendenprivatenDraftPR, keineOriginalfirmware/Rohkonsole/Konfigurationen/Secrets.

## Offline-CAM/PHY/CS8 und lokale OpenTraffic-Komposition 3.359

Nach ausdrücklicher Fortsetzung mit allen sechs Agenten wurde die pausierte eigene Softwarekette abgeschlossen: neues synthetisches108B-CAM-Paket mit unveränderter26B-CAM, tatsächlicherGR-Generatorlauf4461Samples/35688CF32B und getrennterMatchedRX104B. Der unabhängigeNode-Decoder liefert vor und nach8922B-CS8-Konversion jeweils ohne vorgegebenePayload dieselben108B mit gültigerFCS. Der tatsächlichePeer prüft18976Bedingungen einschließlich aller8922Komponenten. Die bereits vor derPause ausgeführten beidenUPER-Codecs wurden nicht erneut gestartet.

Die unabhängig dekodiertenBytes durchlaufen anschließend184B-PCAPNG und den unverändertenC/WASM-CLIpfad: einC-Aufruf, einvollständiger106B-NDJSON-Punkt mit explizit simuliertenZeit-/Quell-/Genauigkeitswerten,EOF undexakteHashes bestätigt. UnabhängigerTransportreview36/14Quellkontrollen und46Actualchecks. NeuerNode-Nachprüfer besteht72Prüfungen mit13bytegleichen eigenenQuell-/Daten-Snapshots; er regeneriert keinenGR-Burst. [Nachprüfung und Grenzen](OFFLINE-CAM-PHY-3.359.md), [kuratierter Beleg](../evidence/offline-cam-phy-3.359.json).

302Pausendateien neu gehasht, keineAbweichung;60Checkpoints/256Exporte sowieOriginale/Pausen-/Fehlerstände unverändert. KeinAP-/HackRF-/COM15-Zugriff, keineAussendung. NativerRX-/DMA-/Cache-/Puffervertrag, vollständigeRX-erhaltendeTX-Sperre, geeigneteHF-Bedingungen, physischer5900MHz/10MHz-Empfang und realeOpenTraffic-Zustellung weiteroffen. Nach ausdrücklicher Freigabe wurde3.359 in den bestehenden öffentlichen PR1 übertragen: Head c8219b75a1571c71fa310e9b030bffffae97700a, offen/draft; main unverändert, Fast-Forward, kein Merge/Force-Push/Sichtbarkeitswechsel. Details: [Veröffentlichungsstand](PUBLICATION.md).

## Statischer Original-IOS-TLB-Schreibervertrag 3.360

416B Originalfunktion FILE005404CC..0054066B, 104Instruktionsanker und256symbolische Ausgabebits binden MAS0–MAS3 für zwei lokale Selectorpfade. Selector0 setzt MAS1=0 und MAS2/3 auf Seitenmasken von E/P; Selector1 setzt MAS1 aus V/IPROT+TSIZE und packt begrenzte F-Bits in MAS2/3. MAS7 wird in dieser Routine nicht gelesen, geschrieben oder wiederhergestellt. F-Bits4..7 bleiben Scratch. Ein erster Suchlauf wurde wegen nicht getrennter AA=0- und AA=1-Sprungzieladressen korrigiert; der bytegleiche Erstbericht bleibt erhalten. Korrigierter Scan: relative Ziele in FILE-Einheiten, absolute Ziele in VA-Einheiten; weiter null direkte Sprungrefs im begrenzten aligned-IText-Bereich, null ausgerichtete Pointerliterale und null LIS+ADDI/ORI-Paare im angegebenen Fenster. Das schließt andere Adressbildung, externe/erzeugte Codes oder indirekte Liveaufrufe nicht aus. STWU-Backchainstore am neuen SP+0 ist im korrigierten ABI-Inventar enthalten. Peer prüft 23 Korrekturchecks, 113 Pins/Anker, 224 unabhängige Maskenvergleiche über128F-Werte. [Befund](TLB-WRITER-3.360.md), [kuratierter Beleg](../evidence/tlb-writer-contract-3.360.json).

Null-Deskriptorpfad führt Diagnosecallees aus und kehrt in die Deskriptorbehandlung zurück; keine sichere lokale Ablehnung. Keine CPU-/Hardwareausführung, Builds, COM15 oder alte Suiten. Kein aktueller IOS-TLB/MAS7-/PhysRAM-/Cache-/DMA-/Besitznachweis. Firmware bleibt kein nachgewiesener RF-Empfänger.

## Statische Producer-/Requestgrenze 3.362

Zusätzlicher ARM-Pfad bindet `Obj+0x2C` als numerisches Zielwort an `192A4`. Mode-0-Anfrage: W0=`u16[Frame+60]`, G=`u16[state+2E]`, W1=`W0>G?500:W0`, R=`(W1+3)&~3`, N=`R>G?500:R`, N als u16 in A+0. Das ist Anforderungslänge, kein tatsächlicher Schreibumfang; 500 ist Ersatzwert, keine Füllung. 65 Assertions/48 Wortanker/8 Range-/8 Target-Bindungen; unabhängiger Peer 27Checks, sechs Vorgängerpins, neun gemeinsame Wortanker und 30 gespeicherte Mode0-Fälle. 8B ARM-Statusslot, 4B HostDone-Tokenpublikation und geschützter W+8-Längenpfad bleiben verschiedene Domänen. Kein vollständiger Producer→Completion→FilledEnd-Nachweis für denselben ungeschützten RX-Frame bis E+8. [Grenze und Belege](RX-PRODUCER-BOUNDARY-3.362.md), [kuratierter Beleg](../evidence/rx-producer-boundary-3.362.json).

## Statischer RX-Kopierpfad und offene Enderweiterung 3.361

Neuer privater Quellbefund bindet den echten Copyhelper FILE01DF7D90..01DF7EB7: 296B und74Instruktionen, vier Load→Store-Schleifen mit Byte/Halfword/Word und exakten Resten. Kein Tail-Fill oder FCS-Store. Normaler Bodyrequest ist P48+8; `[E,E+8)` bleibt ungebunden als tatsächlich gefüllte Quelle. Vor Scatterentscheidung wird separat ein2B-Prefix aus Desc+24, bei Null ausDesc+28 gelesen; beide erfordern bereits gefüllte lesbare Quelle. Fallback ändert Quellgeometrie; ein statisches Beispiel bindet6B Differenz. 119 neue Assertions/105 Anker/8 Targets/4skalare Beispiele. Unabhängiger Peer: 25 Grenzchecks bestanden, Autorbericht 105 Anker/9 Fenster bestätigt.

Headercopy clamp=min(Hdesc,C), aber der Caller rückt um ungekürztes Hdesc vor und setzt Remaining=u16(C−Hdesc). Die schon im3.356-Vertrag nötige Bedingung Hdesc≤C wird lokal nicht allgemein gebunden. Ein Beispiel S300/Hdesc300/C256 ergibt nach Copy256 Rest65492; ausdrücklich kein Liveinput oder gemessener Gerätefehler. L=65535+8→u16 7 ist ebenfalls nur Breitenrechnung. Aktueller Geräteproducer, gefüllte/stabile Spannen, Ownership, IOS-Mapping, Cache/DMA, FCS, TX-Sperre und Funk bleiben offen. [Bericht und Grenzen](RX-COPY-TAIL-3.361.md), [Beleg](../evidence/rx-copy-tail-contract-3.361.json).
