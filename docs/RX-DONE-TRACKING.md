# Offline-Arbeitsstand 3.315: Done-Präfix bis zur Trackingrückgabe

Der Originalconsumer läuft von `929BCC` über Slot-/Bereichsprüfungen und Paketvorverweise bis **vor** den Nachfüller-BL `92A274`. Er leert den Done-Slot, verschiebt den Cursor, verändert Schutz-/Paketmarker und gibt T früh an die freie Liste zurück. Die Paketreferenz bleibt im untersuchten Präfix 1.

Der Done-Token und alle Metadaten sind eine **eigenständig injizierte synthetische Fixture**. Die [Free-Publikation 3.314](RX-FREE-PUBLISH.md) wird nicht als Done-Erzeuger verwendet. Es gibt keinen ARM-/DMA-Completionnachweis. D, Transportheader und Payload bleiben ungemappt; nur zwei eigene Guardwörter bei D−24/D−20 sind RAM. Alle FILE-Adressen und Feldoffsets sind hexadezimal, Fallzahlen und Größen dezimal.

## Bereichs- und Paketvorgaben

Der Präfix liest H aus `Argument+1C`, den Done-Cursor aus H+4BF0 und das LE32-Wort im aktuellen Slot. Er bildet numerisch D=Token−20000000 und prüft D gegen zwei vorgegebene Globals als unsigned `[L,U)`. Erst danach folgen Slotclear und Cursorfortschritt, einschließlich Wrap im eigenen 1.024-Byte-Done-Ring mit 256 Slots.

P wird aus D−20 geladen und numerisch zwischen den vorgegebenen Paket- und D-Untergrenzen eingeordnet. Der direkte Pfad vergleicht P danach mit D−24. Alternative Trackingsuche und Diagnosepfade werden nicht ausgeführt.

T aus P+10 muss numerisch im inklusiven Intervall `[H+4BF8,H+5BD8]` liegen. Bei 16-Byte-Schrittweite sind das **255 nominale Positionen**, nicht die 256 Ringslots. Der lokale Guard prüft weder 16-Byte-Ausrichtung noch die Gleichheit T+4=P/T+8=D. Anders als die getrennte 3.314-Nachfüllerfixture liegt T hier ausdrücklich innerhalb H; alte Belege werden nicht rückwirkend umgedeutet.

## Reihenfolge und Vorwirkungen

| FILE | Ausgeführte Metadatenänderung |
| --- | --- |
| `929C7C` | Done-Slot auf 0 |
| `929C94` | Done-Cursor weiterstellen |
| `92A208` | D−20=FEEDBAC2 |
| `92A228/92A230` | P+1A8=0, P+10=FEEDBAC1 |
| optional `92A250` | Softwarezähler bei unerwarteter Kennung erhöhen |
| `92A258/92A260` | T+C nach H+5BF0 übernehmen, H+5BF4=D |
| `92A264` | T+4=0 |
| `92A26C/92A270` | T+0=alter freier Kopf, H+5BE8=T |

Der Kennungsvergleich prüft Gleichheit zu letzter Kennung+1 modulo 2³². Eine Abweichung erhöht einen Zähler und verhindert die Trackingrückgabe nicht. Ref, P+24 und P+34 werden im ausgeführten direkten Präfix weder angepasst noch als Lebensdauerbeweis verwendet. Spätere Consumerpfade, darunter ein historisch belegter anderer P+24-Store, sind nicht Teil dieses Nachweises.

Slotclear und Cursorfortschritt liegen **vor** den Paket-/Paarprüfungen. D−20 wird **vor** dem T-Bereichsguard überschrieben. Fehler dürfen deshalb nicht als unveränderte Abweisung beschrieben werden. Die 16 Grenzfälle prüfen getrennt leeren Token, D-Unter-/Obergrenzen, P-Bereiche, Guardmismatch und T-Grenzen. Je nach Halt bleiben keine, nur Slot-/Cursor- oder zusätzlich Guardmarkeränderungen erhalten.

Zwei weitere Kontrollen verwenden ausdrücklich beschädigte Vorgaben: einen um vier Byte versetzten T-Eintrag und ein falsches T-P/D-Paar. Der direkte Präfix erreicht trotzdem seinen Haltpunkt. Das sind keine gültigen Trackingzustände oder Originalfehlernachweise; sie begrenzen die lokalen Prüfungen.

Der Halt ist vor der ersten Instruktion des BL `92A274`. Es wird kein Nachfüller aufgerufen und keine Helferrückkehr angenommen. Der Consumerstack bleibt mit 70h Framebytes aktiv; es gibt keinen vollständigen Consumer- oder ABI-Rücklauf. Transportheader-/Payloadverarbeitung bleibt unbetreten.

## Reproduktion und Erhaltung

```powershell
node src/analysis/check_ppc_done_tracking_3_315.mjs "PFAD\zum\main-xx-payload" "NEUER-BELEG.json"
```

Node 26.13.1, Repositorywurzel, neue Ausgabe; `-` arbeitet ausschließlich lesend. Das lokale Original muss 44.866.296 Byte und SHA256 `ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db` besitzen. Zwei kleine Codebereiche und feste Originalanker werden zusätzlich gebunden; das Original wird nicht exportiert.

**96 synthetische Hauptfälle, 16 Grenzen und zwei beschädigte T-Kontrollen bestehen: 1.209 Assertions/9.646 Original-Modellschritte, null ungerade Zugriffe.** Ganze Paket-, H-/Tracking-, Ring- und Guardbereiche werden in allen Gruppen bytegenau verglichen. Hauptfälle und beschädigte durchlaufende T-Fälle haben zusätzlich exakte Nichtstackstore-Adressen, Werte, Breiten und Reihenfolge. Grenzfälle haben ihre stufengenauen Byteerwartungen. Der Umfang ist fest gebunden.

[Modellbericht](../evidence/PPC-done-tracking-model-3.315.json) · [Review](../evidence/independent-review-3.315.json) · [Erhaltung](../evidence/preservation-3.315.json).

T-Rückgabe bei Ref1 ist keine P-/D-Freigabe, Paketgeneration oder exklusive Kopierberechtigung. Der Test ergänzt keine CPU-Cache-/DMA-/RF-Semantik und keine Verbindung Free→Done. Die Offline-C-API verlangt weiterhin exklusive unveränderliche Vollkopien und ausdrückliche MPDU-/FCS-Deklaration. Alle 256 Exportsnapshots und 60 Gesamtcheckpoints bleiben erhalten; C/Engines/Diagnoseimages unverändert. Keine C-/nativen Tests, Hardware-/COM15-/Netzwerkzugriffe, Firmwareübertragung, AP-Neustart oder Push. Letzter nativer AP-Test 3.298, Original-Recovery 3.299b. Echter Empfang, 5900 MHz/10 MHz und physischer Sampletakt bleiben offen.
