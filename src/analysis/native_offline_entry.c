#include <stdint.h>
#ifndef NF_OFFLINE_TEST
#error NF_OFFLINE_TEST muss den ausgewaehlten C-Selbsttest benennen
#endif
extern uint32_t NF_OFFLINE_TEST(uint32_t *);
/* Ausschliesslich Windows-Testentry ohne CRT/DLL-Importe. */
uint32_t _tls_index = 0;
uint32_t nf_offline_entry(void) {
#ifdef NF_OFFLINE_EXIT_CONTROL
    return 17;
#else
    uint32_t checks = 0;
    uint32_t failure = NF_OFFLINE_TEST(&checks);
#ifdef NF_OFFLINE_COUNT
    return failure ? UINT32_MAX : checks;
#else
    return failure;
#endif
#endif
}
