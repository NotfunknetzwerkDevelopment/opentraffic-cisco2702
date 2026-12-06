# RX-Producer bis Completion: noch keine belegte Füllspanne

Stand 3.362 verfolgt eine zusätzliche Caller-Kante hinter der bereits bekannten A-Requeststruktur. Der neue Originalpfad bindet ein numerisches Zielwort über `Obj+0x2C` an den Aufruf von `192A4`. Das schließt eine fehlende Callerbeziehung, aber nicht die offene Datenherkunft: Weder ein aktuelles Free-Ring-Ziel noch der tatsächliche Geräte-Schreibumfang, Completion oder ein gefülltes Byteende bei `E+8` sind damit belegt.

## Mode-0-Längenrequest

Der gebundene Mode-0-Pfad verwendet `G=u16[state+0x2E]` und `W0=u16[Frame+0x60]`. Er bildet zuerst `W1 = W0 > G ? 500 : W0`, rundet `R=(W1+3)&~3` auf vier Bytes und setzt dann `N=R>G ? 500 : R`. `N` wird als `u16` in das Requestfeld `A+0` geschrieben. Der Wert 500 ist ein bedingter Ersatzwert, kein Sättigungsclamp.

Ohne einen der beiden Ersatzfälle liefert die Rundung `ceil4(W0)` und höchstens drei zusätzliche Anforderungsbytes. Das beweist keinen entsprechenden Geräte-Write. Auch die Ersatzfälle beweisen weder gefüllte Bytes noch einen `E+8`-Tail. Die konkreten Beispiele `W0=143, G=143 → N=500` und `W0=144, G=1728 → N=144` sind Requestarithmetik; für beide bleibt die Zahl tatsächlich geschriebener Zielbytes unbekannt.

## Drei getrennte Vorläuferpfade

- Der interne ARM-8-Byte-Statusslot enthält Status, Längenmetadaten und einen Framezeiger. Er benennt keine acht Payload-Endbytes.
- Der PPC-4-Byte-HostDone-Descriptor kopiert beziehungsweise veröffentlicht ein numerisches Wort/Token. Er ist keine Framekopie und bestätigt keinen Payloadumfang.
- Der geschützte `W+8`-Zweig ändert Längenhalfwords unter Guards und Phasenannahmen. Seine CPU-Stores schreiben keine Payloadbytes an `[E,E+8)`.

Diese Pfade dürfen nicht zu einer Producer-zu-Completion-Kette zusammengesetzt werden. Insbesondere ist ein angeforderter Zählerwert kein Nachweis eines tatsächlich initialisierten Zielintervalls.

## Prüfumfang und Grenze

Die neue statische Ergänzung bindet 65 Prüfungen, 48 Wortanker, acht Quellbereich-Pins und acht Sprungzielbindungen. Der unabhängige Peer bestätigte mit 27 Prüfpunkten sechs frühere Bereichs-Pins, neun gemeinsame Wortanker und 30 gespeicherte Mode-0-Fälle. Keine CPU-Ausführung, Hardware, COM15, Netzwerkzugriff oder alte Suite wurde verwendet.

Es fehlt weiterhin eine durchgehende Original-/Gerätekante, die für denselben ungeschützten normalen RX-Frame das Ziel und ein vollständig initialisiertes Byteintervall bis mindestens `E+8` an den Completion bindet. Auch die aktive IOS-Zuordnung, Cache/DMA-Kohärenz, Pufferbesitz, FCS und RX-erhaltende TX-Unterdrückung bleiben getrennte offene Verträge. [Kuratierter Beleg](../evidence/rx-producer-boundary-3.362.json).
