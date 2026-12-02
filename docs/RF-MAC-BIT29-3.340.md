# MAC8000A300: Bit29 und konkrete Nachweisgrenze, 3.340

Bit29 von8000A300 bleibt ohne belegte physische Bedeutung. Die ursprüngliche Snifferkette setzt einen entsprechenden Tabellenoperanden, aber die zusätzlich untersuchten Writer zeigen: Einige Routinen erhalten dieses Bit, andere überschreiben es mit einem festen Nullwert. Weder ein stabiler Livezustand noch ein RX-erhaltener Global-TX-Sperrvertrag folgt aus dem Operand allein.

## Tatsächlich gebundene Writer

Der neue eigene Runner prüft ausschließlich benannte Originalfragmente. Sämtliche MMIO-Ziele bleiben ungemappt. Postread-Fragmente beginnen separat mit synthetischen Registereingängen hinter einem unbetretenen ursprünglichen MMIOread.

| Originalfragment | Numerische Wirkung auf8000A300 | Bit29 |
| --- | --- | --- |
|1AC68..1AC78 | Lädt festen StoreoperandC0221B66. Lauf stoppt vorSTR1AC78. |0 |
|D10086E4..86F0, getrennt86F4..86FC | Reales CMP r0,0 vor erstem Read; der separate Suffix setzt oder löscht ausschließlich Bit3. | Erhalten |
|D1004424..4434, getrennt4438..444C | Nur bei r6&4 wird der Read vorbereitet. Bei zusätzlich gesetztem Bit3 des synthetischen Readworts folgt der feste StoreoperandC0221B6E. |0 im Storeoperand |
|D1008958..8960 |OR80002642h in einen eigenen hypothetischen Readwert. | Erhalten |
|D1008968..896C |BIC00800000h, also nur Bit23 löschen. | Erhalten |
|1ACEC..1ACF0 |OR00500000h, Bits20/22 setzen. | Erhalten |
|1AD54..1AD58 |BIC00500000h, Bits20/22 löschen. | Erhalten |

Der größere bedingte Defaultwriter beginnt beiD10041DC. Die ursprünglichen WörterD10041E8/EC/F0 laden r6 ausLE32[D10315F8+264h], alsoD103185C. Das bindet die Herkunft des Guardregisters statisch. Die vorausgehende Timer-/Zustands-/Helferkette und deren Liveerreichbarkeit sind nicht ausgeführt; r6 ist im begrenzten Runner ein eigener Registereingang. Flag0004 an dieser Stelle ist **nicht als dasselbe Feld wie das RF-Requestflag0004 aus3.338 bewiesen**.

Bei den fünf untersuchten ursprünglichen Adress-/Werttabellen lautet der dritte Zieloperand jeweils8000A300:

| Tabelle | Storeoperand | Bit29 |
| --- | --- | --- |
|2C814 |C0221B6E |0 |
|2C82C |C0221B6E |0 |
|2C844 |C0721B6E |0 |
|2C85C |E0223BFF |1 |
|2C874 |C0223BFF |0 |

Die beiden letzten Tabellen sind die in3.338 gebundene Snifferauswahl. Die anderen Default-/RMW-Writer erlauben keine Behauptung, Bit29 bleibe nach einer Auswahl dauerhaft gesetzt. Umgekehrt beweist ein möglicher späterer Clearoperand noch nicht, dass er im Sniffer-Livebetrieb tatsächlich geschrieben wird.

Der endliche zusätzliche Scan direkter A300-Offsetzugriffe und bekannter Literaltabellen fand außerdem Bit3-Prüfungen bei4ED8 und1C650 sowie temporäres Löschen/Zurückspeichern des alten A300-Worts im Abschnitt1A430..1A54C. Diese Stellen wurden statisch gelesen und nicht als weitere vollständige Funktionen ausgeführt. In den untersuchten Stellen wurde keine Symbol-/Labelbindung für Bit29 gefunden. Der Scan ist kein vollständiger Aliasbeweis über die Firmware.

## Nachbau und Fehlererhaltung

```powershell
node src/analysis/check_mac_a300_writers_3_340.mjs ../cisco2702-main-8006 -
```

81 Fälle mit412 Assertions und177 Originalschritten bestehen. Dazu gehören Guard0004/Bit3-Grenzen, Ein-/Ausgabe-Bit29, andere gesetzte Bits und die fünf statischen Tabellenpaare. Originalbereiche und zusätzliche Anker, genaue Stop-PCs, Operanden, Flags und fehlgeschlagene I/O-Zugriffe sind geprüft. Ein konditional falscher STR wird tatsächlich übersprungen; ein aktiver STR bleibt vor dem ungemappten Zugriff stehen. Kein I/Oread oder I/Owrite wird vollendet.

Der erste eigene Runner stoppte auch vor einem konditional falschen STR, obwohl seine Oracle bereits den echten Skip nach4450 erwartete. Die Schleife wurde korrigiert: Nur bei falscher CPU-Bedingung wird diese Instruktion übersprungen; der aktive Store bleibt blockiert. Alte CPU-Engines und Originalwörter wurden nicht geändert. Erstquelle und Erklärung bleiben in `evidence/mac-a300-writers-initial-source.3.340.txt` und `evidence/mac-a300-writers-correction.3.340.json` erhalten.

Der Schlussbeleg ist `evidence/mac-a300-writers-final.3.340.json`. Quelle ist der bekannte ARM-Recordstream mit SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Der Beleg enthält die Bereichshashes und eigenen Quellhashes; keine vollständigen Firmwarebereiche werden exportiert.3.338/3.339 bleiben unverändert.

## Geprüfte Primärquellen und konkrete Dokumentationslücke

Die öffentliche [NXP-Produktseite88W8864](https://www.nxp.com/products/wireless-connectivity/wi-fi-plus-bluetooth-plus-802-15-4/88w8864:88W8864) bietet bei der aktuellen Prüfung ein öffentliches Dokument an: das zweiseitige [Fact Sheet285842FS Rev0](https://www.nxp.com/docs/en/fact-sheet/88W8864-FACT-SHEET.pdf). Dort stehen Produkteigenschaften, aber keine Beschreibung von8000A300, Bit29 oder eines RX-erhaltenen Global-TX-Gates. Diese Beobachtung betrifft die veröffentlichte Produktseite; sie behauptet nicht, dass keine detailliertere Dokumentation existiert.

Die gebundene [v7-QuellemlmeApiSta.c:2031..2046](https://github.com/DrakiaXYZ/mrvl_wlan_v7drv/blob/d87a75953857f809d5cd80ed3acd14bf9ebc39c0/wlan-v7/core/mgt/STA/mlmeApiSta.c#L2031) nennt RX_CORE-Bits0..12,14 und21; Bit3 heißt dortRX_CORE_RxEn. Der untersuchte Definitionssatz enthält keinen Bit29-Namen. Die Datei hat85570 Byte/SHA256 `2e961ec5a463cb62b55a0fd1702fa09af4bdf91e57d3dcd65c32f27f1a8574a1`. Die parallelen Definitionen in [macMgmtMlme.c:410..422](https://github.com/DrakiaXYZ/mrvl_wlan_v7drv/blob/d87a75953857f809d5cd80ed3acd14bf9ebc39c0/wlan-v7/core/mgt/AP/macMgmtMlme.c#L410) enden ebenfalls unterhalb29; Datei209933 Byte/SHA256 `530e46d860653c74d89f464c4c723371e9d02027ef529c6d9305847062647aa3`. Die gleichartige niedrige Bitstruktur ist ein Vergleich, keine bewiesene Übertragung sämtlicher Registerrollen auf Cisco/W8864.

Die [NXP-Supportantwort zu8864/8964](https://community.nxp.com/t5/Wi-Fi-Bluetooth-802-15-4/Firmware-of-88W8864-and-88W8964/m-p/1765732?profile.language=en) verweist auf offizielle Treiber-/Firmware-Repositories. Die Antwort enthält keine Registerbitbeschreibung. Die neu geprüften Quellen liefern somit keinen belastbaren Bit29-Vertrag. Bereits verworfene NoAck-/Quiet-Ansätze werden nicht erneut als Lösung behandelt.

Es fehlen konkret:

1. Eine für diese W8864-/Cisco-Implementierung zutreffende Definition von8000A300 Bit29 einschließlich Polarität, Schreib-/Lesesemantik, Wechselwirkung mit Bit3 und Geltungsbereich für automatische ACK-, BlockACK- und CTS-Antworten.
2. Ein vollständiger Vertrag der unabhängigen Sendepfade: Hostdaten-/Management-TX, Beacon-Generator, Probeantworten und automatische MAC-Antworten. Eine mögliche Einzelbitdefinition für Auto-ACK würde diese anderen Pfade noch nicht abdecken.
3. Die Live-/Reihenfolgebindung, dass der gewünschte Zustand nach allen ursprünglichen Default-/RMW-Writern tatsächlich erhalten bleibt und RX weiter funktioniert. Die neue numerische ClearkanteD100444C macht diese Frage ausdrücklich erforderlich.

Ohne passende vollständige Dokumentation bleibt ein unabhängiger physischer Nachweis nötig: erhaltene adressierte RX-Funktion sowie ausbleibende automatische Antworten und jede getrennte aktive Sendeklasse unter passenden Stimuli. Das ist eine Beschreibung der Nachweislücke, kein ausgeführter Versuch oder Hardwareauftrag. Keine COM15-, Geräte-, Firmware-, RF-, Neustart- oder Pushaktion wurde vorgenommen; neue Dateien liegen ausschließlich im Projekt.
