# Contextquellen und erster Tabellenread – Stand 3.323

Der ursprüngliche Recordpfad schreibt den Tabellenzeiger und ein Indexbyte in C. Ein frisch gestarteter Apply-Lookup liest diese gerade konstruierten Felder im selben eigenen RAM tatsächlich zurück. Damit ist die frühe Kette Record → C → ausgewählter Q-Zeiger gebunden. Eine vollständige Konstruktion, vorherige Auswahl oder spätere RF-Wirkung ist damit nicht ausgeführt.

## Getrennte Konstruktorabschnitte

Mit `H=D35A29C0` wird C aus `[H+24h]` gelesen und nur auf null geprüft. Der Kopf wird in keinem geprüften Abschnitt entnommen. Als eigene RAM-Adressen dienen der erste und letzte nominale C-Knoten aus 3.322; ihre Livebelegung ist keine Vorgabe oder Messung.

| Eingang | Tatsächliche Wirkung vor der Modellgrenze |
| --- | --- |
| Mode 0 ab `D3010654` | `[C+4]=R`, `[C+5EE4h]=[R+0Ch]`, `[C+5EE8h]=[R+10h] & 00FFDFFFh`, Byte `[C+5EF0h]=[R+20h]`; Halt bei `D30106C0` |
| Mode 1 ab `D301065C` | Eigener äußerer Frame enthält Mode 1. Nur Record-/Tabellenstores; Halt bei `D30107E0` vor der gesonderten weiteren Konstruktion |
| Mode 2 ab `D3010630` | r3 ist ausdrücklich ein vorgegebener früherer S+4-Wert. Null stoppt bei `D300FEC4`; sonst Recordzeiger null und Tabelle aus `[H]`, Halt bei `D30107E0` |

Ein Nullkopf endet bei `D300FE88` vor C-Stores. Mode 0/1 lesen zusätzlich die Policyquelle `H+473E4h`; der Mode-2-Nullgatepfad liest noch weder H noch den Kopf. Die früheren Auswahl-, Helfer- und S+4-Ladepfade werden nicht durch eine erfundene Rückkehr ersetzt.

Mode 0 endet unmittelbar nach dem ersten Indexstore. Spätere Flagänderungen und andere Contextfelder bleiben offen. Mode 1/2 haben noch keinen konstruierten Index und werden daher nicht an den Lookup übergeben. Ganze eigene Context-, Record- und äußere Framebytes sowie die genaue Storefolge werden verglichen.

## Frischer begrenzter Consumer

Für die 50 erfolgreichen Mode-0-Fälle startet eine neue CPU bei `D302A1F4`, mit dem gerade gelesenen Konstruktor-C in r0 und einem eigenen Stack. Der Originalcode liest Tabelle T aus `C+5EE4h`, das Indexbyte aus `C+5EF0h` und Q aus `T+4*(Index+11)`. Q wird im neuen Frame gespeichert. Der Lauf endet bei `D302A21C`, vor jedem S-/G- oder Q-Datenzugriff.

Nur der jeweils ausgewählte eigene RO-Tabellenslot ist vorhanden. Q ist ein undereferenzierter Zahlenwert; S, G und Q-Daten sind ungemappt. **C+1Ch ist dagegen gemappt**, bleibt mit A5-Startbytes unverändert und wird in diesen Abschnitten nicht gelesen. Der vollständige Contextvergleich ersetzt keine spätere Bereitschaftsprüfung. Index 255 prüft nur einen explizit angelegten eigenen Slot und beweist keine reale Tabellenkapazität.

Diese Komposition führt den dazwischenliegenden Caller nicht aus. Sie ist weder ein Lease-/Generationstoken noch eine Verbindung K→C, und sie beweist keine Thread-, Cache-, DMA- oder physische RF-Semantik.

## Reproduzierbare Prüfung

```powershell
node src/analysis/check_context_sources_3_323.mjs ../cisco2702-main-8006 -
```

Node.js und der separat vorhandene hashgeprüfte Originalstream sind erforderlich. `-` schreibt keinen Bericht; ein neuer Zielpfad erzeugt einen zusätzlichen Beleg ohne Überschreiben. **87 Konstruktorfälle / 50 Lookups / 1.175 Assertions / 2.325 Original-Modellschritte** bestehen. Alle fünf Spezialisten haben lesend geprüft; vier haben den Lauf unabhängig wiederholt, der Integrationsreview prüfte den Quelltext.

Die vorhandene ARM-Engine und alle älteren C-Quellen, Images und Belege bleiben bytegleich. Erhalten sind 256 Exportsnapshots, 60 Gesamtcheckpoints und elf unveränderliche Dateien plus vier historische Dokumentversionen aus 3.322. Kein neuer Gesamtcheckpoint oder AP-Test.

Belege: [Modelllauf](../evidence/context-sources-3.323.json), [Erhaltung](../evidence/preservation-3.323.json), [Review](../evidence/independent-review-3.323.json). Das Testprogramm greift weder auf Hardware noch Netzwerk zu. Die separat nun erlaubte [Online-Recherche](ONLINE-RF-SOURCES.md) bleibt davon getrennt; COM15, Transfer, AP-Neustart und Push sind weiterhin nicht autorisiert. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Echter Empfang, 5900 MHz / 10 MHz und physischer Sampletakt bleiben unbelegt.
