# Offline-Arbeitsstand 3.304: Quelle und Länge des zweiten Done-Deskriptors

Der zweite Deskriptor aus `[Obj+8]` ist jetzt an seine hohe ursprüngliche Konstruktion gebunden. Seine vorgesehene Quelle ist das Wort bei `Obj+2C`, seine Länge vier Byte. Begrenzte Originalfragmente laufen ausschließlich im eigenen ARM-Teilmodell mit synthetischem RAM. Es gibt keine ausgeführte DMA-Kopie, Hardwareaktion oder neue Firmware.

Alle Adressen und Feldoffsets mit Hexziffern sind hexadezimal. Die Objekt-, Cache-, Frame- und Registerwerte der Fälle sind ausdrücklich synthetisch. Die tatsächlichen Laufzeitbelegungen wurden nicht gemessen.

## Echte Konstruktion aus dem hohen Originalcode

Das Fragment `D1022230..D1022300` gehört zum hohen ursprünglichen Initialisierer. Es ruft bei `D102227C` den unbekannten Helfer `3270` auf. Ein erster Lauf stoppt vor dessen erster Instruktion. Für die anschließenden Feldprüfungen werden Register und Rückgabewert **neu synthetisch vorgegeben**; eine normale Rückkehr oder Erhaltung durch den Helfer wird nicht als ausgeführt behauptet.

Für Index i werden drei getrennte numerische Deskriptoradressen gebildet:

| Feld | Belegte numerische Belegung |
| --- | --- |
| `[Obj+0]` | `D10320B0 + 0x20*i` |
| `[Obj+4]` | `D10340B0 + 0x20*i` |
| `[Obj+8]` | `B = D10360B0 + 0x20*i` |
| `[B+4]` | `Obj+2C` |
| LE16 bei `B+0` | 4 |
| `[B+C]` | 0 |
| `[B+10]` | Callbackwert `1A0AC` |
| `[B+14]` | Obj |

Die Literaladresse für die B-Basis ist `D1022298 + 8 + E4 = D1022384`. Der Modelltest prüft diese A32-PC-Regel gesondert. Die Schleife erhöht den Index bis 256 und die Objektadresse um `50`.

Die 266 Konstruktorfälle prüfen alle Indizes 0..255, zusätzliche Objektbasen und zwei synthetische nullige Helferrückgaben. Daraus folgt keine Unterstützung eines Allokationsfehlers im vollständigen Programm. Die getrennten RAM-Mappings sind Modellbedingungen: Ein allgemeiner Live-Nichtalias zwischen B und einem Objektfeld `Obj+20` ist damit nicht belegt. Der früher gefundene eingebettete Deskriptorweg darf nicht allein wegen ähnlicher Felder gleichgesetzt werden.

**Hohe Originalbytes im Recordstream beweisen keine Zugreifbarkeit aus dem eigenen Minimalstart.** Der eigene Lader wird nicht geändert, hohe Records werden nicht nachträglich gestartet und keine ursprünglichen Peripheriestores nachgespielt.

## Herkunft des Quellworts

`195AC` lädt `[Obj+30]` als Eingang für `19080`. Dessen begrenzter Cachepfad liest numerisch:

```text
Wort = [[state+40] + 4*LE16[state+34]]
state = 2E9CC
```

Bei Nichtnull wird der Index modulo 256 erhöht. `195BC` speichert das Rückgabewort unverändert nach `Obj+2C`. Nullwort, übergroßer Eingang und der Übergang des Auffüllzählers auf 0 werden separat geprüft. Die Läufe stoppen vor Diagnosezugriffen beziehungsweise vor `18C6C`; dessen Auffüllwirkung bleibt unausgeführt.

Die 64 Quellen-/Modusfälle verwenden auch ungerade und hohe numerische Wörter. Solche Kontrollwerte sind keine gültigen Empfangspuffer. Sie zeigen nur, dass der lokale Datenfluss das Cachewort unverändert weiterreicht. Die Herkunft tatsächlicher Cachebytes aus einem Free-Ring-Transfer und ihre reale Byteordnung/Sichtbarkeit werden dadurch nicht gemessen.

## Der Modus trennt die weiteren Pfade

Derselbe ursprüngliche Initialisierer schreibt bei `D1022308` den Wert 1 nach `C0000560`. Dieser Store wird nur statisch gebunden. Das Modell führt ihn nicht aus; sein späterer Leser erhält einen eigenen schreibgeschützten synthetischen Moduswert.

- Bei Modus 1 setzt `192A4` den Callbackwert `1921C`, schreibt im Frame den ARM-Wert `ECEC0000` und hält vor `CB1C`. Dessen Ausführung und Scheduling bleiben offen. Aus PPC-Big-Endian-Sicht ergibt der Marker `0000ECEC`: **Diesen Sonderzweig weist unser Normalparser bewusst ab.**
- Modus 0 ist ein separat vorgegebener Vergleichsfall. Er bereitet Deskriptor A vor und hält vor `18BB8`. Er ist kein automatisch anschließender Ablauf unter dem unveränderten Initialisierer.

Der spätere tatsächliche Livewert des Modus und weitere Schreiber sind nicht ausgeschlossen oder gemessen. Die Deskriptorbindung bestätigt weder das normale `D+80`-MPDU-Format noch FCS, GN/BTP oder echte Funkdaten.

## Getrennter Callbackeinstieg und offene Lebensdauer

Die Funktion `1921C` wird in einem **neuen synthetischen Einstieg** mit dem vorbereiteten Objekt untersucht. Keine Rückkehr aus `CB1C`, `18BB8` oder einem Scheduler wird vorausgesetzt. Sie reserviert den alten Done-Slot über `19120`, trägt ihn nach B+8 ein und hält erneut vor `18BB8`. Quelle und Länge bleiben in diesem begrenzten Abschnitt erhalten. Der im Modell schreibgeschützte Done-Ring bleibt vollständig unverändert: Es wurde keine Vierbytekopie simuliert oder als abgeschlossen behauptet.

Der spätere B-Callbackwert `1A0AC` ist ebenfalls an Obj als Argument gebunden. Zwei getrennte Einstiegskontrollen halten bereits vor dem dortigen Helfer `2010`. Dessen Wirkung, nachfolgende Rückgabe, Wiederverwendung und Erhaltung der Quellbytes bleiben offen. Eine Konstruktorbelegung garantiert keine dauerhafte Belegung über fremde Funktionen.

## Zusätzliche Grenze auf dem PPC

Ein eigener begrenzter Lauf über `FILE929C18..929C98` prüft den Hostbereichstest vor dem Slotclear. Er erwartet numerisch LE32(`D+20000000`). Der geladene Bereich lautet `L <= D < U`, mit synthetisch vorgegebenen Werten aus `VA0563F040` und `VA0563F028`.

Auch ungerades D und U−1 bestehen diesen reinen Bereichstest. Der Block prüft keine vollständige Präfix-/Payloadspanne und dereferenziert D/P noch nicht. Bei Erfolg leert er den Slot und rückt den Cursor vor; spätere Paket-/Trackingprüfungen folgen erst danach. Die 16 Fälle mit 64 Assertions und 378 Originalschritten belegen weder eine Live-Kopierstelle noch einen gültigen Frame.

## Prüfungen und Reproduktion

| Prüfgruppe | Ergebnis |
| --- | --- |
| Eigenes A32-Teilmodell | 348 Kontrollen, 671 Assertions |
| Konstruktorfragmente | 266 Fälle |
| Quellen-/Modusfälle | 64 Fälle |
| Weitere Grenzen | 2 Präfix-, 3 Größen-/Auffüll- und 2 B-Callbackfälle |
| ARM-Datenflussbeleg einschließlich statischer Bindungen | 2.969 Assertions, 14.305 Original-Modellschritte |
| Gesamt ARM mit Teilmodellkontrollen | 3.640 Assertions |
| Getrennter PPC-Bereichscheck | 16 Fälle, 64 Assertions, 378 Originalschritte |
| Originalstream | 4.327 Records, 8.653 CRC-Vergleiche |

Das Teilmodell unterstützt nur die benötigten A32-Formen. Bedingungsflags und arithmetischer Überlauf werden gegen feste Wahrheitstabellen beziehungsweise ein BigInt-Orakel geprüft; Byte-/Halfword-Nachbarn, PC+8, Link-PC+4 und reservierte Formen sind separat abgedeckt. Es ist kein unabhängig validierter vollständiger ARM-Emulator. Thumb, IRQ, Privilegien, MMU, Cache, DMA und Zeitverhalten fehlen. Die QA fand im ersten Entwurf eine zu weite Writeback-Form; sie wurde korrigiert und als negativer Kontrollfall aufgenommen. [Arbeitskorrekturen](../evidence/model-corrections-3.304.json).

[ARM-Modellbericht](../evidence/ARM-done-descriptor-model-3.304.json) · [PPC-Guard](../evidence/PPC-done-range-model-3.304.json) · [unabhängiger Review](../evidence/independent-review-3.304.json).

Mit Node 26.13.1 aus der Repositorywurzel:

```powershell
node src/analysis/check_arm_done_descriptor_3_304.mjs "PFAD\zum\cisco2702-main-8006" "NEUER-ARM-BELEG.json"
node src/analysis/check_ppc_done_range_3_304.mjs "PFAD\zum\main-xx-payload" "NEUER-PPC-BELEG.json"
```

Mit `-` als Ausgabepfad erfolgen nur lesende Prüfungen. Das innere ARM-Original benötigt SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`, das PPC-Original `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Vollständige Originalimages und private Zugriffshilfen werden nicht mitgeliefert.

Alle alten Exportdateien und Ergänzungsartefakte bleiben erhalten; fortgeschriebene Statusdateien sind mit ihren alten Git-Blobs gebunden. Die C-Parser wurden nicht geändert und ihre 3.302-Tests nicht erneut ausgeführt. Arbeitsstand 3.304 ergänzt die unveränderten 60 Gesamtcheckpoints. Letzte eigene native AP-Ausführung bleibt 3.298, vollständige Original-Recovery 3.299b.

Als Nächstes bleiben der `CB1C`-/Schedulerpfad und der tatsächliche Abschluss vor B-Callback und Quellenwiederverwendung zu verfolgen. Vier vorbereitete Quellbytes sind kein DMA-/PPC-Sichtbarkeits-, Besitz-, RF- oder 5900-MHz-/10-MHz-Nachweis.
