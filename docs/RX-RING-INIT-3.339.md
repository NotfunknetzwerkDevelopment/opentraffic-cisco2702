# Ringinitialisierung hinter eigenen Allokationsvorgaben

Die ursprünglichen RAM-Stores und die Endbedingung ergeben unter den getrennten Modellvorgaben **255 vorbereitete Frameadressen**. Der256. nominale Slot bleibt unbeschrieben. Ein zusätzlicher257. Record erhält nur das Sentinelwort60000000h. Diese Zahlen sind jetzt über ausgeführte Originalstores, Increment, CMP und BNE gebunden. Eine fortlaufende Peripherie- oder DMA-Schleife wurde nicht ausgeführt.

Alle Originaladressen und Offsets mit Hexziffern sind hexadezimal. Der hashgebundene ARM-Recordstream hat SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`.

## Echte Requestargumente, eigene spätere Basen

Zwei separate Starts bei D10220B0 lesen die ursprünglichen Tabellenrecords, berechnen die aufgerundete Elementgröße mal Anzahl und führen den jeweiligen echten BLX aus. Der Lauf endet **vor der ersten Instruktion des Allokators**. Keine Allokation oder Rückgabe wird ersetzt.

| Record | Ziel für einen späteren Rückgabewert | Elementgröße / Anzahl / Alignment | Tatsächliches Requestargument |
| --- | --- | --- | --- |
|2B784 | State2E9CCh+A0h |8h /101h /8h |808h Byte, Callee32F4 |
|2B798 | State2E9CCh+9Ch |200000h /1 /20h |200000h Byte, Callee3270 |

Der Ringrequest umfasst somit257 Records à8 Byte; der zweite Request beschreibt einen2-MiB-Block mit angeforderter32-Byte-Ausrichtung. Das ergibt nominal256 Spannen à2000h, keine gemessene DMA- oder Cacheeigenschaft. Die später verwendeten Basen R und F sowie die eigenen Kapazitäten808h beziehungsweise200000h sind ausdrücklich **separate Postallocatorvorgaben**.

Die vorhandene MUL-/RSB-Semantik wird nur für diesen gebundenen Requestprefix wiederverwendet. Die einzige neue ISA-Form ist exakt Originalwort `E4830008` bei D10221D8: `STR r0,[r3],#8`. Es gibt keinen allgemeinen Ausbau des Postindexdecoders.

## Originalstores und Gleichheitsende

Der erste Ringstart D10221B4 liegt hinter unbetretenen Peripheriestores. Er setzt unter den eigenen Vorgaben r6/r3=R, r12=F+1FE000h, r0=80020000h und r1=8000A000h. Danach:

| Anker | Ausgeführte Wirkung |
| --- | --- |
|D10221D4 | Frameadresse nach `[Slot+4]`. |
|D10221D8 | Wort80020000h nach `[Slot]`, danach Slotcursor+8. |
|D10221DC | CMP des neuen Slotcursors mit R+7F8h. |
|D1022200 | Im gesonderten Nachlauf Frameadresse+2000h. |
|D1022204/D1022208 | CMP mit F+1FE000h; echter BNE zurück nach21D4, solange ungleich. |

Die Endbedingung folgt aus der Ausführung und wird nicht durch eine Hostschleife mit fest vorgegebenen255 Durchläufen erzwungen. Die letzte vorbereitete Frameadresse ist F+1FC000h. Ihr Increment erreicht F+1FE000h und beendet die ursprüngliche Gleichheitsschleife. Die abschließenden Stores laufen ebenfalls echt:

| Lage | Finaler Zustand im eigenen RAM |
| --- | --- |
|Slots0..254 | Je Wort80020000h und Frameadresse F+2000h×Index. |
|Slot255 bei R+7F8h | Beide Wörter unverändert aus der eigenen Anfangsbelegung. Keine Behauptung ursprünglich nulliger oder hardwaregültiger Leerbytes. |
|State+80h, Store D1022214 | R+7F8h. |
|Sentinelrecord256, erstes Wort bei R+800h, Store D102221C |60000000h. |
|Sentinelrecord256, zweites Wort bei R+804h | Unverändert. |

Das letzte nominale Frameintervall ab F+1FE000h erhält im betrachteten Pfad keinen Slotverweis. Daraus wird kein ursprünglicher Fehler oder allgemeiner Reservierungszweck abgeleitet.

## Die Peripherielücke bleibt sichtbar

Jede nominale Slotvorbereitung endet bereits vor D10221E0, einem bedingten Read von **8000A390h**. Der anschließende Peripheriestore ist ebenfalls unbetreten. Ein vollständiger ununterbrochener Storeloop ohne diese Schritte wäre eine falsche Beschreibung.

Der Nachlauf beginnt deshalb jeweils in einem **frischen eigenen CPU-Kontext bei D10221FC**. Benötigte Register und Flags sind eigene Post-MMIO-Vorgaben, abgeleitet vom vorher geprüften RAM-Präfix. Der vom nominalen MMIO-Zweig verwendete, im RAM-Nachlauf tote r5-Wert wird zusätzlich synthetisch variiert. Eine tatsächliche MMIO-Rückkehr, IRQ-Erhaltung, Dauer oder physische Publikation wird damit nicht behauptet.

Der gleiche eigene Ring-RAM bleibt zwischen diesen getrennten Kontexten erhalten. Nach seiner Anfangsbelegung schreibt nur Originalcode hinein. Pro Kette gibt es256 CPU-Kontexte,255 unbetretene MMIO-Lücken und512 Originalstores:510 Slotstores, einen Statecursorstore und ein Sentinelwort. Der letzte Nachlauf endet vor D1022220, der folgenden Peripherieadressbildung. Alle Hardwarezugriffe bleiben ungemappt.

Eine zusätzliche beschädigte numerische Kontrolle beginnt direkt am Slot255 mit Frameadresse gleich dem nominalen Endlimit. Dieser Einstieg kann nicht aus dem vorherigen nominalen BNE folgen. Er schreibt noch einen Slot und erreicht nach drei tatsächlich übersprungenen LS-Instruktionen die andere MMIOreadgrenze D10221EC. Ein gesonderter Post-MMIO-Start führt das ursprüngliche HI-Cursorreset aus; das nächste Frameincrement verfehlt das Gleichheitsende. Das ist ausschließlich eine Modellkontrolle und kein gültiger Liveeingang oder Original-Livefehler.

## Nachbau und geprüfter Umfang

```powershell
node src/analysis/check_rx_ring_init_3_339.mjs ..\cisco2702-main-8006 -
```

Zwei Allokationsrequestprefixe, zwei bedingte RAM-Ketten und eine beschädigte Extra-Slotkontrolle bestehen mit **3.607 Assertions /3.646 Originalschritten**. Ganze Ring-/State-/Stackbytes samt Guards, sämtliche Storeadressen/-werte/-breiten, tatsächliche Writebacks und Verzweigungen, beide MMIOgrenzen und der ungemappte Framepool sind geprüft. Sechs unveränderliche338-Dateien sind erneut nur per Hash auf Erhaltung geprüft; alte Suiten werden nicht wiederholt. [Modellbericht](../evidence/rx-ring-init-final.3.339.json).

Die separate enge Opcodekontrolle besteht mit **270 Fällen /787 Assertions**. Sie prüft Byteoracles, sämtliche16 NZCV-Belegungen, Writeback einschließlich32-Bit-Wrap, PC/Trace sowie Store-/Fetchabweisung und Delegation anderer Formen. Fehlende oder verbotene Stores ändern weder CPUzustand noch RAM; das Observermetadatum `Memory.currentPC` darf dabei die fehlgeschlagene Instruktion bezeichnen.

| Gepinnter Originalbereich | SHA256 |
| --- | --- |
|D10221B4..D1022220 exklusiv | `1151a9c081774312c31e6c5a3653cbba6cbb2a63fdc8c5e21c27e3fc1f225a48` |
|2B784..2B7AC exklusiv | `3d7b4bd40897891665aea2bf471a0ce645664d9edc8bc65e3d3d3c829729d21d` |
|D10220B0..D102211C exklusiv | `d3ddc6397592f35c6c83b56a54a189e62291c4c06dc4e4a5108ed1ba1c47ab85` |

Frame+54h, Flag80h und alle Payloadbytes bleiben ungemappt. Ein realer Allokations-/Backing-/Cache-/DMA-/IRQ-/Live-Leasevertrag, FCS-/MPDU-Gültigkeit, TXsafe und RF-Empfang sind weiterhin nicht nachgewiesen. Die338-Dateien und bisherigen Engines bleiben bytegleich.
