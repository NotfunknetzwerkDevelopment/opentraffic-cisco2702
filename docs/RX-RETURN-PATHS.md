# Rückgabe und Freigabe der Paketpuffer

Arbeitsbefund 3.275 trennt die Standard-Rückgabe in Poollisten von der Übergabe an die Speicherfreigabe. Die unveränderten älteren Befunde stehen unter [Paketlebensdauer](RX-LIFETIME.md) und [Standardfunktionen des Pools](RX-POOL-CALLBACKS.md). Der letzte eingefrorene Gesamtstand bleibt 3.272 mit 59 Checkpoints. Es gab keine neue AP-Ausführung.

## Entscheidung der Standard-Rückgaberoutine

Der ursprüngliche Einstieg `3007D4` ruft zunächst den globalen Funktionszeiger aus `VA04733D60` auf. Im geprüften Firmwareabbild steht dort die Adresse einer leeren Rückkehrfunktion. Der globale optionale Paketaufruf bei `VA04733DF0` besitzt im Abbild den Initialwert 0. **Diese Dateiinhalte sind keine Messung der späteren Laufzeitwerte.**

Die Modellfälle verwenden ausdrücklich einen synthetischen Debugschalter 0 bei `VA0563A358`, der außerhalb der eingelesenen Dateidaten liegt. Unter dieser Voraussetzung zeigt der ursprüngliche Code die folgende Verzweigung. Die Werte in der Tabelle sind synthetisch; sie beschreiben keine gemessene Poolbelegung.

| Paketflags `P+A8` | Zähler `Pool+94` / Grenze `Pool+E0` | Erreichter Prüfpunkt |
| --- | --- | --- |
| `0` | `0 / 1` | Grenze vor Listenaufruf mit `Pool+3C`, Referenz 0 |
| `0` | `1 / 1` oder `2 / 1` | Destruktoreinstieg `2FF100` mit Pool und P |
| `1` | `2 / 1` | Grenze vor Listenaufruf mit `Pool+2C`, Referenz 0 |
| `2000h` oder `2001h` | `0 / 10` | Destruktoreinstieg trotz des kleineren Zählers |

Die Zählervergleiche im Original sind signierte Wortvergleiche; die geprüften Zählerfälle sind nichtnegativ. Ein zusätzlich gesetzter Tagzustand führt im Listenpfad über einen geprüften kleinen Helfer zum Zurücksetzen von vier Tagwörtern. Die Hilfsroutine `1B4E844` liest zwei global adressierte Wörter und schreibt nach `P+130/+134`; der Modellname `timestamp` ist keine hier gemessene Zeitsemantik. Dafür werden synthetische Wörter vorgegeben. Ein nichtnulliger optionaler Paketaufruf wird als weiterer eigener Haltepunkt erreicht; sein Ziel wird nicht ausgeführt.

In den geprüften Listenpfaden setzen die ursprünglichen Instruktionen Metadaten zurück und schreiben Referenz 0. `P+20` und `P+24` bleiben bis zum Listenaufruf unverändert. Die Prüfung endet vor dem eigentlichen Einreihen durch `3A2B30`. Sie bestätigt weder dessen weitere Wirkungen noch die Gültigkeit des über `P+20` bezeichneten Speichers nach späteren Aktionen.

## Zwei verschiedene Freigabeargumente

Der zuvor gebundene Destruktor `2FF100` enthält weitere IRQ-, Flag- und Aufrufbedingungen. Diese Bedingungen werden hier nicht vollständig nachgebildet. Zwei danach liegende Blöcke werden separat untersucht:

1. `2FF17C..2FF1AC` prüft die Paketdatenbasis `P+20`. Bei 0 wird die Datenfreigabe übersprungen. Anderenfalls läuft ein ausschließlich numerischer Buchhaltungshelfer, danach wird bei `2FF1A8` der Freigabewrapper `1DFBA44` mit **`[P+20]−4`** aufgerufen. Drei Buchhaltungszweige und der Nullfall wurden mit synthetischen Zuständen geprüft. Der Lauf stoppt am Wrapper vor seiner ersten Instruktion.
2. `2FF1AC..2FF20C` löst P aus einer doppelt verketteten Besitzerliste. Kopf und Ende liegen bei `Pool+110/+114`, Paketlinks bei `P+4B8/+4BC`. Vier Fälle prüfen einziges Element, Kopf, Ende und Mitte. Danach erreicht der Lauf denselben Wrapper mit **P selbst** als Argument.

Der Wrapper delegiert statisch an `38031C`. Weder dieser Speicherverwaltungscode noch eine tatsächliche Freigabe wird ausgeführt. Die getrennten Modellblöcke beweisen keine vollständige gemeinsame Erreichbarkeit und keinen erfolgreichen Speicherabbau im Livebetrieb. Sie binden die unterschiedlichen Zeigerargumente. Ein stehengebliebener Wert in `P+20` oder einem früheren Ring-/Cacheeintrag ist dadurch weiterhin keine Erlaubnis, den bezeichneten Speicher zu lesen.

## Modell und Nachprüfbarkeit

35 feste Instruktionsanker sind an das SHA256-geprüfte Original gebunden. **110 Assertions** bestanden: 40 für 16 eigene ISEL-Instruktionsfälle und 70 für die Rückgabe-/Freigabegrenzen. Die Originalpfade benötigen zusammen **837 Modellschritte**. Speicherfreigabe, Listenaufruf und fremder optionaler Aufruf bleiben jeweils außerhalb der ausgeführten Bereiche.

Die eigene Engine 2.69 bleibt bytegleich erhalten. Das neue Modul `ppc32_isel_3_275.mjs` ergänzt ISEL, weil die ursprüngliche Rückgaberoutine damit zwischen zwei Registerwerten auswählt. Die Ergänzung prüft insbesondere CR-Bitnummerierung, die Nullquelle bei Registerfeld RA=0 sowie Zielalias. Semantik und Kodierung folgen dem [Freescale EREF 2.0, Rev. 0, Abschnitt Integer Select, PDF-Seite 435](https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/mpc5xxx/3777/1/EREFRM.pdf#page=435). Das ist weiterhin eine eigene fokussierte Modellengine ohne unabhängigen CPU-Vergleich.

Quellen liegen unter `src/analysis/`, der gebundene Bericht unter `evidence/rx-return-path-model-3.275.json`. Zum lokalen Nachrechnen:

```powershell
node src/analysis/check_rx_return_paths_3_275.mjs "PFAD_ZUM_LOKALEN_ORIGINAL_PPC" "NEUER_BELEG.json"
```

Das Original muss SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Die Ausgabe darf noch nicht existieren. Vollständige Originalbytes werden nicht mitgeliefert. Ein neuer unabhängiger Review ist nicht abgeschlossen.

Weiter offen sind die tatsächlichen Pool-/Globalwerte, die vollständige IRQ-/Callback-/Listen- und Speicherverwaltungskette sowie die Synchronisation eines Live-Kopierpfads. Die Modellengine bildet keine reale CPU-Cachekohärenz, DMA oder RF nach. Es gibt weiterhin keinen funktionsfähigen Funkempfänger.
