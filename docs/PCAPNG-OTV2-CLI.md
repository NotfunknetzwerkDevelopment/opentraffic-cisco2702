# PCAPNG in OpenTraffic-v2-Punkte umwandeln

Der Hostpfad 3.356 verarbeitet lokale PCAPNG-Bytes über den unveränderten Streamdecoder 3.337 und fünf unveränderte C-Module aus 3.352, direkt als importfreies WASM gebaut. Die CLI schreibt die tatsächlichen C-JSON-Bytes mit je einem LF als NDJSON. Sie öffnet keinen Netzwerkendpunkt und liefert keinen Nachweis einer Reporterzustellung, echter Funkdaten oder eines Cisco-RX-Providers. [Kuratierter Softwarebeleg](../evidence/pcapng-otv2-host-3.356.json).

## Nachbauen und prüfen

Getestet mit Node.js `v26.13.1` und dem bereits vorhandenen Zig `0.13.0`. Aus dem Repositoryverzeichnis, mit neuen Ausgabeordnern:

```powershell
node src/analysis/build_otv2_wasm_3_356.mjs --zig "C:\Pfad\zig.exe" --out build/otv2-wasm-3.356/nachbau-1
node src/analysis/check_pcapng_otv2_points_3_356.mjs --out build/otv2-points-3.356/nachbau-1
```

Der Builder prüft Compiler und alle fünf C-/sechs Headerdateien vor Verzeichnisanlage und Compilerstart gegen die eingefrorene Referenz. Buildausgaben, Cache und temporäre Dateien bleiben im neuen Projektordner; keine Downloads. Erwartet werden 5.212 WASM-Bytes, SHA256 `8dea166115fd8e14c35b9e03c907dc5fa3fd2a3e34388ae7d0082ec4a53f6295`, null Imports und feste 262.144 Byte Speicher mit 65.536 Byte Stackreserve. Der [Loader](../src/bridge/otv2_wasm_point.mjs) verwendet das gepinnte Artefakt unter `artifacts/offline/its-g5-otv2-json-3.356.wasm`; ein Nachbau überschreibt es nicht.

## Lokale Konversion und ausdrückliche Policy

```powershell
node src/analysis/pcapng_to_otv2_json_3_356.mjs --input private/work/eingang.pcapng --policy private/work/policy.json --output private/work/punkte.ndjson
```

Alle drei Pfade sind eigene lokale Dateien; die Namen sind Platzhalter. Ohne `--output` oder mit `--output -` gehen ausschließlich Punktbytes an stdout, Status und Fehler an stderr. Eine benannte Ausgabedatei muss neu sein. Die CLI akzeptiert das enge SHB/IDB-LinkType105/SPB-Profil, keine beliebigen Ethernet-/EPB-Aufnahmen. Deklarierte FCS-Längen 0 oder 32 **Bit** werden auf die beiden C-Eingabeformate abgebildet; keine Bytes werden abgeschnitten oder ergänzt.

Die Policydatei enthält genau die folgenden Felder und wird als `JSON.stringify`-Ausgabe, optional mit einem abschließenden LF, gespeichert. Höchstens 4 MiB und 4.096 Framezeilen sind erlaubt; kein eingerücktes JSON, keine doppelten Schlüssel oder abweichende Zahlenschreibweise.

| Feld | Vertrag |
| --- | --- |
| `schema` | Exakt `notfunk-otv2-policy-v1`. |
| `inputSha256` | SHA256 aller ursprünglichen PCAPNG-Dateibytes, 64 kleine Hexzeichen. |
| `frames` | Eine Zeile je dekodiertem Frame in Reihenfolge, auch für übersprungene oder abgewiesene Frames. |
| Zeile: `frameIndex`, `mpduSha256` | Fortlaufender Index ab 0 und SHA256 der vollständigen MPDU einschließlich deklarierter FCS-Bytes. |
| Zeile: `policy` | Ausdrücklich `null` zum Überspringen ohne C-Aufruf; sonst das unten beschriebene Objekt. |
| Policy: `sourceUUID` | 1–128 ASCII-Zeichen aus `A–Z a–z 0–9 . _ : -`; ausdrückliche Quellkennung, keine aus GN_ADDR abgeleitete Identität. |
| Policy: `unixSeconds` | Explizite Unixsekunden 0…4294967295; keine Ableitung aus TAI/TST. |
| Policy: `accuracyMetres` | Explizite Genauigkeit 0…2147483647 Meter; keine Ableitung aus PAI. |
| Policy: `knownMask` | Exakt 15 bestätigt Position, Kennung, Unixzeit und Genauigkeit durch den Aufrufer. Nullwerte gelten nur bei ausdrücklich bekannten Angaben. |

Die Policywerte bestätigen keine Authentizität, Frische oder GPS-Messung. GN-/LPV-Bytes werden nicht normalisiert. Zulässige Koordinaten werden durch C mit genau sieben Nachkommastellen ausgegeben; das nachgelagerte Reporterformat verwendet float32 und kann Präzision verlieren. Darstellungs-/Bindungsfehler sind Hostfehler. Innerhalb der Hostdarstellung liefern ungültiges UUID-Alphabet, fehlende bekannte Angaben, Link-/GN- und Koordinatenfehler echte C-Ablehnungen; danach kann der Stream weitere Frames verarbeiten.

## Grenzen und Fehlerfortschritt

Der Lauf hält maximal einen ausgewählten Frame bis 65.535 Byte, kopiert Eingangschunks bis 65.536 Byte vor Callbacks und wartet je vollständigem Block auf die Ausgabe. Dazu kommen der begrenzte 131.072-Byte-Blockpuffer des Decoders, feste WASM-Memory und eigene Ausgabekopien. Größere Frames werden vom Host ohne erfundenen C-Fehlercode abgewiesen. Kein lebenslanges Framearray; die CLI-Policy bleibt auf 4.096 Zeilen begrenzt.

Die [Bibliothek `pcapngToOtv2Points`](../src/bridge/pcapng_otv2_points.mjs) verlangt eine synchrone, an Index/SHA gebundene `policyForFrame(meta)`-Antwort und erlaubt einen asynchronen `onPoint(ownedBytes, meta)`-Callback. Metadaten sind eingefroren, Ausgabebytes sind eigene veränderbare Kopien; der Fortschrittshash bezieht sich auf private kanonische C-Bytes. Callbacks und Quelle bleiben vertrauenswürdiger Code, keine Sandbox.

Unvollständige Blöcke haben eine Frist ab dem ersten Byte, Ausgabecallbacks eine eigene Frist; Standard jeweils zehn Sekunden. Vollständige Blockgrenzen haben keine allgemeine Eingabe-Leerlauffrist. Ein später Container-, Policy-, EOF-, Hash-, Abbruch- oder Ausgabefehler kann bereits geschriebene Punkte nicht zurücknehmen. Gesamtdatei-SHA und überzählige Policyzeilen werden erst am EOF bestätigt. Exitcode 1 kann daher einen vorhandenen NDJSON-Präfix hinterlassen; auch ein zeitüberschrittener Callback kann noch äußere Wirkung haben. Keine Wiederholung, Rücknahme, Ganzstromatomizität oder Zustellgarantie.
