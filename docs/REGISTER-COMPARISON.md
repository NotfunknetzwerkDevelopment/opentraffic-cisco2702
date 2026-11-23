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

Eine ausdrücklich hypothetische Bitrechnung unter gewöhnlicher stabiler RW-Semantik gleicht mit den bekannten Originalmasken vier Werte rechnerisch an. Bei `80002040` bleibt Bit 7 offen. Tatsächlich liest der Originalcode jeden Zwischenwert frisch; Semantik, Seiteneffekte, Geräteübergänge und andere Schreiber sind nicht bewiesen. Die Rechnung erlaubt keine ungeprüfte Initialisierung. [Bitrechnung und Grenzen](../evidence/compare-bit-algebra-3.201.json).

Im Originalbetrieb wurden außerdem sechs Tabellenwörter gelesen. Sie passen zum statischen Builder und ergeben unter dessen TTBCR0-/Identitätsannahmen identische Sektionen, auch für `d1032028`. Die Abfragen sind virtuelle `local`-LDRs, keine unabhängigen physischen Tabellenlesungen. Stock-SCTLR/TTBCR wurden nicht direkt gelesen. Der belegte spätere Original-MMU-Aufruf liegt nach der hohen Nullfüllung; frühere indirekte Wege sind nicht vollständig geklärt. Ein reines MMU-Mappingproblem ist damit als Ursache des eigenen Hängers nicht belegt. [Originalreferenz](../evidence/stock-init-and-table-reference-3.201.json).

Keine unbekannten Originalinitialisierungswrites oder eigene MMU-Aktivierung wurden hinzugefügt. Der eigene SRAM-Dienst akzeptiert weiterhin ausschließlich seinen verlinkten Musterpuffer. Es gibt noch keine RF-Initialisierung, Empfangs-DMA oder echten Samples.
