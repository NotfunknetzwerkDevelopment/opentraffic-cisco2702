# Fortlaufende PCAPNG-Verarbeitung und begrenzte Originalpfade

Der neue Hostdecoder verarbeitet fortlaufende PCAPNG-Sections und vollständige Frames mit begrenztem Speicher. Er behält einen Blockpuffer von höchstens 128 KiB und einen 60-Byte-Sectionheader; ein lebenslang wachsendes Framearray entfällt. Jeder Aufruf von `push` übernimmt höchstens 64 KiB intrinsisch in eine eigene Kopie, bevor Framecallbacks laufen. Der unveränderte Parser aus 3.333 prüft jeden vollständigen Header beziehungsweise Frameblock.

```javascript
import fs from 'node:fs';
import {PcapngStream} from './src/bridge/pcapng_stream.mjs';

const decoder = new PcapngStream(frame => {
  console.log(frame.mpdu.length, frame.fcs_bits_declared);
});
for await (const chunk of fs.createReadStream(
  'evidence/export-chain-final-opaque-MAC-with-FCS.3.333.pcapng',
  {highWaterMark: 65536}
)) decoder.push(chunk);
console.log(decoder.finish());
```

Das Beispiel liest eine synthetische Projektdatei. Der Decoder enthält keinen UART-, Socket- oder AP-Treiber. Die maximale Chunk-/Blockgröße ist ein Ressourcenlimit und keine physische RF-MTU. Eine partielle Blockdeadline beginnt am ersten Byte und wird durch langsames Nachliefern nicht verlängert.

Framecallbacks laufen synchron und erhalten eigene Framebytes. Ein späterer Fehler kann bereits ausgeführte Callbackwirkungen nicht zurücknehmen. Reentrante `push`-/`finish`-Aufrufe und native Promise-Rückgaben machen den Decoder dauerhaft fehlerhaft; Timer und Puffer werden freigegeben. Die Beobachtung einer abgelehnten Promise erfolgt anschließend nur best effort. Unkooperative Promise-Species können die Beobachtung verhindern; der Baustein verspricht weder eine JavaScript-Sandbox noch globale Unterdrückung unbehandelter Promise-Ablehnungen.

**1.259 Assertions und 535 erwartete Fehlerfälle** bestehen. Der Langlauf verarbeitet 17.860.752 Byte beziehungsweise 153.972 Frames ohne Framehistorie. Endiannesswechsel, Fragmentierung bis auf Einzelbytes, mehrere Sections, späte Fehler, Abbruch, EOF, reentrante Callbacks und Deadlinegrenzen sind geprüft. Der unabhängige Review fand einen Promise-Species-Randfall; korrigierte Quellen und [Finalbeleg](../evidence/pcapng-stream-final.3.337.json) erhalten die Erststände separat.

```powershell
node src/analysis/check_pcapng_stream_3_337.mjs -
```

## Weiter eingegrenzte Originalpfade

Die [RF-Rechnung](RF-RATIO-3.337.md) führt den ursprünglichen Helper `80 / Contextindex` und den ersten Consumer `Quotient × 110` tatsächlich im begrenzten ARM-Modell aus. 88 Fälle und 1.666 Assertions bestehen, dazu 1.257 enge Opcodekontrollen. Die Zahlen 80/40/20/10 erhalten dadurch keine physische Bandbreiteneinheit; die anschließende Skalierung und Registerwirkung bleiben offen.

Die [ARM-Statusroute](RX-STATUS-ROUTE-3.337.md) bindet 672 Fälle und einen bedingten Softwarewriter für Frameflag 100h. Das Flag ist keine pauschale Raw-MAC- oder FCS-Kennung. Flag 80h wird nur als eigener Eingang erhalten. Header, Pufferbesitz und physische Datenherkunft sind weiterhin getrennte Fragen.

Eine frühere handübertragene MMIO-Adresse in der eingefrorenen Tailnotiz 3.336 war falsch: Die ursprünglichen MOV-/MOVT-Instruktionen bilden `8000A000`; der folgende Read bei `1B118` adressiert **8000A3F0**. Zwei separat ausgeführte Originalinstruktionen und die anschließende Modellreadabweisung bestätigen die Korrektur. Es gab keinen physischen Zugriff. Historische Dokumente bleiben unverändert; die aktuelle Statusroute erklärt die Korrektur und erhält ihren vorherigen Dokumentstand separat.

Der [statische Plattformaudit](../evidence/platform-binding-final.3.337.json) bindet 59 Ressourcentabellenzeilen und neun ursprüngliche Aufrufkanten mit 99 Assertions. Unter dem expliziten CCSR-Vertrag ergeben sich FMan-Basis E0100000, zwei MAC-Aperturen und ihre MDIO-Basen. Diese Zahlen sind statische Pfadoperanden. Portslots sind keine PHY-Adressen; ein MDIO-Lesehelfer schreibt selbst Controllerregister. Konkrete PHY-ID/-Adresse, SVR-/Port-Livezustand, Clock/Pinmux sowie Cache-/DMA-Eigenschaften benötigen noch eigene Nachweise.

Keine neue AP-Ausführung oder Installation. Sendeunterdrückung, echter ITS-G5-Empfang bei 5900 MHz/10 MHz und Zustellung echter Pakete an OpenTraffic sind weiterhin nicht nachgewiesen. Die fortlaufende Hostweiterleitung wird als nächste separate Komposition entwickelt.
