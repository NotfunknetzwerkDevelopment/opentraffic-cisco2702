# Eigener begrenzter SRAM-Lesekanal

Stand 3.245 verwendet einen eigenen Acht-Wort-Puffer mit zwei festen Generationen. ARM schreibt Gen0 vor dem ersten READY und Gen1 erst nach konsumiertem Cookie-ACK61. Während der Requests einer Generation bleibt der Puffer unverändert. [Übergabe im Detail](BUFFER-HANDOFF.md).

Ein Request hat weiterhin das Format `A5:Sequenz:Wortoffset:Wortanzahl`, je ein Byte. ARM prüft Opcode und aktuelle globale Sequenz, Anzahl `1..4` und `Offset+Anzahl<=8`, bevor ein Datenzeiger berechnet wird. Die Sequenz läuft in dieser Diagnose `0..7`; lokale Anfrage0..3 gehört zu globaler Sequenz `4*Generation+lokaleAnfrage`.

| Lokale Anfrage pro Generation | Offset | Anzahl | Erwarteter Status |
| --- | --- | --- | --- |
| 0 | 0 | 4 | 0, vier Wörter |
| 1 | 4 | 4 | 0, vier Wörter |
| 2 | 7 | 2 | 2, Bereich ungültig |
| 3 | 0 | 0 | 1, Anzahl ungültig |

Status und Daten haben global fortlaufende Normalstufen. Nach vier Requests folgt der Generationscookie: `52445231` auf61 beziehungsweise `52445230` auf74. Der Host prüft alle Daten und bestätigt den Cookie; ARM wartet auf den passenden ACK. Danach erwartet der Host READY4, bevor er Request4 sendet. Host-Endstage75 nach Readback74 beweist allein keine ARM-Konsumierung des letzten ACK74.

Falscher Opcode oder veraltete Sequenz im selben Lauf bewirkt keinen Pufferzugriff und keine weitere Producer-Generation. Der Host wartet begrenzt; nach Diagnosetests erfolgt ein vollständiger Systemreset. Kein allgemeines Schreibkommando, kein Sequenzwrap und kein unbegrenzter Stream.

Der native Lauf bestätigt acht Requests, 16 Musterwörter, vier Fehlerantworten, acht Request-Readbacks und 26 Service-ACKs, insgesamt75ACKs einschließlich Kontext. Die Daten bleiben synthetisch. Modelle prüfen zusätzliche Fehlerfälle getrennt vom erfolgreichen nativen Lauf.

Das eigene A5-Format bleibt unabhängig vom originalen Cisco-Firmwarecommand5 und dem öffentlichen Marvell-v7-HostCmd-ABI. [Vorheriger Protokollstand](OWNED-READER-3.235.md).
