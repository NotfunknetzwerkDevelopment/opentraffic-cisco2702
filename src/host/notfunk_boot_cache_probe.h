#ifndef NOTFUNK_BOOT_CACHE_PROBE_3_356_H
#define NOTFUNK_BOOT_CACHE_PROBE_3_356_H
#include <stdint.h>

struct nf_boot_cache_raw {
    uint32_t pvr;
    uint32_t msr;
    uint32_t l1csr0;
    uint32_t l1csr1;
};
_Static_assert(sizeof(struct nf_boot_cache_raw)==16,"raw PPC cache record");

/* Private supervisor-boot-only leaf ABI. MFMSR is already privileged: a valid
 * supervisor boot caller is a prerequisite; the PR test is not a user-mode
 * trap catcher or a promise of a normal error return from user mode.
 * out must denote an exclusively owned writable
 * 16B C object; its physical mapping/ownership is a caller/linker condition.
 * capacity must equal16. Null/alignment/uintptr-end checks precede register
 * reads. -1800: argument/range; -381: MSR/PVR context. These normal returns
 * preserve output. Real privilege/register/memory exceptions are not caught;
 * a store fault may leave only part of the four STW results written.
 * Return0 reports raw sequential MFSpr samples, no DMA/WIMG/TLB guarantee.
 * Only MFSpr1010/1011 are new hardware reads. PVR/MSR are context guards.
 * No SVR/MMIO load, cache operation, SPR/TLB write or external callback.
 */
int nf_boot_cache_read(struct nf_boot_cache_raw *out,uint32_t capacity);
#endif
