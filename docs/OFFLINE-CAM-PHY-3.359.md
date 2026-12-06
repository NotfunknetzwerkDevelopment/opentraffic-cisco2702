# Synthetisches CAM-Paket durch Software-PHY und OpenTraffic-Konverter

Stand 3.359 schließt die pausierte eigene Offline-Komposition: Ein neu gebautes 108-Byte-Paket durchläuft den endlichen GNU-Radio-Generator, den getrennten GR-Empfänger, einen unabhängig implementierten Node-Decoder und die CS8-Konversion. Die tatsächlich unabhängig dekodierten Paketbytes erreichen anschließend den unveränderten lokalen C/WASM-Konverter. Dieser erzeugt exakt einen vorgegebenen simulierten OpenTraffic-v2-Punkt. Kein Funkgerät wurde dafür verwendet. [Kuratierter Beleg](../evidence/offline-cam-phy-3.359.json).

## Tatsächlich geprüfte Bytes

| Stufe | Beobachtetes Ergebnis |
| --- | --- |
| Eigene CAM | 26 Byte, SHA256 `4988e72002102430ad870dcd6f592e7d461ec1ec4d59802565a9056293472759`; bereits vor der Pause mit zwei getrennten UPER-Codecs geprüft, hier unverändert übernommen |
| Neue MPDU | 26 MAC + 8 LLC/SNAP + 40 GN-SHB + 4 BTP-B + 26 CAM + 4 FCS = 108 Byte |
| MPDU-SHA256 | `f74b6bbd688ea91132862ef2d46055de7f5e89e0052ebb391d4107ab3de34bba` |
| FCS | Zahlenwert `0x8b8ad7ae`, gespeicherte Bytes `ae d7 8a 8b`, genau einmal enthalten |
| GNU-Radio-Datei | 4.461 komplexe Samples / 35.688 CF32LE-Byte, 37 DATA-Symbole; getrennter GR-Empfänger liefert die 104 Byte ohne FCS exakt |
| Unabhängiger Decoder | Original und CS8-Rekonstruktion jeweils ohne vorgegebene Payload dekodiert: 108 Byte identisch, FCS gültig, keine LSIG-/DATA-Hardmismatches |
| Quantisierung | 8.922 CS8-Byte bei expliziter Skalierung 240 und vier Counts Reserve; alle Komponenten und Rekonstruktionsbytes unabhängig geprüft |
| Lokaler Transport | 184 Byte PCAPNG, LinkType 105/SPB/FCS32 **Bit**, ein echter C/WASM-Aufruf, ein vollständiger Punkt, 106 NDJSON-Byte |

Der neue Paketautor prüft 51 Bedingungen mit 18 erwarteten Abweisungen; der unabhängige Paketpeer 63 mit elf Abweisungen. Der tatsächliche Python-Vorlauf bestätigt die Syntax der vier neuen Quellen und sieben gezielte Eingabeabweisungen vor den DSP-Imports. Der Quantizerautor prüft 65 Bedingungen/43 Abweisungen, sein Quellpeer 44/16. Der unabhängige tatsächliche PHY-/CS8-Review umfasst 18.976 Prüfungen einschließlich aller 8.922 Komponenten und beider frischer Dekodierungen. Diese Umfänge sind getrennte Prüfungen, keine addierte Empfangserfolgszahl.

Die frühere CAM26-Codeckette verwendet bytegebundene Vanetza-Spiegel der ASN.1-Schemata. Die damaligen Pycrate- und ASN1tools-Ergebnisse werden über ihre erhaltenen Belege gebunden; keine erneute Codecsuite und kein neuer Bezug offizieller ETSI-Rawdateien fand statt. Die synthetischen Werte und die gesamte CA-Dienstkonformität bleiben getrennte Aussagen.

## Lokale Nachprüfung ohne GNU-Radio-Installation

Aus dem Repository mit Node.js und einem neuen Ausgabeordner:

```powershell
node src/analysis/check_offline_cam_phy_3_359.mjs --out build/offline-cam-phy-3.359/nachbau-1
```

Der erste tatsächliche Lauf besteht 72 Prüfungen. Er bindet zunächst den vollständigen [Artefaktindex](../artifacts/offline/phy-3.359/artifact-index.json) und alle 13 enthaltenen eigenen Dateien an Länge und SHA256, bevor er die Decoder-/Quantizerquellen importiert. Er dekodiert beide IQ-Fassungen ohne erwartete Paketbytes, vergleicht die Ergebnisse anschließend mit der eigenen MPDU, reproduziert CS8 und CF32-Rekonstruktion bytegleich und verarbeitet die dekodierte MPDU durch die bestehende C/WASM-Pipeline. Neue Ergebnisdateien enthalten die dekodierten Bytes, PCAPNG, NDJSON und einen maschinenlesbaren Bericht. Der Lauf erzeugt keinen neuen GNU-Radio-Burst.

Die sieben Quellen unter `artifacts/offline/phy-3.359/sources/` sind bytegleiche Snapshots der tatsächlich verwendeten eigenen Implementierungen. Der Checker verwendet die reinen Node-Funktionen. Die ursprünglichen CLIs und die vier experimentellen Pythonquellen enthalten weiterhin ihre damaligen Projekt-/Runtime-/Hierarchiepfadbindungen. Ihre Ablage als Snapshot ist keine portable GNU-Radio-Installation und keine Zusage, dass diese CLIs unmittelbar an ihrem neuen Archivort funktionieren. Eine erneute GR-Generierung erfordert eine gesonderte Bindung der Laufzeit, Abhängigkeiten, Hierarchie und Pfade. Fremde Laufzeitbinaries und generierte Fremdhierarchien sind nicht enthalten.

## Explizite Simulation und Grenzen

Die Simulationspolicy setzt `sourceUUID=own:cam-rsu-simulation-3.359`, `unixSeconds=1234567890`, `accuracyMetres=3` und `knownMask=15`. Der lokale C-Konverter liefert exakt:

```json
{"uuid":"own:cam-rsu-simulation-3.359","lat":12.3456789,"lon":-98.7654321,"time":1234567890,"accuracy":3}
```

Zeit, Kennung und Genauigkeit sind ausdrücklich vorgegebene Testwerte. Die Koordinaten stammen aus den synthetischen GN-/CAM-Werten. Der Konverter liefert keinen Nachweis einer GPS-Messung, Authentizität, Frische, CAM-Dienstkonformität oder tatsächlichen Reporterzustellung. Der unabhängige Transportpeer prüft 36 Quell-/Vorbedingungen mit 14 Abweisungen sowie 46 Bedingungen am tatsächlichen Rootlauf. EOF, Eingangs-/Ausgangshash und unveränderte C/WASM-/Hostdateien sind gebunden. Die bestehende Pipeline bleibt ohne Ganzstromatomizität; spätere Fehler können einen bereits geschriebenen Präfix hinterlassen.

Die geschlossene Grenze des verwendeten GR-Generators **und** Matched-RX beträgt 4–1.528 PSDU-Byte einschließlich FCS und höchstens 511 DATA-Symbole. Die rechnerische Mappergrenze 1.530 und das 12-Bit-LENGTH-Maximum 4.095 ersetzen diesen gemeinsamen Vertrag nicht. Der unabhängige Decoder ist ein enger endlicher MCS0-Softwaredecoder mit eingeschränkter Timing-/CFO-/Verzerrungstoleranz.

Die Rate 10 Msps und die nominellen PHY-Parameter sind Softwaremetadaten. Kein physischer Sampletakt, 5.900-MHz-Träger, 10-MHz-Funkempfang, Cisco-RX/DMA-/Cache-/Pufferbesitz oder RX-erhaltende vollständige Sendeunterdrückung ist damit bewiesen. COM15 wurde in3.359 nicht geöffnet; weder AP noch HackRF wurden benutzt und es gab keine Aussendung. Geeignete HF-Testbedingungen sind weiterhin nicht bestätigt.

## Erhaltung und Veröffentlichung

Alle 302 Dateien des Pausenmanifests wurden vor der Fortsetzung vollständig neu gehasht: keine Abweichung. Die Erhaltungskette prüft weiterhin 60 Checkpoints und 256 Exporte. Das Manifest3.358 ist im Commit `8759ca33468faa3dae77ea14c446a564fb25d3d6` gebunden; 15 unveränderliche Dateien und vier historische Dokumentversionen sowie `.gitignore`/`.gitattributes` bleiben erhalten.

Die GitHub-Integration meldet am 6. Dezember 2026 aktuell **öffentlich**, Standardbranch `main`, offenen Entwurfs-PR #1. Die bisherige Uploadfreigabe bezieht sich auf ein privates Repository. Der neue Stand wird deshalb zunächst lokal gesichert; eine öffentliche Übertragung erfordert eine geklärte Freigabe. Der Agent hat weder Sichtbarkeit noch Remote-Dateien verändert.
