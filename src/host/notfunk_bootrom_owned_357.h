#ifndef NOTFUNK_BOOTROM_OWNED_357_H
#define NOTFUNK_BOOTROM_OWNED_357_H
#include "notfunk_radio_fwdl.h"
#include <stddef.h>

enum {
 NF_BR357_EMPTY=0, NF_BR357_PLANNED=1, NF_BR357_PUBLISHED=2,
 NF_BR357_PENDING_TERMINAL_ACK=3, NF_BR357_BLOCKS_DONE_PENDING_MODE=4,
 NF_BR357_ERROR=5, NF_BR357_STAGED=6,
 NF_BR357_OK=0, NF_BR357_WAIT=1, NF_BR357_DONE=2,
 NF_BR357_ARGUMENT=-1800, NF_BR357_RANGE=-1801, NF_BR357_ALIAS=-1802,
 NF_BR357_ALIGNMENT=-1803, NF_BR357_STATE=-1804, NF_BR357_PROFILE=-1805,
 NF_BR357_REQUEST=-1806, NF_BR357_IO=-1807, NF_BR357_CRC=-1808,
 NF_BR357_TIMEOUT=-1809, NF_BR357_BLOCKED=-1810,
 NF_BR357_MAX_RECORDS=32, NF_BR357_MAX_BLOCKS=63,
 NF_BR357_IMAGE_MAX=4*1024*1024
};
struct nf_br357_block { uint32_t image_offset,bytes,arena_offset; };
struct nf_bootrom_owned_357 {
 _Alignas(32) uint8_t headers[32][32];
 _Alignas(32) uint8_t bodies[31][512];
 uint8_t check[512]; /* CPU-only: NEVER a published DMA source. */
 struct nf_radio_fwdl parser;
 struct nf_br357_block blocks[63];
 uint32_t state,block_count,current,publication_commits,accepted_blocks;
 uint32_t seen_busy,last_cause,last_scratch;
 int32_t error;
};

/* New restricted OWN-image protocol, not a generic device/firmware loader.
 * Context must be a valid exclusive zero-initialized align32 C object. Image
 * is a complete exclusive immutable decompressed8006 container for the whole
 * session. No pointer/access validation can prove that ownership. Whole image
 * and context are disjoint. At most32 SELECTED records including terminal;
 * selected bodies4..512, even, !=16. Entire target data span <=0x40000,
 * no selected data-span overlap and total data payload must be nonempty.
 * Skipped records retain the frozen parser's checks and image<=4MiB budget.
 * plan validates everything and builds metadata WITHOUT writing staging.
 * stage fills all slots; the real adapter first disables BME/drains Pending0.
 * All slots are filled/cleaned before publication. No reset/replan API exists.
 * Headers32*32 + bodies31*512 =16896 staged bytes, each slot align32.
 *
 * commit is called immediately before real pointer/doorbell writes, using
 * fresh actual prepublication MMIO values. It conservatively quarantines the
 * context BEFORE those writes, even if a subsequent bus write fails. Never
 * infer physical publication or hardware execution from this pure function.
 * Prepared bytes are compared with the prefilled slot via CPU-only check[].
 * Own strict Cause profile: ONLY0(done)/2(busy); all other values reject.
 * This is stricter than the original polling loop's exact2 comparison.
 * Ordinary ACK: preScratch=request, then Cause0 and exact different expected
 * 16<->body length, CRCclear. Terminal additionally requires observed Cause2
 * AFTER its commit then Cause0, CRCclear. No required extraScratch0/cookie.
 * This is an OWN acceptance profile conditional on exclusive cold BootROM,
 * not a session/freshness proof derived from arbitrary register numbers.
 * 0 CRC retries. A missing terminal ACK remains PENDING_TERMINAL_ACK.
 * DONE stops in frozen parser FINISH_WAIT: no fictitious device0/READY/A5.
 *
 * After ANY publication_commit the ENTIRE context/staging stays immutable
 * except CPU-only state/check until physical device/AP reset. No return/free,
 * monitor reload, BSS reinitialization or reused slots while device may fetch.
 * Pure scripted tests prove only this software state machine, no DMA/RF facts.
 */
int nf_bootrom_owned_357_plan(struct nf_bootrom_owned_357 *,const uint8_t *,uint32_t);
int nf_bootrom_owned_357_stage(struct nf_bootrom_owned_357 *);
int nf_bootrom_owned_357_commit(struct nf_bootrom_owned_357 *,uint32_t cause,uint32_t scratch);
int nf_bootrom_owned_357_observe(struct nf_bootrom_owned_357 *,uint32_t cause,uint32_t scratch);
int nf_bootrom_owned_357_timeout(struct nf_bootrom_owned_357 *);

enum { NF_BR357_COLD_ROM_EXCLUSIVE=1, NF_BR357_RESIDENT_UNTIL_RESET=2,
 NF_BR357_CONTROLLED_HF=4, NF_BR357_OWN_IMMUTABLE_IMAGE=8,
 NF_BR357_ALL_CONDITIONS=15 };
/* Concrete PPC adapter; disabled unless compiled with
 * -DNF_BOOTROM_357_ENABLE_ACTIVE=1 AND caller_conditions is EXACTLY15.
 * Those caller assertions are NOT measured/authenticated by this function.
 * No existing startup/main calls it. Default build cannot initiate transfer.
 * Uses the historically bound standalone mapping and actual own PPC accessors;
 * rechecks full context/mapping/whole arena span. No I/O callbacks or simulator.
 * After first publication commit it NEVER returns, including DONE/error.
 * It attempts BMEoff/Pending0 then emits numerical status and remains resident;
 * neither quiescence nor reservation is represented as a reclaim permission.
 * Upload may affect firmware/RF even without A5. This is not READY/RFinactive.
 * Supervisor/valid standalone exception context is required even to execute
 * privileged MFMSR/MFSPR. Bus/SPR exceptions are outside C error handling;
 * bounded loops/NoReturn source paths do not constitute a hardware trap proof.
 * Pointer stores use the historical LE write+SYNC ordering, not an invented
 * device echo/readback guarantee. No new read of an unbound register is added.
 */
int nf_bootrom_owned_357_ppc_run(const uint8_t *,uint32_t,uint32_t caller_conditions);
#endif
