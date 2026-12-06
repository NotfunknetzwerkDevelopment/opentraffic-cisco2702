# Eigener Decoder der RX-Ringbeschreibung

`nf_rx_layout_decode` ergänzt den bisherigen [Snapshotparser](RX-SNAPSHOT.md) um die konkrete numerische Ringbeschreibung. Der neue Baustein liest ausschließlich exklusive unveränderliche 44-Byte-Kopien. Er erzeugt oder sendet keine Befehle und dereferenziert keine Busadressen.

## Belegte Verbindung zwischen Host und ARM

Im Originalpfad ist B der gemeinsame Puffer aus `[H+1054]`. Der Host bereitet Command3 mit 44 Requestbytes und 4 Replybytes vor. Er schreibt die unten genannten RX-Felder. ARM dispatcht Command3 über `1D44`, zunächst nach `114AC`, dann nach `1A324`. Die dortigen Leseoffsets stimmen mit den Host-Stores überein.

| Anfragefeld | Hostwert / ARM-Interpretation |
| --- | --- |
| Byte0 | Opcode3 |
| Byte1 | Status0 oder1; allein kein Ausführungsbeweis |
| LE16 bei2 | Replylänge4 |
| LE32 bei`0C` | Free-Ring-Busadresse `B+2000317C` |
| LE32 bei`10` | Done-Ring-Busadresse `B+2000357C` |
| LE16 bei`16` | 256 Slots pro Ring |

Feld- und Adressoffsets mit Hexziffern sind hexadezimal; Byteanzahlen und Slotzahl sind dezimal. Der PPC-Store des Zahlenwerts1 erzeugt bei der Slotzahl die Bytes `00 01`; ARM liest diese Little-Endian als 256. Ein direkter numerischer Vergleich mit dem PPC-Operanden wäre falsch.

ARM verwendet den letzten Slot **inklusiv** (`Beginn−4+4×Anzahl`), der PPC-Ringhelfer ein **exklusives** Ende. Der Decoder berechnet beide Formen ausdrücklich. Die neue Zuordnung präzisiert den älteren Arbeitsbefund3.266, dessen damaliges Feld zur noch offenen Hostbindung unverändert erhalten bleibt. [20PPC- und20ARM-Anker](../evidence/rx-wire-binding-audit-3.268.json).

Der untersuchte ARM-Helfer114AC schreibt nur globalen Zustand; die Aussage zur unveränderten Anfrage setzt getrennte Speicherbereiche voraus. Nicht alle weiteren Initialisierer-Callees sind vollständig auf Kohärenz und Nebenwirkungen untersucht. Command3 richtet auch weitere TX-/DMA-Strukturen ein und ist hier nicht zur Ausführung freigegeben.

## Prüfungen des eigenen C-Codes

Der Decoder prüft Profil8006, vollständige44Byte, Opcode, Status, Replylänge, Slotzahl256, Alignment,32-Bit-Grenzen, die Ringrelation und Ausgabealiase. Er berechnet CPU-/Busanfänge, exklusive Enden und das inklusive ARM-Ende. Fehler verändern die Ausgabe nicht. Andere Anfragefelder, insbesondere TX-Felder, werden nicht validiert.

Der freistehende Windows-C-Test besteht 2.085 CHECKs. Ein separater Zählerbuild liefert2085 als Exitcode und kontrolliert zugleich die Rückgabecodeauswertung. Derselbe kompilierte C-Selbsttest besteht im eigenen PPC-Ganzzahlmodell mit 2.085 CHECKs, 120.098 Instruktionsschritten und null ungeraden Zugriffen. Dies ist ein Modelllauf mit vielen Assertions, keine 2.085 unabhängigen Hardwarefälle. [Bau und Windows-Ausführung](../evidence/rx-layout-build-3.270.json), [PPC-Modell](../evidence/rx-layout-PPC-model-3.270.json).

Die Tests decken auch ungerade Eingabebytes, Aliase, unveränderte Fehlerausgaben, Countwerte0..257, untere und obere Rechengrenzen sowie alle 256 Donecursor bei drei Basen ab. Der vorhandene Ringcursorhelfer und sein eingefrorenes Objekt bleiben unverändert. Die erste Testfassung enthielt einen durch den Compiler zusammengefassten ungeraden Halfword-Store; nur die Testheader-Schreiber wurden auf explizite Bytezugriffe umgestellt. Der Produktionsdecoder war bereits byteweise. [Erhaltener Korrekturbeleg](../evidence/rx-layout-test-correction-3.270.json).

Zusätzlich läuft ein begrenzter originaler PPC-Storeblock in drei synthetischen RAM-Zuständen offline. Er erzeugt die beobachteten Wirefelder mit256Slots. Das ist weder eine native Messung realer Adressen noch ein vollständiger ARM-Initialisierungslauf. Vollständige Originalfunktionen bleiben außerhalb des Exports. [Datenflussbeleg](../evidence/rx-wire-binding-model-3.268.json).

Eine eigene Quellen-/Artefaktprüfung ist abgeschlossen; für diesen neuen Stand liegt kein abgeschlossener unabhängiger Agentenreview vor. Frühere unabhängige Reviews werden nicht dafür umgedeutet. [Prüfumfang](../evidence/rx-layout-source-check-3.271.json).

## Grenze des neuen Bausteins

Der Decoder beschreibt Ringe, verwaltet aber keinen Live-Pufferbesitz. Er beweist keine Cache-/DMA-Kohärenz und keinen RF-Empfang. Status1 ist nur ein gelesenes Byte. Es wurde kein neues AP-Image installiert oder gebootet; der letzte eigene native AP-Test bleibt3.255.

Als Nächstes sind stabile Datenkopien und die tatsächliche Paket-/Pufferfreigabe an diese Beschreibung anzubinden. Hohe Speicherbereitschaft, Registersemantik, echte RF-Daten,5,9GHz/10MHz und physischer Sampletakt bleiben offen. Der neue Quellcode liegt in `src/rx/`; Buildskripte, Fixtures und Modelle stehen mit ihren ursprünglichen Pfaden im Archiv3.272.
