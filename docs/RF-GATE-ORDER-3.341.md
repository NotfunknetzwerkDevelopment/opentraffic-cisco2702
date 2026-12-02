# A300-Writer: ursprüngliche Reihenfolge, 3.341

Der bekannte feste Defaultwriter `1AC68` ist kein belegter unmittelbarer Folgeaufruf des Sniffer-Tabellenzweigs. Direkt nach dessen drei Stores folgt vielmehr `1A430`: A300 lesen, Bit3 temporär löschen und das gelesene Wort zurückschreiben. Dies ist jetzt im ursprünglichen Aufrufgraph und Registerfluss enger gebunden. Eine dauerhafte physische Erhaltung von Bit29 folgt daraus weiterhin nicht.

## Enger Originalgraph

| Ursprung | Statisch gebundene Reihenfolge bei normalem Rücklauf |
| --- | --- |
| Enablefunktion `51D4`, r0 nichtnull | `5218/521C` bereiten `1A7E8` vor, `5220` ruft auf. Falls dessen Tabellenzweig erreicht wird: `1AC20→1AC2C→1AC38`, anschließend `1AC50→1A430`, dann `1AC54/1AC58` Rücklauf. Im äußeren Caller folgt `5224→4E58`. |
| Enablefunktion `51D4`, r0 null | `51EC/51F0` verzweigen nach `526C`. Vor dem festen Defaultcall `5294→1AC68` liegen die getrennten Calls `5278` und `5288` mit r0=0. In diesem Callerabschnitt gibt es keinen direkten Call nach `1A7E8`; die vorherigen Callees bleiben unbetreten. |
| Defaultwriter `D100444C` aus 3.340 | Sein übergeordneter Handler `D10041DC` steht separat im Commanddispatchslot `27158`: `270F4+4*19h`. Die tatsächliche Reihenfolge dieses Commands relativ zu Enable, späteren Requests und Pendingarbeit ist unbewiesen. |

Der Rücklaufbezug ist bedingt: Das neue Ergebnis ist ein statischer Quellenaudit. Es werden keine aufgerufenen Hardware-/Timer-/IRQ-Funktionen ausgeführt und keine Rückgabewerte eingesetzt. Ein erreichter Call beweist nicht, dass der Callee im Livebetrieb zurückkehrt oder seine Pollschleife endet.

## Was `1A430` mit dem gelesenen Wort macht

`1A46C` lädt `8000A300` nach r10. `1A470` berechnet r2=r10&~8; `1A474` bereitet dessen Store nach `8000A300` vor. `1A528` speichert später r10 an dieselbe Adresse. Zwischen Read und Restore enthält der gebundene Body nur fünf Calls:

- `1A484` und `1A4A8` erreichen das Blatt `3444`, das den Timer bei `8000A600` liest.
- `1A4F0`, `1A4FC` und `1A514` erreichen das Blatt `19398` mit Cursor-/Slotoperationen und eigenen I/O-Grenzen.

Der eigene statische Zielregisteraudit prüft 90 Originalwörter: den inneren Abschnitt und beide vollständigen Blätter. Innerhalb dieser gebundenen Bereiche schreibt allein `1A46C` nach r10. Beide Blätter enthalten keine weiteren Calls. Der spätere Storeoperand stammt damit aus dem ursprünglichen A300-Readregister; die geprüften Instruktionen bilden keinen festen C022…-Defaultoperand. Die tatsächlichen Cursor-/Slotpointer und mögliche Speicheraliase sind dadurch nicht geklärt.

Das beweist **keinen Readbackwert**. Insbesondere sind die Gleichheit des gelesenen Worts mit dem vorherigen Tabellenstore, Registerseitenwirkungen, andere Writer und spätere Ereignisse offen. Auch der softwareseitige Erhalt eines unbekannten Bits erklärt dessen physische Wirkung nicht.

## Exakte verbleibende Grenze

Nach dem normalen Rücklauf des Selectors folgt bei `5224` der bekannte Handler `4E58`. Sein aktiver Pfad hat bereits bei `4ED8` den in 3.319 begrenzten Read von `8000A300`. Später ist im Quellgraph `519C→D302C9FC` sichtbar. Dessen Guard liest LE32[D3555A10+54h]; Nichtnull führt bei `D302CA14` nach `D302C69C`, dessen frühe I/O-Grenze `D302C6B4` die Adresse `8000AD7C` liest. Diese späteren Funktionen sind hier nicht ausgeführt.

Eine feste ursprüngliche Folgecallkante, die **nach dem Sniffer-Tabellenzweig** zwingend `C0221B66` oder `C0221B6E` schreibt, ist in diesem begrenzten Graphen nicht belegt. Der erste Wert gehört zum separaten Zerozweig; der zweite zu einem unabhängig dispatchten Command. Umgekehrt fehlen die Live-/Reihenfolgebindung nach `4E58`, spätere Commandreihenfolge und die zutreffende Registersemantik. Deshalb lässt sich weder dauerhafte Bit29-Erhaltung noch ein zwingendes späteres Überschreiben behaupten. Diese konkrete Grenze beendet den hier geprüften Callgraphumfang.

## Reproduktion

```powershell
node src/analysis/check_mac_gate_order_3_341.mjs ../cisco2702-main-8006 -
```

54 statische Assertions binden elf Originalbereiche, konkrete Instruktionsanker, tatsächliche BL-/MOVW/T-BLX-Ziele, die getrennte Commandregistrierung und 90 Wörter des r10-Audits. **Null CPU-Schritte und null MMIO-Abschlüsse.** Der statische Zielregisterleser ergänzt keine ISA-Engine und wertet keine Hardwareoperanden aus. Der erste Lauf bestand; anschließend wurde nur der zusätzliche Bereichshash des bekannten `4E58`-Präfixes gebunden.

Schlussbeleg: `evidence/mac-gate-order-final.3.341.json`. Der bekannte ARM-Recordstream hat SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Eigene Quellhashes und Bereichshashes stehen im Beleg; Originalfirmwarebereiche werden nicht exportiert.

Keine Datei aus 3.333–3.340 geändert. Keine Hardware, COM15, zusätzlichen ISA-Formen, I/O-Ausführung, privaten Zugriffsmittel, Firmware-/RF-Änderung, Neustart oder Push.
