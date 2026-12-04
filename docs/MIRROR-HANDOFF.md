# Hohe Ready-/Mirror-Übergabe – Offline-Stand 3.320

Für den hohen Commandzweig ist eine zweite, konkrete Übergabe gebunden: Ein qualifizierter Producerzweig setzt Ready und übergibt `D35E9EB0` an einen Thumbhelfer. Der hohe Worker verwendet denselben Zahlenwert als Argument seiner Warteaufrufe, prüft Ready und kopiert **40 Mirrorbytes von `D35A1E88` nach `D34F1AAC`**. Diese Kante ist von der niedrigen Pendingmaske aus 3.319 getrennt.

Der Nachweis umfasst Originalanker und getrennte RAM-Modellfragmente. Thumb-, CPSR-, Scheduler- und vorherige Hardware-/Helferwirkungen bleiben unbetreten. Die Verbindung des Kopieziels zum ausgewählten RF-Apply-Context bleibt offen; ein funktionsfähiger Empfänger ist weiterhin nicht vorhanden.

## Zwei verschiedene Übergaben

| Größe | Niedrige Meldung 3.319 | Hoher Handoff 3.320 |
| --- | --- | --- |
| Zustandskennung | Bit `20h` in Wort `2D0E8` | Byte `D3555A92` |
| Benachrichtigungsargument | `2D0EC` | `D35E9EB0` |
| Gebundener Verbraucher | `4E58` | hoher Worker ab `D302E9B8` |
| Geprüfte Datenwirkung | OR, Übernahme und Löschen einer Maske | Ready-Löschen und Kopie von 40 Bytes |

Gleiche Thumbziele `26BED/26BA5` machen die beiden Argumente nicht zu demselben Objekt und beweisen keine Zustell- oder Threadsemantik.

## Producer, Worker und die ausgelassenen Helfer

Mit `X=D3555A10` schreibt der Producer bei `D302DA58` den Wert 1 nach `X+82`. Bei `DA6C` würde er `26BED` mit `r0=D35E9EB0` aufrufen; das Modell hält davor. Der modellierte Einstieg ist ausdrücklich `DA4C`, also bereits der qualifizierte Readyzweig.

Statisch hängt dieser Zweig an `signed(Byte[D34F1AAC+7]) > 0 ODER signed(r9 low8) > 0`. Davor liegt unter anderem der unbekannte Helfer `D10046BC`. Die bisher gebundenen Mirrorstores sind außerdem durch `D3012CCC` unterbrochen. Der neue Test führt deshalb weder den ganzen Producer noch eine atomare Mirrorveröffentlichung aus. Der getestete Producerabschnitt erzeugt die Mirrorbytes nicht aus dem Request von 3.317; die 40 Quellbytes bleiben eigene Fixtures.

Der Workerpräfix `D302E9EC..EA00` bildet X und speichert den Offset `4C478h` nach `[SP]`. Dieses reine Fragment wird tatsächlich ausgeführt. Frühere Aufrufe nach `D3088EFC/D3089370` bleiben außerhalb. Vor den späteren Warteaufrufen liegt ein MMIO-Store; auch er bleibt unbetreten.

Zwei getrennte reine Argumentpräfixe bilden denselben Wert `D35E9EB0` und das Ziel `26BA5`, einmal mit `r1=13h`, einmal mit `r1=0`. Die Präfixe enden jeweils vor dem BLX. Die Zahlen erhalten keine gemessene Timeout-/Synchronisationsbedeutung.

Vor der Readyprüfung liegt zusätzlich `D3089454`. Bei Ready null verzweigt der geprüfte Gatepräfix ohne Kopie nach `D302F0DC`. Bei nichtnulligem Ready erreicht er den CPSR-Helfer `C8` mit `r0=80h`; Halt ist vor dessen BLX bei `EA88`. `C8` enthält MRS/MSR. Eine erfolgreiche Rückkehr oder Sperr-/Leasewirkung wird nicht eingesetzt.

## Die konkrete Kopie

Der Kopierlauf beginnt in einem **neuen synthetischen Nachaufrufkontext bei `D302EA90`**. X, Stack und Offset sind explizite Testvorgaben aus dem separat ausgeführten Präfix; eine tatsächliche Rückkehr aus den dazwischenliegenden Helfern wird nicht behauptet. Normale Eingaben liegen in einem eigenen unveränderlichen Quellbereich.

| Originalinstruktionen | Wirkung auf eigenen Modell-RAM |
| --- | --- |
| `EA94` | Ready löschen |
| `EA98..EAA8` | Ziel K=`D34F1AAC`, Quelle M=`X+4C478=D35A1E88` bilden |
| `EAAC/EAB0` | erste 16 Byte laden/speichern, beide Zeiger vorrücken |
| `EAB4/EAB8` | zweite 16 Byte laden/speichern, beide Zeiger vorrücken |
| `EABC/EAC0` | letzte acht Byte ohne Writeback laden/speichern |

Das Ergebnis umfasst 40 Bytes. Die Registerzeiger enden trotzdem bei **M+32/K+32**; der letzte Wortzugriff liegt jeweils bei `+36`. Exakte Zielbytes mit acht unveränderten Nachbarbytes je Seite, Quellbytes, Kontrollbereich, Register, Flags und modellierte Wortzugriffe werden geprüft. Ready wird vor dem ersten Quellread gelöscht. In dieser Kopiesequenz gibt es keine erneute Ready- oder Generationsprüfung.

Der Test fügt in fünf ausdrücklich sequenziellen Fällen eine neue eigene Quellversion zwischen Lade-/Speicherabschnitten ein. Bereits geladene Register behalten 16, 32 oder 40 alte Bytes; spätere Loads liefern gegebenenfalls neue Bytes. Diese Ergebnisse zeigen die Abhängigkeit von stabiler Quelle. Sie sind **kein gemessenes Race, IRQ-, Cache- oder DMA-Modell** und widerlegen keinen anderweitig bestehenden, bisher ungeklärten Schutzvertrag.

Die neue eigene IA-Blocktransfer-Erweiterung unterstützt nur die benötigten begrenzten A32-Formen in vollständig gemapptem RAM. Sie prüft Registerreihenfolge, Writeback, Byteordnung und Predikation. PC-/Sonderformen, leere Listen und Writeback mit dem Basisregister in der Liste werden eng abgewiesen. Die alte Engine bleibt bytegleich; Bus- und Abortsemantik werden nicht ergänzt.

## Offene Verbindung zum RF-Anwenden

K=`D34F1AAC` ist eine konkrete Zwischenstruktur für die untersuchten Konfigurations-/Metadaten. Sie bleibt im Modell veränderlich und wird später weiterverarbeitet; daraus folgt keine unveränderliche Capturekopie oder freigegebene C-API-Eingabe. Sie ist nicht als Apply-State S=`D35557F0` oder als der im Auswahlalgorithmus über `D35A29C0+24` geladene Context identifiziert. Der untersuchte hohe Worker verarbeitet weitere Kontexte; deren Gleichheit mit dem späteren Apply-Context und eine Weitergabe von Kopie `+0` nach dessen `+1C` bleiben offen.

Damit sind Mirrorleser und Übergabeargumente enger gebunden. Ready, die Kopie und der Modelltest beweisen keine wirksamen RF-Parameter, keinen passiven RX, reale Samples, 5900 MHz / 10 MHz oder einen physischen Sampletakt.

## Reproduzierbare Prüfung und Erhaltung

```powershell
node src/analysis/check_mirror_handoff_3_320.mjs ../cisco2702-main-8006 -
```

Mit Node.js und dem separat vorliegenden hashgeprüften Originalstream. `-` schreibt nichts; ein neuer Ausgabepfad erzeugt einen zusätzlichen Beleg ohne Überschreiben. Fünf Readygates, zwei Argumentpräfixe, 16 unveränderliche Kopierfälle und fünf sequenzielle Quelländerungen bestehen mit **339 Hauptassertions / 692 Original-Modellschritten**. Separat bestehen **32 eigene IA-Kontrollen / 64 Assertions**.

Alle 60 Gesamtcheckpoints, 256 Exportsnapshots und sieben unveränderliche Dateien plus vier historische Dokumentversionen von 3.319 bleiben erhalten. Keine Änderung alter C-Quellen, Engines oder Diagnoseimages, keine native Ausführung. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b.

Belege: [Modelllauf](../evidence/mirror-handoff-3.320.json), [Erhaltung](../evidence/preservation-3.320.json), [unabhängiger Review](../evidence/independent-review-3.320.json). Fünf Spezialisten arbeiten ausschließlich lesend. Kein Hardware-/COM15-/Netzwerkzugriff, Transfer, AP-Neustart oder Push.
