# Lesender Adapter für Cisco-RX-Momentaufnahmen

Ein hashgebundener ursprünglicher Cisco-Consumer bei `FILE929BCC` verwendet zwei Ringe mit je 256 LE32-Zeigern. Der neue eigene C-Adapter verarbeitet das daraus belegte normale Transportlayout für Image8006. Er verlangt **exklusive unveränderliche Kopien** und greift nicht auf Live-DMA oder numerische Busadressen zu.

| Feld | Belegtes normales Layout |
| --- | --- |
| Ringslot | LE32; 0 bedeutet leer |
| Numerische CPU-Adresse D | Slotwert minus `20000000` |
| Marker | BE32 bei D+`40` |
| Gesamtlänge | LE16 bei D+`60` |
| Nutzdatenbeginn / Länge | D+`80` / Gesamtlänge minus `80` |
| Free-Ring / Done-Ring | B+`317c..357c` / B+`357c..397c`, Enden exklusiv |

Offsets in der Tabelle sind hexadezimal. H ist `[argument+1c]`, B ist `[H+1054]`. [27 numerische Originalanker](../evidence/original-rx-ring-ABI-3.246.json). Der ursprüngliche Consumer prüft zusätzlich IOS-Paketverweise bei D−`24`/D−`20` und betreibt Freigabe/Nachfüllen; unser Snapshotadapter übernimmt diese Aufgaben nicht.

`nf_rx_snapshot_parse` prüft Profil, Token, Snapshotbereich, Mindestlänge und vollständige Spanne. Er weist die BE32-Sondermarker `ECECECEC` und `0000ECEC` bewusst ab. `nf_rx_snapshot_copy_prefix` validiert die Ansicht erneut und kopiert höchstens die gewünschte Kapazität. Fehler und leere Slots lassen Ausgaben unverändert. Relevante Ausgabealiase werden abgewiesen. `nf_rx_ring_next` berechnet nur den nächsten Cursor im festen 1024-Byte-Ring und schreibt keine Hardwarezeiger.

Gleiche aufgezeichnete Vorher-/Nachher-Token schließen Wiederverwendung beziehungsweise ABA nicht aus. Der Aufrufer muss Besitz, Synchronisation und Lebensdauer sichern. Der Adapter prüft keine Frameklasse und beweist weder ein gültiges 802.11-Paket noch RF-Empfang. Andere öffentliche Marvell-v7-Layouts werden nicht als Cisco-ABI übernommen.

Der Windows-C-Test besteht mit Exit0; ein absichtlicher Kontrollbuild liefert17. Fünf PPC-Modellfälle bestehen, darunter 14.132 CHECKs im Hauptfall, 2.517.291 PPC-Schritte und null ungerade Zugriffe. Die Tests decken Längen0..512, Unterlauf, Abschneidung, Aliase, manipulierte Views, Sondermarker, ungerade Bytepositionen und alle 256 Ringcursor ab. MSR-LE/MSR-EE/fremder PVR werden vor dem Einstieg abgewiesen; UART-DLAB liefert−388. Das eigene Modell bildet keine echte CPU, DMA oder Cachekohärenz unabhängig nach.

Die erste Compilerfassung fasste Bytezugriffe zu ungeraden Wortzugriffen zusammen. Explizite volatile Bytezugriffe verhindern dies in der korrigierten Fassung. Der frühere Testcode erzeugte zudem STHBRX, den die unveränderte Opcodeprüfung zurückwies; Testbyte-Schreiber verhindern diesen Befehl. Diese Vorläufer wurden nicht auf dem AP ausgeführt. [Baukorrekturen](../evidence/rx-snapshot-build-corrections-3.249.json).

Das finale 4864-Byte-Image wurde einmal auf dem AP ausgeführt und meldete `NFRXVIEW1:0000000000003734000080060000000000000000`, also Erfolg und 14.132 CHECKs. Die Automatik252 meldete wegen des LF/CR-Zeilenformats des Monitors irrtümlich eine fehlende Zeile. Der ursprüngliche Fehlerbeleg bleibt erhalten; Audit254 erkennt die tatsächlich vorhandene Zeile und Monitorrückkehr ausdrücklich mit CR-oder-LF-Grenze. Ein zweiter nativer Boot war dafür nicht nötig. Der frühe Readback253 bekam keinen privilegierten EXEC-Zugang; der spätere vollständige Readback256 bestätigt MD5, Original-BOOT, beide Interfaces up, User EXEC und Portschluss. [Bereinigter nativer Beleg](../evidence/native-rx-snapshot-3.254.json).

Der eigene ROM-Test verwendet Privatspeicher, einen eigenen 64 KiB-Stack und die konfigurierte Konsolen-UART. Er startet weder PCI-Enumeration, ARM noch DMA oder Radio-/RF-Kommandos. Nach dem bestätigten Monitorreset läuft wieder Original-IOS. Die ursprünglichen Dateien, BOOT und gespeicherte Konfiguration bleiben erhalten.

Weiter offen sind eine synchronisierte passive Datenquelle, Ringbesitz und Publikationsordnung, Cache-/DMA-Synchronisation, hohe Speicherbereitschaft, Registersemantik, echte RF-Daten,5,9 GHz / 10 MHz und physischer Sampletakt. **Noch kein funktionsfähiger Notfunk-Empfänger.**
