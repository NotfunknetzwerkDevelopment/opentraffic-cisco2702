# Kanaltabelle und unabhängiger Rohfrequenzpfad – Arbeitsnotiz 3.334

Stand: 2. Dezember 2026. Die [Arbeitsnotiz 3.333](RF-PATH-NOTES.md) bleibt unverändert. Neue Untersuchung: Welche Initialisierung der Tabelle `2CA28..2CCE0` ist tatsächlich gebunden, und verhindert eine fehlende Kennung 180 bereits die nachfolgende numerische Tune-Rechnung?

**Befund:** Ein Laufzeitwriter oder Sortierer für sämtliche Suchpositionen ist bisher nicht nachgewiesen. Gleichzeitig existiert ein ursprünglicher Rechenpfad, der bei `State+BC != 0` die dortige Rohzahl direkt übernimmt und `State+F4` nicht liest. Die frühere Lookupausgabe 0 allein beweist deshalb weder einen 5900-MHz-Pfad noch dessen Unmöglichkeit.

Die Untersuchung verwendet ausschließlich den hash- und CRC-geprüften ARM-Recordstream, SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Keine Hardware, MMIO-Ausführung oder Änderung einer eingefrorenen Quelle. Adressen/Offsets sind hexadezimal; Werte in Rechentabellen ausdrücklich dezimal.

## Was im Originalstream initial vorhanden ist

Die vollständige Tabellenregion liegt im Bereich vier aufeinanderfolgender Recordpayloads. Die Indizes sind ab 0 gezählt; Dateioffsets und Payloadlängen sind hier dezimal. Die Headerkennung wird lediglich als Rohwert dokumentiert. Diese Streambytes beweisen noch keinen gemessenen Inhalt nach Hardwarestart oder späterer Initialisierung.

| Record | Dateioffset | Headerwort 0 | Zielbereich, Ende exklusiv | Payloadbytes |
| --- | --- | --- | --- | --- |
| 726 | 197684 | 1 | `2C9AC..2CAA8` | 252 |
| 727 | 197956 | 1 | `2CAA8..2CBA4` | 252 |
| 728 | 198228 | 1 | `2CBA4..2CCA0` | 252 |
| 729 | 198500 | 1 | `2CCA0..2CCE0` | 64 |

Die ersten acht Bytes ab `2CA28` sind vier Halbwortwerte 400 dezimal. Sie sind **kein Frequenz-/Kennungspaar**. Der eigentliche Suchzugriff lautet `LE32[2CA30+8*i]` für den Vergleichswert und `LE32[2CA34+8*i]` für die anschließend gewählte Kennung.

Die Obergrenze wird bei `1FF80` mit **55h = 85 dezimal** gesetzt. Das ist ein inklusiver Index, keine Anzahl: nominell 86 Suchpositionen `i=0..85`. Im gebundenen Dateianfang folgen auf 72 positive Paare 14 Nullpaare. Beispielsweise stehen dort die dezimalen Paare 58250/165, 58450/169, 58850/177 und 59050/181. Ein Paar 59000/180 ist in diesen Bytes nicht enthalten.

Mit genau diesen unveränderlichen Dateianfangsbytes ergab der getrennte RAM-Lookup aus 3.333 für 59000 die Kennung 0. Der Befund erhält seine enge Bedeutung: kein Abweisungsstatus, kein Livezustand, kein gemessener Kanal, keine allgemeine Aussage über die tatsächliche Tabellenvorbedingung. Für positive Eingaben oberhalb geordneter Einträge werden bei der Suche auch die folgenden Nullpositionen relevant.

## Gezielt gesuchte Writer und Reichweite der Suche

Ein Scan von 272.339 verschiedenen ausgerichteten Wörtern der gebundenen ARM-Sparsemap fand folgende unmittelbar verifizierte MOVW-/MOVT-Adressbildungen für die Tabellenbasis:

| Adressbildung | Verwendung im überprüften Abschnitt |
| --- | --- |
| `1F1D0/1F1D4`, r3=`2CA28` | Halbwortread aus dem acht Byte langen Header, abhängig vom Clockcacheindex |
| `1FF88/1FF8C`, r12=`2CA28` | Vergleichswerte während der Lookupsuche |
| `20008/2000C`, r2=`2CA28` | ausgewählte Kennung vor dem Store nach `State+F4` |

Zwei zunächst erfasste weitere Kandidaten bei `8AC4` und `1100C` sind verworfen: Zwischen der passenden niedrigen Konstante und einem späteren MOVT wird das Register neu belegt beziehungsweise eine andere Funktion betreten. Sie bilden keinen Tabellenpointer.

Im gleichen Scan erschien kein vollständiges ausgerichtetes Pointerwort mit einem Wert innerhalb `2CA28..2CCE0`. Es wurde kein Store durch die drei echten Referenzen und kein expliziter Sortierer gefunden. Das ist **kein vollständiger Alias-/Datenflussbeweis**: berechnete Zeiger, andere Adressbildungsformen, indirekte Aufrufe, Kopien größerer Speicherbereiche, Thumbcode, Host-/Bootlader und mögliche spätere Initialisierung sind damit nicht geschlossen. Eine pauschale Behauptung, die 86 Positionen würden sicher aufgefüllt oder sortiert, wäre ebenso unbelegt wie die Behauptung, es gebe keinen weiteren Writer.

## Der getrennte Rohpfad liest nicht die Lookupkennung

Im ursprünglichen weiteren Applyablauf wird `1F140` bei `20194` aufgerufen. Sein früher Pfad ist konkret:

1. `1F144` liest LE32 `[State+BC]`.
2. Ist der Wert ungleich 0, übernimmt die bedingte UXTH-Instruktion bei `1F14C` dessen niedrige 16 Bit nach r12. Der folgende Zweig überspringt die Kennungstabellen für den Nullfall.
3. `1F194` liest `[State+C0]`. Der Headerkoeffizient wird anschließend aus `2CA28` gelesen.
4. Der Originalcode bereitet einen tatsächlichen Aufruf von `D101E188` vor; der BLX bei `1F22C` setzt LR=`1F230`.

16 flüchtige RAM-Proben erreichten diesen Helfereinstieg nach jeweils 35 Instruktionen. Sie benutzen ausdrücklich einen eigenen bereits gültigen Clockcache `[2F08C]=1` und Index 0 oder 1. Beide gebundenen Headerhalbwörter sind 400 dezimal. Die jeweils verwendete Bandkennung und der Statepuffer sind weitere eigene Vorgaben; `State+F4` war auf 0 gesetzt und wurde auf diesem Pfad **nicht gelesen**.

| Rohwert `State+BC`, dezimal | `State+C0` | Tatsächliches r0/r1 | Tatsächliches r2/r3 | Stop/LR |
| --- | --- | --- | --- | --- |
| 59000 | 0 | 3776000 / 0 | 400 / 0 | `D101E188` / `1F230` |
| 59000 | 1 | 1888000 / 0 | 800 / 0 | `D101E188` / `1F230` |
| 124536 = 59000+65536 | 1 | 1888000 / 0 | 800 / 0 | `D101E188` / `1F230` |

Die letzte Zeile zeigt die tatsächliche UXTH-Trunkierung; sie ist kein erlaubter RF-Eingangsbereich. Weitere Proben verwendeten 49000 und 59050. Es wurden keine Helferrückgaben eingesetzt. Der hohe 64-Bit-Rechenhelper wurde nicht betreten, eine physische PLL-/LO-Wirkung nicht gemessen.

Der Prototype kombiniert vorhandene MUL-, LSR- und Register-Halfword-Semantik mit einer flüchtigen engen ASR-Operandbehandlung und dem konkreten ADC-Wort `E0A15001`. Dies ist noch kein archivierter neuer ISA-Runner mit separatem Schlussreview. Die Datenflussbeobachtung darf insbesondere nicht als unabhängiger physischer Frequenz- oder Taktnachweis ausgegeben werden.

Bei noch ungültigem Clockcache führt der Originalzweig vorher zu einem Read aus `80002000` bei `1F1B4`. Dieser I/O-Pfad blieb unbetreten. Die Probe setzt deshalb keine wirkliche Oszillatorkonfiguration oder eine erfolgreiche ursprüngliche Cacheinitialisierung voraus.

## Was damit offen beziehungsweise als nächster Schritt konkret ist

Es ist bislang nicht bewiesen, wie alle 86 Suchpositionen im gültigen Livebetrieb beschaffen sind. Ebenso fehlt ein nachgewiesener Pfad **59000→180** und eine belegte physische 10-MHz-Einstellung. Die Lookupkennung und der nichtnullige Rohwert besitzen jedoch unterschiedliche spätere Consumer. Daher ist eine Kennung 0 aus der bisherigen Tablefixture kein ausreichender Beweis eines RF-Abbruchs.

Die nächste gezielte Kante ist der echte Rechenaufruf `D101E188` aus `1F140` und die spätere Verwendung seiner Resultate, einschließlich der tatsächlichen I/O-Stores und möglicher Ablehnungsbedingungen. Parallel bleibt der Nullfall von `State+BC` über `State+B8`/`State+F4` getrennt zu untersuchen. Ohne diese Bindungen gibt es weiterhin keinen Softwarebeweis, dass RX aktiv bleibt und sämtliche TX-, Beacon-, Probe-, ACK- und CTS-Pfade blockiert sind.

## Bytebindungen für den nächsten Nachbau

| ARM-Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| `1F140..1F230` | `64462abdbe1364db79e15fb8a3cff23f735b469965e838950f6b7518a68383e5` |
| `1FF58..20028` | `f0c71ee1387b5975a704f2cfe58bb76a335acf3b8ed9f2cee212de7ad8206c14` |
| `2CA28..2CCE0` | `9b8ecd38e674cfe332503f99d1f96fd3c1fdc22ff1f7bd01af5d0070d477dad8` |
| `1F194..1F1EC` | `b7ecccf803b6a57e5e3c1cef0c0834099d45417135b968f27272bef23dc72456` |
| `D101E188..D101E1CC`, nur statisch gelesen | `f25d608ce3b43334ec91b851c0ccbe8d2b2fa6d25148d067b04085e4b407402a` |

| Recordpayload | SHA256 |
| --- | --- |
| 726 | `106a79fff244ee14f41744004080c66947712cfdb3c2f60713627268b02efbed` |
| 727 | `161ef7aa3707a58be4be1b8755b6974cffd377c9791ae2f34c05ca36561da303` |
| 728 | `c255a821b9a91510a2d1c713207c51269f28df771592d4353039a4c60cbc822d` |
| 729 | `f5a5fd42d16a20302798ef6ed309979b43003d2320d9f0e8ea9831a92759fb4b` |

Es wurden weder Originalfirmwarebytes exportiert noch Hardware-/COM15-/RF-/Firmware-/Neustart-/Pushaktionen ausgeführt. Diese Datei ist eine neue Arbeitsnotiz; 3.333-Dateien und zentrale Statusdokumente wurden dafür nicht verändert.
