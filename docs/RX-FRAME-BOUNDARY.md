# Grenze zwischen RX-Header und Body

Die untersuchten Originalinstruktionen unterscheiden im normalen Image8006 einen separaten Headerzeiger `D+62h` und einen Bodyzeiger `D+80h`. **Eine reine Kopie ab D+80h darf deshalb nicht als vollständige IEEE-802.11-MPDU deklariert werden.** Die folgenden Aussagen stammen aus statischen Originalankern beziehungsweise dem ausdrücklich synthetischen RAM-Modell; sie beschreiben keine gemessenen Funkbytes.

Alle FILE-Adressen und Feldoffsets sind hexadezimal. PPC-Codebias: `01003000`; Datenbias: `021177A0`. Das separat vorhandene Original hat 44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`.

| Quelle / Ziel | Beleg im ausgeführten beziehungsweise statisch gebundenen Abschnitt |
| --- | --- |
| D+60h | Zwei Wirebytes; `LHZ` bei FILE929DB0 lädt zunächst den BE16-Zahlenwert, der anschließende Code vertauscht die Bytes ausdrücklich. |
| D+62h | Bei FILE929D04 numerisch gebildet; FILE929DD0 speichert diesen Zeiger nach `Metadaten+40h`. |
| D+80h | FILE929CFC bildet diesen getrennten Zeiger; FILE929DD4/929DD8 speichern ihn nach P+34h/P+24h. |
| P+48h | FILE929E00/929E04 speichern normal `(wire_length-80h) modulo 2^16`. Sondermarker ECECECEC beziehungsweise 0000ECEC führen zu `wire_length-8` beziehungsweise `wire_length`, jeweils modulo 2^16. |

Zwischen den beiden Zeigern liegen genau 30 Byte. Das belegt einen festen Ablageabstand, **keine allgemeine tatsächliche MAC-Headerlänge von 30 Byte**. Padding, variable Adressfelder, QoS/HT-Erweiterungen, Entschlüsselung, weitere Firmwareumformungen und FCS-Verbleib sind damit nicht geklärt. Insbesondere wird kein zusammengesetztes Rohpaket aus D+62h und D+80h erzeugt.

## Tatsächlicher nachfolgender Reader

Der einzige gefundene direkte BL nach FILE8EDD10 steht bei FILE8F21B0 (`4BFFBB61`). Dessen unmittelbare Argumentvorbereitung übergibt P in r4 und den Metadatenzeiger in r5. Der Reader übernimmt sie nach r24 beziehungsweise r26. FILE8EDDA0 (`833A0040`) liest dann `Metadaten+40h` nach r25. FILE8EDDA8 (`88190000`) liest **dessen** erstes Byte, nicht das erste Byte aus P+24h.

FILE8EDDB4 (`5413073A`) maskiert dieses Byte mit 0Ch, FILE8EDDB8 (`5412063A`) mit FCh. Weitere Zweige vergleichen unter anderem 80h bei FILE8EDE5C, 8 bei FILE8EDF24 und 4 bei FILE8EDF54. Diese konkreten Type-/Subtype-Muster stützen die Interpretation des **separaten D+62h-Headers** als 802.11-MAC-Header. Sie liefern keinen FCS-Vertrag und keinen Vollständigkeitsbeweis für D+80h.

Vor dem Reader lädt der Wrapper bei FILE8F2220 den Callback aus `[r28+7A8h]`, führt bei FILE8F2230 einen BCTRL aus und übernimmt dessen nichtnulligen Rückgabewert als P. Die ursprüngliche Registrierung bei FILE91ECF8 schreibt den bekannten Consumer VA0192CBCC in ein Objektfeld +7A8h. Die Verbindung setzt den passenden unveränderten Runtimecallback voraus; spätere Änderungen sind nicht ausgeschlossen. Nach der Rückgabe folgen im Wrapper numerische Puffer-/Längenprüfungen bei FILE8F214C..8F2178. Ein noch unbetretener Aufruf bei FILE8F2198 liegt vor dem direkten Readercall.

Der spätere Verarbeitungsaufruf FILE8EE044 und die anschließende Freigabe FILE8EE04C sind in den bisherigen Lebensdauerbelegen getrennt beschrieben. Sie werden durch diese statische Verbindung nicht nachträglich zu einem sicheren Capturehook. Trackingfreigabe, Paketreferenz und Zeigererhaltung ersetzen keinen Schutz der Backingbytes oder Cache-/DMA-Sichtbarkeit.

Ein zusätzlicher kleiner eigener Modelllauf führte die sieben Originalinstruktionen FILE8EDDA0..8EDDBC mit allen 256 möglichen ersten Headerbytes aus. Ergebnis: Pointer aus Metadaten+40h, Type=`byte & 0Ch`, Type/Subtype=`byte & FCh`; der Body blieb vollständig ungemappt. Das bestätigt den Reader, nicht die Gültigkeit aller 256 Werte als reale Frames. Dieser Kontrolllauf ist kein weiterer Checkpoint und führt den umgebenden Consumer nicht aus.

## Originaler Zweig zum Sniffercallback

Der hier verfolgte Zweig setzt unter anderem Metadaten+Ch Bit80h voraus; FILE8EDF90/8EDF94 grenzen ihn gegen einen anderen Bodypfad ab. FILE8EDFC4/8EDFC8 lesen und testen danach Bit0200h bei `Context+A9D58h`. Der effektive Offset berücksichtigt das signierte LHZ-Immediate 9D58h und die vorherige Basisbildung `Context+B0000h`. Bei gesetztem Bit geht der Code nach FILE8EF14C. Das ist eine Software-Routingbedingung, kein Nachweis passiver RF-Konfiguration.

Der tatsächliche Call FILE8EF184 führt nach **8E622C**, mit Context, P, separatem Headerpointer und einem eigenen Ergebnisbyte für die Headerlänge. Die dortigen Originalzweige wählen zunächst 24 Byte für den allgemeinen MAC-Header. Im Datenzweig werden anhand der beiden niedrigen Bits des zweiten Headerbytes 24 oder 30 Byte gewählt; Kontrollzweige besitzen unter anderem 10- und 16-Byte-Wege. Eine weitere, noch nicht vollständig gebundene Bedingung über 1A0CF50 und `Metadaten+2Ch` kann zwei Byte ergänzen. Deshalb sind QoS-/HT- und Originalformatgarantien noch offen.

Elf zusätzliche kleine eigene RAM-Kontrollen führen genau diesen Originalhelfer aus: Für erste Headerbytes 08h/88h und jeweils vier DS-Bitkombinationen werden vor dem ersten unbetretenen Call1A0CF50 tatsächlich 24/24/24/30 Byte gewählt; der Rest der Funktion wird dabei nicht übersprungen. Die Kontrollbytes B4h/C4h/D4h erreichen echte Rückläufe mit P+24h=separatem Header und P+48h=16/10/10. Der Eingang besitzt dort bewusst nur zwei Headerbytes: Getestet werden die numerische Auswahl und Rückkehr, keine gültige vollständige Paketspanne oder Formatvalidierung. Kein Helferrückgabewert wird eingesetzt.

Der Helfer erhöht P+48h um die ausgewählte Länge, prüft numerische Puffergrenzen und verschiebt Headerhalbwörter gegebenenfalls durch einen rückwärts laufenden Kopierzweig. Danach werden P+24h und Metadaten+40h auf den erzeugten Headeranfang gesetzt. Das ist eine **ursprüngliche Rekonstruktion mit veränderlichen Headerlängen**, kein fester 30-Byte-Vorsatz. Weitere Zweige bei FILE8E64B8..8E64C8 schreiben zwei Bytes vor den Body, davon eines aus Metadaten+27h. Das Bytefeld D+62h und D+80h eigenständig zu verkleben würde diesen Vertrag umgehen.

Nach erfolgreichem Helferrücklauf kann FILE8EF1A4 das Bit80h im ersten Headerbyte setzen. FILE8EF1AC..8EF1CC kopieren anschließend vier Bytes aus Metadaten+22h ans aktuelle Paketende und erhöhen P+48h um vier. **Die Herkunft und Bedeutung dieser vier Bytes als FCS ist noch nicht bewiesen.** Diese Änderungen verbieten die pauschale Beschreibung als unveränderte Roh-MPDU allein anhand des Zeigers und der Länge.

FILE8EF1D0 ruft den Getter90550C auf. Dieser liefert den Callbackslot `[VA04BE0308]+3C4h`. FILE9E6BF0..9E6BFC registrieren dort VA019ED5DC; FILE8EF1E4 führt den entsprechenden BCTRL mit P in r4 aus. Die Verbindung gilt unter der Voraussetzung dieses unveränderten Runtimecallbacks. Sie benutzt einen anderen Slot als der normale Hook FILE8EE044, dessen Getter AC8C04 den Slot `[VA04BE04C8]+14h` liefert.

Damit ist der Eintritt des registrierten Sniffercallbacks ein konkreter **noch zu prüfender** Beobachtungspunkt vor dessen eigener Freigabe oder Weitergabe. Seine zusammenhängenden Bytes entstehen erst nach der ursprünglichen Headerrekonstruktion und der Vierbyteergänzung. Der Callback9EA5DC prüft Snifferkonfiguration, benutzt den Schalter VA0563FBE8 für zusätzliche Header und ruft bei FILE9EA6E8 den Paket-/Headroomhelfer2FE69C auf. Dieser kann bei ausreichendem vorhandenen Headroom dasselbe P zurückgeben: Sein Aufruf beweist keine exklusive neue Kopie. Vollständige Bounds, FCS, Entschlüsselungszustand, HT-/QoS-Behandlung, Backinglebensdauer und DMA-/Cachesynchronisation bleiben Voraussetzungen einer realen Anbindung.

Auch der normale Bodypfad enthält Umformungen: FILE8EE2B8..8EE2E0 erhöhen P+24h/P+34h um das Byte `Metadaten+1Ah` und vermindern P+48h entsprechend. Im vorherigen Zweig mit gesetztem Bit40h des zweiten separaten Headerbytes wird dieses Byte unter weiteren Bedingungen auf 4 beziehungsweise bei Body+3 Bit20h auf 8 gesetzt. Das stützt einen IV-/Krypto-Präfixzusammenhang, beweist aber weder eine ausgeführte Entschlüsselung noch deren Zustand beim DMA-Eingang. Der Snifferzweig liegt vor dieser konkreten Bodykürzung; andere Firmwareumformungen sind damit nicht ausgeschlossen.

## Was der bisherige Modelllauf prüft

`check_rx_packet_view_3_333.mjs` startet ausdrücklich separat bei FILE92A278 **hinter dem unbetretenen Refill924988**. Image8006 dispatcht über den tatsächlichen relativen Tabellenslot5 nach FILE929CF0. Eigenes exklusives RO-D, eigene Metadaten, gleiche synthetische P-Werte in r23/r31 und ein eigener aktiver Stack sind Testvorgaben. 72 Fälle prüfen vier Marker, neun Längen und zwei Ausrichtungen. Der Lauf kopiert Headerfelder, bildet die genannten Zeiger und erreicht mit bewusst gesetzten Headerflags 5000h den echten BL FILE929EA8 nach 533CF0. **5000h wird nicht als RF- oder Frameformatnachweis verwendet.**

```powershell
node src/analysis/check_rx_packet_view_3_333.mjs C:\Users\cler\Cisco2702-Analysis\Unpacked\main-xx-payload -
```

Der Lauf besteht mit 1.171 Assertions und 10.854 Original-Modellschritten. Er liest keine Bodybytes; der letzte Quellread endet exklusiv bei D+62h. Unterlaufende und über die logischen 128 Quellbytes hinausgehende Längen sind absichtlich synthetische Rechenkontrollen. Die vollständige Payloadspanne wird in **diesem ausgeführten Abschnitt** nicht geprüft. Ungerade Originalzugriffe werden vom eigenen PPC-Modell gezählt; ihre modellierte Ausführbarkeit beweist keine native Alignmentgültigkeit. [Modellbeleg](../evidence/rx-packet-view-final.3.333.json).

533CF0 selbst ist kein Payloadparser: Es liest den Cachewert VA0475A938 und gibt nichtnegative Werte unmittelbar zurück. Bei negativem Anfangswert folgen Abfragen von `PRODUCT_MODEL_NUM` und Vergleichsaufrufe mit den Strings `AIR-CAP1702I-A-K9` / `AIR-SAP1702I-A-K9` sowie Längenargument 12. Die Stringargumente unterstützen diese Interpretation; die Verzweigungen und Stores binden den eigentlichen Vertrag. Der Dateianfangswert FFFFFFFF ist kein gemessener Runtimewert des 2702.

## Reproduzierbare Originalbereiche

| FILE-Bereich, Ende exklusiv | SHA256 |
| --- | --- |
| 8F2220..8F223C | e7805c8a086dd6db1c0d59c6ab54375b773c9360dda6c581d5003fdb6cdf541a |
| 8F214C..8F21B4 | fe8bdaafcbf93b5f28ce83e948658d7dd90f9e238c336d6c776f8b2608d72f2e |
| 8EDD10..8EDE84 | 870b6450d35fd7b23dc2acc2d1c81c3cac8bfa53d4181cdeed953e21eb8ae6aa |
| 8EDDA0..8EDDBC | 8572592d0857f39d65ec2503b703ec016ca7db7ead309077313f7797df2bd555 |
| 533CF0..533DB0 | 3eb19979d4fa6d86429f6e03d36af05b8ee293c00691d5abc1b2c7020d7101f3 |
| 8E622C..8E64D4 | 7e1c5abe1090916a4b5dcb1c991bec4203ea286584d7504a1c0ef7cab2490c15 |
| 8EF14C..8EF1EC | 35c97e01dd1d9529b0e1f1cecb208293b49cd928608c06f5673b0e77122c32fc |
| 90550C..90551C | 27413c7e45773c56822d5d20c92c8976bf9c86b91c20e1d161b54d2e8da3dd40 |
| 9E6BF0..9E6C00 | eb3b4024a0ad3f59ad9dc82cb01ad1b08abdc254928efe04dda3850b756456c9 |
| 9EA5DC..9EA730 | 04356ef95b8fdbc59f217d793c3442b0a2b568e45b33a31f17a4f5ad03ec7858 |
| 2FE69C..2FE78C | d93234cdf131b2fbb6fe71c471bd857bad46c65a519bef56d8c1f893b10bb811 |

Als nächste enge Prüfung eignet sich der tatsächliche Headerrekonstruktionshelfer8E622C mit den noch offenen Bedingungen aus 1A0CF50, danach die Herkunft der Vierbyteergänzung und der registrierte Sniffercallback. Bis zur Bindung von variabler Headerlänge, Byteumformungen, vollständiger Spanne, FCS und Besitz bleibt eine reale Captureanbindung geschlossen. Kein Hardwarezugriff oder neuer Gesamtcheckpoint gehört zu diesem Befund.
