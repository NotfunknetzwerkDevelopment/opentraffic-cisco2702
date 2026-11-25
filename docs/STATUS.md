# Arbeitsstand 3.292: Originalbetrieb bestätigt, Abbruchwächter offline geprüft

**Frischer Recovery-Nachweis 3.289:** Nach dem bestätigten Stromneustart sind Original-BOOT, beide Funkinterfaces up, User EXEC und geschlossener Port erneut geprüft. Das bisherige eigene Image 3.248 ist MD5-gleich. Der neue Nachweis klärt nicht den Erhalt ungespeicherter Änderungen vor Versuch 3.280. [Kuratierte Ergebnisse und Grenzen](ORIGINAL-RECOVERY.md).

Ein separater eigener Dialogwächter beantwortet Speicher- und Reloadfrage getrennt. 1.817 hardwarefreie Fälle und 12.506 Assertions bestanden, einschließlich fragmentierter Eingaben, fremder Prompts, Fragenreihenfolge und Timeout ohne Ausgabe. Er hat keinen Gerätezugriff und ist noch nicht an einen neuen Installer angebunden oder nativ geprüft. Der fehlgeschlagene Installer 3.280 bleibt stillgelegt.

Das neue eigene Image `notfunk-rx-combined-3.277.mzip` ist 6.656 Byte groß. Es kombiniert Snapshotparser und Ringbeschreibungsdecoder. Neun vollständige Modellläufe bestehen mit insgesamt 16.217 synthetischen C-CHECKs sowie den geprüften Fehlerpfaden. [Build und tatsächlicher Versuchsausgang](RX-COMBINED-IMAGE.md).

**Der native Versuch 3.280 war nicht erfolgreich:** Vor einer Dateiübertragung kam eine Frage nach ungespeicherter Konfiguration. Die fehlerhafte Abbruchsequenz Ctrl-C plus CR führte trotzdem zu einem Originalneustart. Das neue Image wurde nicht übertragen oder gestartet. Der Erhalt vorheriger ungespeicherter Laufzeitänderungen ist nicht nachgewiesen. Danach ließ sich zunächst kein vollständiger Konsolenprompt mehr bestätigen; die oben dokumentierte Prüfung 3.289 bestätigt den jetzigen Originalbetrieb. Vor einem weiteren Transfer sind Anbindung und nativer Abbruchnachweis erforderlich.

Aktuelles Inventar: 245 bytegenaue Snapshots. Das kleine Ergänzungspaket 3.283 baut auf dem unveränderten Gesamtarchiv 3.272 auf; die Zahl der eingefrorenen Gesamtcheckpoints bleibt 59. Für 3.292 wurde kein neues Gesamtarchiv erstellt. Letzte bestätigte eigene native AP-Ausführung bleibt 3.255. Ein neuer unabhängiger Review ist offen. Es gibt weiterhin keinen funktionsfähigen RF-Empfänger.

## Letzter eingefrorener Gesamtstand 3.272

Ein neuer eigener C-Decoder liest und prüft die konkrete RX-Ringbeschreibung des normalen Cisco-8006-Startpfads. Die vorher offene Host-/ARM-Parameterzuordnung ist statisch belegt. Der Decoder ist unter Windows nativ und im PPC-Modell geprüft. In diesem Stand gab es keinen AP-Zugriff und keine neue Installation.

| Prüfung | Ergebnis |
| --- | --- |
| Neue Ringbeschreibung | 44-Byte-Snapshot, 2 Ringe mit je 256 Slots und 1024 Byte |
| Statische Host-/ARM-Anker | 20 / 20 |
| Originaler PPC-Storeblock offline | 3 synthetische Fälle, 99 Instruktionsschritte |
| Nativer Windows-C-Selbsttest | 2.085 CHECKs; Zählerbuild mit Exitcode2085 |
| Kompilierter PPC-C-Modelllauf | 1 Lauf, 2.085 CHECKs, 120.098 Schritte |
| Ungerade Modellzugriffe | 0 nach korrigierten Testbytewrites |
| Neue Hardware-/RF-Aktion | keine; Decoder erzeugt oder sendet keine Anfrage |
| Prüfumfang | eigene Quellen-/Artefaktprüfung; neuer unabhängiger Review noch nicht abgeschlossen |

[Ringbeschreibung und Grenzen](RX-LAYOUT.md) · [Eigener C-Decoder](../src/rx/notfunk_rx_layout.c) · [Statische Bindung](../evidence/rx-wire-binding-audit-3.268.json).

Wesentlich sind die Byteordnung der Slotzahl und die verschiedenen Ringenden: PPC speichert den Operanden1 als `00 01`, ARM liest daraus256; ARM verwendet ein inklusives letztes Slotende, PPC ein exklusives Ende. Der Decoder prüft Profil, Header, Bereiche, Ringrelation und Ausgabealias vor der Ausgabe. TX-Felder und tatsächliche Initialisierung werden nicht bestätigt.

Der letzte eigene native AP-Test bleibt 3.255 mit 14.132 synthetischen C-Prüfungen, das letzte lesende Original-IOS-Inventar 3.265. Der neue Baustein löst noch keinen Live-Besitz und keine Cache-/DMA-Synchronisation. Hoher Speicher, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen. **Noch kein funktionsfähiger OpenTraffic-Empfänger.** Alle 58 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.265.md).

## Ergänzender Arbeitsbefund 3.273

Die [Paketlebensdauer](RX-LIFETIME.md) ist weiter eingegrenzt: 42 Originalanker, 69 bestandene Assertions und 235 Schritte in fünf begrenzten PPC-Modellblöcken. Cacheentnahme und Rückgabe arbeiten im untersuchten Pfad in LIFO-Reihenfolge. Vor dem indirekten Entnahmeaufruf ist die Referenz im getesteten Rücklauf noch 0; die aufgerufene Funktion und ihre Wirkung sind offen. Ein veralteter Arrayzeiger allein belegt keinen Besitz. Die RX-Datenadresse wird aus `P+20` und zwei weiteren Größen neu gebildet.

Keine neue AP-Ausführung, keine Ausführung indirekter Originalfunktionen und keine Kohärenzsimulation. Das ist ein eigener fokussierter Modelltest. Die tatsächliche Poolgleichheit, der Live-Kopiervertrag und ein neuer unabhängiger Review bleiben offen. Der letzte eingefrorene Gesamtstand bleibt 3.272 mit 59 Checkpoints; das ergänzte Inventar enthält 211 bytegenaue Snapshots.

## Ergänzender Arbeitsbefund 3.274

Die [Standardfunktionen des Paketpools](RX-POOL-CALLBACKS.md) sind statisch gebunden. Der Konstruktor kopiert neun Tabellenwörter nach `Pool+8`. Unter dieser Belegung führt die Cacheentnahme über `Pool+18` zur ursprünglichen 16-Bit-Referenzerhöhung. Vier Rückläufe zeigen im Modell `1 → 0 → 1`, ohne weitere Änderungen der Paketbytes durch diese Erhöhung. Der Zwischenzustand aus 3.273 ist damit für den Standardpfad erklärt.

36 Instruktionsanker, neun Tabellenwörter und 95 Assertions bei 676 Modellschritten sind geprüft. Es werden getrennte Konstruktorfragmente mit synthetischem Allokationserfolg verwendet. Die Standardfunktion wird nur im Offline-Modell ausgeführt. Tatsächliche Live-Poolwerte, spätere Änderungen, die weitere Rückgabekette, IRQ-/Cache-/DMA-Wirkungen und ein sicherer Kopiervertrag bleiben offen. Kein AP-Zugriff. Aktuelles Inventar: 215 bytegenaue Snapshots; unverändert 59 eingefrorene Checkpoints bis 3.272.

## Ergänzender Arbeitsbefund 3.275

Die [Rückgabe- und Freigabepfade](RX-RETURN-PATHS.md) sind weiter getrennt: Die Standard-Rückgaberoutine erreicht unter den geprüften synthetischen Bedingungen entweder einen Listenaufruf, den Destruktor oder einen optionalen fremden Aufruf. Zwei separate Destruktorblöcke binden die Freigabeargumente `[P+20]−4` und P selbst. Listen- und Freigabefunktionen werden nicht ausgeführt. Unveränderte Zeigerwerte beweisen keine weitere Puffergültigkeit.

110 Assertions bestanden: 40 für 16 eigene ISEL-Fälle, 70 für die Pfadgrenzen. 35 Originalanker und 837 Original-Modellschritte sind gebunden. Die unveränderte Engine 2.69 verwendet eine neue eigene ISEL-Ergänzung. Initiale Globalwerte sind keine Live-Messungen; der Debugschalter ist ausdrücklich synthetisch 0. Vollständige IRQ-/Callback-/Listen-/Freigabekette und unabhängiger Review bleiben offen. Kein AP-Zugriff. Aktuelles Inventar: 220 bytegenaue Snapshots; weiterhin 59 eingefrorene Checkpoints bis 3.272.

## Ergänzender Arbeitsbefund 3.276

Der [Freigabeaufschub](RX-DEFERRED-RELEASE.md) ist vom ursprünglichen Destruktoreinstieg bis zu benannten Grenzen verbunden. Die Standardabfrage prüft eine lokale Stackadresse im registrierten halboffenen Bereich „Interrupt Stack“, kein MSR-/Interruptmaskenbit. Innerhalb wird umgeleitet. Außerhalb kann Paketflag `40000h` zunächst nur `80000h` setzen lassen und zurückkehren; ohne dieses Flag erreichen die geprüften synthetischen Fälle die Daten- oder Paketfreigabegrenze.

44 Instruktionsanker und 84 Assertions bei 702 Original-Modellschritten sind geprüft. Ein Wiederaufruf über die Aufschubliste `Pool+4C` und die generische Vorgabe eines bereits vorhandenen Pools nach `Objekt+16C` sind eingegrenzt. Schutz-/Sperrhelfer, Listenoperationen, Scheduler und tatsächliche Freigabe bleiben unausgeführt. Die konkreten Laufzeitwerte und ein sicherer Live-Kopiervertrag sind weiterhin offen. Kein AP-Zugriff und kein neuer unabhängiger Review. Aktuelles Inventar: 224 bytegenaue Snapshots; unverändert 59 eingefrorene Checkpoints bis 3.272.
