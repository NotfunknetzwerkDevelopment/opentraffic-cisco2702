# Native RX-Verträge und GN-Beobachtung (3.346)

Der neue eigene C-Baustein `nf_gn_shb_rx_decode` verarbeitet eine **exklusive, unveränderliche GN-Kopie**. Er erweitert die Offline-Auswertung um ein enges Empfangsprofil; die Verbindung zum tatsächlichen Cisco-RX-Produzenten bleibt offen. Der bisherige GN-Decoder, die PDU-Headeroperation und der native MPDU-Exportpfad bleiben unverändert.

## Neuer C-Vertrag

[Header](../src/its/notfunk_gn_shb_rx.h) und [Implementierung](../src/its/notfunk_gn_shb_rx.c) unterstützen GN-Version1, ungesichertes SHB, Basic Next0/1 und BTP-A/B. Die Spanne muss exakt `40 + PayloadLength` Byte umfassen; BTP benötigt mindestens4 Byte, die Anwendung beginnt bei44. LPV bleibt opaque, der Medienwert bleibt ein roher BE32-Wert. Reservierte Felder müssen im eigenen Profil0 sein.

Bezug ist [ETSI EN302636-4-1 V1.4.1, Abschnitte9.6–9.8.4 und10.3.2–10.3.5](https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.04.01_60/en_3026360401v010401p.pdf). Die Empfangsprüfung verwirft `RHL > MHL`; die SHB-Sendevorgaben setzen beide Felder auf1. Der Beobachtungsdecoder erhält andere empfangene Werte unverändert und setzt `NF_GN_RX_NONDEFAULT_SHB_HOPS`. Basic Next0 erhält zusätzlich `NF_GN_RX_BASIC_NEXT_ANY`. Das erfolgreiche Ergebnis bestätigt die geprüften Felder und Spannen, keine vollständige GN-Konformität oder Routeroperationen. Insbesondere sind `RHL1/MHL10` sichtbare Rohdiagnostik und keine bestätigte SHB-Senderkonformität.

Eingang und gesamte Ausgabekapazität dürfen sich nicht überlappen; gültige C-Objekte, Exklusivität und korrekte Outputausrichtung bleiben Aufruferpflicht. Beide Längen sind höchstens65535, die Ausgabekapazität mindestens68 Byte. Wrap-, Alias-, Alignment-, Budget- und Kapazitätsguards erfolgen vor Stores. Fehler erhalten die gesamte Ausgabe. Erfolg schreibt17 Wörter/68 Byte und erhält den unbenutzten Tail; das ist keine atomare Publikation oder Live-DMA-/Cache-/Lease-Zusage. Der Decoder allokiert nichts und führt keine Peripherie- oder Sendebefehle aus.

## Tatsächliche Softwareprüfungen

Der [aktuelle Windows-/PPC-Buildbeleg](../evidence/gn-shb-rx-boundary-final.3.346.json) enthält je50 C-CHECKs und35 separate Produktionsaufrufe mit218 Observerassertions bei2526 PPC-Schritten. Ganze Eingabe-/Ausgabespannen, Tails, Fehlerstores und ABI werden geprüft. Die [Grenzfallkorrektur](../evidence/gn-rx-boundary-history.3.346.json) erhält den früheren Runner und dessen Beleg. Der [unabhängige Schlussreview](../evidence/gn-rx-independent-review.3.346.json) besteht13 eigene Produktionsaufrufe mit161 Assertions/1476 Schritten und42 Provenienzprüfungen. Der [lesende Speicherreview](../evidence/gn-rx-memory-review.3.346.json) bestätigt13 Quellbindungen sowie die35 gespeicherten Produktionsläufe mit136 Erfolgsstores und0 Fehlerstores; er wiederholt den Lauf nicht.

Die [Interopprüfung](../evidence/gn-rx-public-final.3.346.json) führt47 tatsächliche GN-C-Aufrufe auf unveränderten öffentlichen Referenzbytes aus: zehn ungesicherte Spannen werden strukturell gelesen und führen mit ihren tatsächlichen C-Ausgabeoffsets zu zehn getrennten alten PDU-C-Aufrufen unter dem ausdrücklich angegebenen Profil `cdd-1.3.1-uper`. Ergebnis: PDU-Version2/ID2,43 Anwendungsbytes und37 opaque Bodybytes. Die37 gesicherten Referenzspannen werden wegen GN-Version0 mit `NF_GN_VERSION (-302)` abgewiesen; ihr Securityinhalt wird nicht interpretiert. Insgesamt319 Assertions; der [unabhängige Wiederholungslauf](../evidence/gn-rx-public-independent.3.346.json) stimmt bis auf `created_utc` exakt überein. Ethernet bleibt Ethernet; Referenzdatei, Schemaangabe und erfolgreicher Headeraufruf beweisen weder CAM-Body, Authentizität, tatsächliche RF-Aufzeichnung noch Cisco-Herkunft. Capturebytes, Positionen und StationIDs bleiben privat.

## Erhaltener Befund aus3.345

[Allokatorvertrag](../evidence/allocator-contract-final.3.345.json):144 statische Prüfungen,0 Original-CPU-Schritte. Die bedingte Kapazitätsidentität lautet bei `H=0x84` und `Pool8C=0x44`: `P20+H+Pool80+Pool8C = B+(Pool80+0xCC)`. Gültiger erfolgreicher Standardallokator, passende unveränderte Poolwerte und nicht überlaufende Adressen sind Voraussetzungen. Allokatorerfolg, Backing-Eindeutigkeit und Live-Lease wurden nicht ausgeführt oder bewiesen.

[Paketkopie](../evidence/packet-copy-final.3.345.json): zehn Fälle,184 Assertions,6641 Schritte; acht Fälle betreten die tatsächlichen Copyhelper, zwei sind isolierte Numerikkontrollen. Ein kohärenter Standardcallerfall kopiert alle64 angeforderten Byte ohne Clamp. Kleine oder widersprüchliche Pools, Nullrequest mit alter Länge, Backingalias, PastEnd und Wrap sind getrennte Gegenkontrollen und keine nachgewiesenen Livefehler. Bei Clamp auf32 kann `NewP48` weiterhin die alte64 enthalten. `r3` ist im geprüften Rücklauf ein rebasiertes `P04`, kein Copycount. Rückwärtskopie wird nur bei identischem Paketobjekt und unsigned `SourceData < DestData` gewählt; verschiedene Objekte mit aliasierendem Backing erhalten dadurch keinen allgemeinen Overlapschutz. `P+80` und `Pool+80` bezeichnen unterschiedliche Zustände. [Unabhängiger Copyreview](../evidence/packet-copy-independent-review.3.345.json).

Der [unabhängige Unicorn-PPC-Beleg](../evidence/ppc-copy-unicorn-private-output-final.3.345.json) ergänzt80 Assertions/sechs Fälle und256 exakte LLVM-Wortvergleiche. Vergleich und Auswahl sind getrennte Phasen; vor den Copy-BLs wird angehalten. Die Pointerphase läuft mit synthetischem RAM. E500V2_V22/MSR0 ist ein Softwareprofil. Die [Ausgabegrenzenkorrektur](../evidence/ppc-copy-output-boundary-correction.3.345.json) erhält den ersten Runner/Beleg und erzwingt für Originalseite, Assembler und Caches jetzt neue Ordner unter `private/work`; ein frisches Minimalrepository bestätigt die Ignoregrenze.

Die [Snifferherkunft](../evidence/sniffer-provenance-final.3.345.json) bindet53 PPC-/65 ARM-Anker,87 getrennte PPC-Präfixfälle mit556 Assertions/1739 Schritten und272339 statisch betrachtete ARM-Wörter. Der neue Vierbyteanhang ist als Callgeometrie belegt; daraus folgt keine FCS-Identität. ARM-Nullfill gilt bedingt auf einen gültigen Allokatorvertrag; die untersuchten späteren RMWs erhalten Bit80. Sein nichtnulliger Produzent bleibt offen. Statischer ARM-Scan bedeutet0 ARM-CPU-Schritte, keinen vollständigen Alias- oder Hardwarebeweis.

## Lokaler Nachbau und verbleibende Grenze

Im Projektwurzelordner `$PpcOriginal`, `$ArmOriginal` und `$Zig` auf vorhandene, hashgebundene lokale Dateien setzen. Die zwei privaten unveränderten Referenzdateien der [Containeranalyse3.341](PUBLIC-CAM-CONTAINER-3.341.md) sind für den Interoptest erforderlich. Alle Ausgabeordner und Belegnamen müssen neu sein. Unicorn-Wheel/DLL/Header und erzeugte Originalausschnitte bleiben privat; der [lokale Staginghelfer](ARM-RX-STATUS-3.343.md) lädt nichts herunter.

```powershell
node src/analysis/run_gn_shb_rx_3_346.mjs --zig $Zig --out build/gn-shb-rx-3.346/repro-a
node src/analysis/check_gn_rx_public_3_346.mjs build/gn-shb-rx-3.346/repro-a/gn-rx-production.elf build/gn-shb-rx-3.346/repro-a/report.json cdd-1.3.1-uper -
node src/analysis/check_allocator_contract_3_345.mjs $PpcOriginal -
node src/analysis/check_packet_copy_3_345.mjs $PpcOriginal -
node src/analysis/check_sniffer_provenance_3_345.mjs $PpcOriginal $ArmOriginal -
node src/analysis/stage_unicorn_3_343.mjs --wheel private/tools/unicorn-2.1.4/unicorn-2.1.4-py2-none-win_amd64.whl --out private/work/unicorn-repro-3.346
node src/analysis/run_unicorn_ppc_copy_3_345.mjs --original $PpcOriginal --zig $Zig --unicorn-dir private/work/unicorn-repro-3.346 --out private/work/unicorn-ppc-copy-3.345/repro-a --report evidence/ppc-copy-repro.3.345.json
```

[Erhaltungsprüfer](../src/analysis/verify_preservation_3_346.mjs) `verifyWork344(root)` bindet das tatsächliche Manifest3.344 am Commit `5f8ca7f92bac0b8fc21f130a066c85484af45dc2`:28 unveränderliche Dateien plus vier historische Zentraldokumente, zusätzlich zur bisherigen Kette mit60 Checkpoints und256 Exporten. Es entsteht kein zusätzlicher Vollcheckpoint3.345.

Offen bleiben vollständige native Sourcekopie, MAC-/FCS-/Statusgrenze, Besitz bis Kopierende, Cache-/DMA-Sichtbarkeit, vollständige Sendeunterdrückung und ein5900-MHz-/10-MHz-RX-Vertrag. Diese Arbeiten enthalten keinen AP-/COM-Zugriff und liefern keine installierbare Empfängerfirmware oder bestätigte OpenTraffic-Zustellung.
