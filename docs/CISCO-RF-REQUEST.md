# Cisco-Requestfelder und ARM-Zustandsübergang – Offline-Stand 3.317

Der ursprüngliche PPC-Code fordert Command `0Ah` mit 16 Requestbytes und vier Antwortbytes an. Der ARM-Dispatcher wählt für diesen Command den Handler `5CE8`. Unter ausdrücklich synthetischen RAM-Vorgaben sind dessen Feldauswertung, bedingte Umschreibung und Softwarestores jetzt zusammenhängend bis zum echten Rücksprung ausgeführt. Das schließt eine konkrete Lücke zwischen Hostfeldern und ARM-Zustand.

**Command 10 bezeichnet hier eine Befehlskennung. Eine Bedeutung als 10 MHz, Gleichheit mit Marvell-v7-Enums oder wirksamer Funkempfang ist nicht belegt.** Es gibt weiterhin keinen funktionsfähigen OpenTraffic-Empfänger.

## Welche Verbindung geprüft ist

Der PPC-Aufruf `FILE931494..9314A4` erreicht `91F56C` mit Command 10, Requestlänge 16 und Antwortlänge 4. Das Modell hält am Einstieg des Wrappers. Dessen Lock-, Initialisierungs- und weitere Helfer werden nicht ausgeführt. Statische Originalanker binden die Argumentübernahme und Headerstores: Byte `+0` ist die Commandkennung, LE16 `+2` die **Antwortlänge 4**. Die Requestlänge 16 wird separat behandelt.

Ein zweiter PPC-Lauf beginnt bei `9314A8` mit expliziten Registern und einem injizierten Header. Er führt die Originalstores samt drei echten Aufrufen des Endianswapblatts `90A1A4` bis vor `920B70` aus. Kanal- und Selektorregister sind dabei ausdrücklich 16-Bit-Werte. Unbeschriebene Requestbytes behalten ihr Startmuster. Der Aufruf von `920B70`, Hardwaresteuerung und Transport bleiben unausgeführt.

Die Testumgebung kopiert anschließend die tatsächlich erzeugten 16 Modellbytes in einen eigenen unveränderlichen ARM-Speicherbereich. Das ist eine **explizite Testkopie**, kein ausgeführter IOS-, PCI- oder DMA-Transport. Der ARM-Lauf beginnt am Dispatcherfragment `29E8`. Es liest den Commandbyte und lädt den Funktionszeiger bei `270EC + 8 + 4*Command`. Für 10 enthält `2711C` den Wert `5CE8`. Die ersten beiden Tabellenwörter `0A/64` sind veränderliche Softwarezähler; aus ihnen wird keine Commandbereichsgrenze abgeleitet. Der frühere Opcodeguard bei `2984` ist statisch bekannt, wird in diesem Dispatcherfragment jedoch nicht ausgeführt.

| Requestfeld | PPC-Herkunft im Packfragment | ARM-Auswertung und Ziel |
| --- | --- | --- |
| `+4`, LE16 | r27, ausdrücklich 16 Bit | r4; Halfword nach `303D0` |
| `+6`, LE16 geschrieben | r25, ausdrücklich 16 Bit | **Nur Byte +6** nach r7; gegebenenfalls verändert, dann Byte nach `303D6` |
| `+8`, LE16 | niedrige 16 Bit von r28 | r5; Halfword nach `303D8`; Bit `80h` wählt einen zusätzlichen Pfad |
| `+A`, Byte | niedrige acht Bit von r29 | r6; Nichtnull wählt später `11A04` |
| `+E`, Byte | niedrige acht Bit von r24 | r8; Boolean 0/1 nach `30CB0`, sofern der frühere hohe Call nicht erreicht wird |

Die übrigen Bedeutungseinheiten bleiben offen. Rohkanal 180 ist kein Beweis für 5900 MHz. Das hohe Selektorbyte `+7` wird von diesem Handler nicht als Breite gelesen. Das Softwarewort `[[H+1044]+18]` hat bereits im PPC-Packer bedingte Vorwirkungen; ihm wird keine RF-Registerfunktion zugeschrieben.

## Alter Selektor, Umschreibung und neue Klassifizierung

Der erste echte Aufruf von `595C` verwendet Request `+4` und den **alten** Wert aus `303D6`. Für Werte 1 bis 14 liefert er bei altem Selektor 3 die Kennung 1, sonst 2. Außerhalb 1 bis 14 liefert er 1; dies ist keine Kanalgültigkeitsprüfung.

Wenn diese erste Kennung 1 ist, das synthetisch vorgegebene Halfword `30362` nicht `23h` beträgt und der Eingangswert höchstens 26 ist, ersetzt der Handler den angeforderten Selektor:

| Roher Eingangswert | Neuer Selektor |
| --- | --- |
| 0 bis 10 | 4 |
| 11 bis 19 | 3 |
| 20 bis 26 | 0 |

Sonst bleibt das Requestbyte erhalten. Nach dem Store nach `303D6` ruft der spätere Pfad `595C` erneut auf und speichert die Kennung nach `303D4`. Dieser zweite Aufruf liest den **neuen** Selektor. Eine direkte Gleichsetzung von Requestbyte, aktuellem Zustand und externem v7-Breitenenum wäre deshalb unbegründet.

## Echte Rückkehr und unbetretene Grenzen

`5D54` ruft `11478` auf. Bei gleichen synthetischen Wörtern `30CD4/30CD8` führt das Originalblatt seinen bedingten `BX LR` wirklich aus. Im Modell wird keine Helferrückkehr ersetzt. Bei ungleichen Wörtern hält der Lauf vor `11494`, dem ersten MMIO-Read von `C00001D4`; weder diese Adresse noch `C000011C` sind gemappt.

Nach dem echten Gleichheitsrücklauf erfolgen die Hauptstores und Nullstores nach `303DA/303DE/303DC`. Bei gesetztem Requestbit `80h` folgen zusätzliche RAM-Stores, dann Halt am unbetretenen hohen Callee `D302D748`; nur dessen r0/r1-Argumente sind geprüft. Der weitere Livezustand, alle Stackargumente und die Wirkung des Callees sind nicht bewiesen. Ohne dieses Bit wird `+E` als Boolean gespeichert und die neue Klassifizierung ausgeführt. Bei `+A != 0` wird außerdem `30C44=1` geschrieben, dann vor `11A04` gehalten. Dessen CPSR-/IRQ- und weitere Wirkungen werden nicht modelliert.

Nur der verbleibende Pfad kehrt über den echten gespeicherten Rücksprung nach `2A04` zurück. Dieser ARM-Handlerabschluss beweist keine Host-Completion, Antwortgültigkeit oder RF-Annahme. Hohe Speicherbereitschaft, Registersemantik, passiver RX, echte stabile Empfangsbytes, 5900 MHz, 10 MHz und physischer Sampletakt bleiben offen.

## Reproduzierbare Prüfung und Erhaltung

Aus dem Repository mit Node.js und den separat vorliegenden Originalen:

```powershell
node src/analysis/check_cisco_rf_request_3_317.mjs C:/Users/cler/Cisco2702-Analysis/Unpacked/main-xx-payload ../cisco2702-main-8006 -
```

`-` schreibt keinen Beleg. Ein neuer Ausgabepfad erzeugt JSON ausschließlich, wenn er noch nicht existiert. Es gibt keinen Gerätezugang oder Sender in diesem Programm. Die eigenen Kopier- und Ausführungsgrenzen bleiben ausdrücklich Teil der Testvorgaben.

192 Hauptfälle mit vollständigem Handler-Rücklauf und acht zusätzliche Grenz-/Trunkierungsfälle bestehen mit **2.254 Hauptassertions, 6.988 PPC- und 14.985 ARM-Schritten**. Eine der acht zusätzlichen Kontrollen kehrt ebenfalls vollständig zurück; zwei halten am hohen Callee, zwei an `11A04`, drei vor dem MMIO-Read. Exakte Request- und ganze Zustandsbytes, unbeschriebene Nachbarn, Stack/Rücksprung und Vorwirkungen sind geprüft. Die skalaren Teilmodelle emulieren keine Nebenläufigkeit, Cache-, DMA-, IRQ-, MMU- oder RF-Wirkung.

Die neue separate Register-Halfword-Erweiterung ergänzt nur die benötigte eng begrenzte A32-Form. **18 eigene Kontrollen mit 32 Assertions** prüfen Byteordnung, positive/negative Registeroffsets, Predikation und konkrete Formabweisungen. Die bisherigen PPC-/ARM-Engines bleiben bytegleich. Die ungültigen Formen müssen den benannten Formfehler liefern; ein beliebiger Speicherfehler genügt nicht.

Das PPC-Original wird vollständig SHA256-geprüft, der innere ARM-Recordstream zusätzlich mit 8.653 Record-CRCs. Alle fünf geprüften Laufzeitadressen fehlen im Sparsepayload und werden ausdrücklich injiziert. Fehlen wird nicht als null interpretiert. Alle 256 Exportsnapshots und 60 Gesamtcheckpoints sowie die 15 unveränderlichen Dateien und vier historischen Dokumentversionen des unmittelbaren Vorgängers 3.316 bleiben erhalten. Dies ist ein Offline-Arbeitsstand mit eigenem lokalem Commit, kein neuer Gesamtcheckpoint oder AP-Image.

Die ersten beiden fehlgeschlagenen Runnerfassungen sind separat erhalten: ein falsches Registerwort im STH-Testanker und ein 32-Bit-Kanalfixture außerhalb der ausdrücklich benötigten 16-Bit-Vorgabe. Der Review verschärfte zusätzlich die Formabweisungskontrollen. Manuelle Adressfehler aus der Exploration (`1478/11478`, `33370/30370`, `30000000/C0000000`) wurden vor den endgültigen Aussagen durch Originalwörter und das unveränderte Teilmodell geklärt.

Belege: [Schlusslauf](../evidence/cisco-rf-request-final-3.317.json), [Korrekturen](../evidence/rf-request-corrections-3.317.json), [Erhaltung](../evidence/preservation-final-3.317.json), [unabhängiger Review](../evidence/independent-review-3.317.json). Der erste erfolgreiche Lauf und seine Erhaltungsaufnahme bleiben ebenfalls erhalten; der Schlusslauf bindet zusätzlich die vor dem Einfrieren korrigierten Dokumentzeichen. Die fünf Spezialisten arbeiten ausschließlich lesend. Keine Hardware, COM15, Firmwareübertragung, AP-Neustart, Netzwerkanfrage oder Push.

Die nächste sachliche Lücke ist die Verbindung dieser Rohfelder mit den Laufzeitparametern und dem tatsächlichen RF-Anwenden. Der [externe 10-MHz-Quellpfad](RF-10MHZ-SOURCE.md) und der [spätere Messplan](RF-MEASUREMENT-PLAN.md) bleiben getrennte Belege und erteilen keine Hardwarefreigabe.
