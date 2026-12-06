# RF-Callback und Parameterbank – Offline-Stand 3.318

Die RF-Routine besitzt eine konkret gebundene, bedingte Verbindung zum Selektor aus 3.317: Ein Installationsfragment setzt `[300A0+E0]=59EC`; `1FF58` lädt später diesen Callback und ruft ihn mit dem Objekt auf. `59EC` erreicht bedingt den Parameterverbraucher `D1002448`, der ausdrücklich `Byte[303D6]` liest. Damit ist ein Leser des Commandzustands hinter einem ursprünglichen RF-Callback identifiziert.

Das ist eine **statische Verbindung mit getrennt geprüften RAM-Fragmenten**. Vorherige Tabellen-, MMIO- und unbekannte Helfer sind nicht als ausgeführt anzusehen. MHz-Einheiten, tatsächliches RF-Anwenden, Passivzustand und Empfang bleiben offen.

## Gebundene Kanten und ihre Grenzen

| Originalkante | Belegter Datenfluss | Begrenzung |
| --- | --- | --- |
| `A570..A5C0` | Objektbasis `300A0`, Callback `E0=59EC` | Fragment setzt gleichzeitig `303D6=0`; späteren Requestzustand nicht erhalten voraussetzen |
| `2012C..20134` | `[Obj+E0]` laden, `r0=Obj`, echter BLX | Modell startet an diesem Fragment und hält am Callbackeingang |
| `59EC / 5B14` | Objekt in r5, später frischer Read `[Obj+B8]` | Frühere Helfer wie `1FAF0` bleiben unbetreten; B8 kann vorher verändert worden sein |
| `5B14..5BA0` | B8-Wert bedingt nach `D1002448` | Eventuell `+C8h`; `D1004998 != 0` überspringt den Parameterpfad; weitere Helfer liegen davor |
| `D1002458 / 245C` | aktuelles `303D6` nach `D10023D0` | Basiszeiger und Revisionswort stammen aus nicht belegtem Laufzeit-RAM |

Die bedingte Addition von `C8h` hängt an `303D4=1`, Halfword `30362=23h` und Eingang höchstens `1Ah`. Das ist keine nachgewiesene Frequenzumrechnung. RFmain selbst schreibt B8 im geprüften Funktionskörper nicht; vorherige indirekte Aufrufe verhindern trotzdem die Annahme eines konstanten Livewerts. Die registrierte Callbackadresse ist ebenfalls kein Beweis für ihre spätere unveränderte Livebelegung.

Andere Schreiber können `303D6` ersetzen. 3.317 beweist deshalb keine dauerhafte Identität zwischen einem Request und der späteren Bankauswahl. Der neue Test behandelt den aktuellen Selektor ausdrücklich als separate Vorgabe nach dem Installationsreset.

## Parameterbank und erste Datenweitergabe

Mit `B=LE32[D1031584]` und `R=LE32[2F494]` führt das Originalblatt folgende reine Rechnung aus; alle Offsets sind hexadezimal. R bezeichnet den numerisch geprüften Laufzeitwert; das Arbeitslabel Revision enthält keine neue Messung der Chiprevision.

| Selektor | R=B3 | R ungleich B3 |
| --- | --- | --- |
| 6 | B | B |
| 0 | B+6C | B+90 |
| alle anderen | B+36 | B+48 |

Die Additionen sind modulo 32 Bit geprüft. Null- und Wrapfälle sind Zahlenkontrollen ohne Beweis gültiger Zeiger. Die drei Laufzeitorte fehlen im Sparsepayload des Originalstreams. Insbesondere werden weder B noch Tabelleninhalte aus fehlenden Datei-Globals als null rekonstruiert. Die echte Parameterbeschaffung verwendet unter anderem `3270` und `1E318` mit weiteren ungeklärten Helfer-/MMIO-Grenzen.

Der Consumer wird im Modell **separat bei `5B94`** mit einem synthetischen Eingang gestartet. Das führt den echten Call nach `D1002448` und das echte Selektorblatt aus; Rückkehren aus den davor liegenden Callbackhelfern werden nicht erfunden. Die Tabellenbytes sind eigene unveränderliche Fixtures.

Bei R=B3 und Eingang größer 14 werden Header an Bankoffsets `0/12/24` geprüft. Sonst prüft der suchende Pfad bei `303D4=1` auch `0/12/24/36/48`. Byte `+1` ist die untere, Byte `+0` die obere Vergleichsgrenze. Die Sentinelwerte `+1=0` oder `+0=FF` führen bei B3 zum echten Rücksprung, im anderen Suchpfad vor den Diagnosehelfer `43B4`.

**Erschöpfung ist keine Abweisung:** Nach vollständigen Misses steht r4 bei `Bank+36` beziehungsweise `Bank+5A`; anschließend wird das dortige Byte `+2` weitergereicht. Diese Folgebytes sind im Test bewusst zusätzlich gemappt. Daraus folgt weder eine gültige Tabellengrenze noch ein gemessener Originalfehler. Bei anderer Klassifizierung als 1 überspringt der Nicht-B3-Pfad sogar die Headerprüfung und verwendet sofort das erste Byte `Bank+2`.

B3 mit Eingang höchstens 14 wechselt stattdessen zum Pointer `B+A2` und hält vor `D1001DD0`. Das ist eine andere unbetretene Grenze.

Die normalen Fälle erreichen `1F8AC` mit Index `3BEh` und dem tatsächlich gelesenen Recordbyte. Genau drei weitere Original-Recheninstruktionen ergeben die numerische Storeadresse `A0004EF8`; der Lauf hält **vor STR bei `1F8B8`**. Es wird kein MMIO-Store ausgeführt. Adresse und Index belegen keine Registerfunktion oder zulässige RF-Änderung.

## Getrennte Pfade bleiben getrennt

Die statisch sichtbaren Stores des hohen Commandzweigs zielen auf Mirrorfelder ab `D35A1E88`; der Nullflagpfad kehrt vorher ohne diese Stores zurück. Der separat gefundene Apply-Caller lädt dagegen `D35557F0+4/+35` und ruft `D1004D0C`, das später `1FF58` erreicht. Dessen Werte kommen aus einem anderen Context-/Tabellenauswahlpfad; eine direkte Kopie aus Command 10 ist nicht bewiesen. Eine Benachrichtigung und weitere CPSR-/Thumb-/Helfergrenzen liegen dazwischen. Diese hohen Bereiche sind statischer Explorationskontext außerhalb der sechs Bereiche des unten genannten Modelltests.

`D1026B48` ist ein ursprünglicher Formatstring mit Chan-/BW-Feldnamen. Seine Übergabe an den Logger ist kein RF-Callback und gibt den Rohwerten keine MHz-Bedeutung. Auch der eigene negative Befund ist damit präziser: bekannte Softwarefelder und statische Aufrufe ersetzen keinen Nachweis des tatsächlichen Hardware-Anwendens.

## Nachbauen und Erhaltung

```powershell
node src/analysis/check_cisco_parameter_path_3_318.mjs ../cisco2702-main-8006 -
```

Mit Node.js und dem separat vorliegenden hashgeprüften Originalstream. `-` schreibt nichts; ein neuer Ausgabepfad erzeugt einen zusätzlichen JSON-Beleg ohne Überschreiben. Der Test prüft sechs Originalbereiche, 14 feste Anker, ein Installations-/Dispatchszenario, 54 Selektorblätter und 72 Consumerfälle. **553 Assertions und 5.963 ARM-Modellschritte** bestehen. Die Tabellen-/Zustandsbytes bleiben unverändert, der frühe Installationsreset wird exakt mitgeprüft.

Alte C-Quellen, Engines, Images und alle 60 Gesamtcheckpoints bleiben erhalten; 256 Exportsnapshots und 15 unveränderliche Dateien plus vier historische Dokumentversionen des Vorgängers 3.317 sind frisch gebunden. Kein neuer Gesamtcheckpoint und keine native AP-Ausführung. Letzter nativer Test 3.298, Original-Recovery 3.299b.

Belege: [Modelllauf](../evidence/cisco-parameter-path-3.318.json), [Erhaltung](../evidence/preservation-3.318.json), [unabhängiger Review](../evidence/independent-review-3.318.json). Fünf ausschließlich lesende Spezialreviews begleiten die Arbeit. Keine Hardware, COM15, Übertragung, AP-Neustart, Netzwerkanfrage oder Push. Weiterhin kein funktionsfähiger Funkempfänger.
