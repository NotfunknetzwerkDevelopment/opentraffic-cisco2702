# Offene native Radiovertraege 3.356

Die neuen statischen Pruefungen grenzen die naechsten Treiberschritte ein. Sie liefern noch keinen aktiven Cisco-RX- oder BootROM-Provider. [Kuratierter Beleg](../evidence/radio-driver-contract-3.356.json).

Der Sender bei FILE `920B70` gehoert zum Runtime-Kommandopfad. Seine Rueckgabe 1 kann ohne den bekannten Doorbellweg entstehen und ist deshalb kein allgemeiner Geraeteausfuehrungsnachweis. Der ausgewaehlte BootROM-8006-Pfad liegt vor A5; ein eigener reiner Blocktransfer koennte dort bei `BLOCKS_DONE/PENDING_MODE` halten. Die bekannte Ready-Signatur folgt erst nach A5. Ein Upload ohne diesen Moduswrite ist allein noch kein Nachweis ausbleibender Firmware- oder Funkwirkung.

Ein Nullbody-Terminalheader muss durch eine frische Transferannahme bestaetigt werden; ein zusaetzlicher Scratch0-Wert oder ein diagnostisches NF-Cookie wird dafuer nicht erfunden. Der Originalcode nutzt fuer CRC-Vergleiche den verbliebenen Pollzaehler. Eine feste Zahl von drei Wiederholungen, gerade Wholebodylaengen bis 512 sowie eine beobachtete Busy-zu-Done-Flanke bei gleicher Folgelaenge 16 waeren ausdrueckliche konservative Regeln des eigenen Profils.

Vor einer aktiven nativen Pumpe fehlen die aktuelle BootROM-Sitzungszuordnung, frische Bestaetigungen je Publish, exklusive Stagingpuffer und deren CPU-/Bus-/WIMG-/Cachebindung. BME aus und PCIe Pending0 vor jeder Wiederverwendung bleiben eine notwendige eigene Bedingung; daraus folgt noch kein belegter BootROM-Reclaim oder ausgeschlossener Future Fetch. Deshalb wurde keine neue generische MMIO-Callbackhuelle als fertiger Treiber ausgegeben.

Beim RX-Kopierpfad stammen die zusaetzlichen QoS-Bytes konkret aus D58/D59 ueber Meta28 und desc30. Der Bodyrequest `P48+8` erweitert das aktuelle Bodyende; die bekannten Frontkuerzungen heben sich am Ende auf, der bedingte Trailerstrip erklaert nur vier Bytes. Die gefuellte Bedeutung der acht Zusatzbytes und deren Zusammenhang mit FCS, MIC oder LLC bleiben offen. Allokationsreserve allein belegt keinen Frameinhalt.

Der Queuepfad kann bei Header plus Body groesser als Slotkapazitaet seine Scatterdeskriptoren nullen und den Headercount aus desc6 verwenden. Daher reicht die fruehere bedingte Formel S>=24 fuer einen Body-GN-Abgriff nicht. Zusaetzlich muessen echter Headercount, H+Breq<=S und ausgeschlossener Fallback gelten; Quellen, gefuellte Spannen, Copycounts und Laufzeitbesitz bleiben zu pruefen. Normaler Callback und Sniffer haben unterschiedliche Freigabepflichten.

Autor- und Peerpruefungen lesen nur begrenzte Originalbereiche und eigene Metadaten. Die 127/1695 Transfer- und 118/134 Geometriepruefungen sind statische Kontrollen. Sie sind keine CPU-, DMA- oder RF-Ausfuehrung. Aeltere Vorschlaege und Passbelege bleiben unveraendert erhalten; die konkreteren Einschraenkungen werden hier ergaenzt.

Der bereits funktionsfaehige Hostkonverter ist separat beschrieben: [PCAPNG zu OpenTraffic](PCAPNG-OTV2-CLI.md). Die tatsaechliche reine CPU-Messung auf dem AP und ihre vollstaendige Original-Recovery sind ebenfalls getrennt belegt: [Cache-Statusprobe](NATIVE-CACHE-STATUS-3.356.md). Physischer ITS-G5-Empfang bei 5900 MHz/10 MHz, vollstaendige Sendeunterdrueckung und echte OpenTraffic-Zustellung bleiben unbewiesen.
