# Snifferflag und ursprüngliche MAC-Operanden, 3.338

Der ursprüngliche ARM-Code verbindet das RF-Requestflag `0010h` mit einem konkreten MAC-Tabellenwert. Bei zusätzlichem Flag `0004h` wählt er für `8000A300` entweder `E0223BFF` oder `C0223BFF`. Der einzige Unterschied ist Bit 29 (`20000000h`). Das ist ein belegter Softwaredatenfluss bis zu ursprünglichen I/O-Operanden. Die Bedeutung dieses Bits, erhaltener physischer RX und die Unterdrückung von TX, Auto-ACK, CTS, Beacon oder Probe sind weiterhin offen.

## Ursprüngliche Kanten und Voraussetzungen

Die Adressen in dieser Tabelle sind ARM-Adressen oder ausdrücklich PPC-Dateioffsets. PPC-Codeadressen ergeben sich durch Addition von `01003000h`.

| Originalstelle | Belegte Wirkung |
| --- | --- |
| PPC FILE `89DA84..89DA98` | Liest BE16[DS+A9D58]. Ist `0200h` gesetzt, wird `0010h` in das vorhandene Ausgabeflagwort geodert. Bei fehlendem Statusbit bleibt das Wort erhalten; das Fragment löscht `0010h` nicht. |
| PPC FILE `91EDA0`, `89E16C..89E184` | Der installierte Drivercallback bei DS+F0898 ist VA01934420, FILE931420. Der Caller lädt den RF-Flagsparameter r6 aus seinem Stackwort+14. Diese Verbindung ist hier statisch verfolgt; der neue Schlusslauf führt diese größeren PPC-Fragmente nicht aus. |
| PPC FILE `931478..931488` | Bei Currentstate&0900 kann der Driver Flag0080 entfernen. Die verwendete Maske erhält Flag0010. Der Querycall889C70 und der Transport bleiben unbetreten. |
| Frühere 3.317-Kante | Der ursprüngliche Requestpacker legt die niedrigen 16 Flagbits in LE16[Request+8] ab. Der ARM-Handler speichert sie bei5D68 nach303D8. Der neue Runner wiederholt diese getrennten früheren Fragmente nicht und behauptet keinen fortlaufenden Host/ARM-Lauf. |
| ARM `1A938..1A948` | Liest LE16[303D8] und prüft zuerst Flag0004. Ohne dieses Flag verzweigt der neue Nachbau bis1A97C und stoppt dort vor der anderen Auswahl. Flag0010 wird auf diesem Zweig nicht geprüft. |
| ARM `1A94C..1A95C` | Bei gesetztem Flag0004 wird LE16[2E9CC+4B4] auf100h gesetzt. Dieses numerische Feld wird auch im separat untersuchten RX-Routing gelesen;100h allein ist kein physischer Empfangsbeweis. |
| ARM `1A960..1A974` | Prüft Flag0010 im noch erhaltenen ursprünglichen Flagregister r3. Mit Flag0010 bleibt r4=2C874−18h=2C85C; ohne Flag0010 wird r4 wieder2C874. |
| ARM `1AA4C..1AA60` | Beide Auswahlfälle bereiten r0=80h, r1=1Fh, r2=1Ah vor und rufen den echten Maskenhelper43B4 auf. |
| ARM `43B4→1F894` | Der neue Lauf führt beide wirklichen Calls aus und hält vor Read1F8A0 mit AdresseA0004200. Es wird kein I/O-Wert oder Helferrücklauf eingesetzt. |
| ARM `1AC18..1AC38` | Drei Paare von LDR-Instruktionen entnehmen Adressen/Werte aus der ausgewählten Tabelle und bereiten drei ursprüngliche STR vor. Die neuen getrennten Nachbaueinstiege stoppen jeweils vor dem ersten STR ihres Abschnitts. |

Die Tabellen umfassen jeweils drei Adress-/Wertpaare:

| Voraussetzung im ausgewählten Zweig | Tabellenadresse | Operand8000A46C | Operand8000A470 | Operand8000A300 |
| --- | --- | --- | --- | --- |
| Flag0004 gesetzt, Flag0010 gesetzt | `2C85C` | `00000000` | `00000000` | `E0223BFF` |
| Flag0004 gesetzt, Flag0010 gelöscht | `2C874` | `00000000` | `00000000` | `C0223BFF` |

Der Maskenhelper erreicht eine frühere I/O-Grenze als diese Tabellenstores. Die Tabelle wurde daher nicht über einen erfundenen Rücklauf dieses Helpers erreicht: Die drei LDR-Präfixe beginnen ausdrücklich separat mit dem zuvor beobachteten Tabellenpointer. Zwischenzustände nach tatsächlichem I/O werden nicht behauptet.

Eine erste private Interpretation des Registryblocks nach89DA98 wurde korrigiert: Die Callbacks89DB40 erhalten das Interfaceobjekt aus[r24+780].89DAE4 überschreibt r28 vor dem Call; der ursprüngliche Ausgabeflagpointer wird ihnen dort nicht direkt übergeben. Getter904EAC liefert[VA04BE0308]+10h; ein direkter registrierter Callback ist FILEA2E03C. Untersuchte Fragmente und diese statischen Verbindungen ersetzen keinen vollständigen Rücklaufbeweis des größeren Builders89D8F0.

## Nachbau und überprüfte Grenzen

```powershell
node src/analysis/check_sniffer_mac_control_3_338.mjs ../cisco2702-main-8006 C:/Users/cler/Cisco2702-Analysis/Unpacked/main-xx-payload -
```

Der Runner prüft185 Fälle mit1218 Assertions und3873 ursprünglichen Modellschritten:35 PPC-Maskenfälle,144 ARM-Selektorfälle und sechs getrennte Tabellenpräfixe. Die ARM-Fälle verwenden48 unterschiedliche Flagwörter einschließlich einzelner Bits, Flagkombinationen undFFFF sowie drei Anfangswerte des Routingfelds. Ganze Flag-/Mode-/Stackbytes und Guards, genaue Read-/Storefolgen, wirkliche BLX-Links und aktive Frames werden geprüft. Alle Originalbereiche sind hashgebunden; zusätzliche Anker prüfen die Flagmasken und die unbetretenen I/O-Instruktionen.

Keine I/O-Adresse wird als RAM gemappt. Zusätzliche Fehlversuche bestätigen, dass die erste Readinstruktion1F8A0 und die drei einzelnen Tabellen-STR bei1AC20/1AC2C/1AC38 vor einem vollendeten Zugriff abbrechen. Die alten CPU-Engines sind unverändert.

Die erste eigene Oracle erwartete nach1F898 versehentlich auch r0 um1000h erhöht. Das OriginalwortE2803A01 schreibt r3. Korrigiert wurde nur der Vergleich auf r0=28000080h; r3 bleibt vor dem ReadA0004200. Erstquelle und Fehlerbeschreibung liegen unverändert in `evidence/sniffer-mac-initial-source.3.338.txt` und `evidence/sniffer-mac-correction.3.338.json`. Der Schlusslauf bindet beide Dateien mit ihren Hashes.

Der ARM-Recordstream hat SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`; der PPC-Payload `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Der Runner exportiert keine vollständigen Originalbereiche. Der Schlussbeleg ist `evidence/sniffer-mac-final.3.338.json`.

## Noch offene Funktion

Der neue kleinste konkrete Kandidat ist Bit29 des ursprünglichen8000A300-Operanden. Die untersuchte öffentliche [v7-Quelle](https://github.com/DrakiaXYZ/mrvl_wlan_v7drv/blob/d87a75953857f809d5cd80ed3acd14bf9ebc39c0/wlan-v7/core/mgt/STA/mlmeApiSta.c#L2031) enthält RX_CORE-Bitnamen für andere Bits, bindet diesen Cisco-Unterschied jedoch nicht an einen vollständigen W8864-Autoresponse-Vertrag. Ein gleichnamiger Modus oder ein gemeinsamer Zahlenwert ersetzt diese Bindung nicht.

Als nächste unabhängige Softwareprüfung bleiben weitere ursprüngliche Reader/Writer von8000A300, der Maskenhelper für Registerindex80h und die Bedingungen für Flag0004. Ohne zutreffende Bitsemantik und einen vollständigen Vertrag aller Sendepfade kann auch der konkrete Sniffer-Operand keine Empfangsfreigabe begründen. Für einen späteren physischen Nachweis bleiben unter anderem adressierte RX-Stimuli für Auto-ACK/CTS und die getrennte Beacon-/Probe-/Host-TX-Beobachtung nötig; diese Notiz erteilt keine Hardwarefreigabe.

Keine Hardware, COM15, privaten Zugriffsmittel, Firmware-/RF-Änderung, Installation, Neustart oder Push. Neue Arbeitsmittel liegen ausschließlich im Projekt; eingefrorene333–337-Dateien bleiben unverändert.
