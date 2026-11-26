# Verbundener Radio-Validator im eigenen RAM (3.330)

Der ursprüngliche ARM-Pfad läuft jetzt **vom Eintritt D308DBFC bis zum Loggerentry D30821C8 oder zur Diagnosekante D3001B14**. Dabei sind Bereichsprüfung, G-Rechnung, echte Quotienten-/Resthelfer, Schrittprüfung, signierte Gainkontrolle und Headstores verbunden. Innerhalb eines Laufs werden weder Rückgaberegister noch Kontrollfluss nachträglich eingesetzt. Logger und Diagnosecallee bleiben unbetreten. Hinter dem Logger folgen weitere Verarbeitung und unbekannte Aufrufe: Ein vollständiger Funktionsabschluss oder Rücklauf ist weiterhin nicht ausgeführt.

## Softwarewerte und RAM-Voraussetzungen

Ein eigener Radio-Record T besitzt 78h Byte plus Nachbarguards. Seine Eingaben enthalten die bisherigen Bounds/Schrittwerte, `S=u16[T+Ch]`, `E=u8[T+Eh]`, `F=u8[T+Fh]` und signed16-Gaingrenzen bei `+60h/+62h`. Nur das Linkwort T+0 wird beschrieben. Der ganze Record ist im Modell RW; genaue Storefolge und Ganzbyteoracles kontrollieren die übrigen Bytes einschließlich Nachbarn.

Die ursprünglichen Builderanker setzen S/E/F auf 320/1/1 und GainMin/GainMax auf 0/10240. Diese kurzen Builderbereiche sind **statisch gehasht und als Instruktionsanker gebunden**, nicht mit der neuen Validatorausführung verbunden. Die vollständigen T-Bytes bleiben synthetische Vorgaben. Die Diagnosetexte nennen SampleRate, fftMult/fftDiv und kTmrCvtMul/Div; insbesondere bindet die Produktgleichung zunächst das Produkt S*E. Daraus folgt kein physischer Sampletakt oder Einheitenbeweis.

`G=D35A2568` und `Head=D35A29C0` werden ausdrücklich im eigenen RAM vorgegeben. G hat im Originalstream eine Sparsemap-Lücke; ein Nullwert darf daraus nicht abgeleitet werden. Record, G, Head und Stack liegen disjunkt. Alte Headwerte sind numerische Linkwerte ohne dereferenzierte Fremdobjekte. Der Test beansprucht keine Live-IOS-Zugehörigkeit oder Cache-/DMA-Kohärenz.

Die neue Klasse `RadioValidatorCPU` verbindet die vorhandene RSB-Ausführung ausschließlich für das Originalwort E0632002 mit der vorhandenen Divisionsklasse. Sie ergänzt keine neue ISA-Semantik. Alle früheren Modellmodule bleiben bytegleich.

## Initialisierung und Wiederverwendung

Bei G+10h=0 schreibt der Originalcode zuerst:

```text
G+8h = 4*F
G+Ch = S*E
```

**Diese Stores geschehen bereits vor der Positivitätsdiagnose.** Beide Werte müssen größer 0 sein. Gemeinsame Zweierfaktoren werden entfernt; andere gemeinsame Faktoren bleiben erhalten. Nur wenn tatsächlich halbiert wurde, werden die normalisierten Werte erneut nach G geschrieben. Bei bereits ungeradem ODER-Ergebnis überspringt der Originalzweig diese zusätzlichen Stores. Danach gilt strikt `G+Ch < 161*(G+8h)`; Gleichheit erreicht die Diagnosezeile 30h.

Zwei echte Aufrufe von 26FD4 berechnen anschließend aus 7FFFFFFFh zuerst G+14h und dann G+10h. Beispiel S/E/F=320/1/1: (4,320) wird (1,80); G+14h=2147483647 und G+10h=26843545. Ein späterer Schritt-/Gainfehler setzt diese Änderungen nicht zurück.

Bei G+10h≠0 werden diese Initialisierungsstores und Quotienten übersprungen. Es wird ausschließlich die Gleichheit zweier **Modulo-2³²-Produkte** geprüft. Eigene absichtlich korrumpierte G-Vorgaben zeigen die Grenze: (G+8h,G+Ch)=(0,0) erfüllt die Gleichung, ebenso (80000001h,80) für S/E/F=320/1/1, obwohl die mathematischen Produkte 687194767680 und 320 verschieden sind. Beide Maschinenprodukte sind 320. Das sind synthetische Invariantengegenfälle; ein Originalfehler unter gültigem Livezustand wird nicht behauptet.

## Schritt, Gain und Publikation

Die vorhandenen Bounds-, Err-/Step- und Restbedingungen werden nun im selben Lauf erreicht; die Originalhelper 270C8 und 26FD4 kehren tatsächlich zu ihren Callern zurück. Anschließend laden LDRSH-Instruktionen die beiden Gainhalbwörter. Der Vergleich ist signiert: −32768<32767 gilt, die umgekehrte Reihenfolge nicht. Bei Gleichheit wird ebenfalls die Diagnosekante erreicht.

Der Gutpfad schreibt erst `[T]=alter Head`, danach `[Head]=T`. Danach werden die ursprünglichen Loggerargumente hergestellt: r0=D3096708, r1=0, r2=D1024E7C, r3=LBE und Stackargumente TuneLBE/TuneRBE/RBE. Der BLX wird ausgeführt; der Logger selbst nicht. Der 48-Byte-Frame bleibt aktiv, während Divmod kurz weitere zwölf Byte benötigt. Die gesamte gemappte Stackspanne samt alten Helperbytes und Nachbarguards wird verglichen. Es ist kein ABI-Restore am Stopp behauptet.

Zwei Handoffs verwenden je drei **getrennte, erhaltene eigene RAMobjekte**. Nach jedem Stopp wird ein neuer CPU-Kontext an ENTRY/SP gestartet; G und Head werden zwischen den Starts nicht durch den Host geändert. Passende Wiederverwendung und Mismatch unterscheiden sich anhand der tatsächlich hinterlassenen G-/Headbytes. Das ist eine Komposition frischer Modelleinstiege nach begrenzten Stopps, keine ausgeführte Logger-/Funktionsrückkehr oder vollständige reale Aufrufschleife. Spätere unbetretene Originalverarbeitung könnte weiteren Zustand ändern.

## Reproduzierbarer Nachweis

```powershell
node src/analysis/check_radio_chain_3_330.mjs ../cisco2702-main-8006 -
```

Der separat vorhandene Originalstream wird vollständig gegen SHA256/Record-CRCs gebunden; keine Originalfirmware wird exportiert. `-` erzeugt keine Datei, ein neuer Zielpfad einen zusätzlichen Beleg ohne Überschreiben.

**43 Pfadfälle, 423 Assertions und 14.319 Original-Modellschritte**: 13 Erstinitialisierungen, sieben Gain-, sechs Schritt-, sechs Boundsfälle, vier Cached-Fälle, ein Cached-Nullratenfall und sechs Handoff-Einstiege. Alle acht Diagnosekanten werden erreicht; 22 Fälle erreichen die Publikation/Loggergrenze, einschließlich ausdrücklich synthetischer korrumpierter G-Kontrollen. Das sind keine 22 gültigen RF-Konfigurationen. Exakte Nichtstack-Storefolgen, ganze G-/T-/Head-/Stackbytes, reale Helperargumente und Rücksprungadressen sind geprüft.

Der erste Lauf scheiterte an einer eigenen falschen Storeoracle: Für S=641 wurde ohne erfolgte Halbierung fälschlich ein zweites G-Storepaar erwartet. Der Originalzweig überspringt dieses Paar. Die Oracle ist korrigiert; [Erstfehler](../evidence/radio-chain-3.330.json) und drei exakte anfängliche Quellstände bleiben erhalten. Kein Hardwarefehler und keine Änderung der alten Engines. [Korrekturen](../evidence/radio-chain-corrections-3.330.json).

[Schlussbericht](../evidence/radio-chain-final-3.330.json) · [zusätzlicher Audit](../evidence/radio-chain-audit-3.330.json) · [unabhängiger Review](../evidence/independent-review-3.330.json) · [Erhaltung](../evidence/preservation-3.330.json).

16 unveränderliche Dateien plus vier historische Dokumentversionen aus 3.329, alle 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Kein neuer Gesamtcheckpoint, C-/Imagebuild, nativer AP-Test oder Hardwarezugriff. Online-Primärrecherche bleibt erlaubt; die Modellläufe verwenden kein Netzwerk. Kein COM15, Firmwaretransfer, AP-Neustart oder Git-Push. Registersemantik, hohe Speicherbereitschaft, passive RF-Steuerung, Empfangs-DMA, echte Frames, 5900 MHz / 10 MHz und physischer Sampletakt bleiben offen.
