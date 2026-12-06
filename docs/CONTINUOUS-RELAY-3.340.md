# Fortlaufende Weiterleitung und native Grenzen – Integration 3.338–3.340

Der eigene Hostpfad verbindet jetzt fortlaufende PCAPNG-Eingabe, den geprüften inkrementellen Decoder und den bestehenden MQTT-/TLS-Publisher. Im Langtest wurden **18.102.060 Byte PCAPNG-Eingabe verarbeitet und 133.665 synthetische Frames am lokalen TLS-/MQTT-Testserver geprüft**. Die PCAPNG-Containerheader werden nicht als MQTT-Payload übertragen. Das ist ein tatsächlicher lokaler Netzwerkversuch, kein Funk- oder Cisco-Nachweis.

Die Komposition hält höchstens 2.048 Frames beziehungsweise 256 KiB Payload in der Queue. Sie verarbeitet Chunks bis 64 KiB in begrenzten Quanten und wartet auf den Abschluss aller Ausgabebatches, bevor sie weitere Quelldaten anfordert. Ein Batch umfasst höchstens 512 Frames und verwendet eine eigene begrenzte TLS-Sitzung. Der unveränderte Publisher prüft weiterhin Zertifikate und Hostnamen. Standard ist die lokale Vorschau; ein Ziel ist immer ausdrücklich anzugeben.

```javascript
import fs from 'node:fs';
import {relayPcapng} from './src/bridge/pcapng_mqtt_relay.mjs';

const result = await relayPcapng(fs.createReadStream(
  'evidence/export-chain-final-opaque-MAC-with-FCS.3.333.pcapng',
  {highWaterMark: 65536}
), {
  topic: 'its/example/packet', clientId: 'localtest', fcs: 'preserve'
});
console.log(result); // Vorschau; kein Netzwerkzugriff
```

Die API nimmt eine vertrauenswürdige asynchrone Bufferquelle entgegen; ein serieller oder TCP-Eingangstreiber gehört noch nicht dazu. Optionen und jeder ganze Eingabechunk werden vor Ausgabe-Awaits gesichert. FCS wird nach expliziter Wahl erhalten oder nur bei deklarierter Vierbyte-FCS entfernt. Geschützte GN-Inhalte und absichtlich schlechte FCS werden nicht herausgefiltert.

## Fehler und Nachweis

Eine partielle Blockfrist beginnt am ersten Byte und wird durch Leerchunks oder langsames Nachliefern nicht erneuert. Ein im Review entdeckter Kompositionsfehler ist korrigiert: Auch während eines wartenden Quellen-Pulls wird der ursprüngliche Decoder-Timeout jetzt weitergegeben. Vollständige Blockgrenzen besitzen keine allgemeine Leerlauffrist. `partialTimeoutMs` liegt in 10..60.000 ms, Standard 10.000 ms.

Ein Abbruchsignal wirkt zwischen Batches und Quellen-Pulls. Eine bereits laufende unveränderte Publisher-Sitzung muss zunächst enden oder ihren Timeout erreichen. Iterator-Cleanup ist zeitlich begrenzt und kann unkooperativen Quellcode nicht zwangsweise beenden. Frühere Übertragungen bleiben bei späteren Fehlern bestehen. Abgeschlossene Batches, ein möglicher Prefix eines gescheiterten Batches und verworfene ungeflushte Frames werden getrennt ausgewiesen. **QoS0 bestätigt keine Verarbeitung durch den Broker oder OpenTraffic.**

Der finale Test besteht mit **135.461 Assertions / 28 Fällen**, einschließlich echter Loopbackübertragung, Daten-/Optionsmutation während Backpressure, Fehlern, Abort, Deadlines und fortlaufender Speicherbegrenzung. Unabhängige Zusatzprüfungen bestätigen unter anderem einen dichten Queuefall mit 3.273 Einbyteframes. Erstquellen und Vorberichte sind erhalten.

```powershell
node src/analysis/check_pcapng_mqtt_relay_3_338.mjs -
```

[Finalbeleg](../evidence/pcapng-mqtt-relay-final.3.338.json) · [Deadlinekorrektur](../evidence/pcapng-mqtt-relay-deadline-correction.3.338.json).

## Weiter geklärte native Daten- und Steuerpfade

| Untersuchung | Ergebnis | Offene Grenze |
| --- | --- | --- |
| [ARM-Statusquelle](RX-STATUS-SOURCE-3.338.md) | Statusslot, Framepointer und Längenvergleich; 115 Fälle plus zwei Modellreadabweisungen | MMIO-Cursor, DMA und Live-Besitz bleiben unbetreten |
| [Interner Ringstart](RX-RING-INIT-3.339.md) | 255 bedingt vorbereitete Frameadressen, Slot255 unbeschrieben, eigener Sentinel | 255 MMIO-Lücken und 256 getrennte CPU-Kontexte; keine durchgehend ausgeführte Initialisierung |
| [MAC-/PHY-Identität](../evidence/mac-phy-identity-final.3.339.json) | Konstruktor→logische MAC-Slots; PHYarg separat über Treiberkontext | Laufzeitindex, PHY-ID/-Adresse und aktive Portwahl nicht gemessen |
| [Sniffer-MAC-Pfad](RF-SNIFFER-MAC-3.338.md) und [Flagbuilder](RF-SNIFFER-FLAGS-3.339.md) | Ursprüngliche Snifferflags wählen Tabellenwerte, die sich in A300-Bit29 unterscheiden | Physische Bitbedeutung und vollständige Sendesperren offen |
| [A300-Writer](RF-MAC-BIT29-3.340.md) | Bekannter Defaultwriter kann Bit29 löschen, andere geprüfte Writer erhalten es | Keine belegte globale RX-erhaltende TX-/ACK-/CTS-/Beacon-Sperre |

Der interne Achtbyte-Ring ist von den Host-Free/Done-Ringen mit je 256 Vierbyte-Tokens zu trennen. Slotkapazität ist keine Aussage über die Anzahl vorbereiteter Framepuffer. Unbeschriebener Slot255 bedeutet insbesondere nicht automatisch null oder leer. Die bestehenden eigenen C-Hostdecoder bleiben unverändert.

Für native Ethernetausgabe fehlen weiterhin bestätigte SVR-/Port-/PHY-Werte, Clock-/Reset-/Pinmux-Zustand, passender FMan-Mikrocode/Independent Mode und ein belastbarer Cache-/DMA-/Pufferbesitzvertrag. Ein MDIO-Lesehelfer schreibt Controllerregister und ist keine schreibfreie Hardwareprobe. Danach erst lässt sich ein echter Ethernetpfad mit Completion, Timeout und Gegenempfängerprüfung begründet bauen.

UART bleibt der einzige nativ belegte eigene Ausgabepfad. Kein neues AP-Image wurde installiert oder ausgeführt. Echte ITS-G5-Pakete vom Cisco, 5900 MHz/10 MHz, vollständige Sendeunterdrückung und tatsächliche OpenTraffic-Zustellung sind nicht nachgewiesen. Das Projekt ist nicht abgeschlossen.
