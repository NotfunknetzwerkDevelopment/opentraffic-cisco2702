# Vierbytequelle vor dem Sniffercallback

Ein zusätzlicher ursprünglicher Writer erklärt einen bisher offenen Fall von Metadaten+22h..25h: FILE92A744..92A768 kopiert vier Bytes vom alten Paketende in diese Felder und vermindert anschließend P+48h um vier. Das ergänzt den separat untersuchten Callee91D470, der je nach Parametern nur zwei oder alle vier Bytes schreibt. Der neue Teilpfad berechnet und validiert keine FCS und eröffnet keine Live-Capturefreigabe.

Alle Adressen und Offsets mit Hexziffern sind hexadezimal. Die Original-PPC-Datei hat44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`.

## Geprüfte Kante

Der neue RAM-Lauf beginnt ausdrücklich bei FILE92A548 mit eigenen Registern, P, Metadaten, Body und einem gepackten aktiven Callerstack. Er stoppt vor FILE92A560. Die vorausgehende Consumer-/Statusverarbeitung und die spätere Snifferrekonstruktion ab8EF174 sind nicht Teil dieses durchgehenden CPU-Kontexts.

| Bedingung / Anker | Tatsächlicher Datenfluss |
| --- | --- |
| r30&1 ist0, FILE92A550/55C | Kein Aufruf91D470, kein Bodyread und keine Metadaten-/Längenstores im Ausschnitt. |
| r30&1 ist1, FILE92A724 | Echter Aufruf91D470 mit r3=SP+10h und r4=Metadaten; dessen zwei beziehungsweise vier Trailerstores und Timestampstore laufen vollständig bis zum Original-BLR. |
| Zusätzlich r30&8000h ist1, FILE92A73C..75C | r3=Metadaten+22h, r4=alterP24+alterP48−4, r5=4; echter BL nach1DF7D90. |
| FILE92A760..768 nach dem echten Memcpy-Rücklauf | Erneuter Read P48, danach Halbwortstore P48−4 modulo65536. P24 bleibt erhalten. |

Bei aktivem Vierbytecopy überschreibt das alte Bodyende alle vorherigen Metadaten+22h..25h. Damit ist in diesem Zweig die vollständige Vierbyteherkunft gebunden, auch wenn91D470 zuvor nur zwei dieser Bytes initialisiert hat. Ohne diesen Copy bleiben dessen frühere Grenzen bestehen.

Die gesonderte Prüfung des ersten separaten Headerbytes auf80h und des Contextfelds+A9D58h mit Maske0200h beeinflusst hier zusätzlich das Flag80h im Callerakkumulator r29. Der Vierbytecopy bleibt an r30&8000h gebunden. Das Contextfeld wird nur im FC80h-Zweig gelesen; die geprüfte Kante wird nicht allein deshalb als gültiger Sniffer-Livezustand bezeichnet.

## Zwei verschiedene Flagwörter

Für Image8006 speichert FILE929D98/929D9C das Wort D+54h bytegleich nach SP+2Dh; FILE929E1C liest daraus BE16 nach r30. Diese Herkunftsanker sind statisch gepinnt; der neue Lauf startet dahinter.

| Wert | Bedeutung im untersuchten Code |
| --- | --- |
| BE16(D54h,D55h) | r30: Bit1h erreicht den gesonderten Metadatenpfad; Bit8000h aktiviert die Vierbyte-Endkopie. Bei ARM-LE32(D54h) entsprechen diese Masken00000100h beziehungsweise00000080h. |
| BE16(D56h,D57h) | Separater Parameterread91D470 bei SP+2Fh. Maske3000h entscheidet zwischen dessen vier und zwei Stores. Im ARM-LE32-Wort entsprechen diese Bits00300000h. |

Diese Masken dürfen wegen der unterschiedlichen Byteordnung und Positionen nicht gleichgesetzt werden. Insbesondere ersetzt die obere Flaghälfte nicht den nachgewiesenen Bodyendcopy.

## ARM-Producergrenze

Im gepinnten ARM-Originalstream beginnt1B100 vor der untersuchten RAM-Frameverarbeitung mit einem echten MMIO-Read von A00003F0 bei1B118.1B16C lädt den Framepointer aus Statusslot+4;1B170 liest LE16(Frame+60h). Nach den vorgelagerten Status-/Längenbedingungen liest1C504 LE16(Frame+62h) und legt diesen FC-Wert auf den Stack.

Ein konkreter späterer Store ist1B20C..1B214: Der vorher gesicherte Frame+54h-Wert wird auf16 Bit gekürzt und nach Frame+54h zurückgeschrieben. Die untere Hälfte einschließlich ARM-Maske80h bleibt dabei erhalten; die obere Hälfte wird in diesem Schritt gelöscht. Andere vorgelagerte oder spätere Writer sind dadurch nicht ausgeschlossen. Dieser statische Befund verbindet weder MMIO mit vollständigen gültigen Funkbytes noch den normalen Consumer mit einem gültigen Sniffermodus.

Der ARM-Recordstream hat SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Geprüfte Bereichshashes:

| ARM-Bereich | SHA256 |
| --- | --- |
|1B100..1B218 exklusiv | `7fbcd63ff64d7014bb93f8dfda43dc443244f6472149a70fd9c5c532ca3f9e21` |
|1C4F8..1C524 exklusiv | `b26760e7605d94a6ba6568541081ba04e4f38d3fae8b5088eabbff0e4ac12494` |

## Umfang und Nachbau

```powershell
node src/analysis/check_sniffer_tail_3_336.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
```

240 Fälle mit numerischer Länge≥4, zwölf ausdrücklich beschädigte Längen0/1/3 und zwei ungemappte Präfixkontrollen bestehen mit **3.543 Assertions /12.394 Originalschritten**. Der Lauf prüft ganze P-/Metadaten-/Stack-/Quellbytes samt Guards, genaue vorgelagerte Metadatenstores, exakt vier Original-Memcpy-Reads und vier Zielbytes sowie den bedingten Halbwortstore P48. Flags, beide Metadatenquellen, FC80h, Contextbit, Randlängen und zwei Ausrichtungen werden variiert. Ungerade Speicherzugriffe sind Modellbeobachtungen, keine native Ausrichtungsfreigabe. [Gebundener Bericht](../evidence/sniffer-tail-final.3.336.json).

Die kurzen Längen sind Modellkontrollen: Der Ausschnitt besitzt keinen eigenen Länge≥4-Guard, liest dann vor dem vorgegebenen P24 und kürzt modulo65536. Das beweist keinen gültigen Liveeingang oder Original-Livefehler. Die ungemappten Varianten stoppen an der Modellreadabweisung im echten Memcpy; vorangegangene Metadatenstores werden nicht zurückgerollt.

Die erste eigene Fixture vergaß r24=Context, obwohl92A558 r23 daraus neu bildet. Erstquelle und Fehler bleiben unter private/work/sniffer-tail-3.336 erhalten und sind zusätzlich ausschließlich als [eigene Quellsnapshot](../evidence/sniffer-tail-initial.3.336.mjs.snapshot) und [numerische Fehlermeldung](../evidence/sniffer-tail-initial-failure.3.336.json) kuratiert; die neue Fixture setzt den tatsächlichen Context konsistent. Keine Engineänderung. Der [ergänzte Korrekturbeleg](../evidence/sniffer-tail-correction-published.3.336.json) bindet beide Snapshots und erhält den ersten Korrekturbeleg separat.

Noch offen bleiben die gültigen vollständigen Producer-/Sniffervorbedingungen, Header-/QoS-/Kryptoumformungen, FCS-Semantik, Besitz und Sichtbarkeit der ganzen Quelle. Der nachgewiesene vier Byte große Zwischencopy ist keine neue exklusive Vollkopie der MPDU und kein Cache-/DMA-/RF-/OpenTraffic-Zustellungsbeweis. Dateien3.333/3.334 und frühere Finalbelege bleiben unverändert.
