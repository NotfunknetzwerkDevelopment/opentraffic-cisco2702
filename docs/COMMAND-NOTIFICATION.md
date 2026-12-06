# Pendingmaske und Bit-20h-Handler – Offline-Stand 3.319

Die niedrige Benachrichtigung des hohen Commandzweigs ist jetzt einem konkreten Verbraucher zugeordnet: `1F7C` übergibt `20h` an `1D88`; das Pendingwort `2D0E8` wird später übernommen und gelöscht, und Bit `20h` führt zum Handler `4E58`. Dieser besitzt echte RAM-Abbruchpfade. Der aktive Pfad erreicht zuerst einen MMIO-Read von `8000A300`.

Das schließt eine weitere Softwarekante. Eine Verbindung von diesem Bit zum separaten Apply-State `D35557F0` oder zum wirksamen RF-Anwenden ist weiterhin nicht bewiesen.

## Ursprüngliche Benachrichtigung und getrennte Grenzen

Der hohe Zweig erreicht `1F7C` bei `D302DAD4` nach weiteren ungeklärten Aufrufen einschließlich des Loggers. Der Nullflagpfad überspringt dies. Ein eingehender Command erzeugt daher nicht nachweislich immer diese Meldung.

`1D88` liest und verändert CPSR, lädt das alte vollständige LE32-Wort `[2CCE0+408]=[2D0E8]`, verknüpft es per OR mit der Eingangsmaske und speichert das Gesamtergebnis. **Der alte Pendingwert** entscheidet über den folgenden Weckzweig. Bei altem Wert null erreicht der Code mit Argument `2D0EC` das Thumbziel `26BED`; auch eine hypothetische Eingangsmaske null würde diesen Zweig nehmen. Bei vorher nichtnulligem Pendingwort überspringt der Code diesen Aufruf.

Der spätere Worker übergibt denselben Zahlenwert `2D0EC` an das Thumbziel `26BA5`. Dessen Wirkung, erfolgreiche Rückkehr, tatsächliche Warte-/Wecksemantik und Threadausführung bleiben offen. Die Originalanker binden lediglich die Zeigerübergabe.

Der neue Postingtest beginnt ausdrücklich bei `1D98`, nach der ausgelassenen CPSR-Änderung. Er endet vor Thumb-BLX oder vor der CPSR-Wiederherstellung. Ein zweites Fragment beginnt bei `28E0`: Es übernimmt die volle Pendingmaske nach r4 und löscht `2D0E8` sowie `2D10C`. Halt ist vor MSR bei `28F0`; der folgende ursprüngliche MMIO-Read bei `28F4` wird nicht ausgeführt.

Damit sind OR-, Read- und Clear-Wirkungen auf eigenen RAM-Bytes geprüft. Der Postinghelper ist an seinem Haltpunkt noch nicht abgeschlossen; Take verwendet ausdrücklich einen neuen CPU-Kontext, und vor Dispatch wird der PC separat gesetzt. Kein Weck-/Threadübergang wird dadurch ausgeführt. Die Fragmente beweisen weder IRQ-Schutz noch Atomizität, tatsächliche Zustellung, einen Lauf pro Command oder Requestidentität. Wiederholte gleiche Bits fallen rechnerisch zusammen; die Maske enthält keinen Ereigniszähler oder Generationstoken.

## Dispatchpriorität und Handlergates

Der getrennt gestartete Dispatchtest beginnt erst bei `2AE4`. Vorheriges Bit-1-/Bit-2- und Commandhandling sowie Barrieren werden nicht als ausgeführt behandelt. Innerhalb des geprüften Ausschnitts gilt diese Reihenfolge:

| Bit | Erster ursprünglicher Aufruf |
| --- | --- |
| `04h` | `162E8` |
| `08h` | `1C630` |
| `10h` | `2570` |
| `20h` | `4E58` |

Gemischte Masken halten am ersten erreichten unbekannten Callee. Keine Rückkehr daraus wird erfunden, um den späteren `20h`-Zweig zu erreichen. Nach dem `20h`-Abschnitt endet der Test bei `2B2C`; weitere Maskenbits bleiben außerhalb.

`4E58` liest zunächst das Laufzeitbyte `D34EFE15`. Null führt zum echten Epilog und Rücksprung nach `2B2C`, ohne MMIO. Bei nichtnulligem Flag und numerischem Laufzeitwort `2F494 != B3h` müssen zusätzlich diese Bedingungen erfüllt sein:

| Feld | Vergleich |
| --- | --- |
| LE16 `30732` | gleich LE16 `303D2` |
| Byte `30731` | gleich Byte `303D7` |
| Byte `306FE` | gleich null |

Jede Abweichung erlaubt ebenfalls den echten Rücksprung. Der B3-Zweig überspringt diese Vergleiche. Erst danach hält der aktive Modellpfad vor `4ED8`, dem Read von `8000A300`. Es wird keine MMIO-Adresse als Daten-RAM gemappt.

Diese aktuellen und vorgemerkten Felder sind nicht die Request-Hauptstores `303D0/303D6` aus 3.317. Ihre Belegung ist im Test ausdrücklich synthetisch. Ein gesetztes Pendingbit liefert ihre Werte nicht mit und bestätigt keine gemeinsame Paket- oder Commandgeneration.

Eine zusätzliche sequenzielle Testinjektion setzt nach der Übernahme ein neues Bit in das Pendingwort. Der alte r4-Snapshot bleibt erhalten, während das neue Pendingwort bestehen bleibt. Das ist eine kontrollierte RAM-Reihenfolge zwischen getrennten Fragmenten, keine simulierte Nebenläufigkeit oder Aussage über echte Interruptzeitpunkte.

## Prüfung und Erhaltung

```powershell
node src/analysis/check_arm_pending_dispatch_3_319.mjs ../cisco2702-main-8006 -
```

Node.js und der separat vorliegende Originalstream sind erforderlich. `-` schreibt nichts; ein neuer Ausgabepfad erzeugt einen zusätzlichen JSON-Beleg ohne Überschreiben. **40 Maskenszenarien, sechs Gatefälle und eine späte Injektion bestehen mit 476 Assertions und 1.182 ARM-Modellschritten.** Exakte Kontroll-/Statebytes, echte Gate-Rücksprünge und aktive Stackframes sind geprüft. Die bisherigen Engines bleiben bytegleich.

Die Laufzeitorte fehlen im Sparsepayload und werden nicht als null aus der Datei erfunden. Die korrekten Thumbzahlen `26BED/26BA5` ersetzen frühere manuelle Explorationsangaben `2BBED/2BBA5`; die Calls bleiben unbetreten. Kein CPSR-, Thumb-, Wait-, IRQ- oder Hardwaremodell wird daraus abgeleitet.

Alle 60 Gesamtcheckpoints, 256 Exportsnapshots und die sieben unveränderlichen Dateien plus vier historischen Dokumentversionen von 3.318 bleiben erhalten. Kein neuer Gesamtcheckpoint oder AP-Image. Letzter nativer Test 3.298, vollständige Original-Recovery 3.299b.

Belege: [Modelllauf](../evidence/arm-pending-dispatch-3.319.json), [Erhaltung](../evidence/preservation-3.319.json), [unabhängiger Review](../evidence/independent-review-3.319.json). Fünf Spezialisten prüfen ausschließlich lesend. Kein Hardware-/COM15-/Netzwerkzugriff, Transfer, Neustart oder Push. Reale RF-Daten, 5900 MHz / 10 MHz, Passivzustand und Sampletakt bleiben unbelegt.
