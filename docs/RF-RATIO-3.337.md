# Echte 80/Index-Rechnung bis zum ersten r9-Consumer – 3.337

Die ursprüngliche Software rechnet tatsächlich **80 geteilt durch den Contextindex**. Für die Bytewerte 1/2/4/8 entstehen über echte Helferaufrufe die Werte 80/40/20/10. Der neue Nachbau verfolgt diese Ergebnisse bis zur ersten ursprünglichen Multiplikation mit 110 und stoppt unmittelbar danach. **Keine dieser Zahlen erhält dadurch eine MHz-, Sampleclock- oder physische Bandbreiteneinheit.**

[Runner](../src/analysis/check_rf_ratio_3_337.mjs) und [Schlussbeleg](../evidence/rf-ratio-final.3.337.json) bestehen mit **88 Fällen, 1666 Assertions und 3942 Original-Modellschritten**. Separate enge Opcodekontrollen bestehen mit **1257 Fällen / 4715 Assertions**. Die [Bandbreitenconsumer aus 3.336](RF-BANDWIDTH-3.336.md) und ihre Quelle/Beleg/Notiz bleiben bytegleich; sie werden im neuen Beleg ausdrücklich mitgehasht.

## Tatsächlicher Divisionsaufruf

Der Eintritt `D30221BC` ist ein ursprünglicher Funktionsprolog. Mit einem eigenen Context in r0 wird Byte `Context+5EF0` bei `D30221D8` nach r4 gelesen. `D30221E4` setzt r0 auf 80 dezimal; `D30221E8` übernimmt den Index nach r1. Der BLX bei `D30221EC` führt wirklich nach `D101CE3C`, LR=`D30221F0`. Nach dem echten Rücklauf speichert MOV bei `D30221F0` den Quotienten in r9.

| Indexbyte, dezimal | Tatsächliches r0/r1 am Helperentry | Tatsächliches r9 nach Rücklauf | Schritte bis `D30221F4` |
| --- | --- | --- | --- |
| 1 | 80 / 1 | 80 | 23 |
| 2 | 80 / 2 | 40 | 43 |
| 4 | 80 / 4 | 20 | 43 |
| 8 | 80 / 8 | 10 | 43 |

Der 56-Byte-Callerframe bleibt an diesem Stopp aktiv. Weder Rückgaberegister noch RAM werden nach Eintritt vom Host ersetzt; innerhalb eines Falls wird die CPU nicht neu gestartet.

Die Q-Templates aus 3.336 tragen zwar Erstbytes 1/2/4/8 und werden über denselben Contextindex ausgewählt. Dieser neue Präfix **liest das Q-Erstbyte jedoch nicht**, sondern das Contextbyte. Eine Kopie vom Q-Erstbyte zum Index ist deshalb hier nicht neu bewiesen. Die echte Division macht aus der Übereinstimmung noch keinen vollständigen Takt- oder Decimationsvertrag.

## Begrenzter weiterer Consumer und offene Zustände

Die nächsten Varianten werden durch Byte `G+28` bei `G=D35A2568` und Flags bei `Context+5EE8` gewählt. Beides sind ausdrückliche eigene Modellvorgaben. Auch der Pointer aus `D354E500` wird als eigener Pointer auf einen getrennten RAMpuffer H vorgegeben. Seine Liveidentität und die physische Rolle der H-Felder werden nicht behauptet.

Bei G-Variante 1/2/4 und eigener Flagvorgabe `820h` erreicht der kontinuierliche Lauf folgende erste r9-Consumer:

| G-Variante | Original-PC | Originalwort | Ausführung | Unmittelbarer Stopp |
| --- | --- | --- | --- | --- |
| 1 oder 2 | `D30226CC` | `E0090993` | r9 = r9 × r3, r3=110 dezimal | `D30226D0` |
| 4 | `D3022648` | `E0090993` | r9 = r9 × r3, r3=110 dezimal | `D302264C` |

Damit ergeben die vier Quotienten die tatsächlichen Produkte 8800/4400/2200/1100. Der erste MUL wird gegen eine unabhängige BigInt-Low32-Oracle geprüft. **Die anschließende Skalierung und ein späterer Store dieses Produkts bleiben unbetreten.** Weitere Consumer sind eine getrennte nächste Aufgabe.

Vor dem MUL können ursprüngliche Stores nach H+82C/H+834/H+838 liegen. Diese werden ausschließlich im eigenen RAM ausgeführt und mit einer getrennten Vorinstruktions-Adress-/Listen-/LE-Storeoracle sowie den gesamten Stack-/H-Bytes verglichen. Diese Storeoracle benutzt vorinstruktive CPUregister; sie ist keine unabhängige Vollvalidierung aller CPUzwischenwerte. Aus den beobachteten H-Stores folgt kein Hardwareclockwrite.

Die Kontrollen unterscheiden weitere echte Grenzen:

- Bei G-Variante 0 beziehungsweise den untersuchten Flags ohne `800h` kehrt die ursprüngliche Funktion tatsächlich zurück. Sie schreibt eine konstante Auswahl nach H+81C; dabei wird r9 nach der Division auf diesem Pfad nicht weiter verwendet.
- Bei G-Variante 3 hält der Lauf bei `D3022210` vor dem unbekannten RAMread aus `D34CCE88`. Dieser Wert wird nicht eingesetzt. r9 enthält dann weiterhin den echten Divisionsquotienten.
- Sechs Präfixfälle halten vor jeder G-Auswahl bei `D30221F4`, darunter die ausdrücklich getrennten Indexbytes 0 und 255.

Es wird keine I/O-Adresse gemappt und keine Hardwareoperation abgeschlossen. Die numerischen Adresswerte, die nach H geschrieben werden können, sind Pufferinhalte und keine dereferenzierten Devicepointer.

## Null und negative signed32-Grenzen

`D101CE3C` ist in den geprüften Fällen ein signed32-Quotientenhelper. Fünfzig separate Funktionsläufe prüfen Zähler 0/80/−80/MAX32/MIN32 mit Divisoren 0/±1/±2/±4/±8/MIN32. Für nichtnullige Divisoren dient unabhängige BigInt-Teilung mit Modulo32-Ausgabe als Oracle. MIN32/−1 liefert dadurch wieder MIN32.

Der ursprüngliche Nullsonderpfad liefert bei positivem Zähler MAX32, bei negativem MIN32 und bei 0 den Wert 0. Diese beobachtete Softwarekonvention ist keine mathematische Division durch null. Der echte ursprüngliche Nullveneer und der Rücklauf werden ausgeführt. Alle geprüften signed32-Fälle bleiben stackfrei und erhalten r4..r11/SP/LR.

Der Contextindex wird dagegen per LDRB als **unsigned Byte** gelesen. Die negativen Divisoren sind deshalb ausdrücklich Helpertests; sie werden nicht als negative Contextbyte-Eingaben dargestellt. Byte 255 bleibt 255 und erzeugt im Präfix 80/255→0.

## Enge neue ISA und Herkunft

Die neue [Unterklasse](../src/analysis/a32_ratio_teq_3_337.mjs) ergänzt ausschließlich hashgebundene Originalwörter: ein TEQ, drei CMN und vier immediate-ASR-Formen. Drei bedingte RSB-Wörter werden nur an die bereits vorhandene RSB-Semantik delegiert. Es gibt keine allgemeine neue Datenopcode- oder ASR-Freigabe.

Die Opcodekontrollen prüfen vollständige GPR-Erhaltung beziehungsweise das exakte ASR-Ziel, NZCV gegen getrennte breite Rechenoracles, nicht flagsetzende Shifts, falsche Predikation, PC/Schritt/Trace und verweigerte Nachbarformen. Die alten Engines bleiben unverändert. Die Operationen folgen den jeweiligen [Armv7-A/R-Definitionen](https://documentation-service.arm.com/static/5f8daeb7f86e16515cdb8c4e); CMN nutzt AddWithCarry, TEQ erhält bei dieser ungeschobenen Form C/V.

Der Originalstream bleibt vollständig hash-/CRC-geprüft: SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`.

| Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| `D30221BC..D30227BC` | `2f7909134ba4a312f200f1fa9fd9e3e1b4df2cfd8137eaac4d67c7ca9404b25f` |
| `D101CE3C..D101CF64` | `266a05fc1f43604cb40133a0c97b2fdef4d5d42e3fc592aef2d43e297d297fb9` |
| `D10202E0..D10202E8` | `5afe1723696adf776ba288a7acf3e57e0a18ce9cdeb3455249ca3f5dec3ea706` |
| `270E8..270EC` | `379bec29dccd0a93c94826144d7ef6e42fab64ef195a3b8313a16926f66f388f` |

```powershell
node src/analysis/check_rf_ratio_3_337.mjs ../cisco2702-main-8006 -
```

Runner-SHA256 `8f4dd38ac0d8cb9b92f292b3a4dff039a2bd237e05f77de4c4810b6739e4bab5`; Unterklasse `d882ce82445bc743a6f23568def0fcb17ea90884d63aa6b0d4067f827688ebe4`; Schlussbeleg `0ed04cd32519c06215fcc5d421009e84ee43f942bd1d95f748790f8eb32d9936`. Alle Modellabhängigkeiten sind im Beleg gebunden.

Der erste eigene Storeobserver klassifizierte A32-Mediaoperationen wie UXTB allein anhand der Bits 27..26 fälschlich als Transferstores. Die CPUsemantik war korrekt. [Initialquelle](../evidence/rf-ratio-initial-source.3.337.txt) und [Korrekturbeleg](../evidence/rf-ratio-corrections.3.337.json) bleiben erhalten. Der korrigierte Observer verwendet für diese gebundenen immediate Wortstores Bits 27..25=010; die exakte tatsächliche Storefolge wird zusätzlich vollständig verglichen.

Dieser Stand beweist Softwaredivision und ihren ersten konkreten Consumer. Physischer Sampletakt, wirksame 10 MHz und RX-erhaltende Sperren aller TX-/Beacon-/Probe-/ACK-/CTS-Pfade bleiben offen. Keine Hardware, COM15, Firmware-, RF-, Neustart- oder Pushaktion.
