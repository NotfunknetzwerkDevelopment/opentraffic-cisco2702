# RX-Kopierpfad und offene Tail-Spanne

Stand 3.361 verfolgt die Original-RX-Anfrage vom normalen Bodyrequest `P48+8` bis zum tatsächlichen Copy-Helper. Die Untersuchung bindet neue Originalinstruktionen und übernimmt vorherige Producer-/Längenbefunde über gepinnte Belege. Sie liest keine Live-DMA-Puffer und führt den Originalprozessor nicht aus.

## Was der Kopierpfad anfordert

Der normale Bodypfad bildet eine angeforderte Länge aus `P48+8`. Diese Rechnung beschreibt die gewünschte Copyspanne; sie belegt nicht, dass die Bytes `[E,E+8)` tatsächlich initialisiert, gültig oder zusammenhängend vom Geräte-Producer geschrieben wurden.

Noch vor der Scatter-Fallbackentscheidung liest der Queuepfad zwei Bytes aus `Desc+0x24`; wenn dieser Headerquellzeiger null ist, verwendet er `Desc+0x28`. Eine spätere Klassifikation betrachtet nur diese zwei Bytes. Auch dieses Vorlesen setzt daher einen lesbaren und gefüllten Zwei-Byte-Prefix voraus. Ein Null- oder Count-0-Rückweg des Copy-Helpers erzeugt keine Daten und liefert hier keinen Nachweis für eine gültige Payload.

Im normalen Pfad setzt der Header- und Bodyquellbereich aufeinanderfolgende Descriptorbereiche voraus. Beim Fallback ändert sich die Geometrie: Der Headercount wird aus `Desc06` abgeleitet, der Header kommt weiterhin aus `Desc+0x24`, und der Body wird aus dem zusammenhängenden Descriptorbereich weitergeführt. Ein statisches Beispiel bindet zwischen normaler Scattergeometrie und Fallback eine sechs Byte große Quelllücke; daher sind die beiden Quellintervalle nicht austauschbar.

## Begrenzung und Zählbreiten

Der Helper begrenzt die tatsächlich kopierte Headerlänge mit `min(Hdesc,C)`. Der Caller rückt den Zielzeiger danach aber um den ursprünglichen Wert `Hdesc` vor und berechnet die Restlänge als `u16(C-Hdesc)`. Die bereits im 3.356-Vertrag festgehaltene Vorbedingung `Hdesc≤C` bleibt daher nötig. Der lokale Fallback begrenzt `Hdesc` anhand von `S` und `Desc04`, beweist aber allgemein nicht `Hdesc≤min(S,256)`.

Ein reines Rechenbeispiel mit `S=300`, `Hdesc=300` und `C=256` ergibt 256 kopierte Bytes und den Restzähler 65492 nach 16-Bit-Unterlauf. Das ist kein beobachteter Geräteinput oder Gerätefehler. Die tatsächliche Producer-/Callerbeziehung, die diese Kombination verhindern müsste, ist hier nicht gebunden.

Die Längenerweiterung kann ebenfalls Zähler-Wrap bewirken: Eine 16-Bit-Länge von 65535 plus acht ergibt zunächst 65543; nach Speicherung als `u16` wird daraus 7. Das Beispiel beschreibt die festgestellte Breitenumwandlung und belegt nicht, dass ein solcher Livewert vorkommt.

## Was `memcpy` tatsächlich schreibt

Die gebundene Originalroutine liegt bei `01DF7D90..01DF7EB7` (296 Byte). Sie enthält Byte-, Halfword- und Wordkopierschleifen mit exakten Restschritten. Alle Payload-Stores stammen aus zuvor geladenen Quellbytes. In der Routine ist kein Tail-Fill, keine FCS-Erzeugung und keine andere Konstantenfüllung gebunden. Für positive begrenzte Längen beschreibt sie die angeforderte Quelle-Ziel-Kopie unter den üblichen gültigen, gemappten und nicht überlappenden Spannenbedingungen; daraus folgt keine DMA- oder Cachekohärenz.

## Grenzen

Der eigentliche Geräte-/Descriptor-Producer, der die Zielbytes und insbesondere `[E,E+8)` initialisiert, ist nicht an eine gefüllte Byteintervallkarte gebunden. Gefülltheit und Besitz der Header-, Body-, QoS- und Fallbackbereiche bleiben offen. Ebenfalls fehlen eine Livebindung der erforderlichen Zählbedingungen, aktuelle IOS-/PhysRAM-/Busabbildung, Cache/DMA-Kohärenz, ein vollständiger FCS-Vertrag, sichere TX-Unterdrückung und ein geeigneter Funkaufbau. Es wird kein realer Fehler oder Funkempfang behauptet.

Die statische Analyse enthält 119 neue Prüfungen, 105 Instruktionsanker, acht direkte Calltarget-Bindungen und vier skalare Beispiele. Der unabhängige Review bestätigte 105 Anker und neun Quellfenster sowie 25 gezielte Prüfungen zur Begrenzungs-/Restlängengrenze. Keine Hardware, COM15, CPU-Emulation, Builds oder alten Suiten wurden verwendet. [Kuratierter Beleg](../evidence/rx-copy-tail-contract-3.361.json).
