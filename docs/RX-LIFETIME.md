# Paketcache und Lebensdauer der RX-Daten

Der Arbeitsbefund 3.273 grenzt den ursprünglichen Paketcache weiter ein. Der letzte eingefrorene Gesamtstand bleibt **3.272** mit 59 Checkpoints. Es gibt kein neues AP-Image und keine neue Hardwaremessung.

## Was die ursprünglichen Instruktionen zeigen

Der RX-Nachfüller lädt bei FILE `924A78` das Objekt aus `[H+1058]` und ruft `61E010` auf. Der dortige Cachepfad verwendet `[Objekt+16C]` als Pool. Der Freigabepfad `61D114` verwendet dagegen `[P+B0]`. Dass beide Ausdrücke im echten RX-Betrieb denselben Pool bezeichnen, ist noch offen.

Der direkte Cachepfad prüft `Count < Capacity`, dekrementiert die 16-Bit-Referenz bei `P+1C` und legt P in `Array[Count]` ab. Der untersuchte Aufrufer erreicht diesen Pfad bedingt mit Referenz 1. Bei vollem Cache führt ein anderer Pfad zu einem indirekten Aufruf über `Pool+14`; dieser wurde ausschließlich statisch gelesen.

Die Entnahme arbeitet in LIFO-Reihenfolge: Count wird dekrementiert und `Array[Count]` geladen. Der alte Arrayeintrag bleibt dabei unverändert. Unmittelbar danach wird eine Funktion aus `Pool+18` mit `r3=P` aufgerufen. **Vor diesem Aufruf** ist die Referenz im getesteten Rückgabe-/Entnahmefall noch 0. Das ist kein Beleg für eine fehlerhafte Originalfunktion: Der Aufruf und sein Vertrag sind noch nicht aufgelöst. Aus dem direkten Cachepfad lässt sich weder die Referenz danach noch eine erlaubte Haltezeit für eine fremde Kopie ableiten.

Auch die Datenadresse wird im RX-Publishpfad neu berechnet:

```text
D = ([P+20] + u16[VA0404FD50] + [H+4BE0] + 64h) modulo 2^32
P+24 = D
T+08 = D
```

Die beiden weiteren Größen sind der geladene globale 16-Bit-Wert und ein Wert aus dem Radiozustand. Die Formel zeigt den Zusammenhang zwischen Paketbasis und D; sie validiert keine physischen Adressen. Der allgemeinere Allokationspfad schreibt `P+24` ebenfalls neu. Die frühere Trackingfreigabe beweist deshalb weiterhin keine sofortige Wiederverwendung desselben P/D-Paares.

## Was geprüft wurde

42 feste numerische Originalanker sind gegen den SHA256-geprüften PPC-Ursprung gebunden. Fünf begrenzte Instruktionsblöcke wurden im eigenen sequenziellen PPC-Ganzzahlmodell untersucht: Kapazitätsprüfung, Referenzvergleich, Cacheablage, Entnahme bis vor dem Aufruf und RX-Adressbildung. **69 Assertions bei 235 Modellschritten** bestanden.

Die Prüfung umfasst vier Cache-Rückläufe, volle und nicht volle Kapazitätsgrenzen, sechs Referenzwerte, zwei Paketobjekte in LIFO-Reihenfolge und drei numerische Adressrechnungen. Der 32-Bit-Überlauf ist ausschließlich ein Rechenfall. Die Modelle verwenden getrennte synthetische RAM-Bereiche; numerische D-Adressen werden nicht dereferenziert. Indirekte Funktionen, IRQs, Cachekohärenz und DMA werden nicht ausgeführt oder nachgebildet.

Der Modellcode und die unveränderte eigene Ganzzahlengine liegen unter `src/analysis/`, der Beleg unter `evidence/rx-pool-cache-model-3.273.json`. Zum lokalen Nachrechnen:

```powershell
node src/analysis/check_rx_pool_cache_3_273.mjs "PFAD_ZUM_LOKALEN_ORIGINAL_PPC" "NEUER_BELEG.json"
```

Das Original muss SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Es gehört nicht zum Repository. Die Ausgabedatei darf noch nicht existieren. Die Engine ist bytegleich mit dem eingefrorenen eigenen Stand 2.69. Dies ist eine eigene fokussierte Prüfung; ein neuer unabhängiger Review ist noch nicht abgeschlossen.

## Nächster technischer Schritt

Die konkrete Poolzuordnung und die Zielroutinen der beiden indirekten Aufrufe belegen, insbesondere deren Referenz- und Datenbasisänderungen. Erst ein begründeter Vertrag für Besitz und Kohärenz kann einen Live-Kopierpfad tragen. Der Verarbeitungsaufruf bei FILE `8EE044` vor `61D37C` ist weiterhin kein freigegebener Hook. Empfangs-DMA, hohe Speicherbereitschaft und RF bleiben offen.
