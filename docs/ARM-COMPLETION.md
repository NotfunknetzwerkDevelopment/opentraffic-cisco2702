# Offline-Arbeitsstand 3.305: Request, Callback und Quellenlebensdauer

Der ursprüngliche Requestpfad verbindet einen Eintrag vom Typ 3 mit `Obj` und dem Callback aus `Obj+24`. Unter ausdrücklich synthetischen Completionvorgaben erreicht das eigene begrenzte ARM-Modell darüber `1921C`, reserviert einen Done-Slot und bereitet den Vierbyte-Deskriptor B vor. Die Ankunft dieser Completion, ein Transferabschluss und die Sichtbarkeit auf dem PPC sind weiterhin nicht nachgewiesen.

Alle Adressen und Feldoffsets sind hexadezimal; Größen und Fallzahlen stehen dezimal. Die Tabellenstride beträgt ausdrücklich `0x1C` beziehungsweise 28 Byte. Frühere Quellen und Belege einschließlich 3.304 bleiben unverändert.

## Präzisierte Modus- und Formatgrenze

`192EC` vergleicht den Modus mit 0; `192F0` verzweigt nur bei Gleichheit. **Jeder Nichtnullmodus** setzt bei `19308` den ARM-Wert `ECEC0000`, entsprechend PPC-BE `0000ECEC`. Das gilt auch für die Kontrollwerte 2 und `FFFFFFFF`.

Der Nullmodus schreibt nicht nach `Frame+40`: Ein vorheriger Sondermarker bleibt erhalten. Der Nullmarker im 3.304-Modell war eine vorgegebene Eigenschaft seines nullgefüllten Frames. Modus 0 beweist deshalb kein normales MPDU-Format. Vor der ersten Grenze `18BB8` ist auch der spätere Callbackstore bei `19358` noch nicht ausgeführt.

Der Block begrenzt das Frame-Längenfeld zunächst auf den Ersatzwert 500, falls es den geladenen Grenzwert übersteigt. Danach berechnet er eine auf vier Byte aufgerundete Länge und ersetzt diese gegebenenfalls separat durch 500. Nur der Nullmodus schreibt diesen zweiten Wert nach A+0. Beispiel: Frame-Länge und Grenze jeweils 143 ergeben Frame-Länge 143, aber A-Länge 500. Das ist eine numerische Originalrechnung, keine allgemeine Prüfung einer gültigen Pufferspanne.

Der separate Originalweg `19FEC..1A01C` schreibt `ECECECEC`, registriert ebenfalls `1921C` und erreicht `CB1C` mit anderem Flagargument. Dieser Weg ist hier nur statisch gebunden. Der gemeinsame Callback belegt kein Normalformat; unser vorhandener Snapshotparser weist beide Sondermarker ab.

## Getrennte Request- und Completionabschnitte

| Abschnitt | Beleg und Grenze |
| --- | --- |
| `CB1C`-Einstieg | Die Argumente aus dem Nichtnullmodus wählen Queue 4. Bei fehlendem vorgegebenem Hilfswert erfolgt der Halt vor `185A8`; der alternative explizite Eingang erreicht den Halt vor dem Statusread bei `CB94`. |
| Request ab `CC30` | Neuer synthetischer Registerkontext hinter unbekannten Helfern/Reads und ein dem gebundenen Nulltemplate entsprechender Eintrag. Kein ausgeführter Templatekopierer oder angenommener Helferrücklauf. |
| Direkter Requestpfad | Halt vor `B3AC`; nachfolgende DSB-/Helper- und MMIO-Wirkung bleiben unausgeführt. |
| Pendingpfad | Nur lokaler Zeiger-/Zählerfortschritt bis `CDC0`; kein Pending→Active-Transfer ausgeführt. |
| Completion ab `D0D0` | **Neuer unabhängiger RAM-Zustand** mit injiziertem Index, Status und aktivem Requesteintrag. Keine aus dem Requestlauf abgeleitete Completion. |

Der Queuekontext für Queue 4 lautet `308EC + 96*4 = 30A6C`, mit dezimaler 96-Byte-Stride. Der Request setzt:

```text
Entry+F   = Typ 3
Entry+10  = Obj
Entry+4   = Frame+60
Entry+8   = [Obj+2C]+60           // nur numerisch, keine Dereferenz
LE16[Frame+60] -= LE16[Obj+36]    // modulo 2^16
```

Mit dem ursprünglichen Flagargument 1 und optionalem Argument 0 entsteht das Kontrollhalbwort `6302`. Der Completiontail berechnet `Entry = [Q+0] + 0x1C*Index`, prüft Typ 3, lädt Obj und prüft das Fehlerbit `20000000`. Nur der hier getestete fehlerfreie Pfad addiert `Obj+36` zurück zum Frame-Längenfeld und ruft bei `D140` das Ziel aus `Obj+24` mit Obj auf.

Unter dessen **vorgegebener Erhaltung** erreicht dieser Lauf `1921C` und anschließend die unbetretene Submitgrenze `18BB8`. Der Done-Ring bleibt vollständig schreibgeschützt und mit seinen Sentinelbytes unverändert. Die vier Byte wurden weder kopiert noch auf dem PPC beobachtet. Indizes 0, 1, 255 und 511 sind numerische Modellkontrollen; daraus folgt keine belegte Livekapazität oder gültige Statusherkunft. Die injizierten Statuswörter kodieren denselben Index und Queue 4. Der ursprüngliche Decoder davor wird nur statisch gebunden und nicht ausgeführt.

Die zusätzlich hashgebundenen Dispatcherfragmente `D478..D4A8` und `D4F8..D508` laden ein Wort von `9000A020`, speichern dort 0 und enthalten die bedingten Aufrufe `D020(4)` beziehungsweise `D020(6)`. Die Completionroutine selbst beginnt mit unbekannten Reads. Dieser ausschließlich statische Bezug liefert keine Register-, Interrupt- oder DMA-Abschlusssemantik.

## B-Callback und Quellenlebensdauer bleiben getrennt

Submit `18BB8` beginnt mit DSB und wird hier gar nicht ausgeführt. Der spätere Dispatcher `1A1B0` schreibt zuerst nach `8000E8A4`; der Modelllauf hält vor diesem Store. Der folgende Block lädt den nächsten Deskriptor vor dem Callback. Ein **weiterer synthetischer Einstieg** ab `1A1EC` bindet nur den bedingten Aufruf `[Desc+10]([Desc+14])`: Für die vorgegebene B-Belegung ergibt sich `1A0AC(Obj)`. Vorherige MMIO-Reads und echte Zustellung werden nicht vorausgesetzt.

`1A0AC` ruft zunächst `2010`. Dessen ursprüngliche Konstanten ergeben einen Store `00040000` nach `80000C2C`; der eigene Lauf stoppt vor `201C`. Die Registerfunktion bleibt unbekannt. Der anschließende Helfer `1FAC` ist separat mit synthetischen RAM-Werten untersucht:

```text
wenn [2D0E4] != 0:
    [[30348]] = [3028C]
```

Ein ausdrücklich konstruierter Alias `[30348]=Obj+2C` verändert das Quellwort. Das ist kein gemessener Livealias; es widerlegt die Ableitung, ein Helfer ohne direkten Obj-Zugriff müsse die Quelle erhalten.

Nach einer **neu vorgegebenen** Rückkehr aus `2010` speichert der Callbacktail Obj zuerst an den Cursor aus `[33E10]`, rückt danach den Cursor vor und behandelt den Wrap bei `C+4 >= [3389C]`. Erst dann ruft er `19418` auf. Im Abschnitt ist keine allgemeine Bereichs- oder Kapazitätsprüfung vor dem Store enthalten. Der Grenzfall C=exklusives Ringende erreicht den Store und wird erst vom engen Modellmapping abgewiesen. Ein weiterer synthetischer Alias C=Obj+2C überschreibt die Quelle mit Obj. Einreihen beweist keine bereits abgeschlossene Bereinigung, Quellenstabilität oder zulässige Wiederverwendung.

## Prüfungen und Nachbau

| Gruppe | Ergebnis |
| --- | --- |
| Modus/Marker/Längen | 120 Fälle |
| `CB1C`-Präfixe | 4 Fälle |
| Requestvorbereitung | 54 Fälle |
| Separat injizierte Completion | 24 Fälle |
| Helperalias / Callbacktail | 6 / 4 Fälle |
| MMIO-Grenzen / separater B-Dispatch | 2 / 2 Fälle |
| Datenfluss einschließlich Bindungen | 1.198 Assertions, 6.660 Original-Modellschritte |
| Teilmodellkontrollen | 502 Fälle, 975 Assertions |
| Gesamtsumme Assertions | 2.173 |

Die neue eigene RSB-Unterklasse ergänzt nur die umgekehrte Subtraktion. 154 neue Kontrollen mit 304 Assertions prüfen Register-/LSL-/Immediateformen, NZCV gegen ein BigInt-Orakel, Flagerhalt, Predikation und abgewiesene Formen. Die 348 bisherigen Kontrollen mit 671 Assertions bleiben unverändert. Beide Engines sind begrenzte eigene Modelle; IRQ, MMU, Cache, DMA, MMIO, Thumb und Zeitverhalten werden nicht emuliert. Unbekannte Helfer, Hardwarestores und DSB werden nicht ausgeführt.

Mit Node 26.13.1 aus der Repositorywurzel:

```powershell
node src/analysis/check_arm_completion_3_305.mjs "PFAD\zum\cisco2702-main-8006" "NEUER-BELEG.json"
```

`-` als Ausgabepfad prüft nur lesend. Benötigt wird dasselbe innere Original mit SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Der Recordloader prüft 4.327 Records und 8.653 CRCs. Es werden keine vollständigen Originalimages oder privaten Zugriffsmittel veröffentlicht.

[Modellbericht](../evidence/ARM-completion-model-3.305.json) · [unabhängiger Review](../evidence/independent-review-3.305.json) · [Erhaltung](../evidence/preservation-3.305.json) · [Arbeitskorrekturen](../evidence/model-corrections-3.305.json).

Alle 60 Gesamtcheckpoints und bisherigen Ergänzungen bleiben erhalten; dies ist kein neues Gesamtarchiv. C-Parser wurden nicht geändert und ihre Tests nicht neu ausgeführt. Kein AP-, COM15- oder anderer Hardwarezugriff, kein Firmwaretransfer, Neustart oder Push. Letzte eigene native AP-Ausführung bleibt 3.298, vollständige Original-Recovery 3.299b. Echte Samples, hohe Speicherbereitschaft, Livebesitz, 5900 MHz, 10 MHz und physischer Sampletakt bleiben offen.
