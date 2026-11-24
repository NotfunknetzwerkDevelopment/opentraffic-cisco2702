#include "notfunk_rx_layout.h"
#include "notfunk_rx_snapshot.h"
#include <stddef.h>
#define CHECK(x) do{++*checks;if(!(x))return (uint32_t)__LINE__;}while(0)
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v;}
static void byte(uint8_t *p,uint32_t at,uint8_t v){((volatile uint8_t *)p)[at]=v;}
static void le32(uint8_t *p,uint32_t v){for(uint32_t i=0;i<4;i++)((volatile uint8_t *)p)[i]=(uint8_t)(v>>(i*8));}
static void le16(uint8_t *p,uint32_t v){((volatile uint8_t *)p)[0]=(uint8_t)v;((volatile uint8_t *)p)[1]=(uint8_t)(v>>8);}
static uint32_t hash(const void *p,uint32_t n){uint32_t v=2166136261u;for(uint32_t i=0;i<n;i++)v=(v^((const uint8_t *)p)[i])*16777619u;return v;}
static void request(uint8_t *p,uint32_t base){
 fill(p,NF_RX_INIT_BYTES,0);byte(p,0,3);le16(p+2,4);
 le32(p+0xc,base+0x2000317cu);le32(p+0x10,base+0x2000357cu);le16(p+0x16,256);
}
uint32_t nf_rx_layout_selftest(uint32_t *checks){
 _Alignas(4) uint8_t storage[100];uint8_t *p=storage+1;
 struct nf_rx_layout out;fill(&out,sizeof(out),0xa5);uint32_t untouched=hash(&out,sizeof(out));
 *checks=0;request(p,0x01000000u);
 CHECK(nf_rx_layout_decode(0x8006,NULL,44,&out)==NF_RX_LAYOUT_ARGUMENT);
 CHECK(nf_rx_layout_decode(0x8006,p,44,NULL)==NF_RX_LAYOUT_ARGUMENT);
 CHECK(nf_rx_layout_decode(0x8006,p,43,&out)==NF_RX_LAYOUT_ARGUMENT);
 CHECK(nf_rx_layout_decode(0x8006,p,45,&out)==NF_RX_LAYOUT_ARGUMENT);
 CHECK(nf_rx_layout_decode(0x8004,p,44,&out)==NF_RX_LAYOUT_PROFILE);
 CHECK(hash(&out,sizeof(out))==untouched);
 uint32_t input=hash(p,44);
 CHECK(nf_rx_layout_decode(0x8006,p,44,(struct nf_rx_layout *)(storage+4))==NF_RX_LAYOUT_ALIAS);
 CHECK(nf_rx_layout_decode(0x8006,p,44,(struct nf_rx_layout *)(storage+44))==NF_RX_LAYOUT_ALIAS);
 CHECK(hash(p,44)==input);
 byte(p,0,5);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_HEADER);
 byte(p,0,3);byte(p,1,2);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_HEADER);
 byte(p,1,0);le16(p+2,44);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_HEADER);
 le16(p+2,4);
 for(uint32_t count=0;count<=257;count++){
  le16(p+0x16,count);
  if(count==256)continue;
  CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_COUNT);
  CHECK(hash(&out,sizeof(out))==untouched);
 }
 le16(p+0x16,256);
 CHECK(p[0x16]==0&&p[0x17]==1); /* PPC-STH1 -> dieselben Bytes -> ARM-LE256. */
 le32(p+0xc,0x20003178);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_ADDRESS);
 le32(p+0xc,0x2100317d);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_ADDRESS);
 le32(p+0xc,0x2100317c);le32(p+0x10,0x2100357d);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_ADDRESS);
 le32(p+0x10,0x2100317c);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_RELATION);
 le32(p+0x10,0x21003580);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_RELATION);
 le32(p+0xc,0xfffff800);le32(p+0x10,0xfffffc00);CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_ADDRESS);
 CHECK(hash(&out,sizeof(out))==untouched);
 /* Normalfall,untere numerische Grenze und hoechste darstellbare Ringenden. */
 const uint32_t bases[3]={0x01000000u,0,0xdfffc680u};
 for(uint32_t n=0;n<3;n++){
  request(p,bases[n]);byte(p,1,(uint8_t)(n&1u));input=hash(p,44);
  CHECK(nf_rx_layout_decode(0x8006,p,44,&out)==NF_RX_LAYOUT_OK);
  CHECK(out.profile==0x8006&&out.wire_status==(n&1u)&&out.slots==256&&out.ring_bytes==1024);
  CHECK(out.shared_cpu_base==bases[n]&&out.free_cpu_begin==bases[n]+0x317c&&out.done_cpu_begin==bases[n]+0x357c);
  CHECK(out.free_bus_end_exclusive==out.done_bus_begin&&out.arm_done_last_inclusive+4==out.done_bus_end_exclusive);
  for(uint32_t i=0;i<256;i++){
   uint32_t current=out.done_bus_begin+4*i,next=0;
   CHECK(nf_rx_ring_next(current,out.done_bus_begin,out.done_bus_end_exclusive,&next)==NF_RX_OK);
   uint32_t arm_next=current+4u;
   if(arm_next>out.arm_done_last_inclusive)arm_next=out.done_bus_begin;
   CHECK(next==arm_next&&next==(i==255?out.done_bus_begin:current+4u));
  }
  CHECK(hash(p,44)==input);
 }
 return 0;
}
