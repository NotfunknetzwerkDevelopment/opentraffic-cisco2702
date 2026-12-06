# Bandbreiten-Softwarecodes und Registerconsumer – 3.336

Der neue Nachbau bindet den Softwarewert `LE32[30164]` an konkrete ursprüngliche Registeroperanden und einen auswählenden Tabellenpfad. Ein ursprünglicher Formatcaller nennt das vorgelagerte Feld `S+35` ausdrücklich `BW`. **Eine physische 10-MHz-Bandbreite, ein Sampletakt oder eine Decimation ist damit weiterhin nicht nachgewiesen.** Die LO-Rechnung aus [3.335](RF-NUMERICS-3.335.md) bleibt davon getrennt.

Der neue [Consumer-Runner](../src/analysis/check_rf_bandwidth_consumers_3_336.mjs) besteht mit **414 Fällen, 2836 Assertions und 9753 Original-Modellschritten**. Er verwendet unverändert die vorhandene A32RadioMath-Klasse. 374 direkte Fälle enden vor einem gesperrten Registerstore; 26 direkte Fälle kehren ohne einen solchen Store zurück. Zehn weitere Fälle binden Callbackregistrierung und zusätzliche Tabellenauswahl; vier Fälle binden die tatsächlichen Argumentpositionen des BW-Formatcallers.

Alle Zahlen und Offsets sind hexadezimal, wenn nicht ausdrücklich als Rechenwerte bezeichnet. Der ursprüngliche ARM-Recordstream bleibt auf SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89` und sämtliche Record-CRCs gebunden. Keine Hardware, kein MMIO-Mapping, keine eingesetzte Helferrückgabe.

## Writer und tatsächliche weitere Übergabe

Die Statebasis des niedrigen Radiozweigs ist `300A0`: `+C4=30164`, `+C8=30168`. Der bekannte Applyrumpf `D1004D0C` ordnet seinem zweiten Argument die folgenden Softwarecodes zu:

| Zweites Applyargument, dezimal | Store nach `30164`, dezimal | Store nach `30168` in diesem Zweig |
| --- | --- | --- |
| 0 | 4 | kein Store |
| 1 | 1 | 1 |
| 2 | 0 | kein Store |
| 3 | 2 | kein Store |

Das zweite Feld wird im Applyrumpf für die anderen Fälle nicht automatisch gelöscht. Sein Wert ist daher keine allgemein gültige abgeleitete Funktion des ersten Felds. Die separate Initialisierung `A57C/A58C` schreibt beide Felder auf 0. Der weitere Konfigurationszweig `7854..7914` liest Byte `303D7` und setzt unter anderem für Eingabecodes 4/3/0/6 die C4-Codes 3/2/0/4. Im letzten Zweig setzt Eingabecode 1 C4/C8 auf 1/1; andere dort ankommende Eingaben setzen C4/C8 auf 1/0. Die Werte erhalten hier keine MHz-Einheit.

Im späteren Originalaufruf `1FF58` wird C4 bei `20030` nach r7 gelesen. `200E0` liest C8 nach r3. Der tatsächliche BL bei `200E4` ruft `1EA88` mit folgenden Argumenten auf:

```text
r0 = State+F4, ausgewählte Kennung
r1 = State+C0, Bandcode
r2 = State+C4
r3 = State+C8
```

`1EA88` enthält zunächst Kennungsarithmetik. Statisch aus seinen Originalzweigen und Sprungtabellen gebunden sind bei Bandcode 1 beispielsweise C4=1: 36/40→38 und C4=4: 36/40/44/48→42, jeweils dezimal. Das ist ein Hinweis auf unterschiedliche Softwaregeometrien. Daraus folgt kein physisch gemessener Kanal oder Sampletakt. Für den anderen Bandzweig beeinflusst C8 die Arithmetik bei nichtnulligem C4. Die Sprungtabellen dieses Geometriehelpers sind in diesem neuen Consumer-Nachbau gehasht, aber nicht zusätzlich emuliert.

## Kurzer State→Registeroperandenpfad

Der Nachbau steigt separat bei `1F8C0` mit einem eigenen State ein. Im vollständigen Originalaufruf wird diese Funktion bei `200C4` erreicht; vorher liegen bereits andere Hardwareoperationen. Der neue Lauf behauptet deshalb keinen durchgehenden Applystart oder gültigen Livezustand.

Der Consumer liest C0/C4/F4 und teilweise die Revision bei State+6. Er ruft tatsächlich den Blattwriter `1F8AC` auf. Dessen Adressbildung lautet für den Registerindex i:

```text
Ziel = A0004000 + 4*i
Store-PC = 1F8B8
```

Beispiel mit Bandcode 1 und F4=36, dezimal:

| C4-Softwarecode, dezimal | Tatsächlicher Index | Tatsächlicher Datenwert, dezimal | Gesperrtes Ziel |
| --- | --- | --- | --- |
| 0, 2 oder 3 | `FB` | 194 | `A00043EC` |
| 1 | `FB` | 131 | `A00043EC` |
| 4 | `FB` | 6 | `A00043EC` |

**Codes 0/2/3 werden in diesem Consumer an dieser Grenze gerade nicht unterschieden.** Die Registerfunktion und die physische Bedeutung der Datenwerte bleiben offen. Bei F4=181 und Revisionsvorgabe 1 gelangen C4=1/4 stattdessen zum Index `25E`, Ziel `A0004978`, mit Datenwert 0. Andere getestete Revisionsvorgaben können vor diesem Aufruf tatsächlich zurückkehren.

400 Fälle prüfen zwei Bandcodes, fünf C4-Codes, zwanzig Kennungen an Auswahlgrenzen und zwei Revisionsvorgaben. Der vier Register umfassende Prolog `E92D4038` speichert r3/r4/r5/LR auf 16 Stackbytes. Ganze Stack- und Statebytes, Guards, echte Blattcallargumente, aktiver Frame beziehungsweise tatsächlicher Rücklauf werden geprüft. Jeder versuchte I/O-Store bleibt unausgeführt.

## Originaler Callback und zusätzliche Registertabellen

`21E9C` registriert tatsächlich vier ursprüngliche Funktionen:

| Statefeld | Registrierter Pointer |
| --- | --- |
| +DC | `21D60` |
| +EC | `21D68` |
| +E4 | `21B80` |
| +E8 | `21C88` |

Der Installer läuft im Nachbau mit 13 Instruktionen bis zum echten Rücksprung. Anschließend beginnt ausdrücklich ein **getrennter CPU-Einstieg bei `1F4F0`** im erhaltenen eigenen State. Dieser innere Ausschnitt lädt E8, ruft den ursprünglichen Selector auf und übergibt dessen Rückgabe tatsächlich an den Tabellenwriter `1E2D8`.

Der vorherige gemeinsame Abschnitt `1F4C0..1F4F0`, insbesondere sein Registertabellencall bei `1F4EC`, bleibt unbetreten. Die Werte am inneren Einstieg sind eigene Voraussetzungen; es wurde keine Rückgabe dieses gemeinsamen Calls eingesetzt. Eine gültige Liveauswahl oder die vollständige Radioinitialisierung ist nicht bewiesen.

| Bandcode | C4=0 | C4=1 | C4=2 | C4=3 | C4=4 |
| --- | --- | --- | --- | --- | --- |
| 0 | `2ACE0` | `2AC38` | `2AC34` | `2AC30` | Nullpointer |
| 1 | `2AB88` | `2AAE0` | `2A99C` | `2A998` | `2A9A0` |

Bei den vier Tabellen für Codes 2/3 lautet das erste Wort `00FF00FF`: zwei gelesene Halbwortwerte FF/FF. Der wirkliche Tabellenwriter erkennt dies und kehrt ohne Schreibhelpercall zu `1F510` zurück. Die übrigen nichtnulligen Tabellen erreichen mit ihrem ersten Eintrag den echten Schreibhelper `1DFD4`, Argumente Index `11` und Daten 3. Dieser Helper bleibt unbetreten. Der Nullpointerfall überspringt den Tabellenwriter.

Das Ergebnis ist ausschließlich eine **Leerheitsbeobachtung dieser Zusatztabellen**. Es beweist keine fehlende Unterstützung der Codes und keine bestimmte physische Breite. Gemeinsame Registertabellen, andere Statecallbacks und globale Takt-/Decimationspfade bleiben mögliche unabhängige Consumer. Auch der separat registrierte E4-Selector hat für Codes 2/3 weitere sofortige Terminatoren bei `2B19C/2B1A0`; dieser zweite Callbackpfad ist hier nur statisch nachgesehen, nicht vollständig nachgebaut.

## BW-Label und Q-Metadaten ohne Einheitenübertrag

Der tatsächliche Caller `D3027234..D3027264` lädt `S=D35557F0` und ruft den Formatcallee `D100FD44` auf. Sein ursprünglicher Text bei `D1026170` lautet `CF=%d; BW=%d; Flag=%04X;`, SHA256 einschließlich NUL `3141441b070948cc7200708550188a118b9d58d21afe05ab54575f4937ad67ce`.

Vier Läufe bis vor Calleeentry prüfen r2=LE32[S+4] als CF-Argument, r3=Byte[S+35] als BW-Argument und das Halbwort S+32 als gestapeltes Flagargument. Das bindet die **Softwarebezeichnung BW an dasselbe Feld**, das der frühere Applycaller als zweites Argument weitergibt. Der Formatter bleibt unbetreten; BW hat im Text keine MHz-Einheit.

Die vier ursprünglichen Q-Templates sind ebenfalls gehasht und als Metadaten geprüft:

| Q-Adresse | Erstes Byte, dezimal | Wort Q+C, dezimal | Bekannte spätere Applyzuordnung zu C4 |
| --- | --- | --- | --- |
| `D309C144` | 1 | 0 | 4 |
| `D309C174` | 2 | 1 | 1 |
| `D309C1A4` | 4 | 2 | 0 |
| `D309C1D4` | 8 | 3 | 2 |

Die Folge 1/2/4/8 ist **noch kein ausgeführter Teilungs- oder Decimationsnachweis**. In diesem Stand ist kein Consumer gebunden, der daraus einen physischen Takt einstellt. Insbesondere darf der externe v7-Enumwert 1 mit dessen 10-MHz-Bezeichnung nicht mit einem Cisco-Q-Wort, einem C4-Code oder diesem ersten Byte gleichgesetzt werden.

## Beleg, Korrektur und nächste eng begrenzte Spur

```powershell
node src/analysis/check_rf_bandwidth_consumers_3_336.mjs ../cisco2702-main-8006 -
```

Der [Schlussbeleg](../evidence/rf-bandwidth-consumers-final.3.336.json) bindet zehn Originalbereiche sowie sämtliche verwendeten Modellabhängigkeiten. Runner-SHA256: `1e1ba37c675b223b4785be5faecd524c52550191254a31fb1603c7bba7ad30bb`; Beleg-SHA256: `cae4c5beaddf17ba2ada3271eda71d644d6116de02549da8ad5a2c6b1c6d0ff0`.

Der erste eigene Lauf hatte eine falsche Stackoracle: r3 im ursprünglichen PUSH4038 war übersehen, sodass zwölf statt sechzehn Framebytes erwartet wurden. [Initialquelle](../evidence/rf-bandwidth-consumers-initial-source.3.336.txt) und [Korrekturbeleg](../evidence/rf-bandwidth-consumers-corrections.3.336.json) bleiben erhalten. Der Schlusslauf korrigiert ausschließlich diese eigene Erwartung; Original und vorhandene ISA wurden nicht geändert.

Zusätzliche statische Bereichsbindungen: `7854..7914` SHA256 `c34d70d6ec33f35addb12a3b4a5925bf5e59f924c7395e6653cc184f54521052`; `A570..A59C` SHA256 `cb6cad50527ed838cdb2e890a1eaaa0b85acb1fcaa624401d4210c0f8087176e`.

Ein weiterer konkreter Consumer bei `D100373C..D1003774` übersetzt C4=1→2, C4=4→0, die anderen untersuchten Codes→1 und ruft `D10028D0` mit diesem zweiten Argument auf. Der Zielpräfix verwendet den Wert als Vergleichsschlüssel eines 2Ch-Byte-Cacheeintrags. Das ist zunächst eine weitere Softwarecodierung, kein Clockregisterbeweis. Der Aufrufer enthält zusätzliche Band-/Zustandsbedingungen; diese Kante und die noch fehlenden tatsächlichen Consumer des Q-Erstbytes sind die nächsten begrenzten Kandidaten. Hash `D100373C..D1003784`: `b2b013b984cd0b6ee4461fdd33ffa357a50fda1e649c3d9a15186b0f1eaa71a4`.

Physische Bandbreite, Sampleclock, 5900-MHz-Empfang und sämtliche TX-/AutoACK-/CTS-Sperren bleiben offen. Keine 3.333-/3.334-/3.335-Datei wurde für diese Ergänzung verändert. Alle neuen privaten Proben liegen unter `private/work` im Projekt; kein Hardware-, COM15-, Firmware-, RF-, Neustart- oder Pushzugriff.
