# Vollständige MPDU-Kopie im nativen C-Datenpfad

`nf_mpdu_ingress_run` verbindet erstmals die bestehenden eigenen C-Bausteine direkt: optionale Link-/GN-Analyse, PCAPNG-Serializer und begrenzter Byte-Sink. Zuvor verbanden Modellrunner diese Funktionen. Der neue Eingang beginnt ausdrücklich mit einer **vollständigen, exklusiven, unveränderlichen und vom Aufrufer als MPDU deklarierten CPU-Kopie**. Er rekonstruiert keine Cisco-D+62-/D+80-Daten und nimmt weder ARM-Statusslots noch4-Byte-Hosttokens als MPDU entgegen. Format und Speicherbesitz bleiben Aufruferpflicht; falsch deklarierte Metadatenbytes werden nicht automatisch als solche erkannt.

Der Aufruf erzeugt genau eine timestampfreie PCAPNG-Section mit IDB/LinkType105 und einem vollständigen SPB. Bei `n` MPDUbytes benötigt der Record `76 + 4 * ceil(n / 4)` Byte; die MPDU beginnt bei Recordoffset72, SnapLen ist `n`. Die vorhandenen FCS-Enums werden explizit übersetzt: MPDUformat1/mitFCS → PCAPNG-FCSenum2/32 Bit, MPDUformat2/ohneFCS → Enum1/0 Bit. Es werden keine Zeit-, Rate-, Radio- oder Herkunftsmetadaten erfunden.

## Vertrag und Ergebnisse

| Bereich | Verbindliche Bedeutung |
| --- | --- |
|Eingabe |`0 < mpdu_bytes <= mpdu_capacity <= 65535`; deklarierte FCS erfordert mindestens4 Bytes. MPDU- und Recordbytepuffer dürfen unaligned sein, Request/Sink/Result benötigen ihre C-Ausrichtung. |
|Kapazitäten |Record, Sinkkontext und Bytebudget jeweils höchstens1 MiB; Resultkapazität von112 bis65535 Byte. Der ganze Record muss in Scratch und Budget passen. Das Bytebudget ist keine Zeitgrenze für den Callback. |
|Spannen |Mutable Record-/Result-/Kontextkapazitäten sind vollständig disjunkt zueinander und von Request, ganzer MPDUkapazität und Sinkdescriptor, jeweils einschließlich unbenutzter Tails. Lesende Eingaben dürfen überlappen. |
|Preflightfehler |Endwrap, Ausrichtung, Alias, Profil, Länge, Kapazität und Budget werden vor MPDUanalyse, Record-/Resultstores und Callback geprüft. Alle Outputs und der Kontext bleiben erhalten. Gültige C-Objekte und Exklusivität werden dadurch nicht ersetzt. |
|Analyse |`analysis_enabled` ist0 oder1. `NOT_RUN=1` und genullte Views kennzeichnen nicht ausgeführte Analysen. GN wird nur nach LinkOK und erneuter Offsetprüfung versucht. Bei GNfehler bleibt die erfolgreiche Linkview erhalten. |
|Transfer |Erst den ganzen Record vorbereiten, dann `nf_stream_send` aufrufen. Sein Status wird unverändert zurückgegeben; anschließend werden alle112 Resultbytes gesetzt, auch bei Sinkfehler. Record-/Resulttails bleiben erhalten. |

Die Analyse ist **kein Exportfilter**: Protected-/Managementbytes und selbst eine fehlerhafte deklarierte FCS werden unverändert serialisiert. Ein Analysefehler bestätigt keine GN-/CAM-/FCS-Gültigkeit und verhindert nicht die opaque Ausgabe. Das vorhandene enge non-NGV-Profil ist kein universeller802.11bd-/Mesh-/Fragment-/CAM-Decoder.

Return0 bedeutet nur, dass alle Bytecallbacks0 zurückgaben; Link- oder GN-Analyse kann trotzdem fehlgeschlagen sein. `record_bytes` beschreibt den vollständig vorbereiteten Record, `sent_bytes` nur den durch erfolgreiche Callbackrückgaben bestätigten Prefix. Der erste Callbackfehler beendet die Ausgabe ohne Retry oder Rollback. Auch dessen Fehlerbyte kann bereits externe Wirkung gehabt haben. Die Funktion macht keine physische Zustellbehauptung und garantiert weder Callbacklaufzeit noch Rückkehr eines fremden Callbacks. Der typisierte Callback darf ausschließlich seinen deklarierten Kontext verändern und nicht mit Request/MPDU/Record/Result/Sink reentrieren.

Ein unerwarteter Fehler des unveränderten Serializers wird vor jedem Callback weitergegeben: Scratch kann dann bereits einen Prefix enthalten, Result bleibt erhalten. Erfolgsstores sind keine atomare Publikation.

## Teilrecord ist keine Wiederaufnahmegrenze

Der Koordinator ist zustandslos und führt keine Streamreparatur durch. Nach einem mittendrin abgebrochenen PCAPNG-Block darf der Caller **weder den ganzen Frame neu senden noch die nächste Section einfach an denselben beschädigten Stream anhängen**. Er muss den Transport abbrechen/neu aufsetzen und den Empfängerdecoder zurücksetzen. Auch ein blindes Fortsetzen bei `sent_bytes` ist wegen möglicher Wirkung des Fehlerbytes keine zugesicherte Wiederaufnahme.

Ein nachweislich genau60 Byte langer Section-/IDB-Prefix ist dagegen ein legales leeres Profil ohne Frame. Die tatsächliche Stromgrenze darf jedoch nicht allein aus `sent_bytes` als physisch bewiesen abgeleitet werden. Im eigenen Speichersink-Test sind160 Recordbytes vorbereitet;79 Byte bestätigt und80 Callbackversuche beobachtet. Dieser tatsächliche Prefix endet im SPB und wird beim EOF als `truncated_block` verworfen, ohne vollständigen Frame.

## Nachweise und Nachbau

| Getrennter Umfang | Ergebnis |
| --- | --- |
|Windows-natives C und PPC-C-Modell |Je126 C-CHECKs. Windowsausführung ist keine native PPC-/ARM-/AP-Ausführung. |
|Tatsächliche PPC-Produktionsaufrufe |40 Fälle,278 Observerassertions,54.453 Modellschritte: sechs vorbereitete/übergebene Records und34 Preflightabweisungen. Ganze Inputs, Guards und Tails werden geprüft. |
|Separat gelinkter typisierter C-Speichersink |Drei vollständige eigene synthetische Callbackrecords mit insgesamt476 Byte, darunter Protected-Daten und defekte FCS. Die unveränderten333/337-Hostreader erhalten Bytes und FCSdeklaration über wiederholte Sections. |
|Zusätzlicher Resultstoreaudit |Alle28 unterschiedlichen ausgerichteten Wortadressen der112 Resultbytes, einschließlich Sinkfehlerfall. Keine erfolgreiche Storefolge oder Atomizität vorausgesetzt. |

[Autorbeleg](../evidence/mpdu-ingress-final.3.344.json), [RX-Vertrags-/Byte-/Prefixreview](../evidence/mpdu-ingress-rx-review.3.344.json), [genauer Resultstoreaudit](../evidence/mpdu-ingress-store-audit.3.344.json).

```powershell
node src/analysis/run_mpdu_ingress_3_344.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/mpdu-ingress-3.344/reproduce
```

Der Ausgabeordner muss neu sein. Der gepinnte Zig0.13-Compiler erzeugt einen Produktions-ELF mit den eigenen C-Abhängigkeiten sowie getrennte Test-/Callback-ELFs. Im Produktions-ELF sind weder Fixtures noch Testcallback oder Hardwareprovider enthalten. Die PPC-Request-ABI umfasst36 Byte/Alignment4, Result112 Byte/Alignment4; die Win64-Requeststruktur umfasst56 Byte. Eine A32-/Unicorn-Ausführung dieses neuen Koordinators wird nicht aus dem anderen Statusdecoder der3.343 abgeleitet.

Zwei anfängliche Harnessfehler bleiben samt beiden Vorquellen und Fehlerberichten erhalten: Aggregatkopien erzeugten unerwünschte `memcpy`-Referenzen; anschließend verwendete der Fixturegenerator ein vom engen PPC-Modell nicht unterstütztes STWBRX. Nur die neuen Testkopien beziehungsweise Fixturebytezugriffe wurden präzisiert. Kein libc-Shim, ISA-Ausbau oder Produktions-C-Fix war dafür nötig. Der Produktions-ELF blieb auch nach präzisierter Headerformulierung bytegleich. [Korrektur- und Erhaltungsbeleg](../evidence/mpdu-ingress-corrections.3.344.json).

Ein **separater Hostintegrationslauf mit 56 Assertions** verarbeitet die tatsächlich gesammelten C-Callbackbytes: drei vollständige Records mit 476 PCAPNGbytes und 242 MPDUbytes, einschließlich Protected-Daten und defekter FCS. Die unveränderten 337/338-Hostmodule erhalten die Bytes bei Einbyte-, 7-Byte- und gemischtem Chunking; Dry-runs prüfen sowohl `preserve` als auch `strip-declared4`. Im Publishlauf beobachtet ausschließlich ein TLS-/MQTT-Testserver auf 127.0.0.1 drei Sitzungen und drei bytegleiche synthetische MPDUs mit unveränderten FCS-Bytes. Der 79-Byte-Teilrecord liefert `truncated_block` und keinen Frame; auch das Anhängen einer neuen Section repariert ihn nicht (`block_length_copy`). Diese Hostzähler sind von den 40 PPC-Produktionsfällen getrennt. Sie belegen lokalen Testempfang, keine OpenTraffic-Zustellung. [Hostintegrationsbeleg](../evidence/native-ingress-relay-final.3.344.json).

Der erste Hosttest erwartete irrtümlich zwei Sitzungen. Bei den verwendeten 11-Byte-Quellchunks leert das unveränderte Relay seine Queue jedoch nach jedem Quellenquantum; `batchFrames=2` ist eine Obergrenze und erzwingt keine Zusammenfassung späterer Pulls. Nur diese Testoracle wurde korrigiert, der [Vorstand](../evidence/native-ingress-relay-before-session-oracle.3.344.mjs.snapshot) und die [Korrekturerklärung](../evidence/native-ingress-relay-oracle-correction.3.344.json) bleiben erhalten. Produktion und bestehende Bridge wurden dafür nicht geändert.

Der C-Baustein selbst ergänzt keine UART-/MMIO-/DMA-/IRQ-/Cacheaktion, keinen Livekopierhook und keine Netzwerkverbindung; der getrennte Hosttest ist keine Hardwareausführung. Vollständige MPDUherkunft, Lease, Sendeunterdrückung, echte Cisco-/RF-Pakete bei5900 MHz/10 MHz und tatsächliche OpenTraffic-Zustellung bleiben offen. Die eigenen ELFs sind keine installierbaren AP-Bootimages.
