# Exklusive Frameexporte und durchgehender RAM-Builder (3.333)

Eigene C-Exporter erzeugen jetzt das bestehende OTSH-v1 und standardisierte PCAPNG-Dateien aus explizit exklusiven Kopien. Eine echte C-Komposition verbindet OTSH-Ausgabe, unveränderten Reader, Snapshotparse/Vollkopie und PCAPNG; ein neuer Hostreader übernimmt daraus vollständige MAC-Frames. Als gesichert deklarierte GN-Daten, Managementframes und absichtlich schlechte FCS werden unverändert exportiert. Das ist ein funktionsfähiger Offline-Datenpfad, noch keine Gewinnung echter Funkframes.

## Komponenten

- **nf_otsh_export_encode** kodiert den vorhandenen48Byte-Header samt1..65536Snapshotbytes. Reservierte Bytes bleiben null; OTSHv1 hat keine CRC. Numerische CPU-/Tokenfelder sind keine Gerätepointer oder Herkunftsbeweise.
- **nf_pcapng_begin/packet** erzeugen SHB/IDB mit LinkType105 und SimplePacketBlocks. Vollständige MPDUs bleiben opaque; if_fcslen verwendet0/32Bit. SPBs enthalten bewusst keinen erfundenen Zeitstempel. Der Aufrufer verkettet nur gleiche Interfacekonfigurationen.
- Beide C-APIs prüfen ihre ganzen Ausgabekapazitäten einschließlich unbenutztemTail auf Aliase und numerische Überläufe. Jeder normale Fehler erhält Ausgabe und Längenzähler, Erfolg erhält unbenutzteTailbytes. Gültige C-Objekte/Exklusivität sind weiterhin Aufruferpflicht.
- Die C-Exportkette reicht ausschließlich tatsächlich kopierte MAC-Bytes weiter. OTSH-Format1 bedeutet FCS-vorhanden, PCAPNG-Enum1 hingegen FCS-abwesend; die Abbildung1→2/2→1 ist ausdrücklich implementiert und geprüft. GN-Erfolg ist keine Exportvoraussetzung. Teilkopien und Fehler mit altem scheinbar vollständigem Zähler gelangen nicht zum Paketexport.
- **parsePcapngFrames** prüft den gesamten eigenen SHB/IDB105/SPB-Stream, bevor eigene Framekopien zurückgegeben werden. Importgrenze, beide Byteordnungen, Sections, Padding, SnapLen und FCS-Deklaration sind geprüft. CLI liest ausschließlich lokale Dateien; keine Brokerverbindung.

OTSH:526.799 C-CHECKs Windows/PPC; PCAPNG:1.708 C-CHECKs Windows/PPC und188 zusätzlicheGuardfälle. Exportkette:7Positive/15Negative,264Assertions,72C-Aufrufe. Hostreader:283Assertions/211erwarteteAbweisungen. Original-RAM-Builder:32Fälle/624Assertions/21.120Schritte nun durchgehend mit echtem6Byte-Kopierhelper-Rücklauf; engeOpcodekontrolle1.082Fälle/5.357Assertions. Neuer RX-View-Nachlauf:72Fälle/1.171Assertions, keinePayloadkopie.

## Originalpfade und Grenzen

Der B0-Builder läuft abD3028438 im selben CPU-/RAM-Kontext überD10046BC und dessen tatsächlichesBXLR nach870C bis zum Validator/Loggerentry. QuelleD309C488 enthält020100000000; sechs echte Byte-Stores füllenT+72..77. Byte6B bleibt erhalten. Die einzige neue ISA-Ergänzung ist das konkrete OriginalwortE4CC4001. Bei verweigerten Stores bleiben CPUregister/RAM unverändert; Observermetadatum memory.currentPC bezeichnet bereits die versuchte Instruktion.

Der RX-Nachlauf beginnt ausdrücklich nach dem unbetretenenRefill. Er führt Image8006-Slot5, Headerkopien und Paketview-Stores bis vor533CF0 aus. Er belegt weder Besitz noch Vollspannenvalidierung; eigene Unterlauffälle zeigen die ursprüngliche Modulo16-Rechnung. Mehr in[RX-Formatgrenzen](RX-FRAME-BOUNDARY.md).

Der normale Cisco-Pfad trennt Header beiD+62 und Körper beiD+80. D+80 allein ist keine belegte vollständige MPDU. Exklusivität, Frameformat und FCS bleiben explizite Aufrufervoraussetzungen. RF-Anwendung, alleTX/ACK/CTS/Beacon-Sperren,5900MHz/10MHz, echtePayloadkopie/DMA und OpenTraffic-Serverzustellung bleiben unbewiesen. Kein neuer AP-Boot, Firmwaretransfer, RF-Eingriff oder Push. Der interaktive COM15-Dialog ist nach3.332 noch offen; alle eigenen Ports sind geschlossen.

## Nachbau

Voraussetzungen: Node mit den getesteten Standardfunktionen, Windows für native Vergleichsläufe und separat vorhandener, hashgebundener Zig0.13.0. Neue Buildordner verwenden; historische Belege bleiben erhalten.

```powershell
node src/analysis/run_otsh_export_3_333.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/otsh-export-3.333/rebuild-1
node src/analysis/run_pcapng_3_333.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out build/pcapng-3.333/rebuild-1
node src/bridge/pcapng_frames.mjs --input evidence/export-chain-final-management-with-FCS.3.333.pcapng
node src/analysis/check_builder_store_3_333.mjs
node src/analysis/check_pcapng_frames_3_333.mjs
node src/analysis/check_builder_validator_3_333.mjs ../cisco2702-main-8006 -
```

Die eigenen ELF-Testartefakte unter artifacts/offline/ sind keine installierbare AP-Firmware. [Artefaktzuordnung](../evidence/export-artifacts-3.333.json) bindet sie, Beispielrecords und erhaltene eigene Ersttestfehler bytegenau. Compiler und Cisco-Originalimages werden nicht exportiert. Frühere C-Quellen, Engines, Images und alle256Exportsnapshots/60Gesamtcheckpoints bleiben erhalten.

## OpenTraffic-Zielvertrag

OpenTrafficMap ist anhand der öffentlichen Referenzprojekte ein plausibles, vom Benutzer noch nicht bestätigtes Ziel. Das[offizielle MQTT-Protokoll](https://wiki.opentrafficmap.org/mqtt-protokoll) verlangt rohe802.11Frames und dokumentiert zugleich einen historischen8Byte-Tailfehler. Deshalb werden weder Radiotap-/PCAPNG-Header noch erfundeneTailbytes in eine vermeintlicheBackend-Payload eingefügt. Kein Node registriert, kein Broker kontaktiert und keine Frames veröffentlicht. Zielprojekt/Backendversion/FCS-Vertrag sind vor späterer produktiver Weiterleitung zu klären.

Der lokale Hostreader begrenzt eine Eingabe auf16MiB und65.536Frames. Das sind Ressourcenlimits seines engen Dateiprofils, keine RF-MTU oder Aussage über Empfangsdauer.
