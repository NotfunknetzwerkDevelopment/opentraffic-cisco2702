# Herkunft der Apply-Argumente – Offline-Stand 3.321

Der ursprüngliche Caller `D302A1F4` ist jetzt vom eigenen Context-Eingang bis zum tatsächlichen Aufruf des Apply-Ziels oder zur ersten anderen Grenze im RAM-Modell ausgeführt. Die beiden Apply-Argumente werden unmittelbar vor dem BLX aus `S+4` und `S+35` zurückgelesen. Ihre Herkunft hängt an Context, Tabelle und Flags; das Kopieziel K aus 3.320 ist weiterhin nicht als dieser Context identifiziert.

Das belegt eine konkrete Softwarekante. Der Apply-Callee `D1004D0C` bleibt vor seiner ersten Instruktion gestoppt. Hardwarewirkung, RF-Annahme und Empfang sind nicht geprüft.

## Früher Tabellenread und Flagpriorität

Alle Offsets in diesem Dokument sind hexadezimal. Mit C=`r0` lädt der Caller zuerst:

```text
T = LE32[C+5EE4]
i = Byte[C+5EF0] + 0Bh
Q = LE32[T+4*i]
```

Q wird nach dem echten Prolog auf dem Stack gesichert, noch bevor die Flags aus `C+5EE8` geprüft werden. Der Byteindex 255 führt numerisch zu Slot `T+428h`; das beweist keine reale Tabellenkapazität oder gültige Livebelegung. Der Test mappt jeweils nur den tatsächlich gewählten Slot als eigene unveränderliche Vier-Byte-Region.

Der Caller liest dann LE16 `S+32`, setzt dort zunächst `alt | 2040h` und prüft die Flags. Dabei gilt S=`D35557F0`, G=`D3096784`:

| Flagpfad | Erster Kandidat | Frühere RAM-Wirkung |
| --- | --- | --- |
| `400h` gesetzt, auch zusammen mit `80h` | Apply-Auswahl übersprungen | G+0=`FFFFh`, S+32=`alt | 2140h` |
| nur `80h` gesetzt | LE32 `S+28` | LE16 `S+2C` nach G+0 |
| beide Bits gelöscht | LE32 `C+1C` | signierter G-Fortschritt vor Kandidatenvergleich |

`400h` hat Vorrang vor `80h`. Dieser Bypass dereferenziert Q nicht, benötigt aber trotzdem den früheren Tabellenslotread. Ein separater Modellfall mit absichtlich ungemapptem Slot hält bei `A214`, bevor S oder G verändert werden. Der Stackframe besteht dann bereits. Dies ist ein Fehlerfall der eigenen Speichermodellierung, kein Hardware-Abort- oder Originalfehlernachweis.

G besitzt acht Dateianfangsbytes `FFFFFFFFFFFF0000`, frisch an das Original gebunden. Diese Bytes beweisen keinen späteren Livewert. Alle getesteten aktuellen G-Werte sind ausdrückliche eigene Vorgaben.

## Der signierte Hilfsfortschritt

Im Normalzweig gilt mit `a=u16[G+0]`, `b=u16[G+2]`, `c=s16[G+4]`:

```text
wenn b & 8000h oder s16(b) > s16(a): G+0 = b
sonst wenn c > s16(a):             G+0 = a+1
sonst:                            G+0 = b
```

Die Vergleiche sind strikt signiert. Der Inkrementpfad setzt `0 ≤ b ≤ a < c ≤ 7FFFh` voraus; ein `FFFFh→0`-Wrap ist auf diesem Pfad deshalb nicht erreichbar. Die Tests enthalten die höchste erreichbare Inkrementgrenze `7FFEh→7FFFh`, Gleichheit, negative Darstellungen und das gesetzte Bit 15. Die Kennungen erhalten keine Register- oder MHz-Semantik.

## Wortvergleich, Bytestore und echte Aufrufgrenzen

Nach der ersten Kandidatenwahl vergleicht der Code das Wort `S+4` mit dem Kandidaten. Falls es gleich ist, vergleicht er das auf 32 Bit erweiterte **Byte** `S+35` mit dem **vollständigen Wort** `Q+0Ch`. Erst der spätere Store nach `S+35` kürzt auf acht Bit.

Damit kann `Q+0Ch=12340023h` bei altem Byte `23h` den Änderungspfad auslösen, obwohl das gespeicherte niedrige Byte gleich bleibt. Der Test prüft diesen Fall ausdrücklich. Bei Änderung wird zuerst das Wort `S+4`, danach das Byte `S+35` geschrieben. Eine atomare Paarveröffentlichung oder Requestgeneration folgt daraus nicht.

| Erreichter Stopp | Geprüfte Aussage |
| --- | --- |
| `D302A3E4` | Apply-Abschnitt übersprungen; früher Status-/G-Zustand kann bereits geändert sein |
| `D30821C8` | erster Loggercall bei S+34 ungleich null, mit bereits ausgeführten Kandidatenstores |
| `D1004D0C` | S+34 null und Änderung: echte Rücklese `r0=LE32[S+4]`, `r1=Byte[S+35]`, BLX-LR=`D302A3A8` |

Keiner dieser Stopps ist ein vollständiger Funktionsrücklauf. Der echte 128-Byte-Frame bleibt aktiv. Logger und Apply-Callee sind nicht ausgeführt, und kein Helferrücklauf wird eingesetzt, um den nächsten Pfad zu erreichen.

## Nachbauen und Erhaltung

```powershell
node src/analysis/check_apply_inputs_3_321.mjs ../cisco2702-main-8006 -
```

Node.js und der separat vorliegende hashgeprüfte Originalstream sind erforderlich. `-` schreibt nichts; ein neuer Ausgabepfad erzeugt einen zusätzlichen JSON-Beleg ohne Überschreiben. **80 Gate-/Kandidatenfälle, 13 signierte Hilfsfälle und ein fehlender Tabellenslot bestehen mit 959 Hauptassertions / 4.172 Original-Modellschritten.** C, ausgewählter Tabellenslot und Q-Wort liegen in getrennten RO-Bereichen; sämtliche S-/G-Bytes, Stackzeiger und ursprüngliche Storefolge werden geprüft.

Eine neue separate A32-Erweiterung ergänzt nur MVN, SXTH und immediate LDRSH. **88 eigene Opcodekontrollen / 158 Assertions** prüfen asymmetrische Bytewerte, Vorzeichen, Rotation, LSL, Flags, Predikation und konkrete Formabweisungen. Die bisherige Engine bleibt bytegleich. Es gibt keine PSR-, IRQ-, MMIO-, Cache-, DMA- oder Bus-Abort-Emulation.

Alle 60 Gesamtcheckpoints, 256 Exportsnapshots und acht unveränderliche Dateien plus vier historische Dokumentversionen aus 3.320 bleiben erhalten. Keine Änderung alter C-Quellen, Engines oder Diagnoseimages, keine native AP-Ausführung. Letzter nativer Test 3.298, vollständige Original-Recovery 3.299b.

Belege: [Modelllauf](../evidence/apply-inputs-3.321.json), [Erhaltung](../evidence/preservation-3.321.json), [unabhängiger Review](../evidence/independent-review-3.321.json). Fünf Spezialisten prüfen ausschließlich lesend. Kein Hardware-/COM15-/Netzwerkzugriff, Transfer, Neustart oder Push. Die Verbindung von Mirror-Zwischendaten zu C sowie passiver RX, echte Daten, 5900 MHz / 10 MHz und Sampletakt bleiben offen.
