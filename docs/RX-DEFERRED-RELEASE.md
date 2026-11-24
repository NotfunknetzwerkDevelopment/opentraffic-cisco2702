# Wann der Paketdestruktor die Freigabe verschiebt

Arbeitsbefund 3.276 verbindet die zuvor getrennten [Freigabegrenzen](RX-RETURN-PATHS.md) mit dem ursprünglichen Destruktoreinstieg. Unter den ausdrücklich synthetischen Modellbedingungen lassen sich jetzt die Umleitung, der markierte Rücklauf und die direkte Freigabegrenze vom Einstieg aus erreichen. Die tatsächliche Speicherfreigabe wird weiterhin nicht ausgeführt. Der letzte eingefrorene Gesamtstand bleibt 3.272 mit 59 Checkpoints.

## Die Standardabfrage verwendet eine Stackadresse

Der Destruktor `2FF100` ruft `407684` auf. Der dort geladene globale Funktionszeiger aus `VA047409A0` zeigt im geprüften Abbild zunächst auf `4075D8`. Diese Routine prüft eine lokale Stackadresse S:

```text
Ergebnis = 1 genau dann, wenn unsigned32(L) <= S < unsigned32(U)
L = [VA04740860]
U = [VA04740864]
```

Der Code liest dabei kein MSR- oder allgemeines Interruptmaskenbit. Die ursprüngliche Registrierungsroutine referenziert den Namen „Interrupt Stack“ und schreibt genau diese Grenzen. In zwei getrennten Initialisierungsfragmenten wird L aus dem Eingangsargument übernommen und U durch Addition eines Produkts gebildet. Ein synthetisches Abfrageergebnis 0 verwendet den Ersatzwert 9000; dessen physische Einheit wird hier nicht behauptet. Die Plattformabfrage und die vollständige Registrierung werden nicht ausgeführt.

Beide Grenzen besitzen im Abbild den Initialwert 0. Das ist keine Messung ihrer späteren Werte. Die lokale Adresse hängt von der Aufruftiefe ab: Im geprüften direkten Aufruf ist S gleich Eingangs-SP minus 16, über `407684` minus 24 und vom Destruktoreinstieg aus minus 40. Diese Werte gelten für die gebundenen Originalprologe.

Zehn Fälle prüfen unter anderem inklusive Untergrenze, exklusive Obergrenze, leeren und umgekehrten Bereich sowie Werte mit gesetztem höchstem Bit. Ein zusätzlicher Wrapperlauf prüft die veränderte lokale Stackadresse. Ein geänderter globaler Funktionszeiger wird als fremde Aufrufgrenze erreicht und nicht ausgeführt.

## Verzweigungen vom Destruktoreinstieg

| Geprüfte Bedingung | Ergebnis im ursprünglichen Code |
| --- | --- |
| Standardabfrage ergibt 1 | `395764(Pool,P)` zur aufgeschobenen Bearbeitung, vor den folgenden Paketflagprüfungen |
| Abfrage ergibt 0, `P+A8 & 40000h` gesetzt | `80000h` in `P+A8` ergänzen und zurückkehren; Referenz bleibt im geprüften Fall 1 |
| Abfrage ergibt 0, dieses Paketflag nicht gesetzt, Datenbasis nichtnullig | Klassifikationszähler und Buchhaltung, danach Freigabewrapper mit `[P+20]−4` |
| Wie zuvor, aber Datenbasis 0 und einziges Besitzerlistenelement | Datenfreigabe überspringen, Besitzerlinks lösen, danach Freigabewrapper mit P |

Die acht Destruktorfälle verwenden nichtnullige synthetische Pool-/Paketobjekte, gebundene Standardziele und explizite Bereichswerte. Sie stoppen am Freigabewrapper vor seiner ersten Instruktion oder an einer anderen benannten Grenze. Das ersetzt die frühere Trennung der Eintrittsbedingungen für diese Fälle; es beweist keine reale Laufzeitbelegung und keine erfolgreiche Freigabe.

## Aufschubliste und späterer Wiederaufruf

Der verbundene Aufschubpfad reicht bei gültiger Poolkennung bis zum Aufruf von `53BCE0`. Dessen Schutz-/Sperrwirkung wird nicht ausgeführt. Ein **separater** Abschnitt nach einer angenommenen normalen Rückkehr zeigt das Einreiheargument `Pool+4C` und P. Die eigentliche Listenoperation bleibt außerhalb des Laufs.

Der spätere Worker verwendet ebenfalls `Pool+4C` als Entnahmeargument. Ein getrennt vorgegebenes nichtnulliges Entnahmeergebnis führt über `Pool+0C` erneut zum Standarddestruktor mit Pool und P; 0 führt am Wiederaufruf vorbei. Das ist kein ausgeführtes Scheduling oder Ein-/Ausreihen. Der Wiederaufruf garantiert auch keine anschließende Freigabe: Bereich, Paketflags und weitere Bedingungen werden dann erneut relevant.

## Generische Vorgabe für den Objektpool

`61B554` übernimmt im geprüften Pfad mit bereits vorhandenem globalem Pool den Wert aus `VA0563F4D8` nach `Objekt+16C`. Der vollständige direkte Zuweisungspfad kehrt im Modell zurück. Die übrigen kopierten Objektparameter sind synthetisch; sie sind keine RX-Slotzahl.

Der frühere RX-Befund verwendet `[[H+1058]+16C]` zur Entnahme. Die ursprüngliche Radiokonstruktion bewahrt ihr Objektargument für `H+1058`. Die generische Vorgabe ist damit weiter eingegrenzt. Ob genau dieser Initialisierungspfad und diese Poolgleichheit im laufenden RX vorliegen, ist weiterhin nicht gemessen; der neue Poolkonstruktorpfad wird hier nicht ausgeführt.

## Belege und Grenzen

44 Instruktionsanker, der gebundene Bereichsname und fünf Dateianfangswerte sind geprüft. **84 Assertions bei 702 Original-Modellschritten** bestanden. Die eigene Engine 2.69 und das separate ISEL-Modul 3.275 bleiben bytegleich. Ein neuer unabhängiger Review ist nicht abgeschlossen.

Modellquelle: `src/analysis/check_rx_deferred_release_3_276.mjs`. Bericht: `evidence/rx-deferred-release-model-3.276.json`. Zum Nachrechnen:

```powershell
node src/analysis/check_rx_deferred_release_3_276.mjs "PFAD_ZUM_LOKALEN_ORIGINAL_PPC" "NEUER_BELEG.json"
```

Das lokale Original muss SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen; die Ausgabedatei darf noch nicht existieren. Vollständige Originalbytes werden nicht mitgeliefert.

Es gab keinen AP-Zugriff. Wirkliche Stack-/Callback-/Poolwerte, Sperren, Listenoperationen, Speicherfreigabe, Cachekohärenz, DMA und RF bleiben ungemessen oder außerhalb des Modells. Aufgeschobene Freigabe und unveränderte Zeigerwerte ergeben keinen sicheren Live-Kopiervertrag und keinen funktionsfähigen Empfänger.
