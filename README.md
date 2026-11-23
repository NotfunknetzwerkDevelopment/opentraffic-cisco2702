# Cisco2702-Notfunk

Eigene experimentelle Notfunk-Firmware für den Cisco AIR-CAP2702I-E-K9.
Ziel: passiver Empfang bei 5,9 GHz und 10 MHz Kanalbreite.
**Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden.**

## Aktueller Stand: 3.225

- Eigene Byte-/Wort-Diagnose nativ ausgeführt: niedrige SRAM-Bytekontrolle korrekt, an der hohen Adresse `d1032028` blieb auch eine Byteantwort aus.
- Der Host erfasste den begrenzten Teilbefund mit Status `-704`; die vollständige Probe-/Cookie-Folge wurde nicht erreicht.
- 49 Kontextstufen und eigener SRAM-Dienst mit acht Musterdatenwörtern vollständig; insgesamt 63 ACK-Readbacks.
- Original-IOS, BOOT, beide Funkinterfaces, User EXEC und Portschluss anschließend vollständig geprüft.

[Aktueller Stand](docs/STATUS.md) · [Register- und Breitenvergleiche](docs/REGISTER-COMPARISON.md) · [Eigener Lesekanal](docs/OWNED-READER.md) · [Fortschritt](docs/PROGRESS.md) · [Uploadstatus](docs/PUBLICATION.md)

`src/` enthält eigene Programme, `firmware/` die Diagnoseimages, `evidence/` numerische Belege und `archive/` die kuratierten Entwicklungsstände mit Buildwerkzeugen und Modellabhängigkeiten. Zum Nachbauen das jeweilige Archiv und seine Pfade verwenden; Compiler und Hardwarezugang sind separat erforderlich.

Aktuelles Inventar: `evidence/export-inventory-3.225.json`. Ältere Snapshots bleiben unverändert. Private Konsolenprotokolle, Zugangsdaten, Serienwerkzeuge und vollständige originale Cisco-Abbilder sind ausgeschlossen.

## Weiterarbeit

Speicherbereitschaft und Bedeutung der frühen Registerunterschiede belegen. Ein Byte-Lesewechsel allein liefert im getesteten eigenen Kontext noch kein Ergebnis. Danach minimale belegte Speicherinitialisierung, passive RF-Steuerung, Empfangs-DMA und echte Samples entwickeln. 5,9 GHz / 10 MHz und physischer Sampletakt bleiben unbewiesen.
