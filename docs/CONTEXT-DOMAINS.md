# Getrennte Contextbereiche und lokale Listen – Offline-Stand 3.322

Die Herkunft der Contexts ist genauer abgegrenzt: Ein ursprünglicher Linker bildet zwölf C-Knoten mit Stride `5EF8h`. Der hohe Worker verwendet dagegen einen nominalen Bereich mit 128 A-Positionen und Stride `978h`. Zusätzlich ist eine konkrete K→A-Feldkante geprüft: Das signierte Minimum aus `A+29h` und `K+7` wird nach `A+28h` geschrieben. Der negative Pfad verschiebt A über den vollständigen ursprünglichen Listenleaf in Zustand 4 und kehrt wirklich zum Caller zurück.

Das ersetzt keine Verbindung K→C oder zum RF-Anwenden. Konstruktion, Pooloperationen und Workerfragment beginnen in getrennten synthetischen Kontexten. Vollständige Initialisierung, Livezeiger, Hardwarewirkung und Empfang bleiben offen.

## Zwei nominale Ursprungsbereiche

| Bereich | Anfang | Exklusives Ende | Stride | Nominale Positionen |
| --- | --- | --- | --- | --- |
| A-Workerbereich | `D3556098` | `D35A1C98` | `978h` | 128 |
| C-Linkpool | `D35A29E8` | `D35E9D88` | `5EF8h` | 12 |

Diese Zahlen binden Originalrechnung und Modelladressen. Sie beweisen weder vollständig initialisierte Objekte, eine Radio-/RX-Anzahl noch die Zugehörigkeit beliebiger späterer Livezeiger. Die nominalen Bereiche liegen numerisch getrennt; physische Aliasfreiheit oder MMU-Bereitschaft wird nicht gemessen.

Für A sind die ursprünglichen Start-/Endbildungen bei `D302EB24..EB38` und der Stride-/Endvergleich bei `D302EE30..EE3C` zusätzlich statisch gehasht und wortgenau gebunden. Ihre Elternwerte X und der Quellzeiger nach der Kopie stammen aus dem separaten Vertrag 3.320. Diese Geometrieinstruktionen werden im neuen Clampstart nicht ausgeführt; eine vollständige A-Konstruktion oder Workeriteration wird daraus nicht abgeleitet.

Die Kopfadresse des C-Pools ist `H+24h=D35A29E4` mit `H=D35A29C0`. Dies ist auch der konkret gebundene Zeigerort des vorher untersuchten Auswahlpfads. Eine Übergabe der A-Listen an diese C-Freiliste ist weiterhin nicht belegt.

## C-Linker, Entnahme und Rückgabe

Der neue Linkertest beginnt bei `D30129B8` mit ausdrücklich vorgegebenem `r4=H` und `r6=0`. Frühere Initialisierungshelfer bleiben unbetreten. Das Original setzt den ersten Linkpointer auf `H+28h`, verkettet mit Stride `5EF8h` und endet vor `D35E9D88`. Anschließend wird das ursprüngliche Literal `D35E3E90`, der zwölfte und letzte Knoten, nach `H+24h` geschrieben. Der Modelllauf hält bei `D301287C` nach 91 Schritten; das ist kein vollständiger Initialisierungsrücklauf.

Gemappt sind nur 16 eigene Bytes je Knoten und vier Bytes für den Kopf. Die großen Contextfelder, insbesondere `C+1Ch` und `C+5EE4h`, bleiben ungemappt. Aus der Linkinitialisierung wird keine Nullfüllung oder vollständige Contextbereitschaft abgeleitet.

Zwölf gültige Entnahmepräfixe `D3011734..1750` verwenden jeweils den aktuellen Kopf C:

```text
H+24h = LE32[C+0]
LE32[C+0Ch] = 1
LE32[C+0] = 0
```

Danach ist der Kopf null. Ein leerer Kopf wird im Test nicht als weiterer gültiger Pop-Eingang verwendet; eine interne Leerprüfung wird damit nicht behauptet.

Die beiden ursprünglichen Push-Präfixe bei `D3011D7C` und `D30122B8` setzen den Link `C+0` auf den alten Kopf und den Kopf auf C. Sie verwenden unterschiedliche Eingangsregister. Der Test legt alle zwölf Knoten in umgekehrter Entnahmereihenfolge zurück und prüft dabei beide Präfixe.

Die Head-/Linktopologie ist danach wiederhergestellt. **Das Statuswort `C+0Ch` bleibt aber bei allen Knoten 1.** Der vollständige initiale RAM-Zustand ist deshalb nicht wiederhergestellt. Diese Präfixe beweisen keinen kompletten Allocator-/Freigabevertrag oder einen äußeren Funktionsrücklauf.

## K→A-Clamp mit echtem Listenrücklauf

Das Workerfragment startet separat bei `D302EB3C` mit `r4=A`, `r6=K` und eigenem Stack. Der Test wählt vier nominale A-Positionen einschließlich der letzten. K stammt nicht aus einem durchgehend ausgeführten Request-/Kopierlauf; nur sein aktuelles Byte `K+7` ist als eigene RO-Region gemappt.

| Pfad | Ursprüngliche Wirkung und Modellgrenze |
| --- | --- |
| Byte `A+2Bh = 5` | Sprung nach `D302EE30`, vor jedem Read von `A+29h` oder `K+7` |
| signiertes Minimum nichtnegativ | Low8 nach `A+28h`, Halt bei `D302EB80` vor dem K2-Read und Tabellensprung |
| signiertes Minimum negativ | Low8 nach `A+28h`, echter BL nach `D302C44C(A,4,D3555A24)`, echter BX-LR und Callerbranch bis `D302EE08` |

Ein negatives Ergebnis kann von A29 oder K7 stammen. Die Bytewerte erhalten keine Breiten-, Frequenz- oder RF-Bedeutung. ASR-Rechnung, K2-Switch und spätere A22-/A968-Verarbeitung werden nicht ausgeführt.

Der komplette Leaf `D302C44C..C4A8` enthält keinen fremden Call. Mit `O=[A+8]`, `P=[A+0Ch]`, `N=[A+10h]` entfernt er A gegebenenfalls aus O und fügt es vorne in die neue Liste L ein. Header `+4` bezeichnet den ersten, Header `+0` den letzten Knoten. Danach setzt er Byte `A+2Bh=4`. Bei bereits gleichem Owner bleiben die Links erhalten; der Statusstore wird trotzdem ausgeführt. Gesicherter r4 und SP werden wirklich restauriert.

Die Modellvorgaben verlangen konsistente, getrennte Owner-, Nachbar- und Headerbereiche. Es werden Einzelknoten, erster/mittlerer/letzter Knoten, ein bereits gleicher Owner sowie ein vorhandener anderer Zielknoten geprüft. Eine abstrakte Listenoracle bestimmt die erwarteten Links. Ganze A-/Nachbar-/Header-/Stackbytes und Guards werden verglichen; `A+1Ch` bleibt unter diesen Vorgaben unverändert. Beliebige aliasierende Livezeiger oder eine Schutz-/Sperrwirkung werden nicht vorausgesetzt.

Dieser lokale Listenrücklauf bestätigt weder Paketlebensdauer noch Capturebesitz, Generation oder die Gleichheit A=C. Der Worker selbst und sein RF-Apply-Anschluss sind weiterhin nicht vollständig ausgeführt.

## Prüfung und Erhaltung

```powershell
node src/analysis/check_context_domains_3_322.mjs ../cisco2702-main-8006 -
```

Mit Node.js und dem separat vorliegenden hashgeprüften Originalstream. `-` schreibt nichts; ein neuer Ausgabepfad erzeugt einen zusätzlichen JSON-Beleg ohne Überschreiben. Ein Linkerszenario mit zwölf Pops und zwölf Pushs sowie 50 Clampfälle bestehen mit **520 Hauptassertions / 1.018 Original-Modellschritten**. Die Clampfälle umfassen 25 State-5-Skips, neun nichtnegative Stopps und 16 negative echte Listenrückläufe.

Eine neue separate Ergänzung unterstützt nur immediate LDRSB in der benötigten engen Form. **40 eigene Opcodekontrollen / 70 Assertions** prüfen Vorzeichen, Byteoffsets, Flags, Predikation und exakte Formabweisungen. Die vorherige Engine bleibt bytegleich.

Alle 60 Gesamtcheckpoints, 256 Exportsnapshots und acht unveränderliche Dateien plus vier historische Dokumentversionen aus 3.321 bleiben erhalten. Keine Änderung alter C-Quellen, Engines oder Diagnoseimages und keine native AP-Ausführung. Letzter nativer Test 3.298, vollständige Original-Recovery 3.299b.

Der erste erfolgreiche Lauf mit 511 Assertions und seine Runnerbytes bleiben erhalten. Der Review ergänzte zwei fehlende statische A-Geometriebereiche und sieben Anker; die neun zusätzlichen Assertions ändern keinen ausgeführten Modellpfad. Der Schlusslauf und die [Reviewkorrektur](../evidence/context-review-correction-3.322.json) halten die endgültige Bindung fest.

Belege: [Schlusslauf](../evidence/context-domains-final-3.322.json), [Erstlauf](../evidence/context-domains-3.322.json), [Erhaltung](../evidence/preservation-3.322.json), [unabhängiger Review](../evidence/independent-review-3.322.json). Fünf Spezialisten prüfen ausschließlich lesend. Kein Hardware-/COM15-/Netzwerkzugriff, Transfer, Neustart oder Push. Reale RF-Daten, 5900 MHz / 10 MHz, passiver RX und physischer Sampletakt bleiben unbelegt.
