# Statische Prüfung eines IOS-TLB-Schreibers

Stand 3.360 bindet einen 416-Byte-Bereich der unveränderten Original-IOS-Datei mit SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`: Dateioffsets `005404CC..0054066B`. Die Prüfung ist rein statisch; weder der Prozessor noch der Access Point wurden dafür verwendet.

## Gebundene Operanden

Der Writer lädt eine Deskriptorbasis aus `r3`, liest `P=BE32[descriptor+0]`, `E=BE32[descriptor+4]` und `F=BE32[descriptor+8]`. Nur die lokalen Selectorwerte 0 und 1 führen zu `TLBWE`; 2 und 3 springen im beobachteten Funktionskörper zum Epilog.

Für beide Writerpfade gilt:

- `MAS0 = ((F & 0x20000000) >>> 1) | ((F & 0x1e000000) >>> 9)`
- Selector 0 setzt `MAS1=0`, `MAS2=E & 0xfffff000` und `MAS3=P & 0xfffff000`.
- Selector 1 setzt `MAS1=0xc0000000 | ((F & 0x00f00000) >>> 12)`, `MAS2=(E & 0xfffff000) | ((F & 0x00080000) >>> 10) | ((F & 0x0007c000) >>> 14)` und `MAS3=(P & 0xfffff000) | ((F & 0x00003f00) >>> 8)`.

Die acht gespeicherten Werte stimmen über 256 symbolisch verglichene Bits mit der statischen Registerherleitung überein. Teile von `F` werden zusätzlich im Stack-Scratch abgelegt, erreichen in dieser Funktion aber keine MAS-Store-Instruktion. Die Routine greift nicht explizit auf MAS4–MAS7 zu: insbesondere schreibt oder restauriert sie MAS7 nicht. Daraus folgt weder ein aktueller hoher physischer RPN noch eine korrekte aktive IOS-Abbildung.

## Aufrufsuche und korrigierte Belege

Die ausgerichtete IText-Suche `[0, 0x01EE8860)` fand nach der Korrektur keine direkten `B`, `BL` oder `BC`-Referenzen auf den Writer. Dabei werden relative Sprungziele (`AA=0`) in Dateioffset-Einheiten und absolute Sprungziele (`AA=1`) in VA-Einheiten verglichen. Ergänzende begrenzte Suchen fanden kein passendes ausgerichtetes Pointerliteral und kein passendes `LIS`-plus-`ADDI`/`ORI`-Paar im angegebenen 64-Byte-Fenster.

Der erste Bericht verglich absolute Sprungziele irrtümlich ebenfalls als Dateioffsets und ließ den durch `STWU` angelegten Backchain-Store bei neuem `SP+0` im Stackinventar aus. Beide Punkte sind in einer neuen Analyseversion und einem separaten Erratum korrigiert; der ursprüngliche Bericht und Quellstand bleiben bytegleich erhalten. Der unabhängige Peer bestätigte die Korrekturen mit 23 gezielten Prüfpunkten, prüfte zuvor 113 Quellpins/Instruktionsanker und verglich unabhängig 224 Maskenwerte über 128 `F`-Werte.

Die Nullzeigerbehandlung ruft Diagnosefunktionen auf und kehrt danach zur Deskriptorbehandlung zurück. Das ist keine lokal belegte sichere Nullablehnung. Auch der korrigierte Nulltreffer-Scan beweist keine allgemeine Unerreichbarkeit: nichtkanonische Adressbildung, Relokationen, externe Module, Kopien, generierter Code und indirekte Laufzeitaufrufe bleiben außerhalb dieser Suche.

## Was offen bleibt

Diese Operandenherleitung zeigt weder, dass der Writer im aktuellen IOS-Lauf aufgerufen wird, noch welche Einträge oder Registerwerte dann aktiv sind. Aktuelle TLB-Zuordnung einschließlich MAS7, Book-E-Kontext, physische RAM-/Busabbildung, Cachezustand, DMA-Synchronisation und RX-Pufferbesitz bleiben offen. Ebenso ist damit keine sichere IOS-Instrumentierung und keine Funkfunktion belegt.

Kein CPU-Modelllauf, Build, Hardwarezugriff, COM15-Zugriff oder ältere Testreihe wurde für diese Analyse ausgeführt. Der [kuratierte maschinenlesbare Beleg](../evidence/tlb-writer-contract-3.360.json) trennt statische Befunde, Korrekturgeschichte und Grenzen.
