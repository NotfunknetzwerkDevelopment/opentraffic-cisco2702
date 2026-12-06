# Ursprünglicher Snifferpfad: bedingter Framevertrag

Der eigene RAM-Test führt den ursprünglichen Headerhelfer einschließlich der zuvor offenen Descriptorabfrage vollständig aus. Ein zweiter Lauf verbindet den Caller ab FILE8EF174 über Headerrekonstruktion, Vierbyteergänzung und echten Registry-BCTRL bis zum **unbetretenen** Sniffercallback9EA5DC. Das belegt eine numerisch bestimmte Softwareübergabe unter eigenen Eingabevorgaben. **Eine unveränderte Raw-MPDU, eine bestätigte FCS oder eine sichere echte Capturekopie sind weiterhin nicht bewiesen.**

Alle FILE-Adressen und Offsets sind hexadezimal, Fallzahlen und Schrittzähler dezimal. Original-PPC: 44.866.296 Byte, SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`; Codebias01003000. Die eingefrorenen 3.333-Dateien bleiben unverändert.

## Aufgelöste Descriptorabfrage

1A0CF50 ruft wirklich994388 auf. Dieser lädt nach dem Getter996420 das Wort bei **057E0530+7**, also aus einer ungeraden Adresse, und ruft anschließend9963FC auf. Die Wrapper9CF918/9CF8F8 erreichen im gepinnten Original die Blätter9B5CC4/9B5CCC: jeweils `LI r3,0; BLR`. Die Modellläufe führen diese Originalinstruktionen und sämtliche nötigen Rücksprünge aus; es gibt keinen eingesetzten Helferrückgabewert. Die Originalblätter werden damit nicht als emulierte Sperren oder Garantie realer Konkurrenzfreiheit beschrieben.

Mit Context A, Descriptorwort V und Runtimefeld F=`[A+A9CFCh]` ergibt der ursprüngliche Helfer:

```text
A == 0                         → 0
A != 0 und F != 0             → 1
A != 0 und F == 0             → 1 genau für höchstes Byte von V = 10h oder 11h
```

24 eigene Fälle prüfen die vollständige Funktion einschließlich Context0 und Randwerten des höchsten Descriptorbytes. Descriptor und Override sind eigene RAM-Vorgaben; ihre Werte am realen2702 wurden hier nicht gemessen. Ein ungerader Modellread ist keine native Alignmentmessung.

## Bedingte Headerrekonstruktion

Der Originalhelfer8E622C erhält P, den getrennten Headerpointer, Context und ein Ergebnisbyte für die Headerlänge. Die Modelle beginnen mit dem untersuchten Abstand Header=D+62h und Body=D+80h. Daraus wird keine feste30-Byte-MAC-Länge abgeleitet.

| Eingabezweig | Tatsächliche Originalrechnung im geprüften Umfang |
| --- | --- |
| Data: erstes Headerbyte &0Ch =8 | Basis24 Byte; bei den beiden niedrigen Bits des zweiten Bytes =3: Basis30 Byte. |
| Data und Descriptorpredicate1, Metadaten+2Ch Bit20000h nicht gesetzt | Zwei zusätzliche Softwarebytes. Später Body−2=`Metadaten+27h`, Body−1=0. |
| Allgemeiner Zweig, geprüft mit FC00h/80h | Header24 Byte. |
| Geprüfte direkte Kontrollzweige B4h/C4h/D4h | P+24h wird der getrennte Headerpointer, P+48h wird16/10/10; Ergebnisbyte0. |

Bei den kopierenden Zweigen wird P+48h um die gewählte Länge erhöht. Nach numerischen Bereichsprüfungen kopieren Originalhalbwortschleifen vorwärts beziehungsweise rückwärts den Header vor den bisherigen Body. P+24h und Metadaten+40h werden auf den erzeugten Anfang gesetzt; P+34h bleibt in diesem Helfer erhalten. Vorhandene Bodybytes bleiben in den geprüften eigenen Fällen bytegleich. Bei Basis30 plus zwei Softwarebytes kann die ursprüngliche Kopierschleife zunächst auch die ersten beiden Bodybytes lesen; die eingefügten Bytes ersetzen anschließend deren Kopien vor dem Body. Das ist kein Beleg einer eigenständigen festen32-Byte-Headerablage.

199 eigene Headerfälle prüfen ganze P-/Metadaten-/Backingbytes samt Guards, erhaltene nichtflüchtige Register, echte Rückläufe, genaue Halbwortstorefolgen und genau die bedingten Byteinsertionsstores. Zwei ausdrücklich beschädigte numerische Zustände scheitern vor der Headerkopie. Frühere P+48h-/Ergebnisbyte-Stores bleiben dabei erhalten; ein Fehler ist kein Rollback. Controlrückläufe und synthetische Längen werden nicht als vollständige gültige Funkframes ausgegeben.

Die zwei Softwarebytes und das Descriptorpredicate liefern einen konkreten ursprünglichen Umformungsvertrag. Ihre Beschreibung als ursprüngliches QoS-/HT-Feld oder als vollständige Wiederherstellung des OTA-Headers braucht zusätzliche Herkunftsbelege.

Der ursprüngliche Datareader konkretisiert den getrennten Body: FILE8EE0D4 prüft dessen aktuelles erstes Halfword auf AAAAh; nach einer Längengrenze prüfen FILE8EE124..8EE138 das Wort an Body+2 auf03000000h beziehungsweise030000F8h. FILE8EE13C liest dann EtherType bei Body+6. Das bindet einen konkreten LLC/SNAP-Zweig am Body nach möglichem vorgelagerten Präfix. Es beschreibt weder alle Image8006-Formate noch eine vollständige MPDU oder einen Ethernetheader ab D+80h.

Metadaten+2Ch werden im untersuchten Prozessor direkt bei FILE8EDE40 und FILE8EEF28 aus r27 geschrieben. Eine konkrete Quelle von Bit20000h liegt bei FILE8EF2D8: `ORIS r27,r27,0016h`. Davor stehen unter anderem ein Vergleich des EtherTypeworts an Body+6 mit CCCDh sowie weitere Adress-, Längen- und Bytebedingungen. Dieser Protokollzweig ist noch nicht als durchgehende gültige Sniffer-Eingangskette ausgeführt; er zeigt aber, weshalb Bit20000h nicht pauschal als QoS- oder HT-Formatkennung bezeichnet werden darf.

## Übergabe an den ursprünglichen Callback

Ein eigener Registrierungsblock9E6BF0..9E6C00 belegt den eigenen Registry-Slot über den wirklichen Getter90550C mit VA019ED5DC. Danach beginnt je Fall **ein CPU-Kontext bei8EF174** und führt ohne Hostmutation der Modellbytes aus:

```text
8EF184 → 8E622C → echte Rückkehr
8EF194 → 1A0CF50 → vollständige Descriptorcallee-Rückkehr
8EF1C0 → 1DF7D90 → tatsächliche Vierbytekopie → Rückkehr
8EF1D0 → 90550C → Registry-Slot
8EF1E4 → BCTRL → 9EA5DC, erste Calleeinstruktion unbetreten
```

Am Stopp sind r4=P, r3=der eigene Interfacewert und LR=VA018F21E8. P+24h/P+48h bestimmen die vollständig geprüfte eigene numerische Spanne. Die letzten vier Bytes stammen tatsächlich aus Metadaten+22h..25h; für diese Übergabetests wurden sie ausdrücklich als eigene Werte DEADBEEF vorgegeben. Alle64 Fälle prüfen ganze Backing-/P-/Metadatenbytes und reale Source-Reads. Die Sniffer- und DS-/Typevorbedingungen **vor8EF174** sind nicht durch diesen Start bewiesen.

Ein wesentlicher Pointervorbehalt bleibt: Der bedingte Store8EF1A8 verwendet den **erhaltenen Caller-r25**, nicht automatisch den neuen P+24h. Er setzt dort Bit80h. Eigene Fälle mit unterschiedlichen Zeigern sind numerische Eingangskontrollen; sie werden nicht als gültige Live-Frameinvarianten ausgegeben. Die erste eigene Oracle verwechselte diese Adressen; Erstquelle und Korrektur bleiben separat erhalten. Vor einer Interpretation als Raw-MPDU müssen die tatsächlich gültigen Pointer-/Metadatenrelationen des gesamten vorgelagerten Pfades gebunden werden.

## Herkunft der vier Trailerbytes

Der zuvor gebundene Headerpacker liefert für den separaten Callee91D470 eine Parameterkopie. Dessen eigene zehn Modellfälle zeigen zwei verschiedene Storeverträge:

| BE16 bei Parameter+1Fh | Änderungen bei Metadaten+22h..25h |
| --- | --- |
| Bitmaske3000h nicht0 | Alle vier Bytes werden aus Parameter+Eh/+Fh/+10h/+11h geschrieben; im vorherigen Headerpacker entsprechen diese D+14h/+15h/+16h/+18h. |
| Bitmaske3000h =0 | Nur22h/23h werden aus Parameter+1Fh/+20h geschrieben, entsprechend D+56h/+57h;24h/25h bleiben erhaltene alte Metadatenbytes. |

Die genaue Vierbyteherkunft ist deshalb nicht allein aus diesem Callee zu folgern. Weitere Initialisierer oder Callbacks können die erhaltenen Felder vorher gesetzt haben; ebenso müssen die tatsächlich vorkommenden Snifferzweige und D-Feldwerte gebunden werden. Die untersuchten Instruktionen berechnen oder prüfen keine FCS. Die spätere Vierbyte-Memcpy beweist nur ihre Übernahme, nicht ihre Bedeutung oder Integrität.

## Reproduktion und nächste Grenze

```powershell
node src/analysis/check_sniffer_header_3_334.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
node src/analysis/check_sniffer_handoff_3_334.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
```

- Header-/Descriptor-/Trailerprüfung:24+199+10 Fälle,2.118 Assertions,63.261 Originalschritte. [Bericht](../evidence/sniffer-header-final.3.334.json).
- Callerübergabe:64 Fälle,718 Assertions,30.856 Originalschritte einschließlich separater Registrybelegung. [Bericht](../evidence/sniffer-handoff-final.3.334.json).

Beide Runner hashen das gesamte Original, die kleinen Codebereiche und die eigenen Quellen. Sie überschreiben keine vorhandenen Belege. Die anfängliche falsche Anzahl von Descriptorabfragen nach einem frühen Guard und die falsche FC80-Zielerwartung sind samt Erstquellen erhalten. Alle neuen Schritte bleiben ohne Hardware, Netzwerk, private Zugriffsmittel oder Push.

Der nächste Formatnachweis muss die gültigen vorgelagerten Snifferzustände, den Writer von Metadaten+2Ch Bit20000h sowie die vollständige Herkunft von22h..25h binden. Danach braucht eine vollständige synchrone Capturekopie einen begründeten Besitz- und Sichtbarkeitsvertrag am Callbackeintritt: P-/Backing-Lebensdauer, mögliche fremde Schreiber, Cache-/DMA-Completion und Grenzen der gesamten Quelle. Eine Referenzzahl, identische Token oder der ursprüngliche Paket-/Headroomhelfer genügen dafür nicht. Dieser Stand legt **noch keine eigene vollständige Capturekopie** an und öffnet keinen Raw-/FCS-/RF-Exportgate.
