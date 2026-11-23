# Begrenzte Übergabe zweier Datenblöcke

ARM verwendet einen eigenen 32-Byte-Puffer `[648,668)` für zwei feste synthetische Generationen. Gen0 enthält die bekannten acht Musterwörter, Gen1 jedes Wort XOR `01000000`. DSB SY steht vor jedem READY. Die Werte sind keine RF-Samples.

| Generation | Requestsequenzen | Statusstufen | Cookie-Stufe / Wert |
| --- | --- | --- | --- |
| 0 | 0–3 | 49, 54, 59, 60 | 61 / `52445231` |
| 1 | 4–7 | 62, 67, 72, 73 | 74 / `52445230` |

Pro Generation liest der Host über zwei gültige Vierwort-Anfragen den ganzen Block und prüft zwei ungültige Requests. Er kontrolliert alle Daten und sendet anschließend den Cookie-ACK. ARM wartet innerhalb der Cookie-Publikation auf den tatsächlich gelesenen ACK61; erst nach Rückkehr beginnt Gen1. Der Rücksprung überspringt die einmalige Initialisierung der Generations- und Requestzähler. Der Host wartet auf `READY|4`, bevor er Request4 sendet.

Die Requestsequenz läuft `0..7` fort. Alte Gen0-Requests und wiederholte ACKs innerhalb dieses Laufs lösen keine weitere Generation aus. ARM erzwingt die explizite Freigabe, während unser Host die vollständige Inhaltsprüfung übernimmt. Es gibt kein allgemeines Schreibkommando, keinen Sequenzwrap und keinen unbegrenzten Stream.

Nativ wurden zwei Cookies, 16 korrekte Datenwörter, acht Request-Readbacks und 75 ACK-Readbacks bestätigt. Der Host endet auf Stufe75 nach Readback74. **Dies allein beweist nicht, dass ARM den letzten ACK74 noch konsumiert hat.** Die anschließende Gen1-READY-/Datenfolge belegt den Fortschritt nach ACK61 in Verbindung mit dem gebundenen Code; eine PC-/Busspur wurde nicht erfasst. [Nativer Beleg](../evidence/native-handoff-3.244.json).

1846 ARM- und 169 kompilierte PPC/ARM-Modellfälle bestanden. Alle 16 Producer-Storeausführungen werden einzeln ausgelassen, beschädigt oder angehalten. Weitere Fälle prüfen gehaltene/verlorene/falsch zurückgelesene Freigabe61, veraltete Requests, ACK61 anstelle eines späteren ACKs, Cookie74 und READY4. Modellpuffer sind getrennte Kopien; synthetische Fälle sind keine unabhängige Hardwareemulation.

Die niedrigen CPU-Stores bleiben im eigenen Puffer. Keine neuen Peripherie-Freigaben, MCRs, hohen Speicherzugriffe oder RF-Kommandos wurden hinzugefügt. Hoher Speicher, Registersemantik und reale passive Datenerfassung bleiben offen.
