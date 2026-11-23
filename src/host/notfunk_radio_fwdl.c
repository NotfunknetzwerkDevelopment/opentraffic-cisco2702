#include "notfunk_radio_fwdl.h"
#include <stddef.h>
#define NF_FW_MAX_BYTES (4u*1024u*1024u)
#define NF_FW_MAX_BLOCK 512u
static uint32_t le32(const uint8_t *p){return (uint32_t)p[0]|((uint32_t)p[1]<<8)|((uint32_t)p[2]<<16)|((uint32_t)p[3]<<24);}
static uint32_t be32(const uint8_t *p){return ((uint32_t)p[0]<<24)|((uint32_t)p[1]<<16)|((uint32_t)p[2]<<8)|p[3];}
static uint32_t crc(const uint8_t *p,uint32_t n){
 uint32_t c=0;
 for(uint32_t i=0;i<n;i++){c^=(uint32_t)p[i]<<24;for(unsigned b=0;b<8;b++)c=(c<<1)^((c&0x80000000u)?0x04c11db7u:0u);}
 return c;
}
static int fail(struct nf_radio_fwdl *s,int code){s->phase=NF_FW_ERROR;s->pending=0;s->error=code;return code;}
static int select_record(struct nf_radio_fwdl *s){
 while(s->record<s->image_bytes){
  const uint8_t *p=s->image+s->record;
  uint32_t size=le32(p+8);
  if(le32(p+4)<=0x3ffffu){s->body_bytes=size;s->phase=NF_FW_HEADER;return 0;}
  s->record+=16u+size;
 }
 return fail(s,NF_FW_FORMAT);
}
int nf_radio_fwdl_init(struct nf_radio_fwdl *s,const uint8_t *image,uint32_t bytes,uint32_t endpoint_id){
 if(!s)return NF_FW_ARGUMENT;
 s->image=NULL;s->image_bytes=0;s->record=0;s->body_bytes=0;s->phase=NF_FW_ERROR;
 s->pending=0;s->retries=0;s->all_records=0;s->selected_records=0;s->skipped_records=0;s->acknowledged_bytes=0;s->error=0;
 if(!image||bytes<272u||bytes>NF_FW_MAX_BYTES)return fail(s,NF_FW_ARGUMENT);
 if(endpoint_id!=0xb15011abu||le32(image+0x8c)!=0x8006u)return fail(s,NF_FW_ID);
 static const uint8_t magic[]="Aironet Wireless";
 for(unsigned i=0;i<sizeof(magic)-1;i++)if(image[i]!=magic[i])return fail(s,NF_FW_FORMAT);
 uint32_t at=256,terminal=0;
 while(at<bytes){
  if(bytes-at<16u||s->all_records>=65536u)return fail(s,NF_FW_FORMAT);
  const uint8_t *p=image+at;uint32_t tag=le32(p),address=le32(p+4),size=le32(p+8);
  if(size>NF_FW_MAX_BLOCK||size>bytes-at-16u)return fail(s,NF_FW_LENGTH);
  if((tag==1u&&(size<4u||address>0xffffffffu-(size-4u)))||
     (tag==4u&&(size!=0u||address!=0u||at+16u!=bytes))||(tag!=1u&&tag!=4u))return fail(s,NF_FW_FORMAT);
  if(crc(p,12)!=be32(p+12)||(size&&crc(p+16,size-4)!=be32(p+12+size)))return fail(s,NF_FW_CRC);
  s->all_records++;if(address<=0x3ffffu)s->selected_records++;else s->skipped_records++;
  terminal=tag==4u;at+=16u+size;
 }
 if(!terminal||at!=bytes)return fail(s,NF_FW_FORMAT);
 s->image=image;s->image_bytes=bytes;s->record=256;s->phase=NF_FW_HEADER;
 return select_record(s);
}
int nf_radio_fwdl_prepare(struct nf_radio_fwdl *s,uint32_t requested,uint8_t *buffer,uint32_t capacity){
 if(!s)return NF_FW_ARGUMENT;
 if(s->phase==NF_FW_ERROR)return s->error?s->error:NF_FW_SEQUENCE;
 if(s->phase==NF_FW_DONE)return NF_FW_COMPLETE;
 if(s->pending)return fail(s,NF_FW_SEQUENCE);
 if(s->phase==NF_FW_FINISH_WAIT){if(requested)return fail(s,NF_FW_SEQUENCE);s->phase=NF_FW_DONE;return NF_FW_COMPLETE;}
 uint32_t expected=s->phase==NF_FW_HEADER?16u:s->body_bytes;
 if(!requested||requested>NF_FW_MAX_BLOCK||requested!=expected)return fail(s,NF_FW_LENGTH);
 if(!buffer||capacity<requested)return fail(s,NF_FW_ARGUMENT);
 uint32_t offset=s->record+(s->phase==NF_FW_BODY?16u:0u);
 if(offset>s->image_bytes||requested>s->image_bytes-offset)return fail(s,NF_FW_FORMAT);
 for(uint32_t i=0;i<requested;i++)buffer[i]=s->image[offset+i];
 s->pending=requested;return NF_FW_OK;
}
int nf_radio_fwdl_ack(struct nf_radio_fwdl *s,uint32_t crc_retry){
 if(!s)return NF_FW_ARGUMENT;
 if(s->phase==NF_FW_ERROR)return s->error?s->error:NF_FW_SEQUENCE;
 if(!s->pending||crc_retry>1u)return fail(s,NF_FW_SEQUENCE);
 if(crc_retry){s->pending=0;if(++s->retries>3u)return fail(s,NF_FW_RETRY_LIMIT);return NF_FW_RETRY;}
 s->acknowledged_bytes+=s->pending;s->pending=0;s->retries=0;
 if(s->phase==NF_FW_HEADER){s->phase=s->body_bytes?NF_FW_BODY:NF_FW_FINISH_WAIT;return NF_FW_OK;}
 if(s->phase!=NF_FW_BODY)return fail(s,NF_FW_SEQUENCE);
 s->record+=16u+s->body_bytes;return select_record(s);
}
