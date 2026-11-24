# Standardfunktionen des Paketpools

Der Arbeitsbefund 3.274 löst einen Teil der im [Paketcachebefund 3.273](RX-LIFETIME.md) offenen Funktionszuordnung auf: Nach dem Kopieren der ursprünglichen Standardtabelle zeigt `Pool+18` auf eine Referenzerhöhung. Damit lässt sich der dort nur bis vor den indirekten Aufruf geprüfte Rücklauf **unter dieser Standardbelegung** bis zur Referenz 1 fortsetzen.

Der letzte eingefrorene Gesamtstand bleibt 3.272 mit 59 Checkpoints. Dieser Befund ergänzt eigenen Modellcode und numerische Belege. Es gab keine neue AP-Ausführung.

## Belegte Standardbelegung

Der ursprüngliche Aufrufer bildet bei FILE `2FEE14..2FEE20` das Tabellenargument `r9=VA04733D74`. Der Konstruktor `3959CC` bewahrt es in r25. Bei `395AD0..395ADC` übergibt er Quelle, Ziel `Pool+8` und Länge 36 an die ursprüngliche Kopierroutine `4080E0`. Deren ausgerichteter Pfad liest über r3 und schreibt über r4. Im Modell wird diese echte Kopierroutine für genau 36 Byte ausgeführt.

Die folgenden Ziele stammen aus der SHA256-gebundenen Standardtabelle. FILE bezeichnet einen Dateioffset; Code-VA ist FILE plus `01003000h`.

| Poolfeld | Code-VA | FILE-Ziel | Bedeutung im untersuchten Pfad |
| --- | --- | --- | --- |
| `+08` | `01303130` | `300130` | Paketkonstruktor |
| `+14` | `013037D4` | `3007D4` | Rückgaberoutine mit weiteren Aufrufen |
| `+18` | `01300268` | `2FD268` | 16-Bit-Referenz um 1 erhöhen |
| `+1C` | `01300278` | `2FD278` | 16-Bit-Referenz um 1 vermindern |
| `+24` | `01300288` | `2FD288` | Referenz als signiertes 16-Bit-Wort lesen |

Die Tabelle enthält insgesamt neun Wörter. Der Konstruktor schreibt mit seiner Kopie auch die übrigen vier Ziele. Diese Zuordnung gilt am geprüften Kopierpunkt. Sie beweist keine unveränderliche Belegung aller späteren Pools.

## Entnahme mit Referenzerhöhung

Die Referenzerhöhung besteht aus Laden, Addition und Halbwortspeichern. Der geprüfte Blattrumpf verändert im Paket ausschließlich `P+1C`; `P+20` und `P+24` bleiben erhalten. Die Cacheentnahme bei `61E160` lädt `Pool+18` und ruft das geladene Ziel bei `61E18C` tatsächlich auf. Der neue Modelllauf verwendet dabei die zuvor kopierte Tabelle und führt den gebundenen Originalblattrumpf offline aus.

Vier synthetische Rückgabe-/Entnahmefälle mit anfänglichen Cacheanzahlen 0, 1, 127 und 255 zeigen:

```text
Paket in Benutzung: Referenz 1
nach dem direkten Cacheablageblock: Referenz 0
nach Entnahme und Standardfunktion: Referenz 1
```

Der Zustand vor dem Aufruf aus 3.273 war somit ein Zwischenzustand. Er war kein Beleg einer fehlerhaften Originalfunktion. Die Standardfunktion selbst verschiebt die Datenbasis nicht. Die späteren allgemeinen und RX-spezifischen Neubildungen von `P+24` aus 3.273 bleiben davon getrennt zu beachten.

Die Referenzoperationen rechnen modulo 65536. Acht Randwerte prüfen unter anderem `FFFF→0000`, das Dekrement von 0 und das signierte Lesen ab `8000`. Das beschreibt die Instruktionssemantik. Es gibt daraus keine Erlaubnis, Referenzen beliebig zu erhöhen oder ohne Synchronisation einen Live-Puffer zu halten.

## Prüfumfang und verbleibende Grenzen

36 feste Instruktionsanker und neun Tabellenwörter sind gegen das ursprüngliche PPC-Abbild gebunden. **95 Assertions bei 676 Modellschritten** bestanden. Die Modellengine ist die unveränderte eigene Engine aus 2.69. Die Prüfung verwendet Code-VA für die Codeblöcke und die ursprüngliche Daten-VA für die Tabelle, sodass der indirekte Sprung das tatsächliche Tabellenziel erreicht.

Caller-, Konstruktorprolog- und Kopierfragmente werden mit einem synthetischen Allokationserfolg verbunden. Der vollständige Konstruktor mit seinen Allokations- und Fehlerpfaden wurde nicht ausgeführt. Die Cachefälle setzen gültige synthetische Objekte sowie die vorgelagerten Prüfungen voraus. Eine zusätzliche synthetische Tabellenänderung demonstriert lediglich, dass ein abweichender Zeiger erkennbar ist; das fremde Ziel wird nicht ausgeführt.

Der Paketkonstruktor bewahrt sein Poolargument in r30 und speichert es bei `3006B8` nach `P+B0`. Das bindet den Besitzer im untersuchten Konstruktorpfad, aber noch nicht jeden Fallback und die tatsächliche Poolgleichheit des laufenden RX. Die Rückgaberoutine `3007D4` enthält weitere indirekte Aufrufe, unter anderem über `Pool+0C` und einen globalen Funktionszeiger. Ihr vollständiger Vertrag bleibt offen.

Eigener Modellcode: `src/analysis/check_rx_pool_callbacks_3_274.mjs`. Beleg: `evidence/rx-pool-callback-model-3.274.json`. Zum Nachrechnen:

```powershell
node src/analysis/check_rx_pool_callbacks_3_274.mjs "PFAD_ZUM_LOKALEN_ORIGINAL_PPC" "NEUER_BELEG.json"
```

Das lokale Original muss SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Es wird nicht mitgeliefert. Die Ausgabe darf noch nicht existieren. Ein neuer unabhängiger Review ist nicht abgeschlossen.

Als Nächstes sind die weitere Rückgabekette und mögliche Änderungen der Poolbelegung zu klären. Die eigene sequenzielle Modellengine bildet keine IRQs, CPU-Cachekohärenz, DMA oder RF nach. Kein Originalcallback wurde auf Hardware aufgerufen. Ein sicherer Live-Kopiervertrag und ein funktionsfähiger Funkempfänger sind weiterhin nicht nachgewiesen.
