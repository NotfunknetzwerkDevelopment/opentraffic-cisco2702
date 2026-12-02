# Ursprüngliche Rohfrequenzrechnung bis zur I/O-Grenze – 3.335

Der ursprüngliche Caller `1F140` führt jetzt im eigenen RAM drei tatsächliche Aufrufe von `D101E188` einschließlich Rückkehr aus. Für den Rohwert **59000**, `State+C0=1` und die unten genannten eigenen Voraussetzungen entstehen der ganzzahlige Zwischenwert **49** und die beiden fraktionellen Wörter **349526 / 0**. Der bedingte weitere Pfad erreicht den ersten gesperrten Store nach `A00100A4` mit Datenwert 49. **Es wird kein Hardwarestore ausgeführt.** Eine Einheit des Eingabefelds, eine physische LO-Frequenz und eine wirksame Kanalbreite sind damit nicht bewiesen.

Die [Tabellenuntersuchung 3.334](RF-TABLE-INIT-3.334.md) und [Arbeitsnotiz 3.333](RF-PATH-NOTES.md) bleiben unverändert. Dort war der hohe Rechenhelper noch eine ausdrückliche Ausführungsgrenze. Der neue [Caller-Runner](../src/analysis/check_rf_numerics_3_335.mjs) verwendet die separate enge [A32RadioMath-Erweiterung](../src/analysis/a32_radio_math_3_335.mjs). Er ersetzt keine Helferrückgabe und startet die CPU innerhalb eines Falls nicht neu.

## Geschlossener numerischer Datenfluss

Der ARM-Recordstream ist vollständig hash- und CRC-geprüft, SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Alle Adressen sind hexadezimal; Rechenwerte in diesem Abschnitt sind dezimal.

Bei `State+BC != 0` nimmt der ursprüngliche Code dessen niedrige 16 Bit. Er liest auf diesem Pfad weder `State+B8` noch `State+F4`. Für 124536 entsteht deshalb dieselbe Rechnung wie für 59000; das ist eine Trunkierungsbeobachtung und kein zugelassener RF-Eingangsbereich. Auch der nichtnullige Wert 65536 nimmt diesen Pfad und wird anschließend auf 0 gekürzt.

Die vier ursprünglichen Headerhalbwörter ab `2CA28` sind jeweils 400. Der Runner gibt einen eigenen gültigen Clockcache mit Index 0 oder 1 vor. Für `State+C0=1` wird der gelesene Koeffizient auf 800 verdoppelt. Der tatsächliche Aufrufweg für 59000 ist:

| Echter Call und Rückkehr | Signed64-Zähler | Signed64-Nenner | Tatsächlicher Quotient | Tatsächlicher Rest |
| --- | --- | --- | --- | --- |
| `1F22C → D101E188 → 1F230` | 1888000 | 800 | 2360 | 0 |
| `1F238 → D101E188 → 1F23C` | 2360 | 3 | 786 | 2 |
| `1F2A0 → D101E188 → 1F2A4` | 13421772800 | 2400 | 5592405 | 800 |

Die Rundung vor dem dritten Call erzeugt 49. Die anschließende signed64-Rundung und der ursprüngliche bedingte Lowword-Inkrement erzeugen die Wörter 349526 / 0. Bei `1F314` wird der echte Schreibhelper `1DFD4` mit `r0=A29h`, `r1=49` und `LR=1F318` aufgerufen. Beim Call bleiben 24 Byte Callerframe aktiv. Die fraktionellen Wörter sind an dieser Grenze als Rechenergebnis beobachtet; ein späterer Registertransfer dieser Wörter wurde nicht ausgeführt.

`D101E188` liefert hier den Quotienten in r0/r1 und den Rest in r2/r3. Sein Wrapper reserviert einen echten Restpuffer auf dem Stack. Der Callee `D101E234` berechnet den Rest aus ursprünglicher Multiplikation und Subtraktion; die normalen 32-Bit-Teilungsblätter werden über die ursprünglichen Veneers tatsächlich aufgerufen. Jede Rückkehr prüft den ursprünglichen Rücksprung, denselben SP und erhaltene r4..r11. Die skalare BigInt-Referenz dient ausschließlich als Oracle; sie schreibt weder Ergebnisregister noch Modell-RAM.

## Drei ausdrücklich verschiedene Voraussetzungen und Grenzen

| Eigene Vorgabe | Tatsächlich erreichte Grenze | Enge Bedeutung |
| --- | --- | --- |
| Gültiger Clockcache, Routeflag `2F070` ungemappt | `1DFF0`, Read aus `2F070` | Drei Rechnungen und echter Schreibhelpercall geschlossen; unbekannter weiterer RAMzustand |
| Gültiger Clockcache, eigenes Routeflag 1 | `1E16C`, Wort `E7831107`, Store nach `A00100A4` | Echter Rechen-/Adressbildungspfad bis vor den ersten gesperrten I/O-Store |
| Gültiger Clockcache, eigenes Routeflag 0 | `1DBE0`, BLX zum Thumbziel `26BA5` | Ursprünglicher Objekt-/Sperrhelfer ist zusätzliche Grenze; keine eingesetzte Rückgabe |
| Ungültiger Clockcache | `1F1B4`, Read aus `80002000` | Die Rechnung benötigt zuerst einen Hardwareclockread; kein Helferaufruf erreicht |

Die acht Basispointer `2CA00..2CA20` sind **ursprüngliche Recordbytes**, keine angenommenen Laufzeitpointer. `LE32[2CA10]=A0010000`; `r7=29h` ergibt beim ursprünglichen STR mit LSL 2 die Adresse `A00100A4`. Für 59000 / Bandvorgabe 1 stoppt dieser Lauf nach 1242 Instruktionen. Die Registerfunktion hinter diesem Index und dessen physische Wirkung bleiben offen.

Für das Routeflag gibt es jetzt konkrete ursprüngliche Writer: `20C30` schreibt 0, `20E48` schreibt 1. Die zugehörige Funktion ab `20C0C` enthält bereits vor dem ersten Flagstore einen Read aus `800002B0` bei `20C18` und einen Store bei `20C20`. Vor dem abschließenden Flagstore folgen weitere Registerzugriffe und Warteschleifen, darunter `20E10 → 1FD3C` bis zu nichtnulligem Rückgabewert. Diese Initialisierung wurde **nicht** ausgeführt. Der gesetzte Flagzustand ist deshalb eine bedingte eigene Vorgabe und kein nachgewiesener Livezustand oder RF-Bereitschaftsstatus.

Ebenso ist der Clockcache keine gemessene Oszillatorkonfiguration. Sein ursprünglicher Cachemisszweig liest `80002000`; der ursprüngliche weitere Code gewinnt daraus einen Index. Der Runner prüft die Rechenfolgen ausdrücklich unter vorgegebenem Cacheinhalt.

## Umfang und reproduzierbarer Beleg

Der [Schlussbeleg](../evidence/rf-numerics-final.3.335.json) besteht mit **84 Fällen, 2633 Assertions und 90164 Original-Modellschritten**. 246 tatsächliche signed64-Aufrufe kehren zurück. Die 80 Hauptfälle kombinieren zehn nichtnullige Rohwerte, zwei Bandvorgaben, zwei Clockcacheindizes und die unbekannte beziehungsweise eigene gesetzte Route. Dazu kommen zwei Route-0- und zwei Cachemissfälle.

40 Fälle erreichen den gesperrten I/O-Store, 40 das unbekannte RAMflag, zwei das Thumbziel und zwei den Clockread. Negative fraktionelle Zähler und die Low16-Trunkierung sind enthalten. State und Clockcache bleiben bytegleich, die einzigen abgeschlossenen Stores liegen auf dem eigenen Stack, Stackguards bleiben erhalten. Es gibt kein MMIO-Mapping, keinen abgeschlossenen MMIO-Zugriff und keinen vollständigen Caller-Funktionsrücklauf.

```powershell
node src/analysis/check_rf_numerics_3_335.mjs ../cisco2702-main-8006 -
```

Ein neuer Belegpfad muss im Projekt liegen und darf noch nicht existieren. Der Schlussbeleg bindet alle Modellabhängigkeiten sowie acht Originalbereiche und 15 zusätzliche Caller-/Grenzanker. Seine SHA256 ist `53bc5c4b851ef734e3f35d00d33b7aaa95ceafc13cb306fe3fa0b39560db6b3a`; der Runner hat SHA256 `5b909d7888a080a05394069b3020f3984b0435e3c3d2cc7a471db0310be834b7`.

## Zusätzliche konkrete AutoACK-Statusspur aus v7

Die gebundene öffentliche [v7-Quelle `ap8xLnxFwcmd.c:353..380`](https://github.com/DrakiaXYZ/mrvl_wlan_v7drv/blob/d87a75953857f809d5cd80ed3acd14bf9ebc39c0/wlan-v7/driver/linux/ap8xLnxFwcmd.c#L353) enthält `wlFwGetAddrtable`. Sie verwendet `GET_STAT=0014h` mit `macid=1` und interpretiert den Antwortbereich ab `TxRetrySuccesses` als zehn Datenbankadressen, eine Legacyadresse und 21 MBSS-Adressen. Die Kommentare zu den beiden letzten Feldern ordnen ihnen ausdrücklich MAC-ACK-Antworten zu. Das ist ein konkreter zusätzlicher Statuskandidat für den Adressfilter der automatischen Antworten.

Separat sendet `wlFwRemoveMacAddr` ab Zeile 2303 `DEL_MAC_ADDR=0206h` für eine einzelne Adresse; ein ursprünglicher Hostcaller steht im MAC-Clone-Pfad bei `ap8xLnxApi.c:4941`. Es wurde kein solcher Command ausgeführt. Weder das Entfernen einer Adresse noch eine hypothetisch leere Tabelle belegen alle ACK-/CTS-Sperren oder erhaltenen RX. Eine identische Cisco-ABI ist nicht bewiesen.

Die lokale Datei ist frisch gegen das Quelleninventar geprüft: 218682 Byte, SHA256 `71263a9037d910b2069f5b77a621c2eeef40014871e54a112acdf132c004c961`; das öffentliche Gitblob am gebundenen Commit ist `276e11d3ac68a308a2dc1bfbf9fe02c8ffad6abe`. Die [öffentliche NXP-Produktdokumentation](https://www.nxp.com/products/wireless-connectivity/wi-fi-plus-bluetooth-plus-802-15-4/88w8864%3A88W8864) und ihr [Fact Sheet](https://www.nxp.com/docs/en/fact-sheet/88W8864-FACT-SHEET.pdf) liefern keinen untersuchten vollständigen Vertrag für alle TX-, AutoACK-, CTS-, Beacon- und Probe-Sperren. Die vorher verworfenen QuietMode-/NoAck-/BSS-Stop-Kandidaten werden durch diese Statusspur nicht aufgewertet.

Ohne einen vollständigen Hardwaregate-Vertrag mit zutreffender Implementierung oder unabhängigen RF-Nachweis bleiben sämtliche Sendepfade offen. Für automatische Antworten gehört zu einem späteren Nachweis auch passender adressierter Empfangsstimulus; bloße Hostqueue-Leere, ein gesetzter Modus oder ausbleibender Verkehr ersetzen ihn nicht. Diese Notiz erteilt keine Hardwarefreigabe.

Keine Hardware, COM15, Firmwareübertragung, Neustart-, RF-Änderung oder Pushaktion. Keine Originalfirmwarebytes exportiert; neue private Proben liegen ausschließlich unter `private/work` im Projekt.
