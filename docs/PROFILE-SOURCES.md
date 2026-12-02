# Ursprüngliche Profilquellen und Kopien – Stand 3.324

Die Rohpaare `2400000/2500000` und `4900000/5900000` sind bis zur ursprünglichen Auswahl, einer Konfigurationskopie und den folgenden Objektstores verfolgt. Ein eigener RAM-Test führt die begrenzten Originalabschnitte aus. Er verbindet ihre Daten ausdrücklich über separate Startkontexte; unbekannte Helfer werden nicht durch erfundene Rückgaben ersetzt.

**Die Einheit dieser Zahlen bleibt unbelegt.** Insbesondere ist 5900000 noch kein Nachweis einer tatsächlich eingestellten Frequenz von 5900 MHz. Auch die aus Originaldateien gelesenen Q-Wörter 0/1/2/3 erhalten keine 10-/20-/40-/80-MHz-Bedeutung.

## Auswahl und vollständige Kopie

Der Auswahltest beginnt bei `D1005124`. Die dort tatsächlich ausgeführten MOVW-/MOVT-Instruktionen bilden `3034Ch`; das Selektorbyte liegt bei **30352h**. Es ist nicht der zuvor untersuchte Requestselektor `303D6h`.

| Selektorbyte | Gespeicherter Tabellenzeiger | Gespeicherte Paaranzahl |
| --- | --- | --- |
| 2 | `D102F65C` → 2400000 / 2500000 | 1 |
| 1 | Literal bei `D1005310` → `D102F664` → 4900000 / 5900000 | 1 |
| 3 | Literal bei `D1005314` → `D102F66C` → beide Paare | 2 |
| 0, 4, 255 | Requestbyte +1 wird 4; Halt vor `D1005308` | keine neue Konfiguration |

Der Caller speichert Zeiger und Anzahl nach `SP+10h/+14h`, dereferenziert die Paare dabei noch nicht. Ein eigener stabiler 32-Byte-Request, ein davon getrennter 56-Byte-Frame, das Selektorbyte und ein Revisionswort bei `2F494h` sind ausdrückliche Vorgaben. Requestfelder, Revisionswert und 16 weitere Requestbytes werden tatsächlich gelesen. Die drei Paddingbytes `SP+21h..23h` bleiben Startbytes; kein Nullpadding wird erfunden. Ganze Request-/Framebytes und beide Frameguards werden verglichen.

Der gültige Pfad erreicht durch den echten BLX `D3000090` mit r0=SP und LR=`D10051FC`; die erste Calleeinstruktion bleibt unbetreten. Die spätere Kopie startet separat bei `D30000EC`, hinter unter anderem dem unbekannten Thumbcall `25F39`. Ihr r8 übernimmt ausdrücklich das vorherige Frameargument. Im gleichen eigenen RAM kopiert der Originalcode **56 Byte als 16+16+16+8** nach `W=D34EFEF0`. Beide Kopierzeiger enden bei +48, weil die letzte Achtbyteoperation kein Writeback ausführt. Quellbytes bleiben stabil, Zielbytes und Nachbarguards werden exakt geprüft.

## Frischer Prefix und begrenzter Objektaufbau

Eine neue CPU beginnt bei `D30283C8` und liest Zeiger und Anzahl frisch aus dem tatsächlichen Kopieziel W. Nach 14 Schritten bei `D3028400` enthält r6 den Paarzeiger, r7 die Anzahl minus eins, r8=2399999, r9=2500000, r5=`D309CBE0` und r10=`D309C144`. Geprüft sind nur die gebundenen Counts 1/2, kein allgemeiner Count-/Fehlerpfadvertrag. Allokator und weitere Helfer dahinter bleiben unbetreten.

Der nächste Abschnitt startet ausdrücklich erst bei `D302844C`, mit diesen übernommenen Registerwerten und einem eigenen, durch Guards begrenzten 78h-Byte-Objekt T. Für das zweite deklarierte Paar wird r6 separat um acht erhöht; die äußere Schleife wird nicht ausgeführt. Eine unveränderliche eigene Kopie der gerade erzeugten 56 W-Bytes liegt im neuen Modellraum. Das Boardbyte `D35A2590` ist eine weitere eigene Vorgabe.

Der Originalcode lädt L/R wirklich aus dem ausgewählten Originalpaar. Für das hohe Paar entstehen `T+18h=4900000`, `T+1Ch=5900000`, `T+10h=4890000` und `T+14h=5910000`. Im niedrigen Zweig hängt die Anpassung vom Boardbyte ab: bei 0 werden `T+18h=2401000` und `T+10h=2400500`, bei 1 jeweils 2400000; `T+14h` wird hier auf 2500000 begrenzt. Das sind numerische Originalrechnungen ohne belegte Einheit oder RF-Wirkung.

Der Revisionswert wird ebenfalls frisch aus `W+1Ch` gelesen. Für B0h durchläuft der Code den entsprechenden Zweig, setzt unter anderem `T+28h=2000`, Byte `T+2Ch=2` und folgende Slots:

| Index für die numerische Lookupformel aus 3.323 | Slot | Originaler Q-Zeiger | Originalwort Q+0Ch |
| --- | --- | --- | --- |
| 1 | T+30h | D309C144 | 0 |
| 2 | T+34h | D309C174 | 1 |
| 4 | T+3Ch | D309C1A4 | 2 |
| 8 | T+4Ch | D309C1D4 | 3 |

Die vier vollständigen 30h-Byte-Templates werden separat gegen ihre Originalhashes und asymmetrischen Kopfwörter geprüft. Der Builder selbst dereferenziert sie nicht. B0h endet vor `D302851C`, noch vor weiteren Slotstores; B3h endet vor dem anderen Zweig bei `D3028548`, ohne diese vier Slots zu konstruieren. Andere Revisionen werden hier nicht geprüft. Ganze T-Bytes und Guards erhalten nicht geschriebene Felder.

## Listenstore ist kein Besitznachweis

Separat nach unbetretenen Validator-/Hilferoutinen startet `D308DECC` mit r6=T als ausdrücklicher Harnessvorgabe. Der Originalcode schreibt erst `T+0=alter [H+0]`, dann `[H+0]=T`, mit `H=D35A29C0`. Der Lauf hält nach fünf Schritten vor `D308DEE0`. Das ist keine durchgehend ausgeführte Übergabe vom Allokator, kein vollständiger Validatorrücklauf und kein atomarer Publikationsvertrag.

Sechs zusätzliche Modellkontrollen prüfen leeren, gleichen und opaken alten Kopf mit gültigem beziehungsweise null Node. Bei gleichem Kopf entsteht rechnerisch ein Selbstlink; bei null scheitert der Nodestore am nicht gemappten Modell-RAM, bevor der Kopf geändert wird. Der Abschnitt besitzt keinen eigenen Null-/Doppelinsertguard. Das ist weder eine Behauptung ungültiger Liveeingaben noch ein gemessener Originalfehler oder CPU-Busabort.

Originaltexte bei `D102D3C8` und `D102D540` nennen die Rollen `LBE`, `TuneLBE`, `TuneRBE`, `RBE`, `TuneStep` und `TuneErr`. Ihre Bytes sind zusätzlich gehasht. In diesem Test werden die Validatorinstruktionen, welche die Texte mit bestimmten Feldoffsets verbinden, nicht ausgeführt oder zusätzlich gebunden. Aus der Stringanwesenheit allein werden deshalb keine Offsetnamen oder Einheiten abgeleitet.

## Nachbau, Review und Erhaltung

```powershell
node src/analysis/check_profile_sources_3_324.mjs ../cisco2702-main-8006 -
```

Mit Node.js und dem separat vorhandenen hashgeprüften Originalstream. `-` erzeugt keinen Bericht; ein neuer Zielpfad schreibt einen zusätzlichen JSON-Beleg ohne Überschreiben. 24 Auswahlfälle, zwölf Kopien, zwölf Prefixe, 32 Builder-/Listenfälle und sechs Publikationskontrollen bestehen mit **570 Assertions / 3.272 Original-Modellschritten**. Bestehende A32-/IA-Engines bleiben bytegleich; es ist kein neuer Opcode nötig.

Belege: [Modelllauf](../evidence/profile-sources-3.324.json), [Erhaltung](../evidence/preservation-3.324.json), [Review](../evidence/independent-review-3.324.json). Die Abschnitte bleiben ohne unbekannte MMIO-Stores, native Hardware, Netzwerk oder Timing-/Cache-/DMA-Semantik. Online-Recherche ist separat erlaubt; der [Primärquellenbericht 3.323](ONLINE-RF-SOURCES.md) bleibt unverändert erhalten.

Neun unveränderliche Dateien plus vier historische Dokumentversionen aus 3.323, sämtliche älteren Belege, 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Kein neuer Gesamtcheckpoint oder AP-Test; letzter eigener nativer Lauf 3.298, vollständige Original-Recovery 3.299b. Kein K→C-/Apply-, Lease-, passiver RX-, echter RF-, 5900-MHz-/10-MHz- oder physischer Taktnachweis. Hardware/COM15/Übertragung/AP-Neustart/Push bleiben ohne gesonderte Zustimmung ausgeschlossen.
