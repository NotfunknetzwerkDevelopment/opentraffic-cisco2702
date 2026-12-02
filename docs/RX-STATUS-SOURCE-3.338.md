# Statusslot zum Frame: Quelle, Bitfelder und nächste Grenze

Die neue begrenzte Ausführung bindet die ursprüngliche RAM-Kante von Statusslot zu Framepointer und Längenvergleich. Sie erreicht weder den vorgelagerten MMIO-Cursorread noch den folgenden Peripherieread. Geometrie, Cursor und Statusreader beginnen in **drei getrennten eigenen CPU-Kontexten**; eine fortlaufende Hardware-/DMA-Kette ist nicht ausgeführt.

Alle Originaladressen und Offsets mit Hexziffern sind hexadezimal. Der ARM-Recordstream hat SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`. Der unveränderte Hashloader prüft4.327 Records und8.653 CRCs.

## Erhaltene Adresskorrektur

Die frühere eigene Handtranskription des Reads1B118 alsA00003F0 war falsch. Die Originalwörter ergeben:

| Anker / Wort | Tatsächliche Wirkung |
| --- | --- |
|1B110 `E3A02A0A` | MOV r2,#A000h. |
|1B114 `E3482000` | MOVT r2,#8000h; r2 ist damit8000A000h. |
|1B118 `E59213F0` | LDR r1,[r2,#3F0h], effektive Adresse **8000A3F0h**. |
|1B140/1B144 `E3A0B000` / `E348B002` | Die spätere Deskriptorkonstante in r11 ist80020000h. |

Root prüfte zusätzlich unabhängig mit der vorhandenen A32RegisterHalfword-Engine die Originalinstruktionen1B110/1B114. Der nächste Read1B118 stoppte bei der Modellmeldung `Unmapped/forbidden r4 at0x8000a3f0`. Kein Peripheriezugriff wurde ausgeführt. Der [neue Korrekturbeleg](../evidence/rx-address-correction.3.338.json) bindet die numerische Dekodierung, den Hash der eigenen unabhängigen Probe und die Dokumentfassungen.

Die eingefrorene Tail-Dokumentation3.336 und damalige Reviewbelege bleiben bytegleich und enthalten ihre damalige falsche Handtranskription. Die noch nicht versiegelte337-Dokumentation wurde eng korrigiert; [ihre frühere Fassung ist erhalten](../evidence/rx-status-route-doc-before-address-correction.3.338.md.snapshot). Keine damals ausgeführte Modellkette erreichte diesen MMIO-Read. Quellbytes, Runnerverhalten und Prüfzähler dieser früheren Modelle ändern sich dadurch nicht.

## Nominal256 Slots, aber neun Indexbits

Der echte RAM-Initialisierer D1022174..D1022194 schreibt aus der eigenen Ringbasis R:

| State2E9CCh-Feld | Wert |
| --- | --- |
|+74h | R |
|+78h | R+7F8h, letzter nominaler8-Byte-Slot |
|+84h | R+800h, exklusives Ende |
|+7Ch | R, anfänglicher Consumercursor |

Drei neue Geometriefälle führen genau diese vier Originalstores mit ganzen State-/Stackoracles aus. Die vorausgehende Allokation bleibt unbetreten. Der Lauf stoppt vor D1022198 und allen nachfolgenden Peripheriestores. Hohe Originalcodebytes sind keine Bereitschaft des eigenen Minimalstarts.

Der getrennte Cursorstart1B11C erhält den Wert des **unbetretenen** Reads1B118 als eigenen Registereingang. `E7E819D1` ist `UBFX r1,r1,#19,#9`: Es extrahiert Bits19..27 und kann numerisch0..511 ergeben.1B124 bildet R+8*Index, anschließend vergleicht der Code diesen Wert mit dem Consumercursor aus State+7Ch. Bei Gleichheit endet der neue Lauf vor1C4E8, sonst nach dem ursprünglichen Setup vor1B15C.

Der Ausschnitt prüft weder Index<256 noch den Consumercursor gegen den nominalen Ringbereich. Die Fälle256/511 und ein eigener Consumerindex256 sind ausdrücklich numerische Kontrollen. Sie beweisen keinen ungültigen Livecursor oder Hardwarefehler; welche MMIO-Belegungen die Hardware tatsächlich liefert, bleibt offen. Der berechnete Producerpointer r8 wird in diesem Prefix nur verglichen und noch nicht als Slotpointer dereferenziert.

## Exakte RAM-Quelle des Statusreaders

Der dritte Start liegt bei1B15C. r4 ist ein eigener RAM-Slotpointer. Der Lauf liest:

| Anker | Read / Prüfung |
| --- | --- |
|1B15C | LE32[Slot] nach r2, also **RAM**, kein direkter MMIO-Statusread. |
|1B160/1B164 | Maske100000h im Slotwort. Ohne sie Stopp vor1C610; Slot+4 und Frame werden nicht gelesen. |
|1B168 `E7EF2252` | `UBFX r2,r2,#4,#16`: Statuslänge aus Bits4..19. |
|1B16C | LE32[Slot+4] als Framepointer nach r6. |
|1B170 | Genau LE16[Frame+60h]. Nur diese zwei Framebytes sind gemappt. |
|1B174..1B184 | Gleichheit mit Statuslänge und oberes Limit2000h. |

Bei Mismatch oder Länge>2000h stoppt das Modell vor1C524, bei Gleichheit und Länge≤2000h vor1C4F8. Der dort folgende erste weitere Read liegt bei8000A600h und bleibt unbetreten. Der getestete Ausschnitt besitzt keinen Mindestlängenguard für einen vollständigen MAC-/Cisco-Header; auch numerische Länge0 kann die letztgenannte Grenze erreichen. Keine dieser Grenzen wird als vollständige Originalframeabweisung oder gültiger Frame ausgegeben.

Geprüft werden die exakten Readfolgen, unveränderte ganze Slot-/Längen-/Stackbytes und null Stores im Statusreader. Neben80 Fällen mit nominalen Slotindizes0/255 sind zwei eigene gemappte Slotindizes256/511 ausdrücklich beschädigte numerische Eingangskontrollen; der lokale Reader besitzt keinen zusätzlichen Ringbereichsguard. Zwei ungemappte beziehungsweise ungerade Framepointer stoppen an der Modellreadabweisung bei1B170. Frühere Registerreads bleiben dabei erhalten; es gibt keine Rollbackbehauptung und keinen Original-Livefehlernachweis. Frame+54h, Body+80h und sämtliche Peripherie bleiben ungemappt. Damit ist insbesondere die physische Producerherkunft von Flag80h weiterhin offen.

## Separate UBFX-Erweiterung und Nachbau

Die neue Klasse [A32Ubfx](../src/analysis/a32_ubfx_3_338.mjs) ergänzt ausschließlich die exakte UBFX-Form. Sie prüft PC-Operanden und `lsb+width≤32`, erhält NZCV und delegiert andere Opcodes an die unveränderte Register-Halfword-/A32-Engine. Es bestehen **6.975 eigene ISA-Fälle /20.146 Assertions**, einschließlich sämtlicher gültiger LSB-/Breitenpaare, BigInt-Wertoracles, Registeraliasen, aller16 NZCV-Belegungen, PC-/Formabweisungen, falscher Predikation und Opcode-Delegation.

```powershell
node src/analysis/check_rx_status_source_3_338.mjs ..\cisco2702-main-8006 -
```

Der Originalumfang umfasst **3 Geometrie- +30 Cursor- +82 Slot- +2 Readabweisungsfälle**,696 Assertions und965 Originalschritte. Die ISA-Kontrollen werden separat ausgewiesen. [Gebundener Bericht](../evidence/rx-status-source-final.3.338.json).

| Originalbereich | SHA256 |
| --- | --- |
|1B110..1B188 exklusiv | `81c49866d2a6a1a67ace3224aab9294f4cb1db2e659df823f7d74efd0271299f` |
|D1022174..D1022198 exklusiv | `9f035857b00ac724298636ce33dc5b0bcc8209334b240371104aa4718bd7e595` |

Es gibt keine neue Hardware-, Cache-/DMA-/IRQ-, Exklusivitäts-, Raw-MAC-/FCS-, TXsafe- oder RF-Freigabe. Der neue belegte Übergang endet vor weiteren Status-/Framewritern und liefert noch keine exklusive vollständige MPDUkopie.
