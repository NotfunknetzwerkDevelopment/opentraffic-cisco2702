# Native GN-/PDU-Komposition3.347

`nf_gn_rx_pdu_decode(profile, gn, bytes, out, out_capacity)` verbindet den neuen GN-Beobachtungsdecoder und den unveränderten ITS-PDU-Headerdecoder in einer C-Funktion. Beide Aufrufe laufen im selben CPU-Kontext. Der346-Corpustest koppelt dagegen noch zwei getrennte C-Modellaufrufe über den Host. Der neue Baustein benötigt eine bereits vollständige, exklusive, unveränderliche GN-Kopie; er ergänzt keinen Cisco-RX-Provider.

Der Aufrufer muss `NF_ITS_PDU_UPER_CDD_1_3_1` ausdrücklich wählen. Weder Port noch Nachrichtennummer erkennen das Schema. GN-Offsets bleiben GN-relativ; der PDU-Bodyoffset ist relativ zum Anwendungsbereich. Beide Decoder schreiben zunächst lokale Ansichten. Erst nach beiden Erfolgen werden23 Felder beziehungsweise92 Byte an den Aufrufer übertragen. Jeder Fehler erhält die gesamte Ausgabekapazität einschließlich Tail. Ganze Spannen, Aliase, Alignment, Wrap, Budget und Kapazität werden vor Stores geprüft. Unbekannte Profile werden vor GN-Zugriffen abgewiesen. Der zusätzliche App-Spannenguard ist unter den gebundenen Decoderverträgen algebraisch abgesichert; seine Fehlerkante wird nicht durch erfundene Helferrückgaben getestet.

Die alten Parser und Transportmodule bleiben unverändert. Die neue API liefert Feld- und Spannenbefunde, keine vollständige Receiverkonformität, Senderkonformität, CAM-/DENM-Bodyvalidierung, Schemaherkunft, Authentizität oder Frische. Das GN-Beobachtungsprofil und die Kopier-/Formatgrenzen sind im [Vertragsbericht3.346](NATIVE-RX-CONTRACT-3.346.md) beschrieben.

| Nachweis | Geprüfter Umfang |
| --- | --- |
| Windows und PPC | Je31 C-CHECKs;28 Produktionsfälle/302 Observerassertions/4622 PPC-Schritte. Tatsächliche16 GN-/10 PDU-Eintritte im selben Kontext. |
| Unabhängige Produktion | Acht Fälle/145 Assertions/1520 Schritte; Fehlerkonservierung und Commit erst nach beiden tatsächlichen Erfolgen. |
| Unveränderte öffentliche Referenzen |47 einzelne native Kompositionsaufrufe mit47 internen GN-/10 PDU-Aufrufen:10 Erfolge,37 Versionsabweisungen,336 Assertions. Unabhängiger Bericht bis auf den Zeitstempel exakt gleich. |

Die zehn Erfolge erhalten RHL1/MHL10 mit Nondefault-Diagnostik. Der Aufrufer deklariert das Headerprofil; die externe Schemaherkunft und die37 Bodybytes werden nicht validiert. Gesicherte Altversionsinhalte bleiben undekodiert. Ethernetcontainer bleiben Ethernet: keine künstlichen80211-Header, FCS-Deklarationen oder Headernormalisierung. Der öffentliche Host liest das private StationID-Ausgabewort bei+80 nicht. Capturebytes, Positionen und Stationskennungen werden nicht veröffentlicht. Eine öffentliche Beispieldatei beweist weder reale RF-Aufzeichnung noch Cisco-Empfang.

[Produktionsbeleg](../evidence/gn-rx-pdu-final.3.347.json), [unabhängiger Review](../evidence/gn-rx-pdu-independent-review.3.347.json), [Speicher-/Commitreview](../evidence/gn-rx-pdu-memory-review.3.347.json), [Corpusbeleg](../evidence/gn-rx-pdu-public-final.3.347.json).

```powershell
node src/analysis/run_gn_rx_pdu_3_347.mjs --zig ..\tools-local-2.24\zig-windows-x86_64-0.13.0\zig.exe --out build/gn-rx-pdu-3.347/reproduce
node src/analysis/check_gn_rx_pdu_public_3_347.mjs artifacts/offline/gn-rx-pdu-production-3.347.elf evidence/gn-rx-pdu-final.3.347.json cdd-1.3.1-uper evidence/gn-rx-pdu-public-reproduce.3.347.json
```

Ausgabeordner und Beleg müssen neu sein. Der zweite Aufruf bindet den vorhandenen geprüften Build; für einen Neubau dessen ELF und Buildbericht einsetzen. Compiler und private öffentliche Referenzdateien sind separat erforderlich. Das eigene Produktions-ELF enthält keine Fixtures oder Vendorbytes und ist kein AP-Bootimage. Die beobachtete SP-Absenkung128 Byte ist kein allgemeiner Worst-case-Stacknachweis. Kein Hardwarezugriff, Funkversuch oder tatsächlicher OpenTraffic-Zustellnachweis wurde ausgeführt. Reale RX-Kopie, Cache/DMA, FCS/QoS, vollständige Sendeunterdrückung und5900MHz/10MHz bleiben offen.
