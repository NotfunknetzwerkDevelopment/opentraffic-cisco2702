# Offline-Arbeitsstand 3.314: vollständiger Nachfüller bis Free-Publikation

Der ursprüngliche Nachfüller `924988..924B30` läuft nun vollständig bis zum echten äußeren BLR. Nach der separat gestarteten Cacheablage bleiben Paket, Pool und Cache erhalten; der neue Aufruf mit r3=H führt Cache-Hits, Trackingentnahme, D-Neubildung und Free-Ring-Stores ohne angenommene Helferrückkehr aus. Ein beziehungsweise zwei Pakete werden im selben Funktionslauf bereitgestellt.

**Free-Publikation ist Pufferbereitstellung, keine Done-Completion.** Eigene RAM-Stores und Barrieren zeigen weder ARM-Konsum, physische Busabbildung, Empfangsdaten noch RF. Die vorherige Freigabefunktion und der Nachfüller sind weiterhin getrennt angesetzte Aufrufe; der ganze äußere Empfangsablauf wird nicht ausgeführt. Alle FILE-Adressen und Feldoffsets sind hexadezimal, Größen und Fallzahlen dezimal.

## Synthetische Bereiche und Invarianten

Die bekannten Cache-/Poolbedingungen aus [3.313](RX-CACHE-CYCLE.md) bleiben Vorgaben. Der Free-Ring umfasst exakt 1.024 eigene RAM-Bytes bei `B+317C`, Ende `B+357C` exklusiv. H enthält B, Objektpointer, gültigen Cursor und Ende. Ein oder zwei getrennte 16-Byte-T-Einträge bilden eine endliche Liste; alte Next-Zeiger bleiben erhalten. Die Cacheentnahme liefert Pakete in LIFO-Reihenfolge, während T in Listenreihenfolge entnommen wird.

Für jedes Paket werden **nur acht eigene RAM-Bytes** bei `[D−24,D−1C)` angelegt, als zwei 32-Bit-Schutzreferenzen. D selbst, Transportheader und sämtliche Payloadbytes bleiben ungemappt. A5-Muster sind eigene Sentinels und keine beobachtete Slotbelegung oder Empfangsdaten. Gültige getrennte Paket-/Tracking-/Ring-/Schutzwortbereiche werden ausdrücklich vorausgesetzt; der Test beweist keine originalen Allokations- oder Besitzguards.

## Ausgeführte Publikation

Der Nachfüller setzt nach dem Cache-Hit `P+24` erneut:

```text
D = (P+20 + u16[VA0404FD50] + H+4BE0 + 64h) modulo 2^32
P+24 = T+8 = D
```

`P+34` behält dagegen den Cache-Hit-Wert `P+20+Headroom`. Der vorübergehende alternative `P+24`-Wert aus `Obj+210` wird durch D ersetzt. Die neuen Tests verwenden gültige niedrige D-Metadatenmappings; sie behaupten keine allgemein erlaubte D-Spanne oder ausgeführte überlaufende Dereferenz.

| Originalstelle | Wirkung im geprüften Pfad |
| --- | --- |
| `924A8C..924AA0` | T-Kopf entnehmen, T+4=P, Producerkennung erhöhen und nach T+C schreiben |
| `9249E0/9249E8` | P+10=T und P+1A8=FACD1010 |
| `924A04` | nächsten Free-Slot auf 0 setzen |
| `924A1C/924A20` | P+24 und T+8 auf D setzen |
| `924A28/924A2C` | beide Schutzwörter D−24/D−20 mit P beschreiben |
| `924A30/924A34` | tatsächliche SYNC-/ISYNC-Instruktionen im sequenziellen Modell |
| `924A64` | aktuellen Free-Slot mit LE32(D+20000000) beschreiben |
| `924AEC` | nächsten Cursor nach H+4BE4 übernehmen |
| optional `924B04` | nachträglichen Softwarezähler H+5C00 erhöhen |
| `924B30` | echter äußerer BLR zum vorgegebenen Modellaufrufer |

Die Little-Endian-Bytes werden durch die ursprüngliche Byteanordnung auf dem Stack und einen normalen STW erzeugt. Für D=`650010E8` sind die Slotbytes `E8 10 00 85`. Daraus folgt keine verifizierte physische Übersetzung. Exakte Ziele, Werte, Breiten und Reihenfolge von Slotclear, Schutzstores, Barrieren und Publish sind zusätzlich zu vollständigen RAM-Bytevergleichen gebunden.

Alle Nichtstackstores im geprüften Veröffentlichungspfad erfolgen nach der Wiederherstellung des skalaren MSR im Cache-Hit. SYNC/ISYNC bleiben sequenzielle Modellbeobachtungen, keine CPU-Cache-/DMA-/IRQ-Semantik. Nach dem vollständigen Rücklauf sind SP, nichtflüchtige GPR/CR-Felder und der skalare MSR erhalten. Der Test leitet keinen neuen C-Rückgabewertvertrag aus dem zufällig verbleibenden r3 ab.

## Grenzen, Umläufe und Fehlerpfade

Die gültigen Szenarien variieren einen/zwei Cacheeinträge, Ringpositionen 0/254/255, Headroom, H+4BE0, Obj+210, beide skalaren MSR-Zustände und Kennungsumlauf. Die Arrayzeiger und T+0-Links bleiben erhalten. Ein nächster Slot wird vor der aktuellen Veröffentlichung gelöscht; bei mehreren Iterationen kann dieser anschließend der nächste aktuelle Slot sein.

Vier gesonderte Fälle prüfen den Abstand der Producerkennung zur vorgegebenen konsumierten Kennung 255/256. Der unsigned Vergleich und der H+5C00-Zähler liegen **nach** der Publikation. Die Zähleränderung verhindert keine Bereitstellung und ist keine RF-/Paketmessung.

Sechs Grenzfälle prüfen leere T-Liste, reguläres Nullresultat aus dem Objektvergleich und FACD-Diagnosezweig, jeweils in zwei skalaren MSR-Zuständen. Bei leerer Liste und Nullresultat kehrt die Funktion ohne Publish zurück; T bleibt beim Nullresultat im Kopf. Der FACD-Fall stoppt bereits vor `924AB0`: T ist entnommen, Paket-/Kennungsfelder in T sind gesetzt, aber Diagnosezähler, P+10, neue D- und Ringslotstores noch nicht ausgeführt. Die späteren unbekannten Callees `291C44` und `61C7B4` bleiben unbetreten.

Drei ausdrücklich ungültige Cursorvorgaben stoppen vor dem nächsten Slotclear bei `924A04`. Sie prüfen nur die prospektive Adresse für Cursor unterhalb des Rings, am exklusiven Ende und ohne Wortausrichtung. Es wird kein ungültiger Ringstore ausgeführt. Der lokale Vergleich prüft nur die obere Nachfolgergrenze; Ausrichtung, untere Grenze und Slotfreiheit werden dadurch nicht bewiesen. Im geprüften Nachfüllerpfad findet keine Slotfrei-Lesung statt.

## Reproduktion und Erhaltung

```powershell
node src/analysis/check_ppc_rx_refill_3_314.mjs "PFAD\zum\main-xx-payload" "NEUER-BELEG.json"
```

Node 26.13.1, Repositorywurzel, neue Ausgabe; `-` arbeitet ausschließlich lesend. Erforderlich sind 44.866.296 Originalbytes mit SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Das Original wird nicht exportiert. Sechs Codebereiche, Instruktionsanker und die Dateistandardtabelle sind zusätzlich gebunden.

**96 vollständige Szenarien, vier Schwellenfälle, sechs Grenzen und drei Cursorpräfixe bestehen mit 4.370 Assertions/44.799 Original-Modellschritten, null ungerade Zugriffe.** In den vollständigen Szenarien bleiben RAM-Zustände zwischen Ablage und Nachfüller erhalten. Paket, Pool, Array, Objekt, H, Ring, T-Liste und Schutzwörter werden bytegenau verglichen. Die Cursorpräfixe haben eigene gezielte Prüfungen; sie sind keine gültigen Originalzustände. Der Runner bindet den Umfang fest.

[Modellbericht](../evidence/PPC-rx-refill-model-3.314.json) · [Review](../evidence/independent-review-3.314.json) · [Erhaltung](../evidence/preservation-3.314.json).

Die historischen Fragmentbelege bleiben unverändert. Referenz 1, D-Vorverweise, Trackingkennung und Free-Slot liefern keine Generation, stabile Payload oder exklusive Livekopie. Die [Offline-C-API](OFFLINE-SNAPSHOT-API.md) akzeptiert weiterhin nur bereits exklusive unveränderliche Vollkopien und ausdrückliche MPDU-/FCS-Deklarationen. Alle 256 Exportsnapshots und 60 Gesamtcheckpoints erhalten; C/Engines/Diagnoseimages unverändert. Keine neuen C-/nativen Tests, Hardware-/COM15-/Netzwerkzugriffe, Firmwareübertragung, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. Echter RF-Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
