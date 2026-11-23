# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel ist passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Es gibt noch keinen funktionsfähigen Notfunk-Empfänger.**

## Aktueller Stand: 3.190

- Eigener SRAM-Lesekanal auf ARM und PowerPC nativ getestet: vier Anfragen, acht korrekte Musterdatenwörter und zwei erwartete Fehlerantworten.
- 49 Kontextstufen, vier Request-Rücklesungen und insgesamt 62 ACK-Rücklesungen bestätigt; keine CRC-Retries.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss vollständig nachgeprüft.
- Der ursprüngliche hohe Speicherbereich ist im Originalbetrieb lesbar. Die getrennten `local`- und `memory`-Backends sind geklärt.

[Aktueller Stand](docs/STATUS.md) · [Eigener Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Reset-Korrektur](docs/RESET-CORRECTION.md) · [Uploadstatus](docs/PUBLICATION.md)

## Inhalt

- `src/`: Referenzkopien der eigenen getesteten Programme und Lader.
- `firmware/`: Eigene Diagnoseimages mit nativen Belegen.
- `evidence/`: Numerische Messdaten, Modellberichte, Reviews und unveränderte Snapshot-Inventare.
- `archive/`: Kuratierte Entwicklungsstände mit konsistenten Buildwerkzeugen und Modellabhängigkeiten.

Die Quellen ersetzen kein eigenständiges SDK. Zum Nachbauen die Pfade und Abhängigkeiten im jeweiligen Archiv verwenden; Compiler und Hardwarezugang sind separat erforderlich. Das vollständige aktuelle Inventar ist `evidence/export-inventory-3.190.json`. Alle älteren Snapshots bleiben erhalten.

Private Konsolenprotokolle, Zugangsdaten, private Serienwerkzeuge und vollständige originale Cisco-Firmwareimages gehören nicht zum Export.

## Weiterarbeit

Die Speicherinitialisierung im eigenen Startkontext und die Bedeutung der ursprünglichen Registerfolgen klären. Danach passive RF-Steuerung, Empfangs-DMA und echte Samples anbinden. Die übertragenen Wörter sind bisher bekannte eigene Musterdaten; 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.
