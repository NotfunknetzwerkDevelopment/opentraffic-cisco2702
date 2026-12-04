# Expliziter ITS-Rohkopfleser – Stand 3.325

Ein neuer eigener C-Baustein liest die drei rohen ItsPduHeader-Felder aus einer vollständigen exklusiven Appkopie. Er ergänzt die Paketverarbeitung hinter dem bisherigen Snapshot-/GN-/BTP-Code. Die Verbindung wird ausschließlich als Test ausgeführt; bestehende Produktdecoder und Replaydateien bleiben unverändert.

## Profil und Primärquellen

Das ausdrücklich gewählte Profil `NF_ITS_PDU_UPER_CDD_1_3_1=1` bezeichnet nur den ItsPduHeader aus ETSI CDD V1.3.1 mit UPER und Beginn am ersten Bit von app[0]. Der konkrete ASN.1-Header besitzt drei Pflichtfelder ohne Optionalfelder oder Erweiterungsmarker: zwei Zahlen mit acht Bit und eine Station-ID mit 32 Bit. [ETSI TS102894-2 V1.3.1 (2018-08), A.77/A.114 und normativer Anhang B](https://www.etsi.org/deliver/etsi_ts/102800_102899/10289402/01.03.01_60/ts_10289402v010301p.pdf).

Für dieses eingeschränkte Schema ergibt sich aus den UPER-Regeln eine Belegung von 8+8+32 Bit, ohne Längendeterminante oder zusätzlichen Headerpräfix. Die Station-ID liegt mit höchstwertigem Byte zuerst vor. Dies ist unsere Ableitung aus Schema und Kodierregeln, keine universelle Erkennung beliebiger ITS-Daten. [ITU-T X.691 (02/2021), 11.1.3, 11.3, 11.5.6 und 19](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.691-202102-I%21%21PDF-E&lang=e&type=items).

Das Eingabeprofil, die Nachrichten-protocolVersion, die GN-Version und die CDD-Modul-OID sind unterschiedliche Kennungen. Jeder acht Bit breite Versions-/ID-Wert und jede 32-Bit-Station-ID bleibt zulässig und unvalidiert. Sechs beliebige Bytes sind strukturell interpretierbar; Parsererfolg erkennt deshalb keine ITS-Nachricht. Eine ID oder ein BTP-Port wählt kein Profil automatisch aus. [Quellenmetadaten](../evidence/its-pdu-primary-sources-3.325.json).

## API und Speichervertrag

```c
int nf_its_pdu_header_decode(uint32_t profile, const uint8_t *app,
                             uint32_t bytes,
                             struct nf_its_pdu_header_view *out);
```

Die 24-Byte-Ausgabe enthält sechs uint32_t: `input_profile`, `protocol_version`, `message_id`, `station_id`, `body_offset=6` und `body_bytes=bytes-6`. Der Body bleibt undekodiert. Ein vollständiger sechsbytegroßer Header mit leerem Body ist erfolgreich.

| Ergebnis | Bedeutung |
| --- | --- |
| 0 | Rohkopf im ausdrücklich deklarierten Profil gelesen |
| -500 | Nullargument |
| -501 | unbekanntes Eingabeprofil |
| -503 | Ausgabe überlappt irgendeinen Teil der ganzen deklarierten Appspanne |
| -502 | weniger als sechs Bytes, nach den vorherigen Prüfungen |

Die Prüfpriorität ist Null → Profil → Alias → Länge. Erst danach werden genau sechs volatile Eingabebytes gelesen. Sechs feste Wortstores schreiben die Ausgabe nach vollständiger Vorbereitung; Fehler erhalten sämtliche vorherigen Ausgabebytes. Das sind keine atomaren Publikationsstores.

Der Aufrufer stellt eine gültige, nicht überlaufende, unveränderliche eigene Appspanne und ein gültiges ausgerichtetes Ausgabeobjekt bereit. Input darf byteunaligned sein. Ein Zahlenvergleich beweist weder RAM-Gültigkeit noch Lease, Generation, Cache-/DMA-Kohärenz oder Herkunft. Bodyalias wird auch dann abgewiesen, wenn die betreffenden Bytes gar nicht gelesen werden. Die neue Funktion führt keine Allokation, Hardware- oder Sendersteuerung aus.

## Prüfung mit vollständiger Kopie

Die 24 C-Testkompositionen kombinieren Data/QoS, vorhandene/entfernte FCS und BTP-A/B mit Appgrößen 0, 6 und 9. Der unveränderte Snapshotwrapper muss zuerst erfolgreich eine vollständige neue Scratchkopie erzeugen. Der neue Leser erhält anschließend ausschließlich deren frisch dekodierten Appoffset und die tatsächliche Applänge sowie das ausdrückliche Profil.

Bei null Appbytes bleibt GN/BTP erfolgreich und der Kopfleser ergibt TRUNCATED. Sechs Appbytes liefern Bodylänge 0, neun Appbytes Bodylänge 3. Die Muster 2/2 und 12345678h sind synthetisch; daraus folgt keine CAM-/DENM-, Body-, Signatur-, Identitäts- oder Frischeprüfung. Keine Änderung der früheren Null-App-Semantik oder automatische Produktintegration.

## Reproduzierbarer Build

```powershell
node src/analysis/run_offline_3_325.mjs --zig ../tools-local-2.24/zig-windows-x86_64-0.13.0/zig.exe --out .build/repro-3.325
```

Ein neuer Ausgabeordner im Repository ist erforderlich. Der Runner überschreibt keine früheren Ergebnisse. Verwendet wurden Node26.13.1 und der bereits hashgebundene Zig0.13.0. Alle Quellen, Compiler, Befehle, Ausgaben und Rückgabewerte stehen im [unveränderten Buildbericht](../evidence/offline-tests-3.325.json).

- **1.215 C-CHECKs** bestehen unter Windows und im unveränderten kompilierten PPC-Modell; dort 845.058 Instruktionsschritte.
- Windows-Erfolgsexit0, Zählexit1215 und gesonderte Exitkontrolle17 sind geprüft. Compiler mit `-Wall -Wextra -Werror`, keine Warnungen.
- **351 Guardfälle / 2.079 Assertions / 17.219 Modellschritte** prüfen exakte RO-Eingabespannen, alle vier Byteausrichtungen, 48 Einzelbitvektoren, sechs Reads nur bei Erfolg, ganze Ausgaben/Nachbarn und beidseitige Alias-/Angrenzfälle.
- Layout24Byte, Feldoffsets0/4/8/12/16/20; SP, r2/r13–31, CR2–4 und null ungerade Modellzugriffe sind geprüft. Keine ungebundenen ELF-Symbole oder Engineänderung.

Das gesicherte [eigene Test-ELF](../firmware/offline-tests/its-pdu-header-3.325.elf) hat 79.092 Byte und SHA256 `8925214a376f3e6341723e84a015c723f5582fdb8fc1c91c93db1edb8e8b6266`. Es ist ein freestanding Modelltest, kein neues AP-Bootimage. Die Windows-Testprogramme bleiben lokale Buildausgaben; ihre Hashes sind dokumentiert.

Die Dokumentation entstand nach dem Build. Deshalb bewahrt dessen Originalbericht noch die damaligen Hashes der vier laufenden Dokumente aus3.324; die [frische Erhaltung3.325](../evidence/preservation-3.325.json) hält deren neuen Stand separat fest. Alte Artefakte und historische Dokumentbytes stimmen weiterhin. Kein zweiter Build allein wegen dieser Dokumentänderung. [Unabhängiger Review](../evidence/independent-review-3.325.json).

Erhalten sind sieben unveränderliche Dateien plus vier historische Dokumentversionen aus3.324, sämtliche älteren Belege, 256 Exportsnapshots und 60 Gesamtcheckpoints. Kein neuer Gesamtcheckpoint oder nativer AP-Test; letzter eigener AP-Lauf3.298, vollständige Original-Recovery3.299b. Online-Primärrecherche bleibt erlaubt; lokale Build-/Modelltests verwenden kein Netzwerk. Hardware/COM15/Firmwaretransfer/AP-Neustart/Push bleiben ohne gesonderte Zustimmung ausgeschlossen. Echter Empfang, 5900MHz/10MHz, passiver RX und physischer Sampletakt sind weiterhin unbelegt.

Ein separater [Recherchehinweis](../evidence/rf-unit-research-3.325.json) bewahrt neue Originalanker für Dwell-Ausgaben mit kHz-Bezeichnung. Deren Quellobjekt ist nicht mit den Radio-Tune-Feldern verbunden. Diese Texte ändern daher nicht die weiterhin offene Einheit der Rohwerte aus3.324.
