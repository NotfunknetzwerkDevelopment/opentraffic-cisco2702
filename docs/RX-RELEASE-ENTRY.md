# Offline-Arbeitsstand 3.303: ursprüngliche Rückgabe und Done-Reservierung

Die neue Analyse kehrt zum ursprünglichen RX-Vertrag zurück. Sie ergänzt keinen Paketdecoder und keinen AP-Boot. Zwei getrennte Belege verbinden den PPC-Rückgabeeinstieg mit benannten Aufrufgrenzen und präzisieren die ARM-Done-Reservierung. Beide lesen ausschließlich lokale, hashgebundene Originalbytes; vollständige Originalimages werden nicht exportiert.

## PPC: nach dem Verarbeitungsaufruf

Die bisherige Analyse endete unter anderem am isolierten Referenzvergleich `61D3C0`. Der neue Lauf beginnt bei `FILE8EE048`, direkt nach dem indirekten Verarbeitungsaufruf `8EE044`. Die normale Rückkehr dieses unbekannten Aufrufs wird **angenommen**, nicht ausgeführt. `8EE04C` ruft anschließend den ursprünglichen Einstieg `61D37C` auf.

Alle folgenden FILE-Adressen sind hexadezimal. Der Codebias ist `01003000`. Paket P, ein optionales verknüpftes Objekt Q, Poolwerte, Zähler und MSR-Werte sind synthetisch. Die Gleichheit von `[P+B0]` mit dem vorgegebenen globalen Wert aus `VA0563F4D8` ist eine Modellbedingung und keine Live-Messung.

| Modellbedingung | Erreichte Grenze vor deren erster Instruktion |
| --- | --- |
| Referenz 1, gleicher Pool, `P+304=0`, `P+1A8=0` | `61D114`, Argument P; skalarer MSR-Wert mit gelöschter Maske `8000` |
| Referenz 2, sonst wie zuvor | `301FD8`, Argument P; vorheriger skalarer MSR-Wert wiederhergestellt |
| Fremder Pool, Referenz 1, kein verknüpftes Objekt/Tag | ebenfalls `301FD8` mit P |
| Referenz 1, obere 16 Bits von `P+1A8` sind `FACD` | früherer Halt vor `530800`; zuvor wird ein Diagnosezähler erhöht |
| `P+304=Q`, Q hat gleichen Pool und Referenz 1 | zunächst `61D114` mit Q, unabhängig vom später noch offenen Elternpfad |
| Nulliges Paketargument | vollständiger Rücklauf zum direkten Aufrufer; kein MSR-Transfer |

Der Bytewert bei `P+9D` wird bei nichtnulligem Eingang vor der Maskierung auf 0 gesetzt. Seine weitergehende Bedeutung bleibt offen. Referenz, Datenbasis `P+20`, Datenzeiger `P+24` und Poolfeld bleiben bis zur jeweiligen Grenze unverändert. Das gilt nur bis zum Halt; daraus folgt keine spätere Puffergültigkeit.

Die Matrix umfasst Referenzbitwerte 0/1/2/7FFF/8000/FFFF, beide Poolrelationen, Byte9D mit 0/1, zwei MSR-Vorgaben, Tagvarianten und verknüpfte Objekte. Die hohen Referenzbitwerte werden durch das originale `LHA` vorzeichenbehaftet gelesen. Sie sind negative Kontrollfälle, keine gültigen produktiven Paketbelegungen. Separate Fälle prüfen Nullargument, die tatsächliche Tagmaske der oberen 16 Bits und den 32-Bit-Zählerumlauf.

**`301FD8` ist kein isolierter Dekrementierer.** Vor einem möglichen späteren Referenzdekrement liegen unter anderem `408B70`, ein indirekter Poolaufruf und `53BCE0`. Diese werden nicht ausgeführt. Es wird weder ein vollständiger Rücklauf mit `2→1` noch eine Referenzverminderung im neuen Pfad behauptet. Auch `61D114` und `530800` bleiben unbetreten.

## Skalare MSR-Ergänzung und Prüfumfang

Die unveränderte Engine 2.69 und das vorhandene ISEL-Modul bleiben erhalten. Eine separate kleine Ergänzung modelliert nur die im Block vorkommenden 32-Bit-Werttransfers `MFMSR` und `MTMSR`; andere Instruktionsformen werden abgewiesen. Die Registertransfers sind im [NXP E500CORERM Rev. 1, MSR-Registermodell und Tabelle 3-28](https://www.nxp.com/docs/en/reference-manual/E500CORERM.pdf) beschrieben. Die Bitrechnung löscht die Maske `00008000`; die MSR-Darstellung ordnet diese dem EE-Feld zu.

Das Modell prüft keine reale Privilegierung, Interruptannahme, Cachewirkung, MMU oder DMA. SYNC/ISYNC bleiben sequenzielle No-ops und werden lediglich protokolliert. Die tatsächlichen MSR-Instruktionen dieses neuen Blocks dürfen nicht mit der früheren reinen Stackbereichsabfrage aus 3.276 verwechselt werden. Aus der skalaren Rechnung ergibt sich keine atomare Lease und keine sichere Live-Kopie.

- 165 Kontrollen der skalaren Ergänzung, darunter alle 32 GPRs, reservierte Formen und Barrieren.
- 294 ursprüngliche PPC-Pfadfälle mit 2.940 Pfadassertions und 10.735 Original-Modellschritten.
- Zusammen 3.585 Assertions; null ungerade Modellzugriffe.
- Keine aufgerufene Freigabe-, Pool-, Tag- oder unbekannte Verarbeitungsfunktion ausgeführt.

[PPC-Modellbericht](../evidence/rx-release-entry-model-3.303.json).

## ARM: Reservierung vor der möglichen Publikation

Der neue Audit bindet vier vollständige kleine ARM-Codebereiche und 65 feste Instruktionsanker. Drei direkte BL-Ziele werden numerisch nachgerechnet. Es findet keine ARM-Ausführung statt.

Der normale Zweig von `192A4` bereitet einen Deskriptor aus `[Obj+4]` vor und übergibt ihn bei `1934C` an `18BB8`. Anschließend wird der Funktionswert `1921C` nach `Obj+24` geschrieben; `Obj+C` geht an `C284`. Dessen Wirkung und ein späterer tatsächlicher Callbackaufruf bleiben ungeprüft.

Die Funktion `1921C` lädt einen zweiten Deskriptor aus `[Obj+8]` und ruft `19120` auf. Dieser Helfer gibt den alten Done-Cursor zurück und setzt den globalen Cursor bereits weiter, einschließlich der bedingten Umwicklung. Erst nach der Rückkehr wird die alte Slotadresse bei `19228` nach Deskriptor B+8 geschrieben. Deskriptor B+C wird 0, danach erfolgt die Übergabe an `18BB8`.

**Ein vorgerückter ARM-Cursor beweist damit keine abgeschlossene Slotpublikation.** In diesen gebundenen Abschnitten steht kein direkter CPU-Store des fertigen D-Zeigerwerts in den Done-Slot. Quelle bei Deskriptor B+4 und Länge bei Deskriptor B+0 sind noch nicht gebunden. Auch die tatsächliche Hardwarekopie und Sichtbarkeit beim PPC bleiben offen.

`18BB8` enthält einen DSB am Einstieg, vor dem späteren Kontroll-Halfword und den MMIO-Stores. Im leeren Pfad stehen die numerischen Adressen `8000E834` und `8000E844`; der zweite Storewert lautet `00801D00`. Diese Stores wurden nicht nachgespielt. Registersemantik, DMA-Abschluss und vollständige Cachekohärenz werden daraus nicht abgeleitet. Der andere Pfad verlinkt Deskriptoren über ihr Feld+C.

## Recordprüfung und Nachbau

Der eigene neue Recordparser prüft den bekannten inneren Stream: 4.327 Records, 4.327 Header- und 4.326 Payload-CRCs, zusammen **8.653 CRC-Vergleiche**. 1.089.564 Payloadbytes ergeben 1.089.356 eindeutige Adressbytes und 208 bytegleiche Überlappungen. Widersprüche, Adressumlauf, falsche CRCs und abgeschnittene Records werden abgewiesen. 22 eigene Kontrollen prüfen den Parser; zusammen mit Ankern, Bereichshashes und BL-Zielen bestehen 97 Assertions. Das äußere komprimierte Original wird in diesem Lauf nicht erneut entpackt.

[ARM-Auditbericht](../evidence/ARM-done-reservation-3.303.json). Mit Node 26.13.1 aus der Repositorywurzel:

```powershell
node src/analysis/check_rx_release_entry_3_303.mjs "PFAD\zum\main-xx-payload" "NEUER-PPC-BELEG.json"
node src/analysis/audit_arm_done_reservation_3_303.mjs "PFAD\zum\cisco2702-main-8006" "NEUER-ARM-BELEG.json"
```

Die Ausgabe muss neu sein. Mit `-` anstelle des Ausgabepfades erfolgt nur die lesende Prüfung und eine Kurzmeldung. Compiler, Hardware und private Zugriffshilfen sind nicht erforderlich.

| Lokale Originalquelle | Erforderlicher SHA256 |
| --- | --- |
| PPC-Payload | `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` |
| Innerer ARM-Recordstream | `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89` |

Die Aufrufe prüfen zusätzlich alle 256 Exportdateien aus 3.300 sowie die unveränderten Artefakte der Ergänzungen 3.301/3.302. Die vier fortgeschriebenen Statusdateien bleiben über ihre konkreten alten Commits bytegenau erhalten. Der unabhängige Review wird [separat ausgewiesen](../evidence/independent-review-3.303.json).

Die bisherigen C-Parser wurden nicht geändert; ihre 19.483 C-CHECKs aus 3.302 wurden für diese reine Analyse nicht erneut ausgeführt. Arbeitsstand 3.303 ergänzt die unveränderten 60 Gesamtcheckpoints. Letzter eigener nativer AP-Test bleibt 3.298, vollständige Original-Recovery 3.299b. RF-Empfang, 5900 MHz/10 MHz, physischer Takt und Live-Besitz bleiben offen.

Nächste Originalfragen sind die Konstruktion des zweiten ARM-Deskriptors einschließlich Quelle und Länge sowie die weiteren Schutz-/Freigabehelfer hinter `301FD8`. Keine dieser Grenzen rechtfertigt unbekannte Registerwrites, einen Kopierhook oder einen Hardwaretest.
