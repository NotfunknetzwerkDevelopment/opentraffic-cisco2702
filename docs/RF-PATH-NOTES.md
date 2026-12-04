# Konkrete RF-Spuren – Arbeitsnotiz 3.333

Stand: 2. Dezember 2026. Diese neue Notiz sichert begrenzte Originalcodeanalysen und flüchtige RAM-Proben. Sie ersetzt keine eingefrorenen Belege und ist kein neuer RF- oder Hardwaretest. Ein physischer Nachweis von TX-Unterdrückung, 5900 MHz oder 10 MHz liegt aus diesen Untersuchungen nicht vor.

## Quellen und Aussageumfang

Der Original-PPC-Payload ist vollständig auf SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` gebunden. `FILE` bezeichnet dessen Dateioffset; der hier verwendete Codebias ist `01003000h`, der Datenbias `021177A0h`. Ein Datenpointer aus dem Abbild ist kein gemessener Livepointer.

Der Original-ARM-Recordstream ist auf SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89` und die Prüfungen aus `arm_records_3_304.mjs` gebunden. ARM-Adressen sind ursprüngliche Adressen. Adressen, Feldoffsets, Registermasken und Datenbytes sind hexadezimal, soweit nicht ausdrücklich anders angegeben. Fall- und Schrittzahlen sind dezimal.

Die folgenden RAM-Proben liefen als flüchtiger Node-Code ohne Dateischreib-, Netzwerk- oder Hardwarezugriff. Der Programmcode dieser Exploration ist noch kein separat archivierter Runner mit eigenem Schlussbeleg oder abgeschlossener ISA-Prüfung. Originalbytes, konkrete Einstiege, Grenzen und Bereichshashes sind deshalb ausdrücklich genannt. Die dauerhafte Builder-Implementierung wird separat bearbeitet.

## Builderlücke: sechs echte Kopierbytes statt angenommener Helferrückkehr

Für B0 kann der Originalbuilder ab `D3028438` durchgehend bis `D3028694` laufen. Der Sprung bei `D3028544` geht direkt nach `D3028684`; zwischen dem früheren Stopp `851C` und den Gainstores liegt hier kein unbekannter Callee. Das korrigiert die frühere Annahme notwendiger getrennter Builderkontexte.

Auch `8694..870C` ist für den untersuchten Fall als RAM-Pfad schließbar:

1. `D302869C` liest das Runtimebyte **30CCC**, nicht dessen Dateianfangswert. Die Adresse liegt im Sparsemap-Loch. Gleiches gilt für das eigene Boardbyte `D35A2590`; beide Werte bleiben explizite Testvorgaben.
2. Die Originalinstruktionen erreichen nach 30 Schritten den Kopierhelper `D10046BC` mit `r0=T+72`, `r1=D309C488`, `r2=6`, `LR=D302870C`.
3. Die sechs gebundenen Originalquellbytes sind `020100000000`. Wegen Länge 6 nimmt der Helper immer den Bytezweig; die ausgerichteten Wort-/Blockpfade werden nicht benötigt.
4. Einzig das bisher fehlende Postindex-STRB-Wort `E4CC4001` bei `D100476C` wurde in einer flüchtigen CPU-Unterklasse ergänzt. Sechs tatsächliche Bytewrites, der echte POP und `BX LR` bei `D100477C` führen zurück nach `D302870C`. Keine Rückgaberegister oder Rücksprünge werden eingesetzt.
5. Anschließend übergibt der tatsächliche Caller den gleichen Record an `D308DBFC`.

Sechs explorative Läufe ab `8438` – niedriges/hohes Originalpaar, jeweils Runtimebyte 0/1/255 dezimal – erreichen die Loggergrenze `D30821C8` in 657 beziehungsweise 643 Schritten. `T+64` wird 0/8/248 dezimal; `T+70=B0`. Diese Läufe benutzen eigene W-/Board-/G-/Head-/Stackzustände. Allokation, Auswahl-/Kopiercaller und die äußere Builderfunktion sind damit nicht vollständig ausgeführt. Logger und Diagnosecallee bleiben unbetreten.

Die B0-Zusatzpointer lauten **T+50=D309C204 und T+58=D309C2D4**. Frühere Nachrichten mit C504/C5D4 waren falsche Hexdarstellungen der richtig beobachteten Dezimalwerte. Dieser Fehler ändert keine Originaldatei.

| Gebundener ARM-Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| `D3028438..D3028694` | `23346c1890a0c3b2b76d6f170d50a68278ad7d5f961edc252adad5089abffd71` |
| `D3028694..D302871C` | `89643d1b25c4ab59696f5cb34a7463db99b9ad6d4e44070d5d9949b9bfc7e97d` |
| `D10046BC..D1004780` | `59dba79738e976ce57e3640addbd2cc5af22e08f1f26de53c1a90b120f716046` |
| `D309C488..D309C48E`, sechs Datenbytes | `6188278802c1243a78e1db82e319137ca3416036ac835118caba00b07cfec62a` |

## Direkter Applypfad: erste I/O-Grenze und numerische Felder

Der aus [3.321](APPLY-PARAMETERS.md) bekannte Callee `D1004D0C` schreibt zunächst `1` nach **D1031884**. Eine frühere Nachricht mit D1033884 war falsch. Mit `r0=FFFFFFFF` ruft er bei `4D34` den Helper `5E70` auf. Dessen negativer Zweig ruft `51D4` mit `r0=0` auf.

Ein Lauf im unveränderten eigenen Modell bestätigt den ersten Gerätebezug: Nach 19 Instruktionen ab `D1004D0C` hält er bei **51E0 vor dem Read aus 8000A600**. Der eigene RAMflag D1031884 ist dann 1. Der folgende Originalstore bei `51E8` zielt auf `C00005A4`. Diese I/O-Adressen wurden nicht gemappt oder nativ gelesen/geschrieben. Aus ihren Adressen oder Masken folgt keine TX-/RX-/ACK-Semantik.

Separat wurde der Abschnitt **hinter** diesem unbetretenen Helper, `D1004D38..vor D1004E20`, in 24 flüchtigen RAM-Proben ausgeführt. Dafür waren zwei weitere enge Opcodeergänzungen nötig: unsigned UMULL `E0823592` und der bedingte Tabellenread nach PC `979FF104`. Dies ist keine durchgehende Ausführung über die I/O-Grenze.

| Tatsächlicher Softwarestore | Numerischer Befund |
| --- | --- |
| LE32 `[3015C]` | `floor(erster Applyparameter / 100)`; 5900000 dezimal ergibt 59000 dezimal |
| LE32 `[30158]` | 0 |
| LE32 `[30164]` | Zweiter Applyparameter 0/1/2/3 ergibt 4/1/0/2 |
| LE32 `[30168]` | Nur im untersuchten Zweig mit zweitem Parameter 1 zusätzlich auf 1 geschrieben |
| LE16 `[303D4]` | Erster Parameter 3999999/4000000 dezimal ergibt Kennung 2/1 |

Die Läufe halten vor dem Aufruf von `4630` bei `D1004E20`. Die Parameterkennung aus Q+0C ist dadurch an konkrete Applystores gebunden, **nicht** an eine bestätigte MHz- oder PHY-Breitenbedeutung. Im weiteren ursprünglichen Applyrumpf folgen unter anderem `1FF58`, nochmals `5E70` und bei `D1004E60` das Ziel `D3029CDC`; deren Wirkung wurde hier nicht ausgeführt.

| Gebundener ARM-Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| `D1004D0C..D1004E68` | `b9040c727b1e865fa706772411b0220e9d5050c77b73cf911dd7906518497c79` |
| `D1004D38..D1004E24` | `43e3d274e663385fe5dd0eaaf7301d2e7a16e8c0768168d38303dfb5e82ac017` |
| `5E70..5F4C` | `ba7366d1a3970be1834740e6859a4d0c4ca30ee06d0efe4b941b157f3f84f666` |
| `51D4..51EC` | `206895d3e2874aeb170eef5d9bb7b1b840cebbbd7a0ebf9dd26a95f8c546420d` |

Eine weitere unabhängige Grenze liegt im nachfolgenden Helper **1FF58**. Dessen Präfix bis vor `20028` sucht mit LE32 `[State+BC]` in der ursprünglichen Tabelle `2CA28`; bei `20018` schreibt es das ausgewählte Tabellenwort nach `State+F4`. Ein Eingangswert 0 überspringt die Suche und kopiert stattdessen `State+B8` nach `State+F4`.

Die Dateianfangstabelle enthält numerisch unter anderem 58250→165, 58450→169, 58850→177 und 59050→181 dezimal, aber kein Paar 59000→180. Nach dem 72. eigentlichen Paar folgen 14 Nullpaare. Elf flüchtige RAM-Proben mit einer zusätzlichen engen ASR-Operandsemantik und einer unveränderlichen Kopie genau dieser Dateianfangsbytes zeigen: 24000/24120 wählen 1, 49000 wählt 183; 58850/59000/59050 wählen unter dieser Vorgabe jeweils 0 nach 120 Schritten und sieben Suchiterationen. Der letzte Befund erklärt sich durch die Suchobergrenze 85 dezimal und die Nullpaare hinter den geordneten Einträgen. **Das ist weder ein Abweisungserfolg noch ein belegter Originalfehler oder ein gültiger Live-Tabellenvertrag.** Die tatsächliche Initialisierung beziehungsweise ein erforderlicher geordneter Livebestand ist offen. Insbesondere darf ein erfolgreicher Builder mit Rohwert 5900000 nicht als Auswahl des Kanals 180 ausgegeben werden.

| Zusätzlich gebundener ARM-Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| `1FF58..20028` | `f0c71ee1387b5975a704f2cfe58bb76a335acf3b8ed9f2cee212de7ad8206c14` |
| `2CA28..2CCE0`, originale Tabellenbytes | `9b8ecd38e674cfe332503f99d1f96fd3c1fdc22ff1f7bd01af5d0070d477dad8` |

## Cisco-Snifferstatus: bedingter Kanalcallback und Ankündigungselement

Der PPC-Wrapper **FILE A916AC** verwendet den ursprünglichen Namen `lwapp_set_radio_sniffer_status`. Bei eigener Debugvorgabe `[0563FDD4]=0` bestehen 18 begrenzte PPC-Proben: deaktiviert endet er nach 22 Instruktionen durch den echten BLR; aktiviert erreicht er nach 26 Instruktionen einen Tailbranch nach **FILE A90B7C**. Die tatsächlichen Argumente sind Slot auf acht Bit gekürzt, Kanal auf 16 Bit gekürzt, drittes Argument 0 und viertes Argument 1. Der Stackzeiger ist zuvor wiederhergestellt. Ein TX-/ACK-/CTS-Sperrstore liegt in diesem Wrapper nicht vor.

Die nächste indirekte Kante ist enger gebunden:

- Getter `FILE 9056FC` gibt `BE32[VA04BE0308]+3E8` als Registry-Slotadresse zurück. Die Originaldatei enthält dort zunächst die Basis `047A88F0` und im Slot `047A8CD8` einen Pointer auf das Noop-BLR `FILE E49A3C`.
- Der ursprüngliche Installer `FILE 898FA8..898FB4` ersetzt den Slot durch **VA018942BC = FILE8912BC**. Zwei explorative Läufe mit verschiedenen eigenen Registrybasen führen echten Aufruf, Rückkehr und Store in acht Instruktionen aus. Weder Dateianfang noch Installfragment beweisen die spätere Livebelegung.
- Der installierte Callback liest bedingt Zustände aus DS. Über `891140` können unter passenden Vorgaben die Bytes `[DS+BC1C]`, `[DS+BC1D]`, `[DS+BC1E]` vorgemerkt werden. Ein vorhandener Callback `[DS+F0930]` bildet eine getrennte indirekte Grenze.
- `FILE 88CB48` setzt das Argumentbit 4000h in `[DS+9CDC]` zwischen Schutzaufrufen `53BCE0` und `53BC34`. Die ursprüngliche Statusausgabe bezeichnet dieses Wort als **Interface Events**; Beacon Flags stammen dagegen aus Byte `[H+12BC]`. 4000h ist deshalb kein belegtes TX-disable-Bit.
- Der Worker liest/löscht bei `8AEC0C..8AEC18` die Pendingwörter. Seine Dispatchmaske 00024000h führt über `8AED44`, `8AF1F0` und den Call bei `8AF1F8` nach `8A85F4`. Schutz-, Warte- und Benachrichtigungsoperationen wurden dabei nicht nachgespielt.

Ein späterer konkreter Datenfluss liest bei `8A7628` den vorgemerkten Kanal. Unter dem Gate `[DS+C11C]!=0` und Kanal ungleich 0 erzeugt `8A8254..8A8280` die fünf Bytes **`25 03 mode channel count`** aus BC1C/BC1D/BC1E und übergibt sie an `8889AC`. Dieser Helper führt zunächst in eine interne Elementablage, nicht unmittelbar in einen Firmwarecommand.

Der Aufbau entspricht dem standardisierten **Channel Switch Announcement IE**: Elementkennung 37 dezimal, drei Payloadbytes Mode/New Channel/Count. Diese Zuordnung ist eine Schlussfolgerung aus dem Byteaufbau und den passenden [Linux-Originaldefinitionen](https://github.com/torvalds/linux/blob/v6.12/include/linux/ieee80211.h) sowie den lokalen v7-Stellen `macMgmtMlme.c:4773..4779` und `5010`. Eine tatsächliche Cisco-On-air-Ankündigung ist damit nicht gemessen. **25h darf weder als bestätigter Firmwarecommand noch als TX-off-Steuerung behandelt werden.**

| Gebundener PPC-Dateibereich, Ende exklusiv | SHA256 |
| --- | --- |
| `A916AC..A91758` | `8c5d2df83c56ffa8c0eb1a7722fae95b75b499b2a1cb5b872318891ac8f0b5e1` |
| `898FA8..898FB8` | `45ec7c739269abe5343865d7f0ab5197cdae7323e8d5d51851055eedc943a0b8` |
| `9056FC..90570C` | `3319e47218fa300378a76d15e0fb87b17487860b8a5adffa3e4579a5f36cc9e6` |
| `8912BC..891438` | `8739eca69c046880ad60a6930bbcc14a55b9bdb6d86c9571f0322edab29bb0ba` |
| `891140..8912BC` | `4b29d2d50e484e68e30fa945aa7778ed27fd1b8187f17b42c44f7625fa980c79` |

## Externe Marvell-Kandidaten und ihre tatsächlichen Grenzen

Die v7-Quellen entsprechen weiterhin dem bereits gebundenen lokalen Archiv aus [3.316](RF-10MHZ-SOURCE.md), ZIP-SHA256 `af747559f56ac0e891442ab7943b55fe550d251d3646f27e946c4d47abfcef38`, Kommentarcommit `d87a75953857f809d5cd80ed3acd14bf9ebc39c0`. Sechs hier benutzte Dateien wurden erneut gegen ihre Inventarzeilen geprüft.

| Kandidat | Konkrete Fundstelle und Grenze |
| --- | --- |
| Getrennte RX-/TX-Masken | `hostcmd.h:659..667` benennt RX_ON=1/TX_ON=2, aber MAC_CONTROL=28h steht bei 2439 ausdrücklich unter den veralteten Commandcodes. Kein erreichbarer Sender dafür ist hier belegt. |
| `wlFwSetNoAck` | `ap8xLnxFwcmd.c:5227..5249` transportiert nur Enable nach Command 1152h. Der getrennte APIpfad `wlFun.c:598..606` heißt WMM-AckPolicy. Beides beweist keine Unterdrückung autonomer ACK-/CTS-Antworten des Cisco-MAC. |
| BSS abschalten | `wlFwSetAPBss` setzt Enable und macid im BSS-Command. Die untersuchte Stoproutine koppelt dies mit Radio- und Interruptabschaltung. Kein bestätigter RX-an/TX-aus-Zustand. |
| 10-MHz-Breitenfeld | Der vorhandene HTBANDWIDTH-Setter und W8864-Serializer erhalten den Wert 1 lokal. `wlset_freq:606..660` prüft trotzdem `domainChannelValid`. Nur 2,4-GHz-Frequenzen werden dort in Kanäle konvertiert; andere akzeptierte Eingaben sind Kanalnummern. Die ALL-Liste enthält keinen Kanal 180. Das liefert keinen bestätigten 5900-MHz-Eingang. |

Das gepinnte mwlwifi enthält zusätzlich [QuietMode](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/hif/fwcmd.c#L3539-L3566), Command 1201h mit Enable/Period/Duration/NextOffset. Der [Thermalcaller](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/thermal.c#L103-L148) berechnet eine Dutycycle-Dauer. Seine Thermalframework-Registrierung erfolgt nur für MWL8897; dort liegt auch die Defaultzuweisung von quiet_period. Jedoch existiert ein zusätzlicher [Debugfs-Schreibcaller ohne diesen Chipguard](https://github.com/kaloz/mwlwifi/blob/db97edf20fadea2617805006f5230665fadc6a8c/debugfs.c#L1246-L1279), und die Thermaldatei wird allgemein angelegt. Die frühere Aussage, sämtliche Caller seien auf 8897 beschränkt, war deshalb zu weit. Andere Initialwerte und die Firmwarewirkung auf 8864 wurden hier nicht belegt. Insbesondere fehlt ein Vertrag für durchgehend aktiven RX bei vollständig unterdrückten TX-/ACK-/CTS-Pfaden.

GitHub-Dateibindungen am genannten Commit: `debugfs.c` Git-Blob `89cecac9d441210234a2f9048451a2d7ba1c8be8`, `thermal.c` `7c59def51e7fbea9991006b5ab5ecc8d5c35464e`, `hif/fwcmd.c` `aa8df6ac7652e53fceda3845dec6db569b3fbfb3`, `hif/hostcmd.h` `8d54bc32fd10ed76007470eae8487f9128f1e732`. Dies sind Git-Blobkennungen, keine SHA256-Werte. Die hier verlinkten Zeilennummern stammen aus den vollständigen GitHub-Dateien; die Web-Textansicht entfernte Leerzeilen und lieferte abweichende Nummern.

| Frisch inventargeprüfte v7-Datei, relativ zu `mrvl_wlan_v7drv-master/wlan-v7/` | SHA256 |
| --- | --- |
| `core/incl/hostcmd.h` | `061b58a08d9cc11abfd1b1f290c907561cc6f4972764ce8cec85abc68b68af66` |
| `driver/linux/ap8xLnxFwcmd.c` | `71263a9037d910b2069f5b77a621c2eeef40014871e54a112acdf132c004c961` |
| `driver/linux/ap8xLnxApi.c` | `cb7031c4350e974c02ccaf3e6fe718d5373e6b0d45e7f5750cb2c813a0e0e2f4` |
| `core/wlsys/domain.c` | `07849922b2daf57a5551c31d083fefecf704c78357334675b930c604a33330d6` |
| `core/api/wlFun.c` | `c2d363d7e3c39df5a4c4f2c0fc6c4eac86265815ba6772c90379b85d0e87efd8` |
| `core/mgt/AP/macMgmtMlme.c` | `530e46d860653c74d89f464c4c723371e9d02027ef529c6d9305847062647aa3` |

## Nächste überprüfbare Voraussetzungen für echten Empfang

Der direkte Applypfad, die Consumer von 3015C/30164/30168 und der gültige Tabellenvertrag vor 1FF58 sind die getrennte nächste RF-Spur. Der CSA-Elementpfad kann Ankündigungsdaten erklären; er liefert keine TX-Sperre. Vor einer weitergehenden Softwarebehauptung fehlen die tatsächliche Verbindung zum geladenen Cisco-Firmwarehandler, die Semantik der betroffenen I/O-Felder und ein überprüfbarer Rücklesevertrag. Feldgleichheit zwischen v7/mwlwifi und Cisco ist dabei keine zulässige Abkürzung.

Eine spätere, gesondert autorisierte Hardwareprüfung muss RX-Aktivität und Sendeunterdrückung getrennt feststellen. Beobachtete Beacon-/Probe-Abwesenheit deckt autonome ACK-/CTS-Antworten nicht ab. Dafür braucht es entweder einen vollständig gebundenen Hardwarevertrag einschließlich wirksamer Rücklesung oder eine unabhängige RF-Prüfung mit passenden Auslösebedingungen und dokumentierter Erkennungsgrenze. Eine stille Beobachtungszeit ohne solche Auslöser beweist nur die beobachtete Zeitspanne. Tatsächliche Mittenfrequenz und PHY-Breite müssen ebenfalls unabhängig von den Softwarezahlen bestätigt werden; der physische Sampletakt bleibt eine eigene Frage.

Diese Notiz enthält keine Hardware-, COM15-, Firmware-, Neustart-, RF-Änderungs- oder Pushaktion. Historische Quellen, Belege und zentrale Statusdateien wurden für sie nicht geändert.
