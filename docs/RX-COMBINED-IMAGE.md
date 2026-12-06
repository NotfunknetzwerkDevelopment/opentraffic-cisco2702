# Kombiniertes eigenes RX-Diagnoseimage

Das eigene Image **3.277** ist gebaut und besteht neun vollständige Modellläufe. Es kombiniert den bisherigen C-Snapshotparser und den neuen C-Decoder der Ringbeschreibung. **Eine native Ausführung dieses neuen Images ist nicht bestätigt.** Der Hardwareversuch 3.280 endete bereits vor einer Dateiübertragung. Nach einem unerwartet ausgelösten Originalneustart ist die erneute Bestätigung des Originalbetriebs noch offen.

## Gebauter Kandidat und Modellnachweis

| Merkmal | Wert |
| --- | --- |
| Eigenes Image | `notfunk-rx-combined-3.277.mzip` |
| Größe | 6.656 Byte |
| MD5 | `078a4e6da80ba9fcdab7ff07891724b1` |
| Eigener privater Speicherumfang | 81.920 Byte |
| Snapshot-Selbsttest | 14.132 synthetische CHECKs |
| Ringbeschreibungs-Selbsttest | 2.085 synthetische CHECKs |
| Insgesamt | 16.217 synthetische CHECKs |
| Normallauf im eigenen PPC-Modell | 2.637.857 Schritte |

Die vier älteren C-Objekte und ihre Quellen werden anhand der eingefrorenen Belege gebunden. Der neue C-Einstieg ruft beide Selbsttests auf und gibt acht numerische Felder mit der Kennung `NFRXALL1` aus. Der bekannte eigene Bootstart, ein eigener Stack und die bekannte Konsolen-UART werden wiederverwendet. Das Image erzeugt keine Radioanfragen und startet keine PCI-, ARM-, DMA- oder RF-Initialisierung.

Die neun Modellläufe decken Normalbetrieb, die abgewiesenen MSR-Kontexte LE/EE/IR/DR/PR, ein fremdes PVR-Profil, UART-DLAB und UART-Timeout ab. Alle 18 nichtflüchtigen Register werden vorab mit unterschiedlichen Werten belegt und bleiben erhalten. Kein ungerader Zugriff, keine geschützten SPR-Änderungen und keine TLB-Zugriffe wurden im Modell beobachtet. Das ist eine eigene fokussierte Modellprüfung; ein neuer unabhängiger Review und eine native Bestätigung fehlen.

## Was beim Hardwareversuch tatsächlich geschah

Die frische Vorprüfung 3.279 bestätigte Original-BOOT, die Prüfsumme des bisherigen Images 3.248, beide ursprünglichen Funkinterfaces als „up“, User EXEC und einen geschlossenen Port. Danach wurde ein vorübergehender Diagnoseboot versucht.

IOS fragte nach ungespeicherten Konfigurationsänderungen. Die neue Abbruchbehandlung sendete Ctrl-C und ein Zeilenende. Das war fehlerhaft: Das Protokoll zeigt anschließend eine Reload-Bestätigung und einen tatsächlich ausgelösten Originalneustart. Die erwartete EXEC-Rückkehr blieb aus. Die Wirkung auf vorherige ungespeicherte Laufzeitänderungen ist nicht nachgewiesen; ihr Erhalt darf nicht behauptet werden.

Der Ablauf erreichte keinen Bootmonitorbefehl und keine XMODEM-Übertragung. Das neue Image wurde somit weder installiert noch gestartet. Nachfolgende Lese-, Neusynchronisierungs- und Breakversuche lieferten keinen vollständigen IOS- oder Bootmonitorprompt. Alle seriellen Ports sind geschlossen. Der Benutzer wurde um einen Stromneustart gebeten. Eine neue Prüfung von Original-BOOT und beiden Funkinterfaces steht aus; die Ursache der fehlenden Konsolenantwort ist offen.

Der fehlgeschlagene private Ablauf ist für eine Wiederholung gesperrt und bleibt mit seinen Belegen erhalten. Vor einem weiteren Bootversuch muss zuerst der Originalbetrieb frisch bestätigt und die Behandlung der Speicher-/Reloadfragen korrigiert werden. Private Konsolenprotokolle und Zugriffsskripte werden nicht veröffentlicht. Der kuratierte Bericht enthält ausschließlich Prüfwerte, Hashes und den tatsächlichen Versuchsausgang.

## Nachbauen ohne Hardwarezugriff

Das Ergänzungspaket 3.283 wird über das unveränderte Basisarchiv **3.272** entpackt. Es enthält ausschließlich neue eigene Entwicklungsstände und überschreibt keine Dateien des Basisarchivs. Die Basis ist `OpenTraffic-RX-Ringbeschreibung-3.272.zip`, SHA256 `0410ab56e5975054a2d022eb49d6531b7221f0e1c82e8c61edcc3b873e430ceb`. Compiler Zig 0.13.0 ist separat erforderlich; die Buildbindung prüft dessen SHA256.

Für einen frischen Build eine separate Arbeitskopie aus dem Basisarchiv anlegen und aus der Ergänzung nur `build_rx_combined_3_277.py` sowie `firmware-draft-3.278/check_rx_combined_3_278.mjs` übernehmen. Die mitgelieferten vorgebauten Artefakte aus 3.277 und die beiden JSON-Berichte aus 3.278 dabei nicht in diese Build-Arbeitskopie übernehmen, weil bestehende Erfolgsdateien geschützt sind. Dann aus deren Wurzel ausführen:

```powershell
python -B build_rx_combined_3_277.py
node firmware-draft-3.278/check_rx_combined_3_278.mjs
```

Kein enthaltenes Build-/Modellwerkzeug öffnet eine serielle Schnittstelle.

Die Erweiterungen seit 3.273 bleiben Arbeitsbefunde. Der letzte eingefrorene Gesamtcheckpoint bleibt 3.272 mit 59 Checkpoints. Es gibt weiterhin keinen funktionsfähigen Funkempfänger und keinen sicheren Live-Kopiervertrag.
