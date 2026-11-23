# Getestete eigene Diagnoseimages

Aktuell: `notfunk-radio-context-host-3.165.mzip`, 8064 Byte. Es enthält eigenen ARM-Code und den eigenen PPC-Lader. 49 Messstufen und 49 ACK-Rücklesungen wurden auf dem AP bestätigt. [Nativer Beleg](../evidence/native-context-3.171.json).

Das ältere Alignmentimage 3.146 bleibt unverändert. Die Images sind Diagnoseprogramme. Ein funktionsfähiger Notfunk-Empfänger ist noch nicht vorhanden. Nach den Tests wurde die Original-Firmware wiederhergestellt und vollständig nachgeprüft.

19 ARM- und 96 kompilierte PPC/ARM-Modellfälle gehören zum aktuellen Kontextimage. Optionale UDF-Fallbacks für nicht lesbare Kontextregister sind modellgeprüft; die drei Register waren im nativen Lauf direkt lesbar.
