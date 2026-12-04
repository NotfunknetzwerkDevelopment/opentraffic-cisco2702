#include "notfunk_bootrom_owned_357.h"
/* OWN generated containers and scripted observations ONLY. No device, MMIO,
 * DMA, real ACK or firmware execution. Test reset below is not a lifetime API.
 * Production adapter/context must never be reset after publication. */
static struct nf_bootrom_owned_357 s;
static uint8_t image_storage[20001];
uint32_t nf_br357_test_checks;
#define CHECK(x) do{nf_br357_test_checks++;if(!(x))return __LINE__;}while(0)
static void clear(void *p,uint32_t n){volatile uint8_t *b=p;for(uint32_t i=0;i<n;i++)b[i]=0;}
static void little(volatile uint8_t *p,uint32_t n){for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(n>>(8u*i));}
static void big(volatile uint8_t *p,uint32_t n){for(uint32_t i=0;i<4;i++)p[i]=(uint8_t)(n>>(24u-8u*i));}
static uint32_t crc(const uint8_t *p,uint32_t n){uint32_t r=0;for(uint32_t i=0;i<n;i++){
 r^=(uint32_t)p[i]<<24;for(uint32_t j=0;j<8;j++)r=r&0x80000000u?(r<<1)^0x04c11db7u:r<<1;}return r;}
static void header(uint8_t *p,uint32_t tag,uint32_t a,uint32_t n){little(p,tag);little(p+4,a);little(p+8,n);big(p+12,crc(p,12));}
static uint32_t make(uint8_t *im,uint32_t records,uint32_t n){
 clear(&s,sizeof(s));clear(im,20000);const char *magic="Aironet Wireless";
 volatile uint8_t *v=im;
 for(uint32_t i=0;i<16;i++)v[i]=(uint8_t)magic[i];little(im+0x8c,0x8006);
 uint32_t at=256;for(uint32_t k=0;k<records;k++){
  header(im+at,1,0x1000u+0x400u*k,n);
  for(uint32_t j=0;j<n-4u;j++)v[at+16u+j]=(uint8_t)(17u*k+3u*j+1u);
  big(im+at+12u+n,crc(im+at+16u,n-4u));at+=16u+n;
 }header(im+at,4,0,0);return at+16u;
}
static int bytes_same(const uint8_t *a,const uint8_t *b,uint32_t n){for(uint32_t i=0;i<n;i++)if(a[i]!=b[i])return 0;return 1;}
static int prepared_plan(struct nf_bootrom_owned_357 *p,const uint8_t *im,uint32_t n){int r=nf_bootrom_owned_357_plan(p,im,n);return r?r:nf_bootrom_owned_357_stage(p);}
int nf_br357_test(void){
 nf_br357_test_checks=0;uint8_t *im=image_storage;uint32_t n=make(im,1,8);
 CHECK(prepared_plan(&s,im,n)==0);
 CHECK(s.block_count==3 && s.parser.acknowledged_bytes==0 && s.parser.pending==0);
 CHECK(bytes_same(s.headers[0],im+256,16)&&bytes_same(s.bodies[0],im+272,8));
 CHECK(bytes_same(s.headers[1],im+280,16));
 for(uint32_t i=16;i<32;i++)CHECK(s.headers[0][i]==0);
 for(uint32_t i=8;i<512;i++)if(s.bodies[0][i])return __LINE__;
 CHECK(1);
 uint32_t before=crc((const uint8_t *)&s,16896);
 CHECK(nf_bootrom_owned_357_commit(&s,2,16)==NF_BR357_WAIT && !s.publication_commits);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0 && s.publication_commits==1);
 CHECK(prepared_plan(&s,im,n)==NF_BR357_STATE);
 CHECK(nf_bootrom_owned_357_observe(&s,0,16)==NF_BR357_WAIT && !s.accepted_blocks);
 CHECK(nf_bootrom_owned_357_observe(&s,0,8)==0 && s.accepted_blocks==1);
 CHECK(nf_bootrom_owned_357_commit(&s,0,8)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,16)==0 && s.accepted_blocks==2);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,16)==NF_BR357_WAIT);
 CHECK(s.state==NF_BR357_PENDING_TERMINAL_ACK && s.accepted_blocks==2);
 CHECK(nf_bootrom_owned_357_timeout(&s)==NF_BR357_WAIT && s.accepted_blocks==2);
 CHECK(nf_bootrom_owned_357_observe(&s,2,16)==NF_BR357_WAIT);
 CHECK(nf_bootrom_owned_357_observe(&s,0,16)==NF_BR357_DONE);
 CHECK(s.state==NF_BR357_BLOCKS_DONE_PENDING_MODE && s.accepted_blocks==3 && s.publication_commits==3);
 CHECK(s.parser.phase==NF_FW_FINISH_WAIT && s.parser.acknowledged_bytes==40 && !s.parser.retries);
 CHECK(crc((const uint8_t *)&s,16896)==before);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==NF_BR357_STATE);
 CHECK(prepared_plan(&s,im,n)==NF_BR357_STATE);

 n=make(im,1,6);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,6)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,6)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,2,0)==NF_BR357_WAIT);
 CHECK(nf_bootrom_owned_357_observe(&s,0,0)==NF_BR357_DONE); /* 0 allowed, not required */

 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,9)==NF_BR357_CRC);
 CHECK(s.accepted_blocks==0 && s.publication_commits==1 && s.parser.retries==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==NF_BR357_STATE);
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_observe(&s,0,10)==NF_BR357_REQUEST && !s.accepted_blocks);
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
 CHECK(nf_bootrom_owned_357_timeout(&s)==NF_BR357_TIMEOUT && s.publication_commits==1);
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,8)==NF_BR357_REQUEST && !s.publication_commits);
 const uint32_t badcauses[]={1,3,4,0xffffffffu};
 for(uint32_t i=0;i<4;i++){
  n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
  CHECK(nf_bootrom_owned_357_commit(&s,badcauses[i],16)==NF_BR357_IO && !s.publication_commits);
  n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
  CHECK(nf_bootrom_owned_357_commit(&s,0,16)==0);
  CHECK(nf_bootrom_owned_357_observe(&s,badcauses[i],8)==NF_BR357_IO && !s.accepted_blocks);
 }
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(nf_bootrom_owned_357_commit(&s,0,0xffffffffu)==NF_BR357_IO);

 n=make(im,1,16);CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 CHECK(!s.publication_commits && s.headers[0][0]==0);
 n=make(im,1,5);CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 n=make(im,1,4);CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 n=make(im,1,8);header(im+256,1,0x3fffcu,8);
 CHECK(prepared_plan(&s,im,n)==0);
 n=make(im,1,8);header(im+256,1,0x3fffdu,8);
 CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 n=make(im,2,8);header(im+280,1,0x1002,8);
 CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 n=make(im,2,8);header(im+280,1,0x1004,8);
 CHECK(prepared_plan(&s,im,n)==0); /* adjacent target spans */
 n=make(im,1,8);im[272]^=1;
 CHECK(prepared_plan(&s,im,n)==NF_FW_CRC);
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n-1u)<0);
 n=make(im,32,8);CHECK(prepared_plan(&s,im,n)==NF_BR357_PROFILE);
 n=make(im,31,512);CHECK(n==16640 && prepared_plan(&s,im,n)==0);
 CHECK(s.block_count==63 && s.parser.selected_records==32);
 for(uint32_t i=0;i<s.block_count;i++){
  CHECK(s.blocks[i].arena_offset%32u==0);
  CHECK(bytes_same((const uint8_t *)&s+s.blocks[i].arena_offset,im+s.blocks[i].image_offset,s.blocks[i].bytes));
  for(uint32_t j=0;j<i;j++)if(s.blocks[i].arena_offset==s.blocks[j].arena_offset)return __LINE__;
 }CHECK(1);
 n=make(im,2,8);header(im+256,1,0x40000,8);
 CHECK(prepared_plan(&s,im,n)==0 && s.parser.skipped_records==1 && s.block_count==3);
 n=make(im,1,8);CHECK(prepared_plan(&s,im,n)==0);s.headers[0][0]^=1;
 CHECK(nf_bootrom_owned_357_commit(&s,0,16)==NF_BR357_PROFILE && !s.publication_commits);
 n=make(im,1,8);CHECK(prepared_plan(&s,(const uint8_t *)&s,272)==NF_BR357_ALIAS);
 CHECK(prepared_plan(0,im,n)==NF_BR357_ARGUMENT);
 CHECK(prepared_plan((struct nf_bootrom_owned_357 *)((uint8_t *)&s+1),im,n)==NF_BR357_ALIGNMENT);
 /* Deliberately byteunaligned source plus even/non-word record boundaries. */
 im=image_storage+1;n=make(im,1,10);CHECK(prepared_plan(&s,im,n)==0);
 CHECK(bytes_same(s.bodies[0],im+272,10));
 return 0;
}
uint32_t nf_br357_selftest(uint32_t *checks){int r=nf_br357_test();if(checks)*checks=nf_br357_test_checks;return (uint32_t)r;}
