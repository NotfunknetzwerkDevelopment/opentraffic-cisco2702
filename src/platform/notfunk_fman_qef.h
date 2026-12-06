#ifndef NOTFUNK_FMAN_QEF_H
#define NOTFUNK_FMAN_QEF_H
#include <stdint.h>

enum {
    NF_FMAN_QEF_PREFIX_BYTES = 124,
    NF_FMAN_QEF_DESCRIPTOR_BYTES = 120,
    NF_FMAN_QEF_CODE_OFFSET = 244,
    NF_FMAN_QEF_OVERHEAD_BYTES = 248
};
enum nf_fman_qef_error {
    NF_FMAN_QEF_ARGUMENT = -800, NF_FMAN_QEF_RANGE = -801,
    NF_FMAN_QEF_ALIGNMENT = -802, NF_FMAN_QEF_ALIAS = -803,
    NF_FMAN_QEF_POLICY = -804, NF_FMAN_QEF_TRUNCATED = -805,
    NF_FMAN_QEF_MAGIC = -806, NF_FMAN_QEF_VERSION = -807,
    NF_FMAN_QEF_LAYOUT = -808, NF_FMAN_QEF_LENGTH = -809,
    NF_FMAN_QEF_BUDGET = -810, NF_FMAN_QEF_REVISION = -811,
    NF_FMAN_QEF_CRC = -812
};
struct nf_fman_qef_policy {
    uint32_t soc_model, soc_major, soc_minor;
    uint32_t ucode_major, ucode_minor, ucode_revision;
    uint32_t max_code_bytes;
};
struct nf_fman_qef_view {
    uint32_t container_bytes, code_offset, code_bytes, code_words, iram_offset;
    uint32_t soc_model, soc_major, soc_minor;
    uint32_t ucode_major, ucode_minor, ucode_revision, crc32;
};

/* Eigener byteweiser Parser des engen P1023-QEF-v1-Profils:
 * count=1, split=0, code_offset=244, iram_offset=0, nichtleerer BE32-Code.
 * policy verlangt Modell 1023 DEZIMAL, SoC 1.0/1.1 und exakte erwartete
 * Mikrocodeversion (je 0..255). max_code_bytes ist ein nichtnulles Vielfaches
 * von 4 <= UINT32_MAX-248, nur ein Aufruferbudget, keine IRAM-Kapazitaetszusage.
 * Alle Multibyte-Dateifelder sind BE. Headerlaenge muss blob_bytes entsprechen;
 * kein Trailing, kein rohes Array, keine automatische Formaterkennung.
 * CRC ueber alle Bytes vor dem BE32-Abschlusswort: reflektiertes Polynom
 * EDB88320, Init0/Xorout0, entsprechend U-Boot crc32(-1,p,n)^-1.
 * IDs, traps, eccr, extended_modes, vtraps und reservierte Bytes bleiben
 * uninterpretiert, werden aber vom CRC erfasst. Insbesondere ist eccr
 * 20800000 des oeffentlichen Inputs kein Fehler und keine Hardwaregarantie.
 *
 * blob/policy muessen gueltige unveraenderliche Objekte sein, exklusiv gegen
 * Schreiber fuer die gesamte Aufrufdauer. blob darf ungerade beginnen.
 * out ist ein gueltiges exklusives, korrekt ausgerichtetes Objekt; policy
 * ist ebenfalls korrekt ausgerichtet. Alle drei GANZEN Spannen muessen
 * paarweise getrennt sein. Zeigerueberlauf/Ausrichtung/Aliase werden vor
 * dem ersten Eingaberead geprueft. Fehler erhalten saemtliche out-Bytes;
 * Erfolg schreibt nur out. Keine Allokation, Codekopie, numerische Pointer-
 * dereferenz, MMIO, Loader, Sink oder Hardwareausfuehrung. Gepruefte CRC und
 * Metadaten beweisen weder Authentizitaet noch Revision des realen Boards.
 * Spannenpruefungen ersetzen keine Gueltigkeit realer C-Objekte. Keine
 * Atomizitaets-/Leasegarantie bei fremder Mutation, kein atomarer Publish.
 */
int nf_fman_qef_preflight(const uint8_t *blob, uint32_t blob_bytes,
                         const struct nf_fman_qef_policy *policy,
                         struct nf_fman_qef_view *out);
#endif
