# Offline-Arbeitsstand 3.306: verbundener PPC-Referenzpfad

Der ursprüngliche Einstieg `301FD8` vermindert unter ausdrücklich vorgegebenen Bedingungen die Referenz tatsächlich im eigenen PPC-Modell. Tatsächlich erreichte Helferrücksprünge werden ausgeführt; andere Teilpfade enden bereits innerhalb des Niveauhelfers vor MMIO. **Es wird keine Helferrückkehr erfunden.** Ein vollständiger nichtnulliger Freigaberücklauf, eine atomare Haltereferenz oder sichere Live-Kopie sind damit weiterhin nicht bewiesen.

Alle FILE-/VA-Adressen und Feldoffsets sind hexadezimal; Fallzahlen und sonstige Größen dezimal. Codebias ist `01003000`, der hier verwendete Datenbias `021177A0`. Die Paket-, Pool-, Tabellen-, Callback-, Debug-, Niveau- und skalaren MSR-Werte sind synthetisch.

## Die zuvor offenen Helfer

`408B70..408B80` liest den Stack-Rückverweis, danach das dortige Rücksprungwort bei +4, vermindert es um vier und kehrt zurück. Der Modelllauf bindet diesen Wert bis zum gespeicherten Aufruferwert. Dieser Vierinstruktionshelfer ist keine Sperre.

Der Aufruf bei `302050` verwendet den **globalen** Funktionszeiger aus `VA04733DA4`, mit `[P+B0]` als Argument. Der geprüfte Dateianfangswert ist `011B1238`, entsprechend `FILE1AE238`: eine einzige BLR-Instruktion. Das Modell gibt diesen Wert ausdrücklich vor und führt sie aus. Es handelt sich nicht um einen aus dem Poolobjekt geladenen Methodenpointer; die spätere Livebelegung wurde nicht gemessen. Abweichende Ziele einschließlich 0 werden vor ihrer ersten Instruktion gestoppt.

`53BCE0` vergleicht das aktuelle Wort aus `VA04BDFF54` **vorzeichenbehaftet** mit dem angeforderten Wert. Bei `current >= requested` kehrt es sofort mit dem alten Wert zurück. Andernfalls folgen skalare MSR-Transfers und weitere Berechnungen bis zum Store nach `E0040080` bei `53BD30`; dort hält das Modell. Die Bedeutung dieses Stores bleibt unbekannt.

Der Rückweg ruft `53BC34` auf. Dieser Helfer erreicht einen der Stores nach derselben numerischen Adresse bei `53BC78` oder `53BCB4`. Auch diese bleiben unausgeführt. Bei nichtnulligem Flag `VA04C168DC` wird für Tabellenwerte bis einschließlich 3 der Operand 4 verwendet; größere unsigned Tabellenwerte bleiben erhalten. Das ist eine numerische Mindestwertbildung, keine Aussage über Registerfunktion oder erlaubte Betriebswerte.

`39724C..397258` liest nur `VA0563E368` und kehrt zurück. Sein Name und weitergehende Bedeutung werden nicht aus diesem Zugriff abgeleitet.

## Tatsächlich ausgeführter Referenzstore

Die Hauptmatrix setzt den Anforderungswert 6 und die aktuellen Werte 5/6/7 voraus. Der Anforderungswert entspricht dem gebundenen Dateianfangswert, ist dennoch keine Live-Messung. Die drei Debugwörter `VA0563E368`, `VA0563E254` und `VA0563A35C` sind ausdrücklich synthetisch 0.

| Bedingung | Erreichte ursprüngliche Grenze |
| --- | --- |
| Aktueller Wert 5 | Vor `53BD30`, Referenz unverändert |
| Aktueller Wert 6/7, Referenz 1 | Vor dem gesonderten Pfad bei `302070` |
| Aktueller Wert 6/7, Referenz 0/8000/FFFF | Vor der Diagnose bei `302DA8` |
| Aktueller Wert 6/7, Referenz 2/3/7FFF, Debugwörter 0 und Hook 0 | Referenz um eins vermindert; anschließend Halt vor `53BC78` oder `53BCB4` |
| Mindestens ein Debugwort nichtnullig, Referenz 2 | Vor dem zusätzlichen Prüfer `2FE908`, noch kein Dekrement |
| Nichtnulliger Hook bei `P+394`, sonst Dekrementbedingungen | Nach dem Dekrement vor dem Hook, Argument P |
| Nulliges Paketargument | Vollständiger Rücklauf mit wiederhergestelltem Stack und erhaltenen nichtflüchtigen Registern |

Die Referenzvorprüfung verwendet LHA, interpretiert also `8000..FFFF` negativ. Nur signierte Werte größer als 1 erreichen hier den späteren LHZ/Minus1/STH-Block:

```text
302D80: LHZ   r9,[P+1C]
302D84: LWZ   r0,[P+394]
302D88: ADDI  r9,r9,-1
302D8C: CMPWI r0,0
302D90: STH   r9,[P+1C]
```

Dieser lokale Block enthält keine atomare Read-Modify-Write-Instruktion. Die Beobachtung direkt am STH ergibt 49 Modellstores mit gesetzter skalarer Maske `8000` und 48 ohne diese Maske. Der erst später maskierte MSR an der MMIO-Grenze beschreibt daher nicht den Zustand beim Referenzstore. Das ist keine IRQ-Messung. Ob die unbekannten Schutz-/Peripherievorgänge außerhalb des ausgeführten Abschnitts konkurrierende Änderungen verhindern, bleibt offen. Erhaltene Zeiger `P+20` und `P+24` bis zum Halt beweisen weder Lebensdauer noch Unveränderlichkeit ihres Backing-Puffers.

Das Standard-Inkrementblatt `2FD268..2FD278` wird zusätzlich **isoliert** geprüft. Es rechnet modulo 16 Bit: unter anderem `7FFF→8000` und `FFFF→0000`. Diese Instruktionskontrollen belegen keinen sicheren Retain-Erwerb und keinen gültigen kompletten Unter-/Überlaufpfad. Der vollständige geprüfte Vorderpfad lässt Referenz 0 gerade nicht unmittelbar zum Dekrementstore durch.

## Prüfung und Nachbau

336 Hauptfälle variieren Referenzen 0/1/2/3/7FFF/8000/FFFF, drei aktuelle Werte, zwei skalare MSR-Vorgaben, Flag und vier Tabellenwerte. Neun Grenzfälle prüfen fremde Callbacks, Debugwörter, Hook und Nullargument. 72 zusätzliche Helferfälle prüfen den signierten Niveauvergleich einschließlich höchster Bits und die unsigned Operandenbildung; sechs isolierte Retainfälle prüfen den Umlauf und erhaltene Nachbarbytes.

**3.301 Assertions und 22.929 Original-Modellschritte bestehen.** 97 Fälle führen den ursprünglichen Dekrementstore aus: 96 Hauptfälle sowie ein Hook-Grenzfall. Kein MMIO ist gemappt, null ungerade Modellzugriffe. Die unveränderten PPC-Engines aus 2.69/3.275/3.303 werden nur importiert; SYNC/ISYNC bleiben sequenzielle Modellbeobachtungen und MSR nur ein skalarer Wert.

```powershell
node src/analysis/check_ppc_release_body_3_306.mjs "PFAD\zum\main-xx-payload" "NEUER-BELEG.json"
```

Node 26.13.1, Aufruf aus der Repositorywurzel. Mit `-` als Ausgabe erfolgt nur eine lesende Prüfung. Das Original benötigt SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db`. Vollständige Originalbytes werden nicht exportiert.

Nicht im Dateiinhalt vorhandene Globalwörter werden als `file_bytes_present=false` und `value=null` dokumentiert. **Abwesende Dateibytes bedeuten keinen gemessenen oder ursprünglichen Nullwert.** Die eigenen RAM-Vorgaben bleiben davon getrennt. [Arbeitskorrekturen](../evidence/model-corrections-3.306.json).

[Modellbericht](../evidence/PPC-release-body-model-3.306.json) · [unabhängiger Review](../evidence/independent-review-3.306.json) · [Erhaltung](../evidence/preservation-3.306.json).

Alle 256 Exportdateien, 60 Gesamtcheckpoints und bisherigen Ergänzungen bleiben unverändert; alte Statusbytes sind über ihre konkreten Git-Commits gebunden. C-Parser unverändert und nicht neu ausgeführt. Kein Hardware-/COM15-Zugriff, Firmwaretransfer, AP-Neustart oder Push. Letzter eigener nativer AP-Test 3.298, vollständige Original-Recovery 3.299b. DMA-/Cache-Sichtbarkeit, hohe Speicherbereitschaft, reale RF-Daten, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
