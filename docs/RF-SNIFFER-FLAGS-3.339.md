# Ursprünglicher Producer für Snifferflags, 3.339

Der vorgelagerte PPC-Builder erzeugt im untersuchten Abschnitt für den Status0200h beide RF-Requestbits0014h. Damit ist die Voraussetzung0004h des ARM-MAC-Selektors aus3.338 an einen konkreten ursprünglichen Producer angeschlossen. Das beweist weiterhin keine physische Sendeunterdrückung.

## Durchgehender Originalabschnitt

Der separate CPU-Einstieg liegt bei PPC FILE89DA44. Früherer Kanallookup, Selectorwahl und Helferaufrufe im größeren Builder89D8F0 bleiben unbetreten. Die Register r28/r29 und das Callerbit r23 sowie Currentstate, Konfigurationswort und Global sind eigene RAM-Voraussetzungen. Die Originalinstruktionen laufen anschließend kontinuierlich bis vor FILE89DA9C oder89DD28; kein Call oder Rückgabewert wird ersetzt.

| Bedingung im Original | Nächster Abschnitt |
| --- | --- |
| Word[DS+AA96C]&80h gesetzt | Unmittelbar89DA68, OR0004h. |
| Sonst Currentstate[DS+A9D58]&1100h gleich0100h | Nebenpfad89DD74 liest Word[056401F4]. Null führt89DA68 aus; Nichtnull führt zurück zur Prüfung0200h bei89DA60. |
| Sonst Currentstate&0200h gesetzt |89DA68, OR0004h. |
| Sonst | Stopp vor89DD28; dessen weiterer Builderpfad ist unbetreten. |

Der gemeinsame OR-Abschnitt schreibt bei89DA74 Flag0004h. Ist r23 nichtnull, setzt89DA80 zusätzlich0100h.89DA84 liest den Currentstate erneut und89DA98 setzt bei0200h zusätzlich0010h. Alle vorhandenen Flagbits bleiben erhalten. Die beiden Statusreads sind getrennte Originalreads; ein gleichbleibender eigener RAMwert ist Voraussetzung, keine Behauptung über konkurrierende Liveänderungen.

Für die geprüften Currentstates mit0200h führt jede Kombination aus Konfigurationsguard, konditionalem Global und Callerbit zum gemeinsamen OR-Pfad. Andere Zustände können ebenfalls0004h setzen. **Flag0004h ist deshalb nicht gleichbedeutend mit Snifferstatus.** Bei einem späteren laufenden ARM-Selektor entsprechen diese beiden ursprünglichen Bits der Voraussetzung0004h und der Tabellenauswahl0010h des getrennten3.338-Nachweises.

## Nachbau

```powershell
node src/analysis/check_sniffer_flag_builder_3_339.mjs C:/Users/cler/Cisco2702-Analysis/Unpacked/main-xx-payload -
```

216 Fälle mit1955 Assertions und3306 ursprünglichen Modellschritten bestehen. Geprüft werden neun Statusmuster, zwei Konfigurationswörter, Null/Nichtnull des Globals, Callerbit0/1 und drei ursprüngliche Flagwörter. Ganze Quell-/Ausgabebytes samt Guards, genaue Storefolge, der bedingte Globalread, unveränderte Pointer/SP/LR/XER und jeder betretene PC sind geprüft. Die erste Prüfung bestand; es gab keine Änderung an alten CPU-Engines oder3.338-Dateien.

| Originalbereich, Ende exklusiv | SHA256 |
| --- | --- |
| PPC FILE89DA44..89DA9C | `740495de88bcc8c341420145212f74ef189c793c6b99d4a39b323965a4395f73` |
| PPC FILE89DD74..89DD88 | `d6f15482911d5cc350f3d28ed84bd7945f8cab1479447d1a4adb93e5cefa79e0` |

Die gesamte PPC-Quelle hat SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Der Schlussbeleg `evidence/sniffer-flag-builder-final.3.339.json` bindet die eigenen Modellquellen und die zusätzlichen ursprünglichen Instruktionsanker.

## Unabhängig verworfener TX-Kandidat

Das ursprüngliche Label `drop_sniffer_disable:` bei PPC FILE21ED510 ist kein belegtes RF-TX-Gate. Der Formatter bei9DE148 verwendet diesen Text mit dem Zähler[VA057E6EA8+61C]. Der zugehörige Inkrementierer9EAA74..80 ist über9EA6B8 erreichbar, wenn[VA057E6EA8+6A8+20dez*slot] null ist. Die Basis ist in beiden Funktionen durch ihre tatsächlichen LIS/ADDI-Paare gebunden; der Slot kommt aus Byte[Aufruferobjekt+A7].

Der Registrycallback9DF0F4 speichert das Sniffer-Exportenable in genau diesem Feld: Basis+6A0+20dez*slot, dann+8. Der Dropzweig ist damit ein bedingter Hostpaket-/Exportpfad. Der spätere Paketaufbau und seine Weiterleitungsaufrufe wurden hier nur statisch verfolgt. Weder der Zählername noch dieser Enable-Guard belegen Radio-TX-, Auto-ACK-, CTS- oder Beacon-Sperren.

| Zusätzlich statisch gelesener Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| FILE9DE138..9DE158, Zähler/Textargumente | `fa745e6ace97b7eb60799538504dc89719ae6d9609c16a1fc65663a7c9c1b32c` |
| FILE9EA69C..9EA6BC, Enable-Guard | `c0a2030d4d0cf6d6d628d959745f645189966691d15fc137fee76dae2aa0ccf5` |
| FILE9EAA74..9EAA88, Zähler/Callgrenze | `ca99bc8f431d6336756177efa6b3f42dfa1037479ef4faeb5b8acda71559254e` |
| FILE9DF0F4..9DF144, Exportkonfiguration | `00ce5f665e96dc9a3b94b940fc09e6d15e6096d1cf7baebce66e9ee943ee7ccc` |

Die übrige Softwareprüfung von8000A300 ergab im begrenzten Scan ursprüngliche Bit3-Gates und mehrere Read/Modify/Write-Kandidaten, aber keinen neu gebundenen Reader, der Bit29 als vollständiges TX-/Autoresponse-Gate erklärt. Das ist eine negative Suchbeobachtung, keine vollständige Alias-/Hardwareanalyse. Die konkrete Bitsemantik und unabhängige Sendepfade bleiben die nächste Funktionsgrenze.

Keine Hardware, COM15, Devicewrites, privaten Zugangsskripte/Rohlogs, Firmwareübertragung, RF-Änderung, Installation, Neustart oder Push. Sämtliche neuen Arbeitsmittel liegen im Projekt; alte Checkpoints und3.338 bleiben unverändert.
