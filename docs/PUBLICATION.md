# GitHub-Veröffentlichung

Aktuelles Repository nach Benutzeranweisung: https://github.com/NotfunknetzwerkDevelopment/opentraffic-cisco2702
Gewünschte Sichtbarkeit: **privat**. Branch: `main`. `origin` ist auf die neue Adresse umgestellt; die aktuelle Remote-Sichtbarkeit konnte in dieser Sitzung nicht neu bestätigt werden.

Der bisherige Snapshot wurde laut lokalem Git-Pushprotokoll unter `a3062c90e2b28ab8dad7e240a5095e0e48b80a56` übertragen; die Veröffentlichungshinweise folgten unter `0228c4d892a281c40bb6b8495d89541c61f89487`.

Die Meilensteine **3.173, 3.190, 3.202, 3.204, 3.215, 3.225, 3.235, 3.245 und 3.255** waren beim Abschluss von 3.255 nur lokal bestätigt. Inzwischen enthält der lokale Branch den Merge `4e31909375869525167d677968b3bd90668ca6d7` mit dem OpenTraffic-Projektnamen; auch der lokal gespeicherte Verweis `origin/main` zeigt darauf. Diese vorhandene Trackinginformation ersetzt keine neue Abfrage des GitHub-Servers.

Der erneute `fetch origin` an die neue Adresse scheiterte weiterhin vor der Anmeldung an `github.com:443`. Der aktuelle Remote-Stand und ein Upload aus dieser Sitzung sind deshalb nicht neu bestätigt. Die vom Benutzer zusammengeführten Änderungen und die neue README bleiben erhalten.

Vor dem nächsten Push Sichtbarkeit, Standardbranch und aktuellen Remote-Stand prüfen; vorhandene Änderungen erhalten, kein Force-Push. Alle Snapshot-Prüfsummen aus `evidence/export-inventory-3.272.json` prüfen. Erst einen tatsächlich bestätigten Upload als veröffentlicht eintragen.

Der zusätzliche direkte TCP-Test ergab `PingSucceeded: True`, aber `TcpTestSucceeded: False` fürgithub.com:443. Das bestätigt den Verbindungsfehler vor einer Git-Anmeldung; eine zusätzliche Berechtigungslücke ist dadurch nicht nachgewiesen.

Der erneute lesende Remote-Test beim Stand 3.255 scheiterte ebenfalls vor der Anmeldung an github.com:443. Der neue Stand ist lokal gesichert; Sichtbarkeit, Remote-Stand und Upload konnten nicht neu bestätigt werden.

Beim lokalen Abschluss von Stand3.265 bestätigte die Pluginverwaltung GitHub als installiert und aktiviert; zu diesem Zeitpunkt waren hier noch keine GitHub-Werkzeuge verfügbar. Der direkte Fetch scheiterte weiterhin an Port443.

Nach dem Serverneustart sind die GitHub-Werkzeuge verfügbar. Die Integration hat das Repository nun als **privat**, den Standardbranch als `main` und dessen Serverstand als `4e31909375869525167d677968b3bd90668ca6d7` bestätigt. Der direkte Git-Fetch scheitert weiterhin; das ist von der funktionierenden API-Verbindung zu unterscheiden.

Für die überprüfbare API-Veröffentlichung ist der Branch `codex/rx-pufferbesitz-3.265` vorgesehen. Der Upload umfasst den kuratierten Stand einschließlich Archiv. Vor dem Anlegen der Referenz müssen der vom Server zurückgegebene Archiv-Blob-SHA und der gesamte Tree-SHA mit den lokalen Git-Objekten übereinstimmen. Der zugehörige Entwurfs-PR und ein separater lokaler Uploadbeleg halten die tatsächliche Bestätigung fest. Der bestehende Main-Verlauf wird dabei erhalten.

Die vorherige API-Veröffentlichung von3.265 ist bestätigt:Entwurfs-PR1,Commit`3f8be49d5134aeed910693fe97c80d301044cdfd`,Tree`445fc7493cfabe9b2ab39bae0f9787f30a5991fc`;229Remote-Dateiblobs waren bytegleich. Für3.272 ist die Fortschreibung desselben Entwurfsbranchs vorgesehen. Vor jeder Referenzänderung Remote-Head und privateSicht prüfen;neuen Tree/Archivblob mit den lokalen Git-Objekten vergleichen. PR-Referenz und separater Uploadbeleg bestätigen den tatsächlichen neuen Stand.
