# Native Empfangsdiagnostik mit PCAPNG-Ausgabe

`nf_mpdu_rx_pdu_ingress_run` verbindet die MAC-Klassifikation mit der GN-/PDU-Komposition aus 3.347 und der bestehenden PCAPNG-/Stream-Ausgabe aus 3.344. Der Eingang ist eine ausdrücklich vollständige, exklusive und bis zur Rückkehr unveränderliche CPU-Kopie einer MPDU mit deklarierter FCS. Ein tatsächlicher Cisco-RX-Produzent und dessen Speicherbesitz werden dadurch noch nicht bereitgestellt.

Das bisherige 1/1-Senderprofil wird in diesem neuen Diagnosepfad durch die Empfangsbeobachtung ersetzt: RHL1/MHL10 kann mit erhaltener Abweichungsdiagnostik bis zum ausdrücklich gewählten PDU-Header verarbeitet werden. Das ist weder vollständige GeoNetworking-Receiverkonformität noch CAM-/DENM-Body-, Signatur-, Identitäts- oder Frischeprüfung. GN-Offsets bleiben GN-relativ, der PDU-Bodyoffset bleibt relativ zum Anwendungsbereich.

| Schnittstelle | Vertrag |
| --- | --- |
| Anfrage | PPC32: 40 Byte; Win64: 56 Byte. Das zusätzliche `header_profile` belegt unter Win64 bisheriges Tailpadding. |
| Ergebnis | 140 Byte, 35 ausgerichtete Wörter: vorbereitete/bestätigte Bytezahlen, `link_result`, `gn_pdu_result`, Linkview und kombinierte 92-Byte-GN-/PDU-View. |
| Analyse | `analysis_enabled=0` ignoriert das Headerprofil, setzt beide Analysestatus auf `NOT_RUN=1` und beide Views auf null. Bei aktivierter Analyse entscheidet der Aufrufer ausdrücklich über das Headerprofil. |
| Fehlerdiagnostik | Ein unbekanntes PDU-Profil liefert nach LinkOK den Analysestatus −501. Bei einem GN-/PDU-Fehler bleibt die Linkview erhalten; die gesamte kombinierte View bleibt null, auch bei nur zu kurzem PDU-Header. |
| Rohdaten | Analysefehler filtern keine MPDU. Auch Protected-Daten, falsche deklarierte FCS und unlesbare GN-/PDU-Inhalte werden vollständig und unverändert serialisiert. |

Der äußere Preflight prüft die ganze neue Anfrage und alle deklarierten Kapazitäten, einschließlich unbenutzter Tails. Mutable Record-, Result- und Sinkkontextspannen müssen untereinander sowie von Anfrage, ganzer MPDU-Kapazität und Sinkdescriptor getrennt sein. Lesende Eingaben dürfen überlappen. Die Prüfungen erfolgen vor MPDU-Reads, externen Stores und Callbacks. Die spätere lokale Anfragekopie für 3.344 ersetzt diesen äußeren Schutz nicht.

Der tatsächliche native Aufrufpfad klassifiziert einmal, ruft gegebenenfalls 3.347 auf und delegiert anschließend mit deaktivierter alter Analyse an 3.344. Es gibt keinen zweiten strikten GN-Aufruf. Eine timestampfreie PCAPNG-Section mit IDB105 und SPB erhält alle MPDU-Bytes und die ausdrücklich übersetzte FCS-Deklaration. Return0 beziehungsweise `NF_STREAM_SINK_ERROR` (−704) wird nach beendeter Streamsend-Stufe übernommen; anschließend werden die 35 Ergebnisfelder geschrieben. Diese Stufenentscheidung bindet den unveränderten 3.344-Code. Andere unerwartete Rückgaben übernehmen kein möglicherweise uninitialisiertes lokales Transferergebnis und erhalten das äußere Result vollständig; der Recordscratch kann bereits einen Prefix enthalten.

`record_bytes` bezeichnet den ganzen vorbereiteten Record, `sent_bytes` nur den durch Callbackrückgaben0 bestätigten Prefix. Der fehlerhafte Callback kann bereits externe Wirkung gehabt haben. Es gibt keinen Retry oder Rollback. Nach einem Teilblock muss der Aufrufer Transport und Empfängerdecoder zurücksetzen. Erfolgsstores sind keine atomare Publikation; das Bytebudget begrenzt keine Callbacklaufzeit.

Der Autorbuild besteht je 52 C-CHECKs unter Windows und im PPC-Modell sowie 25 Produktionsfälle mit 277 Observerassertions und 108.281 PPC-Schritten. Tatsächliche C-Callbackbytes durchlaufen den unveränderten Hostdecoder: drei Sections mit insgesamt 500 Byte bei Einbyte-Chunking. Ein 167-Byte-Teilrecord bleibt `truncated_block`. Die beobachtete SP-Absenkung von 704 Byte gilt nur für die geprüften Pfade und ist keine allgemeine Stackobergrenze.

Elf unabhängig vorbereitete Produktionsaufrufe bestehen 333 Assertions bei 79.229 PPC-Schritten. Der direkte Vergleich mit dem unveränderten 3.344-Einstieg im selben ELF ergibt für denselben eigenen RHL1/MHL10-Frame zwei bytegleiche 164-Byte-Callbackrecords: alter GN-Status −306, neue kombinierte Diagnose0 mit Observation1. Weitere Fälle prüfen QoS, BasicNH0, leere beziehungsweise zu kurze PDU-Header, unbekanntes Profil, deaktivierte Analyse, Protected-Daten, defekte FCS, einen tatsächlichen Callbackabbruch und einen Alias im unbenutzten Kapazitätsteil. Es sind eigene synthetische Kontrollen, keine öffentlichen Ethernetdaten mit erfundenem Funkheader.

[Produktionsbeleg](../evidence/mpdu-rx-pdu-ingress-final.3.348.json), [unabhängige Produktionsprüfung](../evidence/mpdu-rx-pdu-independent-review.3.348.json), [Speicher- und Storeprüfung](../evidence/mpdu-rx-pdu-memory-review.3.348.json).

```powershell
node src/analysis/run_mpdu_rx_pdu_ingress_3_348.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/mpdu-rx-pdu-ingress-3.348/reproduce
```

Der Ausgabeordner muss neu sein; der gepinnte Zig0.13-Compiler ist separat erforderlich. Produktions-ELF und typisierter Testcallback werden getrennt gelinkt. Alle MPDUs sind eigene synthetische Kontrollen; öffentliche Ethernet-Referenzen werden nicht zu 802.11-Frames umgerahmt. Die vorläufigen Testaufbauten und ihre Korrekturen bleiben erhalten: zunächst eine ungerade Requestadresse im positiven Aliasfall, dann die API-/Buffer-Anforderungen des unveränderten Hostdecoders. Produktions-C und -Header blieben unverändert; alle drei Produktionsbuilds sind bytegleich.

Das eigene ELF ist eine freestanding Softwarekomponente und kein AP-Bootimage. Live-RX-Kopie, Backing-Lebensdauer, FCS-/QoS-Provenienz, Cache/DMA, vollständige RX-erhaltende Sendeunterdrückung und physischer Empfang bei 5900 MHz/10 MHz bleiben offen. Die lokale und verbundene GitHub-Suche hat keinen bestätigten OpenTraffic-Backendvertrag geliefert; eine konkrete Ziel-URL beziehungsweise ein Zielrepository ist weiterhin angefragt. Es gab keinen neuen AP-/COM15-Zugriff, Firmwaretransfer, Neustart oder tatsächlichen OpenTraffic-Zustellnachweis.

Eine zusätzliche begrenzte Primärquellenprüfung verwirft konkrete Steueralternativen: Der untersuchte passive STA-Scan fordert 20 MHz an, CAC liefert keinen vollständigen Sperrvertrag, Antennenwert0 bedeutet im betrachteten W8864-Zweig Auto0F und der Fertigungsbefehl bleibt undekodiert. Die bedingte Management-TX-Anforderung wird ausdrücklich von einer tatsächlichen Funkübertragung unterschieden; eine globale Hardware-Unmöglichkeit folgt daraus nicht. [Quellbindungen, Bedingungen und unabhängiger Umfang](../evidence/radio-control-alternatives-3.348.json).
