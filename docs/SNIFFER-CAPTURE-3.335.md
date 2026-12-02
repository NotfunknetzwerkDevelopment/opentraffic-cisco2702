# Sniffercallback: Aliasrückgabe und Capturedeklaration

Der ursprüngliche Sniffercallback9EA5DC garantiert vor seiner Weitergabe **keine neue exklusive vollständige Paketkopie**. Der bei9EA6E8 gerufene Headroomhelfer2FE69C kann unverändert dasselbe P zurückgeben. Der neue enge RAM-Test führt genau diese Rückläufe aus; die Alternative endet nach dem echten BL vor dem Allokator. Ein Hardwarezugriff oder eine Captureanbindung gehört nicht zu diesem Stand.

Alle FILE-Adressen und Offsets sind hexadezimal. Das separat vorhandene Original-PPC hat44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Dateien3.333/3.334 bleiben unverändert.

## Tatsächlicher Headroomvertrag

2FE69C erhält P in r3, die angeforderte Länge in r4 und den gewünschten Headroom in r5. Die Snifferzweige geben hierfür16Ch oder18Fh vor. Der Helfer liest P+24h/P+20h, berechnet deren Differenz modulo2^32 und vergleicht sie **signiert** mit r5:

| Bedingung | Ausgeführtes Ergebnis |
| --- | --- |
| P=0 | Vollständiger Originalrücklauf mit0. |
| Signierter verfügbarer Headroom≥angefordert | Vollständiger Originalrücklauf mit demselben P; kein Allokations- oder Paketkopiercallee erreicht. |
| Signierter verfügbarer Headroom<angefordert | P+34h wird zusätzlich gelesen; der Originalcode berechnet ein Allokationsargument und führt den BL bei2FE6F8 nach301314 aus. Der neue Lauf stoppt vor der ersten Allokatorinstruktion. |

58 Fälle prüfen Gleichheit und benachbarte Grenzen beider Sniffer-Headroomwerte, zwei Längen, Referenz1/2, verschiedene Relationen P+34h−P+24h, Nullpakete und ausdrücklich numerische signierte Randkontrollen. Ganze Paket- und Stackbytes, genaue Reads und echte Rücksprünge sind geprüft. Der Body ist in allen Fällen **ungemappt**. Die Aliasrückläufe können daher weder eine Bodykopie noch deren Validierung enthalten. Die vorgegebene Paketreferenz wird in diesem Teilpfad nicht gelesen.

Die tatsächlichen Headroomwerte des realen IOS-Pakets sind damit nicht gemessen. Falls der reale Aufrufer stets einen Allokationszweig erzwingt, muss gerade dieser vollständige Vertrag gesondert gebunden werden. Der allgemeine Helferaufruf allein ist keine Zusage einer neuen exklusiven Quelle und kein Backing-/Cache-/DMA-Schutz.

## Wo die Captureform erklärt wird

Der separate ursprüngliche Headerhelfer9E9024 setzt im gebundenen Bereich9E9054..9E9090 unter anderem:

| Feld | Originalwert / Lage |
| --- | --- |
| Kennung |00FFABCD am neuen Headeranfang |
| Version |2 bei+4 |
| Headergröße |55 als BE32 bei+5 |
| Typ |6 als BE32 bei+9 |
| Paketview |P+24h wird55 Byte vor den bisherigen Anfang gesetzt; P+48h um55 erhöht. |

Diese Konstanten entsprechen Peekremote-ng Version2. Der offizielle Wireshark-Dissector behandelt diesen Header als802.11-Capture mit vier FCS-Bytes und setzt zunächst `decrypted=false`. Das ist der **Formatvertrag des Decoders**, kein Nachweis korrekt empfangener oder unveränderter Funkbytes. [Wireshark-Primärquelle, am2. Dezember2026 geprüft](https://gitlab.com/wireshark/wireshark/-/raw/master/epan/dissectors/packet-peekremote.c).

Der ebenfalls vorhandene20-Byte-Zweig mit anfänglichem ABCDh-Wert wird hier nicht automatisch mit dieser Version2 gleichgesetzt. Seine vollständige Feldanordnung und spätere Verarbeitung sind getrennt zu prüfen. Der passende Formatweg hängt unter anderem vom Wiresharkheader-Schalter VA0563FBE8 und Metadaten+Ch ab.

## Fehlerflags sind keine FCS-Berechnung

48 eigene Fälle führen die Originalblöcke9E926C..9E92B4 und9E9360..9E936C aus. Der Formatter liest seinen Framepointer r28 zuvor bei9E9058 aus dem aktuellen P+24h; er wird nicht pauschal mit dem früheren D+62h gleichgesetzt. Die Blöcke schreiben ausschließlich die beiden Captureheaderbytes bei+2Dh/+2Eh:

| Ziel | Ursprünglicher Datenfluss |
| --- | --- |
| Flags01h | Aus Bit04h des ersten aktuellen Paketheaderbytes. |
| Flags02h | Aus Maske02h von Metadaten+8h. |
| Status04h | Aus Bit40h des zweiten aktuellen Paketheaderbytes. |
| Status08h | Wenn das vollständige Wort Metadaten+8h gleich1 ist. |
| Status40h | Wenn Metadaten+Ch Maske04h gesetzt hat; kombinierbar mit Status08h. |

Wireshark benennt Flags02h als CRC-Fehler sowie Status04h/08h/40h als geschützt, Entschlüsselungsfehler und kurze Präambel. Diese Zuordnung erklärt die Exportdeklaration. Die Originalblöcke lesen nur zwei FC-Bytes und Metadaten; sie berechnen oder prüfen keine FCS. [Dekoderfelder](https://www.wireshark.org/docs/dfref/p/peekremote.html).

Die noch offenen Trailerquellen aus3.334 bleiben bestehen:91D470 kann nur zwei der später angehängten vier Metadatabytes schreiben. Der geprüfte Wrapper stellt den lokalen Metadatenpuffer als SP+8 bereit, ohne ihn im betrachteten Prolog8F20D0..8F2140 vollständig zu initialisieren. Daraus folgt keine Behauptung fehlender indirekter Initialisierer oder eines Original-Livefehlers. Für die vollständige aktuelle Vierbyteherkunft müssen die tatsächlich gültigen Snifferbedingungen und früheren Writer gebunden werden.

## Enger Originalreader für EtherType8947

Ein weiterer neuer RAM-Lauf beginnt bei8EE0D4 mit einem eigenen aktuellen Bodypointer, einer Restlänge und dem bisherigen Flagakkumulator r27. r0 und Stationspointer r23 sind als eigene Vorgaben0. Der Lauf stoppt **vor8EDE44**: Weder der dortige Store nach Metadaten+30h noch der Stationsbranch bei8EDE48 wird ausgeführt. Ein dynamischer Callback-Skipzweig ist daher nicht geprüft. Die vorausgehenden Sniffer-/MAC-/Kryptobedingungen sind kein Teil dieses Einstiegs.

Bei den eigenen Achtbytefolgen `AA AA 03 00 00 00 89 47` beziehungsweise mit OUI0000F8 laden die Originalinstruktionen EtherType8947 und bilden den Netzwerkpointer Body+8. **Kein Byte hinter diesem SNAP-Präfix ist gemappt oder wird gelesen.** Damit ist ein konkreter LLC/SNAP-Datenfluss zum ITS-G5-EtherType gebunden, kein vollständiger MAC-Frame oder GN-Decode.

Im geprüften Zweig wird Metadaten+2Ch exakt aus dem bisherigen r27 neu geschrieben. Der Netzwerkpointer Body+8 liegt am Stopp im Register r30; sein nachfolgender Store nach Metadaten+30h ist nicht ausgeführt. Bit20000h wird für8947 nicht neu erzeugt; eine schon im eigenen r27 vorhandene Belegung bleibt erhalten. Andere LLC-Startbytes oder Restlänge7 führen bei acht gemappten Quellbytes im Ausschnitt zu einer opaken Type0-Klassifikation, nicht zu einer vollständigen Originalframeabweisung. Der erste LHZ8EE0D4 liegt vor dem Längenvergleich8EE0E8; die Fälle liefern keinen allgemeinen Boundsnachweis für Länge0/1 oder fehlende erste zwei Quellbytes. Zwanzig Fälle prüfen zwei OUI-Werte, vier Akkumulatoren, zwei Ausrichtungen und die beiden Grenzen mit125 Assertions/796 Originalschritten. [Reviewkorrigierter Readerbericht](../evidence/sniffer-snap-review-corrected-final.3.335.json).

Der unabhängige Review korrigierte ausschließlich die frühere Behauptung eines ausgeführten Stations-Callback-Skipzweigs. Die [ursprüngliche Quelle](../evidence/sniffer-snap-before-review.3.335.mjs.snapshot), die [ursprüngliche Dokumentfassung](../evidence/sniffer-capture-before-review.3.335.md.snapshot) und der [frühere Finalbeleg](../evidence/sniffer-snap-final.3.335.json) bleiben bytegleich erhalten; Modellverhalten und Prüfzähler ändern sich nicht.

## Nachbau und verbleibende Grenze

```powershell
node src/analysis/check_sniffer_headroom_3_335.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
node src/analysis/check_sniffer_snap_3_335.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
```

58 Headroomfälle und48 Captureflagfälle bestehen mit **656 Assertions /2.276 Originalschritten**. Der NG-Grundheader ist statisch gebunden, die Flagblöcke und Headroomrückläufe sind tatsächlich modelliert. Ganze Flagheader-/Paket-/Stackbytes und Guards werden geprüft; Body und Hardware bleiben ungemappt. [Gebundener Modellbericht](../evidence/sniffer-headroom-final.3.335.json).

Zwei eigene Vorfassungsfehler sind separat dokumentiert: vertauschte handtranskribierte Headeranker sowie die zunächst fälschlich als exklusiv behandelten Statusbits08h/40h. Eigene Scratchstände liegen ausschließlich im Projekt unter private/work/sniffer-3.335. Die Modellläufe verwenden kein Netzwerk; die öffentliche Primärquellenrecherche erfolgte getrennt.

Eine neue synchrone vollständige Capturekopie vor9EA5DC braucht weiterhin einen begründeten Zugriff auf die ganze aktuelle Quelle, echte Bounds, Lebensdauer und Sichtbarkeit. Der verfügbare Headroom, die Referenzzahl, eine Formatdeklaration oder das unveränderte P sind dafür keine Ersatznachweise. Dieser Stand öffnet keinen Raw-/FCS-/RF-Exportgate und behauptet keine OpenTraffic-Hardwarezustellung.
