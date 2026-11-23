#ifndef NOTFUNK_RADIO_FWDL_H
#define NOTFUNK_RADIO_FWDL_H
#include <stdint.h>
enum { NF_FW_HEADER=1,NF_FW_BODY=2,NF_FW_FINISH_WAIT=3,NF_FW_DONE=4,NF_FW_ERROR=5 };
enum { NF_FW_OK=0,NF_FW_RETRY=1,NF_FW_COMPLETE=2,
 NF_FW_ARGUMENT=-601,NF_FW_FORMAT=-602,NF_FW_CRC=-603,NF_FW_ID=-604,
 NF_FW_SEQUENCE=-605,NF_FW_LENGTH=-606,NF_FW_RETRY_LIMIT=-607 };
struct nf_radio_fwdl {
 const uint8_t *image;
 uint32_t image_bytes,record,body_bytes,phase,pending,retries;
 uint32_t all_records,selected_records,skipped_records,acknowledged_bytes;
 int32_t error;
};
/* Validates an already decompressed complete8006 file,then prepares only the
 * <=0x3ffff address class selected by the native8864 loader. No MMIO,DMA,
 * firmware execution,radio-mode selection,cache or interrupt operations.
 * Structural CRC validation is not cryptographic authentication or RF safety.
 * The caller must keep the validated image immutable for the whole session.
 */
int nf_radio_fwdl_init(struct nf_radio_fwdl *,const uint8_t *,uint32_t,uint32_t);
int nf_radio_fwdl_prepare(struct nf_radio_fwdl *,uint32_t,uint8_t *,uint32_t);
int nf_radio_fwdl_ack(struct nf_radio_fwdl *,uint32_t);
#endif
