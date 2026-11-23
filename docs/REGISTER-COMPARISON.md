# Fester Registervergleich

Die eigene Diagnose liest nach dem bewährten Kontext- und SRAM-Test fünf zusätzliche, fest einkompilierte Adressen. Jede Leseoperation veröffentlicht vorher Adresse und PRE-Signatur, danach den normalen Ergebniswert. Der Host akzeptiert nur kohärente Signatur-/Datenpaare, bestätigt jede Normalzeile und liest das ACK zurück. Ein abschließendes `CMP1`-Cookie gehört zur vollständigen Prüfung.

| Adresse | Eigener Resetkontext | Originalbetrieb |
| --- | --- | --- |
| `80002030` | `00040c14` | `00041e74` |
| `80002040` | `00022c2f` | `00000caf` |
| `f0000300` | `00030003` | `00030002` |
| `f000031c` | `0203333e` | `0207733e` |
| `f0000320` | `00019000` | `00019000` |

Alle fünf Ergebnisse und das Cookie wurden nativ bestätigt: Status 0, sechs zusätzliche ACK-Readbacks, letzte Stufe 68. PRE war im erfolgreichen Lauf zu kurz sichtbar und wurde nicht beobachtet. Die Modelle prüfen gesondert Hänger, Aborts, ACK-Probleme, legitime `ffffffff`-Daten und einen falschen Cookie. `done` allein beweist keinen Erfolg, weil es vor der ACK-Prüfung wächst. [Nativer Beleg](../evidence/native-init-compare-3.201.json).

Eine ausdrücklich hypothetische Bitrechnung unter gewöhnlicher stabiler RW-Semantik gleicht mit den bekannten Originalmasken vier Werte rechnerisch an. Im Prüfstand 3.202 blieb bei `80002040` Bit 7 offen. Tatsächlich liest der Originalcode jeden Zwischenwert frisch; Semantik, Seiteneffekte, Geräteübergänge und andere Schreiber sind nicht bewiesen. Die Rechnung erlaubt keine ungeprüfte Initialisierung. [Bitrechnung und Grenzen](../evidence/compare-bit-algebra-3.201.json).

Im Originalbetrieb wurden außerdem sechs Tabellenwörter gelesen. Sie passen zum statischen Builder und ergeben unter dessen TTBCR0-/Identitätsannahmen identische Sektionen, auch für `d1032028`. Die Abfragen sind virtuelle `local`-LDRs, keine unabhängigen physischen Tabellenlesungen. Stock-SCTLR/TTBCR wurden nicht direkt gelesen. Der belegte spätere Original-MMU-Aufruf liegt nach der hohen Nullfüllung; frühere indirekte Wege sind nicht vollständig geklärt. Ein reines MMU-Mappingproblem ist damit als Ursache des eigenen Hängers nicht belegt. [Originalreferenz](../evidence/stock-init-and-table-reference-3.201.json).

Keine unbekannten Originalinitialisierungswrites oder eigene MMU-Aktivierung wurden hinzugefügt. Der eigene SRAM-Dienst akzeptiert weiterhin ausschließlich seinen verlinkten Musterpuffer. Es gibt noch keine RF-Initialisierung, Empfangs-DMA oder echten Samples.

## Statische Ergänzung 3.203

Ein weiterer Originalzugriff liest `80002040` bei `1d988`, ORRt den frischen Wert mit `80` bei `1d98c` und schreibt ihn bei `1d990` zurück. Der lokale Startup-Pfad `ff8 → 1da30 → 1da48 → 1d980` ist statisch belegt. Damit passt auch der fünfte Wert in der ausdrücklich hypothetischen stabilen RW-Rechnung. [Anker und Grenzen](../evidence/late-bit7-writer-3.203.json).

Dieser Call liegt nach der hohen Nullfüllung und dem späteren MMU-Setup. Er allein kann deshalb die Voraussetzung der früheren Nullfüllung nicht beweisen. Die reale Ausführung und Wirkung wurden nicht gemessen. Benachbarte Bit-7-Stores an `80002048` sind getrennt; dynamische Adresspfade und weitere indirekte Aufrufe bleiben offen. Keine zusätzlichen Hardwarezugriffe oder Initialisierungswrites wurden vorgenommen.

## Früherer Initialisierungspfad: Stand 3.215

Der nächste eigene Test liest eine andere feste Adressliste; der Ablauf mit fünf Ergebnissen, CMP1 und 68 Gesamt-ACKs bleibt gleich.

| Adresse | Eigener Reset | Originalbetrieb |
| --- | --- | --- |
| `80002024` | `00000000` | `0f000000` |
| `80002028` | `0a0a0a0a` | `f0f0f0f0` |
| `8000202c` | `0a0a0a0a` | `f0f0f0f0` |
| `80002048` | `0102383f` | `012e383f` |
| `80002030` | `00040c14` | `00041e74` |

Der statische Originalpfad schreibt vor dem hohen Nullfill unter anderem `80002024=0f000000`, `28/2c=f0f0f0f0`. BFI verdoppelt dabei den 16-Bit-Wert F0F0. Vier STRH-Zugriffe auf B0000a00/a04/a0c/a08 und ein frischer RMW auf 80002048 gehören ebenfalls zu diesem Pfad. Ihre Funktionen sind weiterhin unbekannt; keine dieser Writes wurde in die eigene Firmware kopiert. [Trace](../evidence/prefill-path-3.205.json), [native Messung](../evidence/native-prefill-compare-3.214.json).

Die erste hohe Nullfüllung verwendet STRB. Die frühere eigene Blockade betraf LDR eines Worts. Kein kausaler Beleg für ECC, Zugriffsbreite oder Schreiben-vor-Lesen liegt vor. D1/D3-Daten lassen sich nicht durch einfaches Anhängen an den Initialstrom laden, weil dessen Adressfilter sie überspringt. Dafür wären ein begründeter eigener Datenpfad und weitere Prüfung nötig.

## Byte-/Wortvergleich: Stand 3.225

Geplante feste Folge: LDRB aus0 als Kontrolle, LDRB ausd1032028, LDR aus derselben Adresse, LDRB ausd103047c, LDR aus0 als Kontrolle, CMP1-Cookie. Sie ergänzt ausschließlich Lesezugriffe; keine Store- oder MMU-Schreibziele ändern sich.

Nativ erschien die niedrige Bytekontrolle `0e` korrekt auf Stufe62. Vor Stufe63 persistierte die passende PRE-Signatur mit d1032028; ein Normalergebnis blieb innerhalb der Hostgrenze aus. Status `-704`, eine bestätigte Probe, insgesamt63ACKs. Die späteren Probes und der Cookie sind nicht bestätigt. [Teilbefund](../evidence/native-width-probe-3.224.json).

Der Bytewechsel allein reicht in diesem eigenen Kontext somit noch nicht für ein Ergebnis. Timeout erklärt keine Ursache und liefert keinen DFSR oder Bus-/PC-Trace. Schreiben-vor-Lesen, ECC, Bankbereitschaft und frühe Registerfunktionen bleiben getrennte offene Fragen. Der Host beendete den Test begrenzt; Originalbetrieb und Portschluss wurden vollständig restauriert und nachgeprüft.
