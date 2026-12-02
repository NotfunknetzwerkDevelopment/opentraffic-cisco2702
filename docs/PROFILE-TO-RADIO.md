# Profilbuilder und Radio-Validator im selben Modell-RAM (3.331)

Der B0-Profilbuilder läuft durchgehend von D3028438 bis D3028694: Ratenbytes 320/1/1, Originalpaar-Bounds, Schritt 1000/Fehler 0, Templatepointer und signed16-Gain 0/10240 entstehen aus Originalinstruktionen. Ein getrennter CPU-Kontext führt anschließend die echten vier Callerinstruktionen ab D302870C aus und übergibt denselben unveränderten Record im selben eigenen RAM an den Validator. **32 Fälle, 901 Assertions und 13.184 Original-Modellschritte** bestehen; acht Positivfälle publizieren, je acht Kontrollen erreichen Diagnose 3Bh/2Bh/37h.

## Erzeugte Bytes und echte Aufrufkante

Der frühere Stand3.330 verwendete synthetische vollständige Radio-Records. Jetzt erzeugen Originalinstruktionen die relevanten Bytes selbst. Der Prefix D30283C8..8400 liest Pointer und Count aus dem eigenen W und bildet r5=D309CBE0, r8=2399999, r9=2500000 sowie r10=D309C144. Sein Eintritt und der anschließende Builderstart bleiben getrennt: Allokation und dazwischenliegende Helfer werden nicht ausgeführt. Der Host setzt nur r4=T und die ausdrücklich ausgewählte Paariteration.

Der Builder läuft ab8438 ohne eingesetzte Rückgaben durch Rate-, Bounds-, Schritt-, Template- und Gainstores. Der B0-Zweig springt bei8544 tatsächlich nach8684. T+50h erhält D309C204, T+54h=26, T+58h=D309C2D4 und T+5Ch=3. Alle78h Recordbytes und16Byte-Nachbarguards werden gegen eine separate Byteoracle geprüft. Die Builderstores werden vollständig aufgezeichnet; die unabhängige Sequenzprüfung umfasst die ersten drei Ratenstores und den begrenzten Schreibbereich. Die Originalpaarquelle ist RO gemappt; aus dem gehashten Originalstream werden keine Firmwarebytes exportiert.

Nach dem Stopp8694 beginnt ein frischer CPU-Kontext bei870C im selben unveränderten RAM. MOV r0,r4 und die zwei Ziel-Ladeinstruktionen mit BLX r3 führen wirklich nach D308DBFC; LR ist D302871C. Der Abschnitt8694..870C ist nicht ausführbar gemappt. Dort liegen weitere Recordstores und der Aufruf des unbetretenen Helfers D10046BC bei8708. Eine reale Rückkehr oder ein Erhaltungsvertrag dieses Helfers ist daher nicht bewiesen. Der neue Lauf verbindet die tatsächlichen Testbytes mit dem Validator unter dieser ausdrücklich begrenzten Voraussetzung.

Der Validator läuft mit echten Divisions-/Restaufrufen bis Loggerentry D30821C8 oder Diagnosekante D3001B14. Beide Callees bleiben unbetreten. Ganze T-/G-/Head-/Stackbytes, externe Storefolgen, Helperoperanden und Rücksprungadressen, aktiver Stackframe und tatsächliche Reads der Builderfelder werden geprüft. Es gibt keine neue ISA-Semantik und keine Änderung alter Engines.

## Fälle und Kontrollen

Auswahl1 verwendet das hohe Originalpaar, Auswahl2 das niedrige, Auswahl3 beide Paare als ausdrücklich getrennte Iterationen. Jeweils werden Boardbyte0/1 geprüft: acht Basisgruppen. Pointer/Count/B0-Revision in W und das Boardbyte sind eigene Vorgaben; eine reale Auswahl-/Kopierkette wird hier nicht neu ausgeführt.

| Variante je Basisgruppe | Eingriff | Ergebnis |
| --- | --- | --- |
| complete | Durchgehender Builder bis8694; keine T-Mutation | Acht Publikationen und Loggergrenze |
| before-gain | Builder bewusst vor8684 abgeschnitten | Acht Diagnosen3Bh wegen gleicher signed16-Startgains A5A5 |
| zero-rate | Nach vollständigem Builder explizit E@Eh=0 | Acht Diagnosen2Bh; frühe G-Stores bleiben |
| invalid-step | Nach vollständigem Builder explizit Err@24h=1000 | Acht Diagnosen37h; G-Normalisierung und Quotienten bleiben |

Die Bytes für L/TuneL/TuneR/R/Step/Err werden im Positivlauf nicht durch den Host ersetzt. Der Validator liest genau die Builderergebnisse. Negative Mutationen sind pro Fall mit Offset/Breite/Wert ausgewiesen. 32 Fälle und901 Assertions bei13184 Originalschritten enthalten diese absichtlichen Gegenfälle, keine32 gültigen RF-Konfigurationen. Die acht Basisgruppen entsprechen vier Paarvorkommen × zwei Boardwerte; einige erzeugte Records sind bytegleich.

## Nachbau und erhaltene Fehler

```powershell
node src/analysis/check_profile_to_radio_3_331.mjs ../cisco2702-main-8006 -
```

Der Originalstream muss separat vorhanden sein und wird vollständig gegen SHA256/Record-CRCs gebunden. Das zweite Argument ist ein neuer Belegpfad oder - für reine Konsolenausgabe. Bestehende Belege werden nicht überschrieben.

Der übernommene Entwurf enthielt bereits den korrekten kurzen Ratenhash; der frühere gemeldete Hashfehler ließ sich aus diesem Dateistand nicht erneut belegen. Der tatsächlich reproduzierte erste Abbruch ist der ungemappte Paarread D102F664. Weitere lesend festgestellte Entwurfsfehler waren Nullrevision statt B0, falsche Prefixregister, doppeltes Gainmapping und lediglich übernommene3.330-Ergebnisse ohne Verbrauch der Builderbytes. Der neue durchgehende B0-Lauf ersetzt diese Scheinverbindung. Ein erster neuer Lauf fand eine falsche erwartete Hexumrechnung zweier Templatepointer; die Oracle wurde von C504/C5D4 auf die durch Original-SUBs gebildeten C204/C2D4 korrigiert. Vorquellen und beide Fehlerbelege bleiben erhalten. Kein Hardwarefehler wurde daraus abgeleitet.

[Schlusslauf](../evidence/profile-to-radio-final-3.331.json) · [Korrekturen](../evidence/profile-to-radio-corrections-3.331.json) · [Fünf Reviews](../evidence/independent-review-3.331.json) · [Frische Erhaltung](../evidence/preservation-3.331.json).

Vorentwurf, reproduzierter Abbruch und erste falsche Pointeroracle bleiben separat erhalten. Alle 14 unveränderlichen 3.330-Dateien und vier historischen Dokumentversionen sind gebunden; alle 256 Exporte und 60 Gesamtcheckpoints bleiben erhalten. Fünf lesende Spezialreviews. Keine alte Engine-/C-/Imageänderung oder native AP-Ausführung. Lokale Tests ohne Netzwerk; Online-Primärrecherche weiterhin erlaubt. Kein COM15, Firmwaretransfer, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, vollständige Original-Recovery 3.299b; echter Empfang bei 5900 MHz / 10 MHz, DMA, Livebesitz und Sampletakt bleiben offen.

Nächster konkreter Analysepunkt ist der Abschnitt8694..870C und die tatsächliche Wirkung des T+72h-Helfers. Erst ein eigener Nachweis kann die aktuelle getrennte Aufrufkante enger verbinden. Rohzahlen320,4900000/5900000 und Gain0/10240 liefern weiterhin keine physische Einheit oder wirksame RF-Rücklesung.
