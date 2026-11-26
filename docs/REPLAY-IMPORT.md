# Sicherer Eingabeimport im Offline-Replay (3.329)

Die neue Version behebt einen reproduzierten Fehler im öffentlichen JavaScript-Eingabevertrag: `Buffer.from(input)` konnte ein eigenes `valueOf()` ausführen und dadurch einen anderen Record kopieren. Ein tatsächlicher Record mit ungültiger Magic wurde in 3.327 akzeptiert, wenn der Hook einen gültigen Record lieferte. Die spätere Snapshot-/Appprüfung blieb zum Ersatzrecord konsistent und konnte diesen frühen Austausch nicht erkennen. Alte 3.327-Dateien und ihr Fehler bleiben unverändert reproduzierbar; die neue CLI verwendet ausschließlich den neuen Adapter.

## Eingabevertrag

Zulässig sind echte Byteviews mit **direktem Standardprototyp `Buffer.prototype`**. Die native `isUint8Array`-Prüfung läuft zuerst; ein direkter Prototypvergleich vermeidet die Traversierung fremder Prototypketten. Proxyobjekte, Prototypattrappen, eigene Prototypketten und Subklassen werden mit `record/buffer_required` abgewiesen. Das ist eine bewusste Einschränkung gegenüber 3.327. Normale Node-Buffer, Offset-Subviews und `Buffer.from()` auf gewöhnlichen fremden ArrayBuffern bleiben zulässig.

Tatsächliche Länge und Backingstore werden über gebundene intrinsische TypedArray-Getter gelesen. Nach den Größenlimits wird SharedArrayBuffer über den nativen Brandtest ausgeschlossen. Ein frischer lokaler Buffer wird durch gebundenes `Uint8Array.prototype.set` aus den tatsächlichen TypedArray-Slots gefüllt. Eigene Eigenschaften wie `valueOf`, `length`, `byteLength`, `buffer`, `constructor`, Iterator, `subarray` oder `copy` kommen dabei nicht zum Einsatz. Die Privatkopie entsteht **vor** dem Lesen von Budgetoptionen. Ein Optionsgetter darf deshalb die ursprüngliche Quelle danach verändern, ohne die bereits gesicherten Eingabebytes auszutauschen.

Diese Zusage setzt unveränderte Laufzeit-Builtins voraus; globale Monkeypatches und native Erweiterungen sind nicht Gegenstand der Prüfung. Die Quelle wird ohne SharedArrayBuffer und ohne benutzereigenen JavaScript-Aufruf innerhalb der begrenzten Kopierphase übernommen. Das ist kein allgemeiner Nebenläufigkeits-, Betriebssystem- oder DMA-Vertrag.

Der übrige Weg bleibt erhalten: explizites Profil `cdd-1.3.1-uper`, private verifizierte Modellhandles, alte frische Snapshot-/GN-/BTP-Verarbeitung, eigene zweite Appkopie mit Digestabgleich und separater ITS-Rohkopfdekorierung. Kein CAM-/DENM-/Body-/Signatur- oder RF-Nachweis. [Bisheriger Replayvertrag](REPLAY-PDU.md).

## Tests und Nachbau

```powershell
node src/analysis/replay_snapshot_pdu_3_329.mjs --elf firmware/offline-tests/snapshot-shb-3.310.elf --pdu-elf firmware/offline-tests/its-pdu-header-3.325.elf --pdu-profile cdd-1.3.1-uper --input evidence/synthetic-pdu-record-3.327.otsh --out -
node src/analysis/check_pdu_record_replay_3_329.mjs firmware/offline-tests/snapshot-shb-3.310.elf firmware/offline-tests/its-pdu-header-3.325.elf .build/repro-3.329
```

Der Testordner muss neu sein. Node.js 26.13.1; kein Compilerbuild erforderlich, beide vorhandenen eigenen ELFs bleiben bytegleich. Der Schlusslauf umfasst **19 bisherige Positivfälle, 25 zusätzliche Importfälle, 54 erwartete Abweisungen und neun CLI-Fälle mit 242 Assertions**. Neun abgewiesene Importfälle sind bereits in den Abweisungen enthalten; diese Gruppen nicht addieren. 16 Importfälle enthalten einen erfolgreichen Aufruf. Damit summieren genau **35 erfasste erfolgreiche Ketten 94.168 Snapshot- und 1.820 PDU-Modellschritte**. Legacyvergleiche, alte Fehlerreproduktion, zusätzlicher Budgetaufruf, Abweisungen und CLI gehören nicht zu diesen Schrittsummen.

Geprüft werden der echte alte Austauschfehler und seine neue Abweisung, werfende beziehungsweise ersetzende Hooks mit Aufrufzähler 0, tatsächliche Größenlimits trotz überschatteter Länge, Offset-Subviews mit Nachbarguards, Proxy/Fake/Prototyptraps, fremde ArrayBuffer und SharedArrayBuffer, Mutation durch Optionsgetter nach Kopie sowie abgetrennte und nach Rückkehr verkleinerte resizable Buffer. Der neue direkte Prototypguard ruft auch den fremden Prototyptrap nicht auf.

[Schlussbericht](../evidence/pdu-record-replay-scoped-3.329.json), [Korrekturen und Vorstände](../evidence/replay-corrections-3.329.json), [unabhängige Prüfung](../evidence/independent-review-3.329.json), [Erhaltung](../evidence/preservation-3.329.json). Erfolgreiche frühere Teststände und ihre exakten Quellbytes sind separat erhalten. Der letzte Metadatenabgleich erklärt die Schrittsummen ausdrücklich; er ändert keine Decoderfunktion.

## Primärquellen und Grenzen

Node dokumentiert die `valueOf`-/Primitive-Konvertierung bei [Buffer.from(object)](https://nodejs.org/api/buffer.html#static-method-bufferfromobject-offsetorencoding-length). Der lokale Gegenfall bestätigt die Auswirkung auf einen gewöhnlichen Buffer in Node 26.13.1. Der [TypedArray-set-Vertrag](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-%typedarray%.prototype.set) unterscheidet echte TypedArray-Slots vom ArrayLike-Pfad; [SetTypedArrayFromTypedArray](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-settypedarrayfromtypedarray) verwendet die tatsächlichen internen Spannen. Diese Quellen erklären die gewählte Kopiermethode; der Projekttest prüft ihre konkrete Anwendung. [Quellenmetadaten](../evidence/replay-primary-sources-3.329.json).

Elf unveränderliche Dateien plus vier historische Dokumentversionen aus 3.328, alle 256 Exportsnapshots und 60 Gesamtcheckpoints bleiben erhalten. Keine Änderung alter C-/Modell-/Imagebytes, kein neuer Gesamtcheckpoint oder nativer AP-Test. Online-Primärrecherche erlaubt; Modell-/CLI-Tests ohne Netzwerk. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. 5900 MHz / 10 MHz, echter Empfang, physischer Sampletakt und Livebesitz bleiben offen.
