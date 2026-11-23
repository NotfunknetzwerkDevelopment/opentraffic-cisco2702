# Eigener begrenzter SRAM-Lesekanal

Der aktuelle Baustein überträgt Daten eines eigenen Acht-Wort-Testpuffers vom Funkprozessor zum Host. Seit 3.235 schreibt ARM die acht Werte vor dem ersten READY in den eigenen Puffer; während der vier Requests bleibt der Inhalt unverändert. Die Wörter sind synthetische Musterdaten. Eine Verbindung zu RF-Samples oder Empfangs-DMA besteht noch nicht.

Die Diagnose verarbeitet genau vier Anfragen. Ein Request hat das Format `A5:Sequenz:Wortoffset:Wortanzahl`, jeweils ein Byte. ARM prüft zuerst Opcode und aktuelle Sequenz, danach Anzahl `1..4` und `Offset+Anzahl<=8`. Erst nach diesen Grenzen wird der Zeiger auf den eigenen verlinkten Puffer berechnet.

| Anfrage | Offset | Anzahl | Erwarteter Status |
| --- | --- | --- | --- |
| 0 | 0 | 4 | 0, vier Wörter |
| 1 | 4 | 4 | 0, vier Wörter |
| 2 | 7 | 2 | 2, Bereich ungültig |
| 3 | 0 | 0 | 1, Anzahl ungültig |

Status und Daten erscheinen mit fortlaufenden Signaturen. Der Host bestätigt jede Antwort und liest das ACK-Register zurück. Die vier Request-Schreibwerte werden ebenfalls zurückgelesen. Nach den vier Anfragen folgt das Abschlusscookie `0x52445231`.

Falscher Opcode oder falsche Sequenz bewirkt keinen Pufferzugriff. Der Host wartet begrenzt und meldet bei fehlendem Fortschritt einen Fehler. Die ursprüngliche ARM-Schleife bleibt dabei im Wartezustand, bis der vollständige Systemreset nach dem Diagnosetest erfolgt. Das ist keine allgemeine Wiederherstellung von hängenden externen Buszugriffen.

Der native Test bestätigt alle vier Requests, acht Nutzwörter, beide Fehlerantworten, vier Request-Rücklesungen und 13 zusätzliche ACK-Rücklesungen. Die Modelle prüfen weitere Fehlerfälle; diese sind getrennt vom erfolgreichen nativen Test zu bewerten.

Das eigene A5-Format ist unabhängig vom originalen Cisco-Firmwarecommand 5 und vom öffentlichen Marvell-v7-HostCmd-ABI.

Der Übergang von unveränderlichen Startdaten zu eigenen Laufzeit-Stores ist separat [mit Start-/Rückgabewerten dokumentiert](MUTABLE-BUFFER.md). Das Requestformat und seine Grenzen ändern sich nicht. Der [frühere Protokolltext](OWNED-READER-3.225.md) bleibt erhalten.
