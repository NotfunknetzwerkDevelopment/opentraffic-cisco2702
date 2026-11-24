# Entwicklungsstand 3.272

Ein neuer eigener C-Decoder liest und prüft die konkrete RX-Ringbeschreibung des normalen Cisco-8006-Startpfads. Die vorher offene Host-/ARM-Parameterzuordnung ist statisch belegt. Der Decoder ist unter Windows nativ und im PPC-Modell geprüft. In diesem Stand gab es keinen AP-Zugriff und keine neue Installation.

| Prüfung | Ergebnis |
| --- | --- |
| Neue Ringbeschreibung | 44-Byte-Snapshot, 2 Ringe mit je 256 Slots und 1024 Byte |
| Statische Host-/ARM-Anker | 20 / 20 |
| Originaler PPC-Storeblock offline | 3 synthetische Fälle, 99 Instruktionsschritte |
| Nativer Windows-C-Selbsttest | 2.085 CHECKs; Zählerbuild mit Exitcode2085 |
| Kompilierter PPC-C-Modelllauf | 1 Lauf, 2.085 CHECKs, 120.098 Schritte |
| Ungerade Modellzugriffe | 0 nach korrigierten Testbytewrites |
| Neue Hardware-/RF-Aktion | keine; Decoder erzeugt oder sendet keine Anfrage |
| Prüfumfang | eigene Quellen-/Artefaktprüfung; neuer unabhängiger Review noch nicht abgeschlossen |

[Ringbeschreibung und Grenzen](RX-LAYOUT.md) · [Eigener C-Decoder](../src/rx/notfunk_rx_layout.c) · [Statische Bindung](../evidence/rx-wire-binding-audit-3.268.json).

Wesentlich sind die Byteordnung der Slotzahl und die verschiedenen Ringenden: PPC speichert den Operanden1 als `00 01`, ARM liest daraus256; ARM verwendet ein inklusives letztes Slotende, PPC ein exklusives Ende. Der Decoder prüft Profil, Header, Bereiche, Ringrelation und Ausgabealias vor der Ausgabe. TX-Felder und tatsächliche Initialisierung werden nicht bestätigt.

Der letzte eigene native AP-Test bleibt 3.255 mit 14.132 synthetischen C-Prüfungen, das letzte lesende Original-IOS-Inventar 3.265. Der neue Baustein löst noch keinen Live-Besitz und keine Cache-/DMA-Synchronisation. Hoher Speicher, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt bleiben offen. **Noch kein funktionsfähiger OpenTraffic-Empfänger.** Alle 58 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.265.md).
