# ARM-Statusroute und Writer100h

ARM-Flag100h bei Frame+54h hat einen konkreten Softwarewriter:1C2D8 setzt die Maske,1C2DC schreibt das Wort. Mehrere ursprüngliche Klassifizierungswege erreichen diesen Writer. Das Flag allein erklärt deshalb kein Raw-MAC-/FCS-Format. Der neue RAM-Test bindet diese Wege bis zu den nächsten echten Grenzen; er erreicht keine Hardware und öffnet keinen Capturehook.

Alle Originaladressen und Offsets mit Hexziffern sind hexadezimal. Der hashgebundene ARM-Recordstream hat1.176.356 Byte,4.327 Records und SHA256 `961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89`; der Lader prüft8.653 CRCs.

## Getrennter Anfang nach der Statusquelle

Der Test beginnt separat bei1B6B4, innerhalb des ursprünglichen aktiven RX-Workerframes. Der vorher auf SP+4 gesicherte Status und Frame54=`Status&FFFFh` sind eigene konsistente RAM-Vorgaben. Die früheren MMIO-, Status-, Allocator- und Helferwirkungen sind nicht ausgeführt.

Die statische Vorgeschichte bleibt konkret:1B118 liest MMIO **8000A3F0**. MOV1B110 bildetA000h, MOVT1B114 ergänzt die obere Hälfte8000h; der folgende LDR verwendet Offset3F0h. Die frühere eigene HandtranskriptionA00003F0 war falsch; [deren Docfassung bleibt separat erhalten](../evidence/rx-status-route-doc-before-address-correction.3.338.md.snapshot). Die Quell-/Modellgrenzen und Zähler sind davon unverändert, weil dieser MMIO-Read nicht ausgeführt wird.1B16C lädt einen Framepointer aus Statusslot+4;1B170 liest dessen LE16-Länge bei+60h. Der vorherige Frame54-Wert wird später bei1B20C geladen, bei1B210 mit UXTH auf16 Bit gekürzt und bei1B214 nach Frame54 zurückgeschrieben. Die eigene Fixture setzt den Zustand hinter diesem Store voraus. Daraus folgt weder ein durchgehender DMA-Abschluss noch eine exklusive Quelle.

Der Body beginnt bei Frame+80h. Er ist im neuen Test vollständig ungemappt; nur der80h-Byte-Header und ein davor liegender eigener Guard sind vorhanden.

## Tatsächliche Zweige

| Originalbedingung ab1B6B4 | Erreichte Grenze |
| --- | --- |
| Gesicherter Status&40h ist0 | Writer100h. |
| Status&40h ist1, Field2EE80≠100h, FC0&3≠0 | Writer100h. |
| Derselbe Fieldzweig, FC0&3=0 und Länge1..127 | Writer100h. |
| Derselbe Fieldzweig, FC0&3=0 und Länge>127 |1B748, vor weiterer Klassifizierung. |
| Derselbe Fieldzweig, FC0&3=0 und Länge0 |1B734, vor dem folgenden MMIO-Zählerread. Keine vollständige Originalframeabweisung. |
| Status&40h ist1, Field2EE80=100h | Selector-/Filterzweige laut nächstem Abschnitt. |

Der Field100h-Zweig prüft zuerst den Selector30352 auf3. Gleichheit erreicht den Writer. Sonst vergleicht er `(LE32[Frame+68h] & LE32[State+50Ch])` mit `LE32[State+500h]` und anschließend LE16[Frame+66h] mit LE16[State+4FEh]. Jeder Unterschied erreicht den Writer, beide Gleichheiten erreichen1B748. Die numerischen Fälle Länge0 beziehungsweise FC-Versionbits1 können dadurch bei passenden eigenen Filtern1B748 erreichen; dies ist keine vollständige Framegültigkeitsprüfung.

State ist2E9CCh, das gelesene Halbwort State+4B4h liegt daher bei2EE80h. Die Werte0/1/100h sind hier numerische Testeingaben ohne vollständige Modusdeklaration. Der Selector ist tatsächlich Byte30352: Die Originalinstruktionen1B6D0/1B6D4 bilden3034Ch,1B6D8 liest+6. Es ist dasselbe Byte wie im separat gebundenen Profilpfad; eine pauschale Band-/MHz-/Passivbedeutung folgt daraus nicht.

## Writer und unbetretene Callees

Der Writer führt exakt einen Wortstore nach Frame54 aus und setzt dort100h. Das eingehende80h bleibt bytegenau erhalten. Bei Objekt+48h&6 und FC1&40h ruft der Originalcode bei1C2FC den Callee19E74 mit r0=Objekt auf. Sonst erfolgt bei1C308 der echte BL nach19080 mit r0=0. Beide Läufe stoppen vor der ersten Calleeinstruktion. Allokations-/Cache-/Schutz-/Scheduler-/Submit- oder Freigabewirkungen werden nicht ersetzt oder als zurückgekehrt angenommen.

Unter der zuvor gebundenen normalen8006-Byteanordnung entspricht ARM-LE32(Frame54)&100h dem PPC-BE16(D54,D55)&1h. Diese Zuordnung erklärt, wie der Softwarewriter das im [Vierbyte-Tailpfad](SNIFFER-TAIL-3.336.md) geprüfte Routingbit erzeugen kann. Der neue Test führt keinen ARM→DMA→PPC-Transfer aus und verbindet die getrennten CPU-Kontexte nicht als reale Kette.

ARM80h bleibt eine Herkunftsgrenze: Der Ausschnitt erzeugt diese Maske nicht neu, sondern erhält den eigenen Eingangsstatus. Es fehlt weiterhin der physische Writer beziehungsweise der vollständige Header-/FCS-Vertrag vor der Statusübergabe. RF-, TXsafe-, Cache-/DMA-Sichtbarkeit und Besitz der ganzen Quelle bleiben offen.

## Nachbau und Umfang

```powershell
node src/analysis/check_rx_status_route_3_337.mjs ..\cisco2702-main-8006 -
```

**672 Fälle /8.741 Assertions /13.488 Originalschritte** bestehen.480 Fälle erreichen den Writer100h. Die vier Stoppgrenzen verteilen sich auf360 Fälle bei19080,120 bei19E74,168 bei1B748 und24 bei1B734. Geprüft sind ganze Header-/Objekt-/State-/Stackbytes, der exakte bedingte Einzelstore, echte Linkwerte und Argumente, die bedingten Mode-/Selector-/FC-/Längenreads sowie der ungemappte Body und alle unbetretenen Peripherie-/Calleegrenzen. Die A32-Speicherzugriffe bleiben strikt ausgerichtet. Es gibt keine neue ISA-Erweiterung oder alte Suitewiederholung.

| Ausgeführter Originalbereich | SHA256 |
| --- | --- |
|1B6B4..1B748 exklusiv | `8a2e5e95c1ff6ec6b9805c4e1f06ccd41b469be9e3d158ca1aaade5dec98b3fb` |
|1C2D4..1C318 exklusiv | `e03fa54e4960c73d6e9ae63f5c00aa8f0b10cd73e8ba71c906077f4ed92d3665` |

[Gebundener Modellbericht](../evidence/rx-status-route-final.3.337.json) · [Eigener Runner](../src/analysis/check_rx_status_route_3_337.mjs).

Die Dateien3.333..3.336 bleiben unverändert. Dieser Stand liefert keine eigene exklusive Vollkopie, keinen validierten Funkframe und keine OpenTraffic-Hardwarezustellung.
