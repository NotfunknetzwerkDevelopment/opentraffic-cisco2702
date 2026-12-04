#include "notfunk_fman_qef.h"

/* Eigene Implementierung nach Formatfakten, kein kopierter U-Boot-Code.
 * Quellenpin U-Boot 183acb700378a8cfc5d50a01a65de93fb2c24586:
 * drivers/qe/qe.h:230..263 (Layout), drivers/net/fm/fm.c:107..192
 * (ein Descriptor/CRC), lib/crc32.c:179..224 (CRC-Konvention).
 * Absichtlich strenger: echte Inputspanne, kanonische Codegrenzen,
 * IRAMoffset0 und explizite Revisions-/Versions-/Budgetpolicy.
 */
static int span(const void *p, uint32_t n) {
    return (uintptr_t)n <= UINTPTR_MAX - (uintptr_t)p;
}
static int overlap(const void *a, uint32_t n, const void *b, uint32_t m) {
    uintptr_t x = (uintptr_t)a, y = (uintptr_t)b;
    return n && m && (x <= y ? y - x < n : x - y < m);
}
static uint32_t be32(const volatile uint8_t *p) {
    return ((uint32_t)p[0] << 24) | ((uint32_t)p[1] << 16) |
           ((uint32_t)p[2] << 8) | (uint32_t)p[3];
}
static uint32_t qef_crc(const volatile uint8_t *p, uint32_t n) {
    uint32_t c = 0;
    for (uint32_t i = 0; i < n; ++i) {
        c ^= p[i];
        for (uint32_t bit = 0; bit < 8; ++bit)
            c = (c >> 1) ^ ((0u - (c & 1u)) & 0xedb88320u);
    }
    return c;
}
#ifdef NF_FMAN_QEF_TEST
/* Nur Test-ELFs: derselbe CRC-Kern fuer unabhaengigen bekannten Vektor.
 * Keine Produktions-API; Testaufrufer liefert gueltige unveraenderliche Bytes.
 */
uint32_t nf_fman_qef_test_crc32(const uint8_t *p, uint32_t n) {
    return qef_crc(p, n);
}
#endif

int nf_fman_qef_preflight(const uint8_t *blob, uint32_t blob_bytes,
                         const struct nf_fman_qef_policy *policy,
                         struct nf_fman_qef_view *out) {
    if (!blob || !policy || !out) return NF_FMAN_QEF_ARGUMENT;
    if (!span(blob, blob_bytes) || !span(policy, sizeof(*policy)) ||
        !span(out, sizeof(*out))) return NF_FMAN_QEF_RANGE;
    if ((uintptr_t)policy % _Alignof(struct nf_fman_qef_policy) ||
        (uintptr_t)out % _Alignof(struct nf_fman_qef_view))
        return NF_FMAN_QEF_ALIGNMENT;
    if (overlap(blob, blob_bytes, policy, sizeof(*policy)) ||
        overlap(blob, blob_bytes, out, sizeof(*out)) ||
        overlap(policy, sizeof(*policy), out, sizeof(*out)))
        return NF_FMAN_QEF_ALIAS;
    if (policy->soc_model != 1023u || policy->soc_major != 1u ||
        policy->soc_minor > 1u || policy->ucode_major > 255u ||
        policy->ucode_minor > 255u || policy->ucode_revision > 255u ||
        !policy->max_code_bytes || (policy->max_code_bytes & 3u) ||
        policy->max_code_bytes > UINT32_MAX - NF_FMAN_QEF_OVERHEAD_BYTES)
        return NF_FMAN_QEF_POLICY;
    if (blob_bytes < NF_FMAN_QEF_OVERHEAD_BYTES)
        return NF_FMAN_QEF_TRUNCATED;
    const volatile uint8_t *b = blob;
    if (b[4] != 'Q' || b[5] != 'E' || b[6] != 'F')
        return NF_FMAN_QEF_MAGIC;
    if (b[7] != 1u) return NF_FMAN_QEF_VERSION;
    if (b[70] != 0u || b[71] != 1u ||
        be32(b + 224) != 0u || be32(b + 232) != NF_FMAN_QEF_CODE_OFFSET)
        return NF_FMAN_QEF_LAYOUT;
    uint32_t words = be32(b + 228);
    if (!words || words > (UINT32_MAX - NF_FMAN_QEF_OVERHEAD_BYTES) / 4u)
        return NF_FMAN_QEF_LENGTH;
    uint32_t code_bytes = words * 4u;
    if (blob_bytes != code_bytes + NF_FMAN_QEF_OVERHEAD_BYTES ||
        be32(b) != blob_bytes) return NF_FMAN_QEF_LENGTH;
    if (code_bytes > policy->max_code_bytes) return NF_FMAN_QEF_BUDGET;
    uint32_t model = ((uint32_t)b[72] << 8) | b[73];
    if (model != policy->soc_model || b[74] != policy->soc_major ||
        b[75] != policy->soc_minor || b[236] != policy->ucode_major ||
        b[237] != policy->ucode_minor || b[238] != policy->ucode_revision)
        return NF_FMAN_QEF_REVISION;
    uint32_t crc = qef_crc(b, blob_bytes - 4u);
    if (crc != be32(b + blob_bytes - 4u)) return NF_FMAN_QEF_CRC;

    /* Erst nach saemtlichen Fehlergrenzen schreiben; keine Strukturkopie mit
     * versteckter memcpy-Abhaengigkeit und keine Ausgabepaddingbytes.
     */
    out->container_bytes = blob_bytes;
    out->code_offset = NF_FMAN_QEF_CODE_OFFSET;
    out->code_bytes = code_bytes;
    out->code_words = words;
    out->iram_offset = 0;
    out->soc_model = model;
    out->soc_major = b[74];
    out->soc_minor = b[75];
    out->ucode_major = b[236];
    out->ucode_minor = b[237];
    out->ucode_revision = b[238];
    out->crc32 = crc;
    return 0;
}
