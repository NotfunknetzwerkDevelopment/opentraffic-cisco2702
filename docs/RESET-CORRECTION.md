# Korrektur der ursprünglichen Reset-Auswertung

Die eingefrorene Auswertung 3.112 behauptete irrtümlich, `0x338: E59FF048` lade das Sprungziel aus `0x380`. Bei A32 gilt PC = Instruktionsadresse + 8. Tatsächlich lautet die Literaladresse `0x338 + 8 + 0x48 = 0x388`; dort steht `0x4d0`.

Das Literal `0x380 = 0xd1032028` wird an anderen Stellen als Datenadresse verwendet. Es ist kein belegter direkter Reset-Codeeinsprung. Der unabhängige Prüfagent fand den Fehler; eine separate Offline-Prüfung bestätigte die Zielrechnung. Historische Belege wurden erhalten und werden durch diese Korrektur ergänzt.

Der korrigierte statische Pfad führt von `0x4d0` über Thumb `0x24a14` nach ARM `0xcd0`. Nach weiteren Aufrufen und Initialisierungsschritten füllt der Originalcode die Spanne `[0xd103047c,0xd1039748)` byteweise mit null. Die Problemadresse `0xd1032028` liegt mit Offset `0x1bac` darin. Das beweist weder die Zugänglichkeit aus dem minimalen eigenen Startkontext noch die tatsächliche Ausführung dieser ursprünglichen Nullfüllung.

Die zusätzlichen ursprünglichen SCTLR-Masken `V|Z|I|C|M` ergeben aus dem gemessenen Erstwert denselben Kontrollwert wie die eigene V-Löschung. Andere ursprüngliche Cache-/TLB-Schritte und Peripherieinitialisierungen bleiben zu untersuchen. Keiner der unbekannten Originalwrites wurde übernommen.

Die Erreichbarkeit der separaten Routine `0x298` mit ihrem hohen Datenload sowie des Tabellenverbrauchers `0x21360` ist weiterhin offen. Eine Suche nach direkten Zweigen schließt indirekte Aufrufe nicht aus.

Belege: [Reset-Literal-Korrektur](../evidence/reset-path-correction-3.167.json), [Startup und Nullfüllspanne](../evidence/original-startup-zero-range-3.172.json).
