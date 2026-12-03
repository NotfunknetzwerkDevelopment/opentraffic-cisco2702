#include "notfunk_bootrom_owned_357.h"
_Static_assert(sizeof(((struct nf_bootrom_owned_357 *)0)->headers)==1024,"headers");
_Static_assert(sizeof(((struct nf_bootrom_owned_357 *)0)->bodies)==15872,"bodies");
_Static_assert(offsetof(struct nf_bootrom_owned_357,bodies)==1024,"contiguous arenas");
_Static_assert(_Alignof(struct nf_bootrom_owned_357)==32,"arena alignment");
static int span(const void *p,uint32_t n){return (uintptr_t)n<=UINTPTR_MAX-(uintptr_t)p;}
static int overlap(const void *a,uint32_t n,const void *b,uint32_t m){
 uintptr_t x=(uintptr_t)a,y=(uintptr_t)b;return n&&m&&(x<=y?y-x<n:x-y<m);
}
static uint32_t le(const volatile uint8_t *p){return (uint32_t)p[0]|(uint32_t)p[1]<<8|(uint32_t)p[2]<<16|(uint32_t)p[3]<<24;}
static int valid(struct nf_bootrom_owned_357 *s){return s && span(s,sizeof(*s)) && !((uintptr_t)s%32u);}
static int error(struct nf_bootrom_owned_357 *s,int r){s->state=NF_BR357_ERROR;s->error=r;return r;}
static uint8_t *slot(struct nf_bootrom_owned_357 *s,const struct nf_br357_block *b){return (uint8_t *)s+b->arena_offset;}
int nf_bootrom_owned_357_plan(struct nf_bootrom_owned_357 *s,const uint8_t *image,uint32_t bytes){
 if(!s||!image)return NF_BR357_ARGUMENT;
 if(!span(s,sizeof(*s))||!span(image,bytes))return NF_BR357_RANGE;
 if((uintptr_t)s%32u)return NF_BR357_ALIGNMENT;
 if(overlap(s,sizeof(*s),image,bytes))return NF_BR357_ALIAS;
 if(s->state!=NF_BR357_EMPTY||s->publication_commits)return NF_BR357_STATE;
 int r=nf_radio_fwdl_init(&s->parser,image,bytes,0xb15011abu);
 if(r)return error(s,r);
 if(!s->parser.selected_records||s->parser.selected_records>32u)return error(s,NF_BR357_PROFILE);
 /* First pass validates the additional profile before filling any slot. */
 uint32_t starts[31],lengths[31],used=0,total=0;
 for(uint32_t at=256;at<bytes;){
  uint32_t a=le(image+at+4),n=le(image+at+8);
  if(a<=0x3ffffu && n && ((n&1u)||n==16u||n<4u||n-4u>0x40000u-a))return error(s,NF_BR357_PROFILE);
  if(a<=0x3ffffu && n){
   uint32_t len=n-4u;
   for(uint32_t j=0;j<used;j++)if(len&&lengths[j]&&(a<=starts[j]?starts[j]-a<len:a-starts[j]<lengths[j]))return error(s,NF_BR357_PROFILE);
   starts[used]=a;lengths[used++]=len;total+=len;
  }
  at+=16u+n; /* frozen init proved exact, bounded record extents */
 }
 if(!total)return error(s,NF_BR357_PROFILE);
 uint32_t h=0,b=0,k=0;
 for(uint32_t at=256;at<bytes;){
  uint32_t a=le(image+at+4),n=le(image+at+8);
  if(a<=0x3ffffu){
   struct nf_br357_block *d=&s->blocks[k++];d->image_offset=at;d->bytes=16;
   d->arena_offset=(uint32_t)offsetof(struct nf_bootrom_owned_357,headers)+32u*h;
   h++;
   if(n){
    d=&s->blocks[k++];d->image_offset=at+16u;d->bytes=n;
    d->arena_offset=(uint32_t)offsetof(struct nf_bootrom_owned_357,bodies)+512u*b;
    b++;
   }
  }
  at+=16u+n;
 }
 s->block_count=k;s->current=0;s->state=NF_BR357_PLANNED;
 return NF_BR357_OK;
}
int nf_bootrom_owned_357_stage(struct nf_bootrom_owned_357 *s){
 if(!valid(s))return NF_BR357_ARGUMENT;
 if(s->state!=NF_BR357_PLANNED||s->publication_commits)return NF_BR357_STATE;
 for(uint32_t k=0;k<s->block_count;k++){
  const struct nf_br357_block *d=&s->blocks[k];
  uint32_t cap=d->arena_offset<1024u?32u:512u;
  volatile uint8_t *dst=slot(s,d);const volatile uint8_t *src=s->parser.image+d->image_offset;
  for(uint32_t j=0;j<cap;j++)dst[j]=j<d->bytes?src[j]:0;
 }
 s->state=NF_BR357_STAGED;return NF_BR357_OK;
}
int nf_bootrom_owned_357_commit(struct nf_bootrom_owned_357 *s,uint32_t cause,uint32_t scratch){
 if(!valid(s))return NF_BR357_ARGUMENT;
 if(s->state!=NF_BR357_STAGED||s->current>=s->block_count)return NF_BR357_STATE;
 const struct nf_br357_block *d=&s->blocks[s->current];
 if((cause!=0u&&cause!=2u)||scratch==0xffffffffu)return error(s,NF_BR357_IO);
 if(cause==2u)return NF_BR357_WAIT;
 if(scratch!=d->bytes)return error(s,NF_BR357_REQUEST);
 int r=nf_radio_fwdl_prepare(&s->parser,scratch,s->check,512);
 if(r)return error(s,r);
 for(uint32_t i=0;i<d->bytes;i++)if(s->check[i]!=slot(s,d)[i])return error(s,NF_BR357_PROFILE);
 s->seen_busy=0;s->last_cause=cause;s->last_scratch=scratch;
 s->publication_commits++;s->state=NF_BR357_PUBLISHED;
 return NF_BR357_OK;
}
int nf_bootrom_owned_357_observe(struct nf_bootrom_owned_357 *s,uint32_t cause,uint32_t scratch){
 if(!valid(s))return NF_BR357_ARGUMENT;
 if(s->state!=NF_BR357_PUBLISHED&&s->state!=NF_BR357_PENDING_TERMINAL_ACK)return NF_BR357_STATE;
 s->last_cause=cause;s->last_scratch=scratch;
 if((cause!=0u&&cause!=2u)||scratch==0xffffffffu)return error(s,NF_BR357_IO);
 if(cause==2u){s->seen_busy=1;return NF_BR357_WAIT;}
 if(scratch&1u)return error(s,NF_BR357_CRC);
 int terminal=s->current+1u==s->block_count;
 if(terminal){
  if(!s->seen_busy){s->state=NF_BR357_PENDING_TERMINAL_ACK;return NF_BR357_WAIT;}
 }else{
  uint32_t now=s->blocks[s->current].bytes,next=s->blocks[s->current+1u].bytes;
  if(scratch==now)return NF_BR357_WAIT;
  if(scratch!=next)return error(s,NF_BR357_REQUEST);
 }
 int r=nf_radio_fwdl_ack(&s->parser,0);if(r)return error(s,r);
 s->accepted_blocks++;s->current++;
 if(terminal){s->state=NF_BR357_BLOCKS_DONE_PENDING_MODE;return NF_BR357_DONE;}
 s->state=NF_BR357_STAGED;return NF_BR357_OK;
}
int nf_bootrom_owned_357_timeout(struct nf_bootrom_owned_357 *s){
 if(!valid(s))return NF_BR357_ARGUMENT;
 if(s->state!=NF_BR357_PUBLISHED&&s->state!=NF_BR357_PENDING_TERMINAL_ACK)return NF_BR357_STATE;
 if(s->current+1u==s->block_count){s->state=NF_BR357_PENDING_TERMINAL_ACK;return NF_BR357_WAIT;}
 return error(s,NF_BR357_TIMEOUT);
}
