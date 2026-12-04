# Entwicklungsstand 3.265

Der Hostpfad für RX-Pufferpublikation, Tracking und Rückgabe ist durch 39 weitere Originalanker eingegrenzt. Ein begrenztes lesendes Inventar unter Original-IOS ist vollständig erfasst. Der eigene Snapshotparser und das Diagnoseimage bleiben auf Stand 3.255; in diesem Meilenstein wurde kein eigenes Firmwareimage gebootet oder installiert.

| Neue Prüfung | Ergebnis |
| --- | --- |
| Originalanker / begrenzte Codeblöcke | 39 / 3 |
| Barrieren vor LE32-Veröffentlichung | SYNC bei924A30, ISYNC bei924A34, Slotstore bei924A64; Dateioffsets hex |
| Tracking / Hostkennung | 16 Byte / 32 Bit; frühe Trackingfreigabe ist keine bewiesene alte Pufferfreigabe |
| Abstrakte Lebensdauerfälle | 5; keine CPU-/DMA-/RF-Emulation |
| Num Shared Buffers Current | 512; nicht als RX-Slot-/Pufferzahl interpretiert |
| RX Ring Errors: Pak / Order / Max | 0 / 0 / 0; kein Aktivitäts- oder RF-Beweis |
| Originalzustand | BOOT und Flash-MD5 unverändert, beide Interfaces up, User EXEC und COM15 geschlossen |

[Pufferbesitz und Grenzen](RX-OWNERSHIP.md) · [Originalanker](../evidence/original-rx-ownership-3.257.json) · [Bereinigtes IOS-Inventar](../evidence/original-IOS-RX-inventory-3.260.json).

Der Producer allokiert P vor dem Entnehmen des Trackingobjekts T. Vor der Slotveröffentlichung setzt er Schutzverweise und SYNC/ISYNC. Beim Consume werden Schutzfelder vergiftet und T wird früh nachgefüllt. P+24 zeigt phasenabhängig auf D beziehungsweise D+80. Daraus ergibt sich noch keine sichere passive Live-Kopierstelle. Hilfsfunktionen und die Firmware-Seite sind nicht vollständig transitiv untersucht.

Die lesende Prüfung fand zwei kleine Textungenauigkeiten zur Allokationsreihenfolge und zum Ordervergleich plus1 modulo2³². Beide sind vor dem Einfrieren korrigiert. Die Modelle trennen tatsächliche Originalanker und hypothetische Lebensdauerfälle. Frühere Pager-/Kommandoecho-Fehler bleiben erhalten; der vollständige Inventarlauf263 verwendet kurze Befehle.

Der letzte eigene native Firmwaretest bleibt 3.255: 14.132 C-Prüfungen mit synthetischen Snapshots. Neue Original-IOS-Zähler sind keine eigenen RF-Samples. Weiter fehlen geklärte Paket-/Pufferfreigabe, firmwareseitige Done-Publikation, Cache-/DMA-Synchronisation, hohe Speicherbereitschaft, Registersemantik, echte RF-Daten, 5,9 GHz / 10 MHz und physischer Sampletakt. **Noch kein funktionsfähiger OpenTraffic-Empfänger.** Alle 57 vorherigen Checkpoints sind unverändert. [Vorheriger Stand](STATUS-3.255.md).
