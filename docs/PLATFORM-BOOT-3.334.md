# Plattformstart: Resourcevertrag, SoC-Revision und FMan-Code

Lesender Arbeitsbefund 3.334 vom 2. Dezember 2026. Keine Originalinstruktion wurde auf Hardware ausgefuehrt; keine 3.333-Datei geaendert. Alle folgenden FILE-Adressen und Feldoffsets sind hexadezimal. Die genaue native SoC-/PHY-Bestueckung bleibt unbestaetigt. Die bekannte eigene UART-Ausgabe bleibt der einzige nativ nachgewiesene eigene Ausgabepfad.

## Gebundener lokaler Ursprung

PPC-Originalpayload: 44.866.296 Byte, SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`, vor jeder Exploration erneut geprueft. Das Original und seine eingebetteten Codearrays werden nicht exportiert. Abgeleitete Originalbereiche, Ende exklusiv:

| Bedeutung | FILE-Bereich | SHA256 |
| --- | --- | --- |
| Wortleser | `1EDFE80..1EDFE88` | `474c3fd73345c4c0369d4d4c73bbcc3acdb406666e538d21a0dbf50078b69210` |
| SoC-Info-Getter | `1EE07C8..1EE0958` | `8d9ca7f8b034b4945f295e6c9bb3f69a6b4afd4449132edf4024883df4fc06c0` |
| Resourcesuche | `1EE01E4..1EE0230` | `580d9072b31ca4053f3a2308db0b921c97af8adec4c2f8565af8bc6509db4db0` |
| Objektkonstruktor | `1EE0958..1EE0B3C` | `ee2378f7b1ef58c24c3a012b7e17e8646d41585b26f836abff83a7ebcf5d0268` |
| Resource-Wrapperpraefix | `1EE0B3C..1EE0D20` | `8e886d9fb2db5c735641d07d847ad7f4e97a14836848badff875020ccf35b7e1` |
| FMan-Codeauswahl | `1E6EC2C..1E6ED9C` | `add962fd27d5fd2b42492de6d49ae2e19795eb99c7de8f6aef6f9b00adbc4d96` |
| PHY-Helferpraefix | `1EDDA1C..1EDDB94` | `47a2a223e8a350f68cf7dac4ed2419e57a6b889cc54434299559d71796924026` |

Die Bereiche sind statisch gelesen und arithmetisch dekodiert, keine neuen vollstaendigen PPC-Modelltests. Grenzen des untersuchten Ausschnitts sind keine Behauptung ueber alle Originalcaller oder andere Boardpfade.

## Woher die SoC-Registeradresse stammt

Der Wrapper `1EE0B3C` konstruiert einen eigenen Resourcevertrag. `LIS r16,E000h` bei `1EE0B68` bildet `E0000000`. Die Stackentry bei `SP+148` erhaelt Typ 6, Attribut `10h`, Basis `E0000000` und die Spanne `00200000`. Belegte Stores liegen bei `1EE0CB8`, `1EE0CE4`, `1EE0CE8`, `1EE0CEC` und `1EE0CF0`. `1EE0D1C` ruft den Konstruktor `1EE0958` mit dem erzeugten Vertrag auf. Der Wrapper selbst wird bei `1E717A4` direkt aufgerufen; weitere vorgelagerte Boardauswahl bleibt offen.

Der Konstruktor kopiert die Eingabe und sucht ueber `1EE01E4` eine Resource mit Typ 6 und Attribut `10h`. Die Suche verwendet 20 Positionen mit Stride `18h`; eine leere Laengenpaarung wird uebersprungen. `1EE0A98..1EE0AB0` bildet `24*Index`, liest die Basis bei `Obj+3C+24*Index` und speichert sie nach `Obj+112C`. Die Basis kommt in diesem Pfad somit aus einer originalen festen Resourcetabelle, nicht aus einer nachgewiesenen EEPROM-Lektuere und nicht aus der bekannten UART-Adresse.

Der Info-Getter `1EE07C8` liest zuerst `Obj+20`. Bei Nichtnull wird der Registerread uebersprungen und ein festes Softwareprofil mit P1023-Text und Revision 1.0 ausgegeben. Bei Null laedt `1EE07EC` die Resourcebasis, `1EE07F0` addiert `000E0000` und `1EE07F4` ruft `1EDFE80`. Dessen Worte `806300A4 / 4E800020` lesen `[r3+A4]` und kehren zurueck. Unter dem gebundenen Resourcevertrag lautet die tatsaechlich berechnete Originaladresse deshalb **E00E00A4**. Sie wurde nicht gelesen oder als neue Hardwareprobe freigegeben.

Der weitere Getter vergleicht konkrete Woerter, darunter `80F60010/11` und `80FE0010/11`, und bildet P1023-Revisionsangaben. Ein weiterer Zweig verwendet den Text `SC1023` bei FILE `259227C`. Es ist keine reine Ableitung aus PVR `8021h` und weiterhin kein nativ gemessener SVR-Wert.

## Woher der FMan-Code stammt

`1E6EC5C` ruft denselben Info-Getter mit dem Objekt aus Globaladresse `05643084` auf. Die anschliessende Auswahl liest die ausgegebenen Revisionshalbwoerter: Major 1 und Minor 0 beziehungsweise 1 waehlen zwei fest eingebettete Originalarrays. Die Diagnose-Stringreferenzen sind durch LIS/ADDI bei `1E6ECFC/1E6ED04`, `1E6ED68/1E6ED6C` und `1E6ECB4/1E6ECB8` gebunden.

| Auswahl | Numerische Originalquelle | Bytezahl | SHA256 |
| --- | --- | --- | --- |
| R1.1 | VA `04BD3F5C`, FILE `2ABC7BC` | 22.512 | `d7facd29f1b82a373a77e8c1a89698650cc71e1fcfa1d3c005ff9cd652692055` |
| R1.0 | VA `04BD974C`, FILE `2AC1FAC` | 21.812 | `4ea9ecc58d8aedeeb7871b4565b67729ea24b469bd7e26dd0f0a2fbe7a1507c9` |

Die Auswahl speichert Laenge und Zeiger in ein Ausgabetupel. Auch der nicht unterstuetzte Revisionspfad kehrt mit Zahlenwert 0 zurueck, ohne diese Erfolgstupelstores. **Rueckgabewert 0 allein ist daher kein Ladeerfolg.** Der Caller bei `1E71054` verwendet das Tupel im weiteren FMan-Konfigurationspfad. Die Originalcodequelle ist hier ein Softwarearray; aus der Auswahl folgt weder dessen Laden noch ein aktueller laufender Microcodestand.

Im getrennten FMan-Initialisierungsausschnitt `1E5D680..1E5D7C8` sind Stores ueber einen dynamischen Registerzeiger, Warte-/Readbackvergleiche gegen Codewoerter und ein anschliessender Ready-Store sichtbar. `1E5DD28..1E5DD78` bindet eine Write-/Readbackfehlerdiagnose. Deren Abhaengigkeiten und reale Register-/Ladezustandswerte bleiben offen; die Schleifen wurden nicht nachgespielt. Der Text bei FILE `2585318` behandelt alten geladenen FMan-Code als Fehler. Er beweist keinen gegenwaertigen Fehler am AP.

## PHY-/MDIO-Grenze

Der Helfer ab `1EDDA1C` bezieht seine Zugriffsfunktionen aus Aufrufargumenten/Stack und verwendet indirekte CTR-Aufrufe. Im Praefix werden unter anderem Registerindizes 2 und 3 angefordert und die erhaltenen Halbwoerter kombiniert. Bei `1EDDB90` folgt bereits ein weiterer indirekter Aufruf mit Registerindex 0 und Operand `8000h`, anschliessend weitere Konfigurationslogik. Dies ist deshalb **kein nachgewiesen rein lesender Bestandsaufnahmehelfer**. Konkretes Callbackziel, Cisco-PHY-Modell, PHY-Adresse, Interface und aktueller Linkzustand sind noch nicht gebunden. Es wurde kein EEPROM-Ursprung dieser Werte bewiesen.

## Gepinnte offene Treibergrundlage

Offizielles U-Boot **v2013.10**, annotiertes Tagobjekt `2d65a6b5a3f069ea92ee33c1c925d79610af12d0`, zeigt auf Commit **183acb700378a8cfc5d50a01a65de93fb2c24586**. Tag und folgende Dateien wurden ueber den GitHub-Connector frisch gelesen; dies ist eine Inhalts-/Gitobjektbindung, keine eigenstaendige Signaturpruefung.

| Datei im gepinnten Commit | Git-Blob-SHA1 |
| --- | --- |
| [drivers/net/fm/p1023.c](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/p1023.c) | `0eaad0f45d1e442f2295dea5c15c3082b447f91c` |
| [drivers/net/fm/eth.c](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/eth.c) | `cb099cd84962fa7ba09da632683c1fd8622466ff` |
| [drivers/net/fm/fm.c](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/fm.c) | `bca20b3330361690e1aed72d7386b5a6ae3b24a5` |
| [board/freescale/p1023rdb/p1023rdb.c](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/board/freescale/p1023rdb/p1023rdb.c) | `b52b09206996b2c617f2a48454c58f404aa903b7` |
| [include/configs/P1023RDB.h](https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/include/configs/P1023RDB.h) | `cd6d20c7294331918cece483db3cc3e824ee7d85` |

Der historische Independent-Mode-Treiber besitzt eigene RX-/TX-Deskriptoren. Seine Snoop-/Adressannahmen muessen vor einer Portierung an das eigene Boot-/DMA-Modell gebunden werden. Die Referenzboardkonfiguration verwendet Pinmux-Setup, MDIO/PHYLIB, zwei PHY-Adressen und NOR-basierten FMan-Code; diese Werte sind keine Cisco-Boarddaten. Die Open-Source-Treiberlizenz und eine separate Microcode-Binaerlizenz ersetzen keine Erlaubnis zur Verteilung eingebetteter Cisco-Codearrays.

## Naechste minimale Softwarevoraussetzung

Zuerst sind die Original-Resource-/MMIO-Adressen und das PHY-Callbackziel als begrenztes Boardprofil mit explizitem unbekanntem Livezustand zu trennen. Ein eigener **reiner Microcode-Inputpruefer** kann dann vor jedem Hardwaretreiber bekannte Bloblaengen/-Hashes, passende Revision und das Format eines ausdruecklich ausgewaehlten Inputs pruefen. U-Boot `fm.c:107..192` bietet fuer oeffentlich bezogene QE/FMan-Container Magic-, Versions-, Groessen- und CRC-Pruefungen; die hier gefundenen rohen Originalarrays sind nicht automatisch solche Container.

Dieser vorbereitende Baustein kann ohne MMIO gebaut und getestet werden. Der Ethernet-Treiber selbst benoetigt weiterhin bestaetigte PHY-/Clock-/Pinmux-/Cache-/DMA-/Resetvoraussetzungen und eine gesonderte spaetere Hardwarefreigabe. Weder installierbarer Ethernetbetrieb noch RF-Empfang ist aus den statischen Befunden abgeleitet.
