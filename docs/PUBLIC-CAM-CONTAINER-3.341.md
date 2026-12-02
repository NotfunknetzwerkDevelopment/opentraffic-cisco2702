# Öffentliche CAM-Beispiele: Container und Eingabegrenzen 3.341

Die beiden unveränderten Dateien sind im [Wireshark-Wiki unter ETSI ITS](https://wiki.wireshark.org/SampleCaptures#etsi-intelligent-transport-systems-its-protocols) als CAM-Beispiele im ungesicherten beziehungsweise gesicherten Modus gelistet; die ungesicherte Beschreibung verweist auf EN 302 637-2. Die Seite wurde am 2. Dezember 2026 gelesen. Diese öffentliche Beschreibung belegt weder die Erzeugungsmethode noch reale RF-Aufnahmen, Cisco-RX, Authentizität oder eine Weitergabelizenz. Die bereits genehmigt bezogenen Dateien bleiben ausschließlich unter `private/reference/its-corpus-3.339/attempt-a/`.

| Datei | Byte | SHA256 |
| --- | ---: | --- |
| `etsi-its-cam-unsecured.pcapng` | 1712 | `c57b36aac903af20642ba78bb26f3753b553d793f3e67baf777405176efac6c6` |
| `etsi-its-cam-secured.pcapng` | 13368 | `42a1401f6f90ce7eff7ba11c62cc2aa444f914f91e8c9d2d01c53e416dc4d116` |

Die Attachmentlinks und die exakten lokalen Pins stehen im [numerischen Schlussbericht](../evidence/public-cam-container-final.3.341.json). Capturebytes, Adressen, geografische Positionen, Stationskennungen, Zertifikate, Signaturen und Zeitstempelwerte werden nicht exportiert. Berichts-Offsets sind ausschließlich Dateioffsets.

## Tatsächlicher Container

Beide Dateien enthalten eine Little-Endian-PCAPNG-1.0-Section, einen IDB mit **LinkType 1 / Ethernet**, SnapLen 262144 und einen abschließenden Interface Statistics Block. Die Pakete liegen in Enhanced Packet Blocks, nicht in Simple Packet Blocks. Die SHBs sind 176 Byte, die IDBs 68 Byte, die ISBs 108 Byte groß. Kein EPB ist gegenüber seiner Original Packet Length gekürzt.

Der LinkType ist gemäß der [gepinnten LinkType-Beschreibung](https://www.ietf.org/archive/id/draft-ietf-opsawg-pcaplinktype-13.html#section-3.2.1) Ethernet. Es fehlen ein Radiotap-Linktyp, ein 802.11-Linktyp, die IDB-Option `if_fcslen` und alle EPB-Optionen einschließlich `epb_flags`. FCS bleibt daher **unbekannt**; die Analyse entfernt keine Endbytes. IDB-Option9 deklariert die Zeitauflösung, tatsächliche EPB-/ISB-Zeitstempel werden weder ausgewertet noch publiziert. Die Optionstypen und Feldpositionen folgen dem [fest bezeichneten PCAPNG-Entwurf 05](https://www.ietf.org/archive/id/draft-ietf-opsawg-pcapng-05.html), insbesondere Abschnitten4.1–4.3.1 und4.6; dieser Entwurf ist kein behaupteter endgültiger RFC.

| Beispiel | EPBs | Ethernet-EtherTypes | Unveränderte Spannen nach Ethernet+14 |
| --- | ---: | --- | --- |
| ungesichert | 10 | 10×8947h | 10×87 Byte |
| gesichert | 41 | 37×8947h, 2×0800h, 2×0806h | GN:22×367,14×182,1×314 Byte; IPv4/ARP nicht als GN extrahiert |

Es werden keine 802.11-, LLC/SNAP-, Radiotap-, FCS- oder Cisco-Header ergänzt. Der bestehende333/336/338-Forwarder akzeptiert ein anderes, ausdrücklich enges SHB28/IDB105/FCS0oder32/SPB-Profil. Die vollständigen öffentlichen Dateien sind dafür erwartete Vorprüfungsabweisungen, keine erfolgreich weitergeleiteten 802.11-MPDUs.

## GN- und Sicherheitsgrenzen

Alle zehn ungesicherten GN-Spannen tragen Version1, Basic Next1, RHL1, Common Next2, Typ5/Subtyp0, deklarierte Payloadlänge47 und **MHL10**. Die numerische SHB-/BTP-B-Struktur ergibt40 Byte GN-Kopf,4 Byte BTP und43 Byte Anwendung. Die tatsächliche Spanne ist exakt40+47 Byte lang. Diese Grenzen entsprechen der Feldanordnung in [EN302636-4-1 V1.3.1, Abschnitte9.6/9.7/9.8.4](https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.03.01_60/en_3026360401v010301p.pdf); eine vollständige GN-Konformität wird daraus nicht abgeleitet.

Der unveränderte [C-GN-Leser](../src/its/notfunk_gn_shb.c) verlangt RHL=MHL=1. Deshalb ist für diese Originalspannen **`NF_GN_HOPS (-306)`** zu erwarten. Kein MHL-Byte wird normalisiert und nach einer GN-Abweisung folgt in einer behaupteten GN→PDU-Kette kein PDU-Aufruf. Eine separat aufgerufene Roh-PDU-API mit explizitem Schema wäre eine andere Prüfung; diese Containertriage führt sie nicht aus.

Die37 als GN extrahierten Spannen der gesicherten Datei tragen Basic Version0, Next2 und RHL1. Direkt hinter dem vier Byte langen Basic-Präfix steht jeweils der numerische Wert3. Das ist mit dem `protocolVersion=3` von `Ieee1609Dot2Data` aus [TS103097 V1.3.1, Abschnitt5.1/AnhangA.2](https://www.etsi.org/deliver/etsi_ts/103000_103099/103097/01.03.01_60/ts_103097v010301p.pdf) vereinbar; der übrige COER-/Security-Inhalt bleibt opaque. Die Triage bestätigt weder ein vollständiges Sicherheitsprofil noch eine Signatur, ein Zertifikat oder einen entschlüsselten CAM-Inhalt. Der vorhandene C-Leser prüft Version vor dem Secured-Zweig; hier ist deshalb **`NF_GN_VERSION (-302)`**, nicht `NF_GN_SECURED`, zu erwarten.

## Begrenzte lokale API und Prüfung

Der neue [Runner](../src/analysis/triage_public_cam_3_341.mjs) stellt `loadPublicCamSample('unsecured'|'secured')` bereit. Er liest ausschließlich den jeweiligen festen privaten Dateipfad und prüft Länge sowie SHA256 frisch. Die Rückgabe enthält einen privaten Datei-Buffer, die numerische Zusammenfassung und `gn_packets` mit `packet_index`, `offset`, `length`, `sha256`, `basic_version` und `basic_next`.

Ein C-Aufrufer erstellt mit `Buffer.from(bytes.subarray(offset, offset + length))` eine eigene exklusive GN-Kopie. Die Spanne beginnt bei EPB-Block+28+14 und umfasst exakt Captured Packet Length−14, ausschließlich für EtherType8947h und vollständige Pakete. Es wird kein numerischer Gerätepointer dereferenziert. FCS-Unkenntnis wird durch die Weitergabe aller vorhandenen Endbytes erhalten.

```powershell
node src/analysis/triage_public_cam_3_341.mjs -
```

Der Schlusslauf besteht **81 Assertions**, zwei eigene synthetische BE-/Section-Kontrollen und zehn gezielte Containerabweisungen: Längenkopie, Byteordnung, Sectionversion, Optionsüberlauf, unbekanntes Interface, Captured>Original, gekürztes GN, Paketspanne außerhalb des Blocks, nicht unterstützter Blocktyp und Restbyte. Der Helper ist eine begrenzte Analyse für SHB1.0/IDB/EPB/ISB mit unbestimmter Sectionlänge und kein universeller PCAPNG-Importer. Der Schlussbericht bindet den neuen Runner und die unveränderten C-/Forwarderquellen. Die C-Abweisungen werden hier aus dem Quellvertrag erwartet, nicht als durch diesen Runner ausgeführte C-Aufrufe gezählt.

Keine Hardware, privaten Zugriffsmittel, Brokerverbindung, Frameweiterleitung, Installation oder Änderung alter Quellen. Der Runner selbst benötigt kein Netzwerk. Für die Provenienz wurden ausschließlich öffentliche Primärseiten lesend geöffnet.
