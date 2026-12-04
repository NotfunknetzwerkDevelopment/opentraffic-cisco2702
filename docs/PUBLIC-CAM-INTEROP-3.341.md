# Externe CAM-Referenzen und vorhandene Parsergrenzen

Die zwei ausdrücklich genehmigten öffentlichen Wireshark-Beispieldateien bleiben unverändert im privaten Referenzordner. Ihre Containertriage ist in [PUBLIC-CAM-CONTAINER-3.341.md](PUBLIC-CAM-CONTAINER-3.341.md) beschrieben. Eine öffentlich angebotene Sampledatei beweist weder eine reale RF-Aufzeichnung noch Cisco-RX, authentische Nachrichten oder korrekte Positionsdaten.

Die neue341-Komposition ruft bestehende, hashgebundene C-Funktionen im unveränderten PPC-Modell auf. Es gibt keinen neuen C-Build, keine Anpassung der Captureheader und keine Hardwareausführung. Sie trennt drei tatsächlich geprüfte Ergebnisse:

| Eingabe und Operation | Ergebnis |
| --- | --- |
|10 ungesicherte GN-Spannen mit je87 Byte, direkt an den vorhandenen `nf_gn_shb_decode` |10×`NF_GN_HOPS`/−306: RHL1 und MHL10 passen nicht zum bisherigen engen RHL=MHL=1-Profil. |
|37 gesicherte GN-Spannen, direkt an dieselbe C-Funktion |37×`NF_GN_VERSION`/−302: Basicversion0 wird vor dem next2-Sicherheitscheck abgewiesen. Sicherheitsinhalte bleiben opaque. |
|10 separate ungesicherte Anwendungsspannen mit je43 Byte, an `nf_its_pdu_header_decode` mit ausdrücklich vom Aufrufer deklariertem Headerprofil |Status0, rohe protocolVersion2/messageID2 und37 Bodybytes. Keine CAM-Body-, Schemaherkunfts-, Identitäts- oder Authentizitätsprüfung. |

Es gibt **keine erfolgreiche GN→PDU-Kette** in diesem Referenzkorpus. Nach der GN-Abweisung wird kein PDU-Decoder aufgerufen. Die zusätzliche Headeroperation ist eine eigene API: Ihre strukturelle Anwendungsspanne beginnt hinter Basic4/Common8/SHB28/BTP4 in der gepinnten ungesicherten Referenz. Sie verwendet keine erfolgreiche alte GN-View. Das Aufruferschema `cdd-1.3.1-uper` ist eine ausdrückliche Testdeklaration und keine aus dem Dateinamen oder BTP-Port abgeleitete Profilerkennung. Gesicherte Referenzinhalte werden dieser Operation nicht zugeführt.

```javascript
import {
  analyzePublicCamInterop,
  readPublicUnsecuredPduHeaders
} from './src/analysis/public_cam_interop_3_341.mjs';

const negativeGN = analyzePublicCamInterop('unsecured');
const separateHeader = readPublicUnsecuredPduHeaders('cdd-1.3.1-uper');
```

Die StationID wird bei der sechs Byte langen C-Headeroperation intern als privates Ausgabefeld geschrieben. Die neue API liest oder veröffentlicht dieses Ausgabewort nicht. Ergebnis und Beleg enthalten nur freigegebene Status-/Versions-/Nachrichtenkennungen, Längen, Hashes und Zähler; keine StationIDs, Positionen, Zeitstempelwerte oder Rawcapturebytes. Der GN-Read-Audit erfasst sämtliche Modell-Loadbreiten8/16/32/32le und bestätigt das Ende vor LPV/BTP/Anwendungsdaten. Bei den GN-Fehlern bleiben die ganzen64 Ausgabebytes und alle Guards erhalten; bei allen Aufrufen bleiben die Eingabebytes unverändert und die Aufruf-ABI ist geprüft.

Die Originaldateien sind Ethernet/LinkType1 mit EPBs und zusätzlichen Containeroptionen. Der unveränderte333-Reader und die darauf aufbauenden336/338-Forwarder verwerfen sie zuerst mit `section_profile`. Das ist die tatsächlich beobachtete erste Abweisung, kein bereits erreichter LinkType-Check. Auch mit `publish:true` und ausdrücklicher lokaler Broker-URI bleibt die Zahl der `tls.connect`-Aufrufe0. Die Tests ersetzen `tls.connect` durch einen verbietenden Zähler; sie öffnen keinen Socket. Es werden weder802.11-Header erfunden noch Daten als LinkType105 umetikettiert oder FCS-Bytes ohne Deklaration entfernt.

```powershell
node src/analysis/check_public_cam_interop_3_341.mjs -
```

Der Check besteht mit103 Assertions,47 tatsächlichen GN-C-Aufrufen und10 davon getrennten PDU-C-Aufrufen. Er prüft beide Originalcontainer im333-Reader sowie in336/338 im Dry-run und bei expliziter Publishoption, bei338 zusätzlich mit Einbyte- und4093-Byte-Chunking. Die zehn Headeroperationen liefern ausschließlich die oben genannten freigegebenen Metadaten. [Frischer Interopbeleg](../evidence/public-cam-interop-final.3.341.json).

Bestehende C-/ELF-/333-/336-/337-/338-Dateien bleiben bytegleich. Eine Ethernet-Weiterleitungs-ABI, ein neuer GN-Sicherheitsdecoder, OpenTrafficMap-Kompatibilität oder tatsächliche MQTT-Zustellung werden damit nicht eingeführt oder nachgewiesen.
