# Radio-Feldrollen und echte Rechenhelfer – Stand 3.326

Die numerischen Rollen der ursprünglichen Radiofelder sind jetzt an konkrete Vergleichsinstruktionen und Diagnoseargumente gebunden. Zusätzlich führt das eigene begrenzte A32-Modell die ursprünglichen Divisions- und Resthelfer bis zu ihren echten Rückläufen aus. Der Schritt-/Fehlerabschnitt erhält seine Restwerte damit aus Originalinstruktionen; keine Helferrückgabe wird eingesetzt.

Das beweist Softwarezusammenhänge im eigenen RAM. Die Einheit der Zahlen, Liveobjekte, RF-Wirkung und Empfang sind weiterhin nicht gemessen. Bounds- und Schrittabschnitt beginnen getrennt; die dazwischenliegenden G-/Ratenzweige und die letzte Kontrolle bleiben offen.

## Feldrollen und Grenzen

Alle Offsets sind hexadezimal. T wird am ersten Einstieg ausdrücklich als r0 vorgegeben und vom Original nach r6 übernommen. T liegt als eigene unveränderliche 28h-Byte-Spanne getrennt vom Stack vor.

| Feld | Durch Originalvergleich und Diagnosetext gebundene Rolle |
| --- | --- |
| T+10h | LBE |
| T+18h | TuneLBE |
| T+1Ch | TuneRBE |
| T+14h | RBE |
| T+20h | TuneStep |
| T+24h | TuneErr |

Ab `D308DBFC` prüft das Original unsigned `LBE ≤ TuneLBE ≤ TuneRBE ≤ RBE`. Die Reads schließen kurz: Bei früher Verletzung werden spätere Felder noch nicht gelesen. Der folgende Spannentest erlaubt `RBE-LBE ≤ 00555554h`. Der dazu tatsächlich übergebene Originaltext formuliert dieselbe Integergrenze als `< 02000000h/6`. Diese Konstante bekommt keine Frequenz- oder Taktbedeutung.

630 Fälle prüfen Gleichheiten, signierte Darstellungen im unsigned Vergleich, Originalrohpaare sowie beide Seiten der Spannengrenze. Der Gutpfad endet vor `D308DC94`, vor jedem G-Read oder G-Store. Der ursprüngliche 48-Byte-Frame bleibt aktiv; alle Stackbytes einschließlich gespeicherter Register und Nachbarn werden verglichen.

Fehlerpfade erreichen den tatsächlichen Diagnoseaufruf `D3001B14`: Dateiname, Zeilennummer und Ausdruckzeiger werden aus den Originalinstruktionen gebildet und geprüft. Der Callee bleibt unbetreten. Daraus folgt weder ein bewiesener Abbruch noch ein Rückgabe-/Abweisungsvertrag. Die früher ausschließlich gehashten Texte aus3.324 werden nicht rückwirkend als damalige Offsetbindung ausgegeben.

## Originaldivision mit echter Rückkehr

`26FD4` ist ein A32-Integerquotientenhelfer. Der Wrapper `270C8` ruft ihn für positive Teiler wirklich auf, sichert vorher Zähler/Teiler/LR auf zwölf Stackbytes und lädt sie danach in andere Register zurück. Original-MUL und SUB bilden den Rest aus den gesicherten Operanden. Beide Funktionen kehren tatsächlich über BX-LR zurück.

472 Fälle mit positivem Teiler prüfen beide Einstiege gegen unabhängige BigInt-Quotienten beziehungsweise Restwerte. Für den Rest werden zusätzlich `q*d+r=n` und `0≤r<d` geprüft. Acht Nullteilerfälle bleiben getrennt: Das Originalblatt liefert bei Zähler0 den Wert0, sonst FFFFFFFFh; im Wrapper bleibt r1=0. Dies ist eine eigene Originalkonvention, keine mathematische oder C-Division durch null. Der Nullpfad umgeht PUSH und inneren BL.

Eine neue separate Modellklasse ergänzt ausschließlich immediate/registerbestimmtes LSR und MUL ohne S. Die vorherigen Engines bleiben bytegleich. **374 eigene Opcodefälle / 1.012 Assertions** prüfen unter anderem LSR#0 als32, Registershift mit Low8-Länge, Carry/NZ/V, nicht flagsetzendes MUL und genaue Formabweisungen. Ein MOVNES im Original verändert Z und damit die unmittelbar folgende NE-Predikation; die Ausführung berücksichtigt dies.

Die enge Semantik wird gegen die [Arm Instruction Set Reference Guide1.0, C2.5/C2.6/C2.69](https://documentation-service.arm.com/static/6245c734b059dc5ff9a8bdab) und eigene BigInt-Kontrollen geprüft. Es gibt weiterhin keine Timing-, IRQ-, MMU-, Cache-, DMA- oder Bus-Abort-Emulation. [Quellenmetadaten](../evidence/arm-primary-sources-3.326.json).

## Schritt und Resttoleranz

Der neue separate Start bei `D308DE00` übernimmt ein eigenes T in r6. Nur `TuneErr < TuneStep` erreicht die Rechenhelfer; Schritt0 kann diese Bedingung unsigned nicht erfüllen. Danach berechnet der Originalcode wirklich:

```text
TuneLBE % TuneStep ≤ TuneErr
TuneRBE % TuneStep ≤ TuneErr
```

Der zweite Helper wird nur erreicht, wenn der erste Rest die Grenze einhält. 80 Fälle prüfen Diagnosekante oder Gutgrenze `D308DE98`, tatsächliche Helpereintritte, Original-Rückkehradressen und den gesamten Stack. Es werden keine T-/G-/Headstores ausgeführt. Die letzte Kontrolle und die Publikation sind nicht Teil dieses Laufs; ein vollständiger Validatorerfolg folgt daraus nicht.

## Füllcall und erhaltene Korrekturen

Die ursprünglichen MOVW/MOVT bei `D3028420/8424` bilden **D10048FC**. Eine frühere Erkundungsnachricht hatte dies mit dem anderen Callort D30438FC verwechselt. Zwei neue Callpräfixe führen den echten BLX zum richtigen Füllcallee aus. Der nach einem unbekannten Allokator vorgegebene r0-Wert wird vom Caller nach r4 übernommen; der Füllcallee sichert r4 auf dem Stack. Beide Zielbereiche bleiben ungemappt und unberührt.

Aligned endet der Lauf vor `D1004918`, unaligned vor `D1004984`. Im unaligned Präfix wird r2 bereits vom Längenwert zum Endpointer umgebildet. Der erste Test hatte fälschlich für beide Stopps noch den Längenwert erwartet. Erstfehler und Quellbytes bleiben erhalten; der korrigierte Test misst die tatsächlichen Callargumente am Calleeentry und prüft danach den jeweiligen Präfixzustand.

Der unabhängige Review fand außerdem einen Fehler in der neuen Modellklasse: Ihre LSR-Erweiterung erlaubte zunächst eine unzulässige registergesteuerte Shiftlänge in LDR/STR-Adressierung. Ein enger Bit4-Guard weist diese Formen jetzt vor Datenwirkung ab. Gemappte LDR-/STR-Gegenfälle, falsche Predikation und zulässige immediate-LSR-Offsets sind geprüft. Die bisher getesteten Originalpfade verwenden die unerlaubte Form nicht; ihre Schrittzahl bleibt gleich. [Korrekturen und erhaltene Vorstände](../evidence/validator-corrections-3.326.json).

## Dwell-Spur und Prüfung

Ein separater [statischer Beleg](../evidence/dwell-static-chain-3.326.json) bindet bedingte Teilkanten von Dwell-Produzent, 72-Byte-Kopierargumenten, Dispatcher, Wrapper+4 und registriertem Callback. Der Produzent wählt den ersten freien Slot, der Consumer dagegen den ersten belegten passenden Contexttreffer im nominalen Pool mit acht Slots von je72Byte (48h). Ein älterer passender Record ist im Ausschnitt nicht ausgeschlossen. Nur unter der ausdrücklichen Bedingung, dass der Producer-X dieser erste passende Treffer ist, verwendet der spätere Copy gerade dieses X. Weitere Helfer und Guards liegen dazwischen. Der erste Export mit noch unvollständiger Such-/Callerbindung bleibt erhalten; zusätzliche Bereiche und die Präzisierung sind im Korrekturbeleg dokumentiert.

Der Callback liest einen übergebenen Dwellrecord J. Aus J+30h folgt C, aus C+5EE4h folgt T. J wird nicht mit T gleichgesetzt. Allokation, vollständige Kopie, Zustellung und Logger sind noch keine zusammenhängend ausgeführte Kette. Es folgt kein Frische-/Generationsnachweis. Der kHz-Text aus3.325 bleibt ein Softwarehinweis ohne physische Bestätigung oder pauschalen Einheitenübertrag auf Radiofelder.

```powershell
node src/analysis/check_radio_validator_3_326.mjs ../cisco2702-main-8006 -
```

Node.js und der separat vorhandene hashgeprüfte Originalstream sind erforderlich. `-` schreibt keinen Bericht; ein neuer Zielpfad erzeugt einen zusätzlichen Beleg ohne Überschreiben. **630 Bounds-, 480 Divisions-, 80 Schritt- und zwei Füllpräfixfälle bestehen mit 5.746 Hauptassertions / 34.858 Original-Modellschritten**. Eigene Opcodekontrollen werden separat gezählt.

Belege: [Schlusslauf](../evidence/radio-validator-3.326.json), [frische Erhaltung](../evidence/preservation-3.326.json), [unabhängiger Review](../evidence/independent-review-3.326.json). Fünf Fachreviews arbeiten ausschließlich lesend. Alle 14 unveränderlichen Dateien plus vier historischen Dokumentversionen aus3.325, sämtliche älteren Belege, 256 Exporte und60 Gesamtcheckpoints bleiben erhalten. Kein neuer Gesamtcheckpoint, keine C-/Imageänderung oder AP-Ausführung. Letzter eigener nativer AP-Test3.298, vollständige Original-Recovery3.299b. Online-Primärquellen bleiben erlaubt; lokale Modelltests ohne Netzwerk. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Echter Empfang,5900MHz/10MHz, passiver RX, physischer Sampletakt und Livebesitz bleiben offen.
