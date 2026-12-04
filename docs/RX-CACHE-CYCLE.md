# Offline-Arbeitsstand 3.313: vollständige Cacheentnahme nach Ablage

Die ursprüngliche Ablage aus [3.312](RX-CACHE-RETURN.md) und eine vollständige Cache-Hit-Entnahme laufen jetzt im selben erhaltenen Modell-RAM. Referenz und Count ergeben `1→0→1` und `n→n+1→n`; der ursprüngliche Entnahmecaller erhält denselben Paketzeiger zurück. Neu geprüft ist der gesamte bedingte Pfad `924A78 → 61E010 → … → vor 924A80`, einschließlich tatsächlicher Helferrücksprünge und Nachlaufstores.

Die beiden Caller werden **getrennt gestartet**: zuerst `8EE048` nach der angenommenen Rückkehr des unbetretenen Callbacks `8EE044`, dann `924A78`. Dazwischen wird für den Grundzyklus nur der Modell-PC neu angesetzt; Paket, Cache und Pool werden nicht neu initialisiert. Das ist keine ausgeführte Verbindung der äußeren RX-Funktionen. Beide Läufe enden vor der nächsten Aufruferinstruktion, nicht nach den vollständigen äußeren Funktionen.

Alle FILE-Adressen und Feldoffsets sind hexadezimal, Fallzahlen und Größen dezimal. Codebias `01003000`, verwendeter Datenbias `021177A0`.

## Konkrete Voraussetzungen

Der Caller lädt bei `924A78` aus `[H+1058]` das Objektargument und ruft bei `924A7C` die Funktion `61E010` auf. Diese lädt den Pool aus `Obj+16C`. Im Modell enthalten dieses Feld, der globale Freigabepool und `P+B0` denselben ausdrücklich synthetischen Poolwert. Das belegt den tatsächlichen Datenfluss, keine Livegleichheit der Pools.

Die Poolkennung ist `DEADB10B`, Bit `40` in `Pool+F4` ist frei. Die neun Wörter der hashgebundenen Dateistandardtabelle werden nach `Pool+8` injiziert; `Pool+18` zeigt damit auf das Originalinkrement `2FD268`. Der volle Poolkonstruktor wird nicht ausgeführt und spätere Livebelegungen sind nicht gemessen. `Obj+3FC <= Obj+400` gilt im ursprünglichen **signierten** Vergleich; beide Werte werden im normalen Test als 0 vorgegeben.

Nach der Ablage gelten `0<Count<=Capacity`, ein exaktes Array mit `Capacity*4` Byte, ein gültiger nichtnulliger Slot und Referenz 0. Der Cache-Hit prüft nur Count ungleich 0: **keine Capacitylesung, kein Paketpoolvergleich und kein Ref0-Guard**. Die benötigten Invarianten folgen im verbundenen Modell aus der vorherigen Ablage und den eigenen Vorgaben. A5-Restfelder und ältere Slots sind Sentinels, keine validierten aktiven Objekte.

Der globale 16-Bit-Wert bei `VA0404FD50` wird separat als Headroomzahl 0/32/132 vorgegeben. `Obj+210` ist 0 oder 64. Die Datenbasis `P+20` ist eine ungemappte Zahl, darunter `FFFFFFF0` als reiner Überlaufkontrollwert. Es werden keine Backing- oder Payloadbytes bereitgestellt oder gelesen.

## Vollständiger Entnahmenachlauf

| Reihenfolge | Tatsächliche Änderung |
| --- | --- |
| `61E168` | `Pool+140 = Count−1` |
| `61E17C` | `Pool+14C = alter Wert+1` modulo 2³² |
| `2FD270` | Standardcallback erhöht Referenz modulo 2¹⁶; regulär 0→1 |
| `61E0B0` | `P+34 = P+20 + u16[0404FD50]` modulo 2³² |
| `61E0B4` | `P+24` zunächst derselbe Wert |
| `61E108`, nur bei `Obj+210 != 0` | `P+24 = P+20 + Obj+210` modulo 2³² |
| `61E0D0` | `P+B8 = VA924A7C` |
| `61E0D4` | `P+17C = 0` |

Damit können `P+24` und `P+34` nach vollständiger Entnahme verschieden sein. Diese Feldwerte sind keine bestätigte MPDU-/FCS-/Snapshotzuordnung. Der spätere RX-Publish mit zusätzlichen Radiofeldern bleibt unbetreten.

`P+B8` stammt aus dem tatsächlichen Prolog: Der BL bei `924A7C` setzt LR auf `VA924A80`; `61E024` speichert es nach `SPalt+4`. Der vierinstruktive Stackleser `408B70` liest dieses überschriebene Wort, vermindert es um vier und kehrt wirklich zurück. Es ist deshalb kein frei angenommener alter Stackwert. Auch das Standardinkrement und der Entnahme-BLR `61E0FC` werden tatsächlich ausgeführt.

Count, Statistik und Referenzinkrement geschehen vor der Wiederherstellung des **skalaren** MSR bei `61E08C`. Erst danach folgen Datenzeiger- und weitere Paketstores. Die Referenz 1 am Callbackende ist daher noch kein abgeschlossener Entnahmenachlauf oder atomarer Bereitschaftsbeweis. SYNC/ISYNC sind weiterhin nur sequenzielle Modellbeobachtungen.

Im normalen Cache-Hit benötigt der Aufruferpfad 88 Modellschritte, mit `Obj+210 != 0` 92. Nach Rückkehr sind SP, r2/r13..31, CR2..4 und der anfängliche skalare MSR erhalten. Alle Arraybytes bleiben unverändert: Der alte Slot zeigt auch nach Entnahme weiter auf P.

## Gezielte Grenzen

14 getrennte Grenzfälle variieren beide skalaren MSR-Vorgaben. Leerer Cache, falsche Poolkennung, blockierendes Poolflag und Nullpool halten vor `61E140`, also noch vor dem folgenden globalen Zähler-/Allokationspräfix. Der leere Cache hat seinen `Pool+150`-Wert bereits erhöht. Diese Softwarewerte werden nicht als RF- oder Paketmessungen bezeichnet. Ein überschrittener synthetischer Objektvergleich ergibt dagegen einen regulären Nullrücklauf bis `924A80`; das ist kein erschöpftes Modellschrittbudget.

Fremde und nullige `Pool+18`-Callbacks werden vor ihrer ersten Instruktion gestoppt. Dann sind Count und `Pool+14C` bereits geändert, die Referenz noch nicht. Synthetische Zieladressen erhalten `stop_FILE=null`.

Drei ausdrücklich ungültige Countkontrollen bei Capacity 2 (`3`, `80000000`, `FFFFFFFF`) stoppen vor dem Slotload bei `61E184`. Sie zeigen nur die berechnete Adresse nach bereits erfolgter Count-/Statistikänderung; keine ungültige Slotdereferenz wird ausgeführt. Der lokale Nichtnulltest ersetzt keine Obergrenze.

Vier weitere Kontrollen verwenden absichtlich beschädigte Cachevorgaben. Mit fremdem `P+B0` oder Referenzen `FFFF/7FFF` kehrt der Cache-Hit trotzdem zurück; das Inkrement ergibt 0 beziehungsweise `8000`. Beim Nullslot wird vor dem ersten Referenzload des Standardcallbacks `2FD268` mit r3=0 gestoppt. Das sind keine gültigen Cachezustände oder Originalfehlernachweise. Sie grenzen die fehlenden lokalen Prüfungen ein.

## Nachbau und überprüfbarer Umfang

```powershell
node src/analysis/check_ppc_cache_cycle_3_313.mjs "PFAD\zum\main-xx-payload" "NEUER-BELEG.json"
```

Node 26.13.1, Repositorywurzel, neuer Beleg; `-` prüft ausschließlich lesend. Das lokale Original muss 44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Es wird nicht exportiert. Sechs Codebereiche, feste Instruktionsanker und die Standardtabelle sind zusätzlich per Hash beziehungsweise Wortvergleich gebunden.

**168 verbundene Grundzyklen, zwei vollständige LIFO-Sequenzen, 14 Grenzfälle, drei Countpräfixe und vier beschädigte Cachekontrollen bestehen mit 4.499 Assertions/39.283 Original-Modellschritten.** Jeder LIFO-Fall enthält zwei komplette Ablagen und zwei komplette Entnahmen. Der Runner bindet den Umfang fest und zählt Schritte pro Phase genau einmal.

Vollständige Bytevergleiche prüfen beide Paketobjekte, Pool, exaktes Array und Objekt nach jeder regulären Phase; die vollständigen beschädigten Rückläufe und Grenzfälle haben ebenfalls Bytevergleiche. Pop-Nichtstackstores sind zusätzlich nach Originaladresse, Zieladresse, Breite und Reihenfolge gebunden. Countpräfixe und Nullslot haben die jeweils ausdrücklich begrenzten Prüfungen. Nichtflüchtige Register und skalare MSR-Phasen werden getrennt geprüft.

[Modellbericht](../evidence/PPC-cache-cycle-model-3.313.json) · [unabhängiger Review](../evidence/independent-review-3.313.json) · [Erhaltung](../evidence/preservation-3.313.json).

3.273/3.274 bleiben ihre früheren begrenzten Fragmente; ihre Belege werden nicht rückwirkend als vollständige Entnahmen ausgegeben. Die neue Modellkette liefert weder Paketgeneration noch Haltefenster: gleiche P-/D-Zahlen, Referenz 1 und alter Slot beweisen keine gültigen oder unveränderlichen Backingbytes. Die [Offline-C-API](OFFLINE-SNAPSHOT-API.md) und [OTSH](OFFLINE-REPLAY.md) benötigen weiterhin bereits exklusive unveränderliche Vollkopien und explizite MPDU-/FCS-Deklarationen.

Alle 256 Exportsnapshots, bisherigen Ergänzungen und 60 Gesamtcheckpoints bleiben erhalten. C-Quellen, Engines und Diagnoseimages unverändert, keine neuen C-/nativen Tests. Kein Hardware-/COM15-/Netzwerkzugriff, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. Livebesitz, CPU-Cache-/DMA-Kohärenz, RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
