# Offline-Arbeitsstand 3.316: externer 10-MHz-Hostpfad und RF-Engpass

Die lokal vorhandenen Marvell-v7-Quellen enthalten einen ausdrücklichen **10-MHz-Hostsoftwarepfad im vorgesehenen W8864-Quellzweig**. Das ist ein neuer ergänzender Bezugspunkt gegenüber der früheren [mwlwifi-Prüfung](RF-EVIDENCE.md), kein Nachweis eines wirksamen Cisco-10-MHz-Modus. Die historischen Befunde bleiben unverändert.

Die Priorität liegt jetzt auf RF-/DMA-Steuerung und belastbaren Messvoraussetzungen, nicht auf weiteren Varianten der bereits eingegrenzten CPU-Pufferverwaltung. Ein [konkreter späterer Messplan](RF-MEASUREMENT-PLAN.md) trennt reine Bestandsaufnahme, Capturevoraussetzungen und tatsächlichen RF-Nachweis.

## Herkunft und geprüfte Quelltextvariante

Das lokale ZIP umfasst 1.056.305 Byte, SHA256 `af747559f56ac0e891442ab7943b55fe550d251d3646f27e946c4d47abfcef38`. Der Audit hasht es frisch und liest den Committext `d87a75953857f809d5cd80ed3acd14bf9ebc39c0` unmittelbar aus dem ZIP-Kommentar. Das ist kein neuer Remote-/Git-Authentizitätsnachweis.

Das vorhandene Quelleninventar ist auf SHA256 `40a13cab7dfe1dca74d2063564ee2cb10eb9321cd9e70ab08cd45ad33a7d7b50` gebunden. Alle 153 Dateien mit insgesamt 4.755.276 Byte sind frisch längen-/hashgeprüft. Es werden keine externen Treiberquellen oder Firmwarebinärdateien exportiert; der Beleg enthält numerische Herkunft und Bereichshashes.

`Makefile.pub:7` nennt SOC=W8864; `wlan-v7/Makefile:289–290` setzt die entsprechenden SOC_W8764-/SOC_W8864-Symbole. `hostcmd.h:69` definiert SUPERFLY. Der Audit bindet diese Quellbedingungen, baut aber keinen Kernel-/C-Treiber und löst nicht sämtliche bedingten Varianten auf.

## Was der 10-MHz-Pfad tatsächlich zeigt

Alle Pfade im Folgenden sind relativ zu `mrvl_wlan_v7drv-master/wlan-v7/`.

| Quelle | Statischer Befund |
| --- | --- |
| `core/incl/hostcmd.h:947` | CH_10_MHz_WIDTH=1, daneben 20/40/80-MHz-Kennungen 2/4/5 |
| `hostcmd.h:968–974` | W8864-Struktur CHNL_FLAGS_11AC mit Feldbreiten 6/5/3/18 |
| `driver/linux/ap8xLnxApi.c:2260–2267` | HTBANDWIDTH-Wert 1 setzt das MIB-Breitenfeld auf CH_10_MHz_WIDTH |
| `driver/linux/ap8xLnxFwcmd.c:2683–2705` | wlFwSetChannel kopiert das Breitenfeld unter SOC_W8864; **lokal in dieser Funktion** wird nur AUTO auf 40/80 umgeschrieben |
| `core/incl/hostcmd.h:303` | externer Commandbezeichner SET_RF_CHANNEL=010A |

Zehn eigene skalare Kontrollen rechnen die lokale AUTO-/Feldkopierentscheidung für zwei Bandkennungen nach. Sie führen keinen C-Treiber aus und erzeugen keine Commandbytes. Der Audit beweist keine vollständige Apply-/MIB-Kette vom Benutzerparameter bis zu einer angenommenen Firmwarewirkung.

C-Bitfelder, Packing und Compiler-/Endianbedingungen sind **keine bestätigte Wire-ABI**. Insbesondere wird `Action` zuerst mit ENDIAN_SWAP16(WL_SET) und später erneut roh mit 1 belegt. Daraus wird kein sendbarer Cisco-Befehl abgeleitet. Die Geräte-/Firmware-/ABI-Gleichheit zum Cisco bleibt offen.

## Grenzen von Rückmeldungen, passivem Betrieb und DMA

- `wlget_freq` liest ShadowMIB; der Breitengetter liest ein MIB-Feld. Das sind keine unabhängigen Rücklesungen der wirksamen RF-Konfiguration.
- `wlchannelSet` protokolliert einen Fehler des Kanalstellers, gibt danach aber SUCCESS zurück. Der untersuchte Completionpfad pollt die Command-ID; ein weiterer Zweig kann SUCCESS ohne erneutes Senden liefern. Ein solcher Returncode belegt weder Firmwareannahme noch 10-MHz-Wirkung.
- Der Radio-Setter zeigt RadioOn/Control, keinen belegten unabhängigen RX-an/TX-aus-Vertrag. Der Initialisierer richtet TX und RX gemeinsam im AP-Kontext ein. Daraus folgt kein passiver Cisco-Empfang.
- Die ETSI-Kanaltabelle enthält im DFS-Quellzweig gelistete 5-GHz-Kanäle mit Maximum 140 und im anderen Zweig 36/40/44/48. Die ALL-Tabelle enthält weitere Kanalnummern, aber keinen belegten 5900-MHz-Vertrag. Kanalnummern werden hier nicht in MHz umgedeutet; fehlende Einträge beweisen keine physikalische Unmöglichkeit.
- Die externe RX-Struktur und ihre Buildvarianten sind nicht das Cisco-D+80-ABI. Initiales FROMDEVICE-Mapping, bedingtes ZERO_COPY-Unmap und spätere BIDIRECTIONAL-Neuzuordnung bleiben getrennte Quellpfade. Sie liefern keinen Cisco-Cache-/DMA-/Leasenachweis oder bestätigte MPDU-/FCS-Grenzen.
- SSU ist optional und standardmäßig deaktiviert. Selbst sein Dumpzweig löscht anschließend Speicher. Er ist damit kein vorbereiteter rein lesender Captureweg. Der A600-Zugriff wird im betrachteten externen RX-Code für Latenzstatistik benutzt; das belegt weder Cisco-Registersemantik noch einen ADC-Sampletakt.

Diese Grenzen erklären, warum neue Quellanker die Hardwarephase gezielter machen können, aber keinen laufenden Empfänger ersetzen. Offen bleiben eine Cisco-spezifische RF-/Kanal-/Breitenbindung, belegter passiver Zustand und eine echte zusammengehörige Completion mit stabilen Bytes.

## Reproduzierbarer Offline-Audit

```powershell
node src/analysis/audit_v7_rf_3_316.mjs "EXTERNER_ENTPACKROOT" "QUELLARCHIV.zip" "NEUER-BELEG.json"
node src/analysis/check_v7_inputs_3_316.mjs "EXTERNER_ENTPACKROOT" .build/meine-neuen-v7-abweisungen
```

Node 26.13.1, Repositorywurzel. Der Entpackroot enthält `source-inventory.json` und `mrvl_wlan_v7drv-master/`. `-` als Ausgabe schreibt keinen Beleg. Der Audit akzeptiert nur die oben gebundenen lokalen Bytes und überschreibt keine vorhandene Ausgabe. Es wird kein Treiber gebaut, geladen oder aufgerufen.

**153 Quelldateien, 23 gebundene Quellbereiche, zehn eigene skalare Branchkontrollen und 419 Auditassertions bestehen.** Zwei zusätzliche Eingabeprüfungen weisen ein falsches ZIP und ein falsches Inventar vor der weiteren Analyse ab. Die Checks sind Quellen-/Hash-/Textprüfungen, keine Empfangs-, CPU- oder Firmwaretests.

Die ersten eigenen Textanker verwendeten falsche Getter-/Feldnamen und vermischten Kanal- mit Leistungstabellen. Die korrigierte Auswahl bindet `*param`, Control/preamble und ausschließlich IEEERegionChannel. Der erste negative ZIP-Fall war zu kurz und prüfte die Größenabweisung; der korrigierte Fall hat die richtige Länge und falsche Bytes und erreicht die Hashprüfung. Anfangsquellen und Belege bleiben erhalten; externe Quellen wurden nicht geändert. [Korrekturbeleg](../evidence/v7-audit-corrections-3.316.json).

[Auditbericht](../evidence/v7-rf-audit-3.316.json) · [Eingabeabweisungen](../evidence/v7-input-rejections-3.316.json) · [Review](../evidence/independent-review-3.316.json) · [Erhaltung](../evidence/preservation-3.316.json).

Alle bisherigen Checkpoints, Originalbelege und Quellartefakte bleiben erhalten. Kein Hardware-/COM15-/Netzwerkzugriff, Firmwaretransfer, AP-Neustart, RF-Befehl oder Push. Letzter nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. Weiterhin kein funktionsfähiger OpenTraffic-Funkempfänger und kein 5900-/10-MHz-/Sampletaktnachweis.
