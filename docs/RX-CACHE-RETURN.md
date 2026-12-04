# Offline-Arbeitsstand 3.312: verbundener Rücklauf in den Paketcache

Der ursprüngliche PPC-Code läuft unter expliziten synthetischen RAM-Vorgaben erstmals über die bisherige Grenze `61D114` hinweg bis zur nächsten Aufruferinstruktion `8EE050`. Die letzte Referenz sinkt von 1 auf 0, Paketmetadaten werden zurückgesetzt, der Software-Paketcache erhält P und sein Count steigt. Alle benötigten Helferrücksprünge werden tatsächlich im Modell ausgeführt.

Das ist eine engere Beschreibung des Freigabepfads, **kein Haltefenster für einen fremden Kopierer**. Der Verarbeitungsaufruf `8EE044` bleibt unausgeführt. Der Einstieg `8EE048` setzt seine Rückkehr voraus; `8EE050` ist nur die Instruktion nach dem BL, kein vollständiger Rücklauf der äußeren RX-Funktion. Alle FILE-Adressen und Feldoffsets sind hexadezimal, Fallzahlen und Größen dezimal. Codebias: `01003000`.

## Voraussetzungen des Erfolgsfalls

Das Paketargument, globale Poolgleichheit zu `[P+B0]`, Referenz 1 und `P+304=0` werden ausdrücklich im RAM vorgegeben. Ebenso `P+174=0`, `P+0=0`, kein Bit `0200` in `P+44`, `P+4A8=P+4AC=0` und keine Bits 1/2 in `P+2E4`. Die getestete zusätzliche Maske `20000000` in `P+2E4` wird über den ursprünglichen alternativen Guardpfad gelöscht. Weitere unbenutzte Objektfelder sind synthetisch 0; Anfangswerte sind keine gemessenen Livebelegungen.

Für den Cache gelten gemeinsam `0 <= Count < Capacity`, Capacity 1/2/16/256 sowie ein exklusives gültiges Array von genau `Capacity*4` Byte. `Pool+134` enthält dessen Adresse, `Pool+138` Capacity, `Pool+140` Count. Poolrest und ältere Arrayslots sind A5-Sentinels, keine validierten aktiven Objekte. Änderungen durch andere Ausführer werden im normalen sequenziellen Lauf nicht modelliert.

Der kleine Helfer `61D0B0` liest `P+174` und kehrt bei 0 über den echten BLR zurück. Für den FACD-Zweig wird zusätzlich ein **synthetisch leerer Kontextkopf** angenommen. `530800` liest eine vorgegebene globale Basis aus `VA04BDFF20`, addiert `60` und kehrt tatsächlich zurück. Das benennt nur den Datenfluss, keine weitergehende Kontextsemantik oder Livebelegung.

`P+20=65001000` und `P+24=65001080` bleiben bewusst ungemappte Zahlen. Kein Backing-Puffer wird angelegt oder gelesen. Der ursprüngliche Code läuft nur in drei hashgebundenen Codebereichen, eigenem Stack und ausdrücklich erzeugtem RAM; kein MMIO ist gemappt.

## Tatsächlicher Ablauf

```text
8EE048 -> 61D37C -> 61D114 -> 61D0B0 -> echter Rücksprung
       -> Referenz/Array/Countstores -> Rücksprung aus 61D114
       -> MSR-Wert wiederherstellen -> 61D444 BLR -> vor 8EE050
```

Vor der Cacheablage wird unter anderem `P+9D` bei Bedarf gelöscht und Bit `8000` aus `P+A8` entfernt. Der Pfad setzt `P+3C`, `P+C4` und `P+C8` zurück. Im direkten Cacheblock folgen weitere Resetstores nach `P+4A`, `P+A4`, `P+44`, `P+1A`, `P+2E4`, `P+CC`, `P+118`, `P+238` und `P+214`. Nichtnullige Startmuster machen diese Änderungen im Test sichtbar. Erst danach folgen:

| FILE | Store im Erfolgsfall |
| --- | --- |
| `61D294` | 16-Bit-Referenz `P+1C`: 1 → 0 |
| `61D2A8` | 32-Bit-Paketzeiger nach `Array[Count]` |
| `61D2AC` | 32-Bit-Count: alter Wert + 1 |

Reihenfolge, Breiten 2/4/4 und der skalare MSR-Wert an allen drei Stores werden geprüft. Nach vollständigem Modellrücklauf sind SP, r2/r13..31, CR2..4 und der anfängliche skalare MSR-Wert erhalten. SYNC/ISYNC bleiben sequenzielle Modellbeobachtungen. Keine Interruptannahme, gegenseitige Ausschließung oder CPU-Cachewirkung wird daraus abgeleitet.

## Abweichende Grenzen und erneuter Countread

| Synthetische Abweichung | Geprüfte Grenze |
| --- | --- |
| Count gleich/größer Capacity | vor dem geladenen `Pool+14`-Callback; r3=Pool, r4=P, CTR=Callback |
| Referenz 2 oder fremder Pool | vor `301FD8` |
| `P+174 != 0` | vor `292DAC` |
| `P+0 != 0`, keine erlaubende Maske in `P+A8` | vor Diagnoseblock `61D31C` |
| `P+44 & 0200` | vor `61D168`, ohne die folgende andere Objekt-/Atomikkette |
| `P+4A8/+4AC != 0` | vor `61D1FC`, ohne den folgenden Helfer |
| `P+2E4 & 6` | vor `61D35C`, ohne den folgenden Helfer |
| FACD, nichtleerer synthetischer Kontext | vor `E4D3C0` nach Knotenzähleränderung |
| Nulliges Paketargument | regulärer Rücklauf ohne Paket-/Cacheänderung |

Volles Cache ist **keine unveränderte Abweisung**: Die vier frühen Resetstores nach `P+A8`, `P+3C`, `P+C8` und `P+C4` sind dann bereits erfolgt. Referenz und Count bleiben bis zur Callbackgrenze erhalten. Fremde oder nullige Callbackziele werden vor ihrer ersten Instruktion gestoppt; `stop_FILE=null` bezeichnet solche synthetischen Ziele. Der Fallback wird nicht als erfolgte Datenfreigabe beschrieben.

Der Kapazitätsvergleich bei `61D25C` ist signiertes CMPW. 28 separate skalare Kontrollen einschließlich höchster Bits stoppen vor dem Arrayzugriff. Beispielsweise passiert `Count=FFFFFFFF` den Vergleich mit 256; das begründet weder einen gültigen Count noch einen Originalfehler. Ein enger Modellschutz wäre kein ursprünglicher Boundscheck.

Außerdem wird Count nach dem Referenzstore bei `61D298` **erneut** gelesen. Drei eigene Kontrollen ändern den synthetischen RAM-Wert genau vor diesem zweiten Read: 0→1, 0→2 und 1→0 bei Capacity 2. Das berechnete Storeziel folgt dem neuen Wert. Alle drei halten vor `61D2A8`; auch der außerhalb des Arrays liegende Kandidat wird nicht gespeichert. Dies sind gezielte RAM-Injektionen zwischen Abschnitten, keine CPU-/DMA-Nebenläufigkeitsemulation oder gemessenen Rennen. Eine geschützte Cacheinvariante bleibt offen.

Die optionalen LWARX-/STWCX-Instruktionen im übersprungenen `P+44 & 0200`-Zweig betreffen einen anderen Objektzähler. Sie dürfen nicht dem separaten LHZ/Dekrement/STH-Referenzblock zugerechnet werden. Eine allgemeine Atomizitäts- oder Schutzgarantie wird damit nicht geprüft.

## Reproduzierbare Prüfung und Erhaltung

```powershell
node src/analysis/check_ppc_cache_return_3_312.mjs "PFAD\zum\main-xx-payload" "NEUER-BELEG.json"
```

Node 26.13.1, Aufruf aus der Repositorywurzel. Ausgabe `-` prüft ausschließlich lesend. Das lokale Original muss 44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Es wird nicht exportiert; der Beleg enthält nur Hashes, numerische Anker und eigene Modellvorgaben/-ergebnisse. Vorhandene Belege werden erhalten.

**112 erfolgreiche Cache-Rückläufe, 40 weitere Grenzfälle, 28 signierte Guardkontrollen und drei Count-Injektionen bestehen: 2.503 Assertions, 19.046 Original-Modellschritte, null ungerade Zugriffe.** Zwei der 40 Grenzfälle sind reguläre Nullpaketrückläufe. Die neue Quelle bindet diesen Umfang fest. Für die 112 Rückläufe und 40 Grenzfälle sichern vollständige Bytevergleiche Paket, Pool, exaktes Array, Globals und Kontext; deren Nichtstackstores werden zusätzlich mit Adresse und Breite geprüft. Die drei Injektionen prüfen gezielt Referenz, Count und unveränderte Arraybytes bis zum Stopp vor dem Store.

Ein erster eigener Testanker verwechselte `61D548` mit dem tatsächlichen BLR bei `61D444`. Der korrigierte Test verändert weder Originalbytes noch Engine. Initialquelle und Fehler bleiben separat erhalten. Ein Review korrigierte außerdem erfundene FILE-Offsets für synthetische Callbackziele; zusätzliche Prüfungen binden Fallbackargumente und exakte Storebreiten. [Korrekturen](../evidence/model-corrections-3.312.json), [Modellbericht](../evidence/PPC-cache-return-model-3.312.json), [Review](../evidence/independent-review-3.312.json), [abschließende Erhaltung](../evidence/preservation-final-3.312.json). Die erste Erhaltungsaufnahme im Modellbericht und in `preservation-3.312.json` bleibt vor den letzten sprachlichen Präzisierungen erhalten; Modellquellen und Ergebnisse sind unverändert.

Der ältere [3.274-Entnahmebeleg](RX-POOL-CALLBACKS.md) bleibt ein getrenntes Fragment `61E160→61E190` einschließlich Standardinkrement. Er ist kein nachträglich vollständiger Entnahmeaufrufer; 3.312 führt keine neue Entnahme aus. Livegleichheit von Nachfüllerpool und `[P+B0]`, Backing-Lebensdauer sowie CPU-Cache-/DMA-Kohärenz bleiben offen. Die [Offline-C-API](OFFLINE-SNAPSHOT-API.md) benötigt weiterhin bereits exklusive unveränderliche Vollkopien und explizite MPDU-/FCS-Deklarationen.

Alle 256 Exportsnapshots, bisherigen Ergänzungen und 60 Gesamtcheckpoints bleiben erhalten; die vier fortgeschriebenen Dokumente sind historisch über ihre Commits gebunden. C-Quellen, Engines und Diagnoseimages bleiben unverändert, keine neuen C-/nativen Tests. Kein Hardware-/COM15-/Netzwerkzugriff, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
