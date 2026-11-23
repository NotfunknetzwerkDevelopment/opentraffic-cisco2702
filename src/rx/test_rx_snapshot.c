#include "notfunk_rx_snapshot.h"
#include <stddef.h>
#define CHECK(x) do{++*checks;if(!(x))return (uint32_t)__LINE__;}while(0)
static void fill(void *p,uint32_t n,uint8_t v){for(uint32_t i=0;i<n;i++)((volatile uint8_t *)p)[i]=v;}
static void le32(uint8_t *p,uint32_t v){for(unsigned i=0;i<4;i++)((volatile uint8_t *)p)[i]=(uint8_t)(v>>(8*i));}
static void be32(uint8_t *p,uint32_t v){for(unsigned i=0;i<4;i++)((volatile uint8_t *)p)[i]=(uint8_t)(v>>(24-8*i));}
static void len16(uint8_t *p,uint32_t v){volatile uint8_t *q=p;q[0]=(uint8_t)v;q[1]=(uint8_t)(v>>8);}
static uint32_t hash(const uint8_t *p,uint32_t n){uint32_t h=2166136261u;for(uint32_t i=0;i<n;i++)h=(h^p[i])*16777619u;return h;}
static int equal(const struct nf_rx_view *a,const struct nf_rx_view *b){return
 a->profile==b->profile&&a->cpu_address==b->cpu_address&&a->buffer_offset==b->buffer_offset&&
 a->wire_length==b->wire_length&&a->payload_offset==b->payload_offset&&a->payload_length==b->payload_length&&a->marker_be==b->marker_be;}
uint32_t nf_rx_snapshot_selftest(uint32_t *checks){
 _Alignas(4) uint8_t bytes[512],dst[64],slots[12];
 struct nf_rx_snapshot s={bytes,sizeof(bytes),0x02010000u};
 struct nf_rx_view out,keep,bad;uint32_t copied=0,base=0x22010010u;
 *checks=0;fill(bytes,sizeof(bytes),0);fill(slots,sizeof(slots),0);fill(&out,sizeof(out),0xa5);keep=out;
 CHECK(nf_rx_snapshot_parse(0x8006,NULL,slots,&s,&out)==NF_RX_ARGUMENT);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,NULL,&s,&out)==NF_RX_ARGUMENT);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,NULL)==NF_RX_ARGUMENT);
 CHECK(nf_rx_snapshot_parse(0x8004,slots,slots,&s,&out)==NF_RX_PROFILE);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,NULL,&out)==NF_RX_EMPTY);
 CHECK(equal(&out,&keep));
 le32(slots,base);le32(slots+4,base+4);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots+4,NULL,&out)==NF_RX_UNSTABLE);
 CHECK(equal(&out,&keep));
 le32(slots,1);CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_POINTER);
 le32(slots,base-17);CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_POINTER);
 le32(slots,0x22010200);CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_TRUNCATED);
 le32(slots,0x22010181);CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_TRUNCATED);
 CHECK(equal(&out,&keep));
 le32(slots,base);CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,NULL,&out)==NF_RX_ARGUMENT);
 struct nf_rx_snapshot wrap={bytes,512,0xffffff00u};
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&wrap,&out)==NF_RX_POINTER);
 uint32_t input_hash=hash(bytes,sizeof(bytes));
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,(struct nf_rx_view *)bytes)==NF_RX_LENGTH);
 CHECK(hash(bytes,sizeof(bytes))==input_hash);
 len16(bytes+16+0x60,144);
 for(unsigned i=0;i<16;i++)bytes[16+128+i]=(uint8_t)(i*7+3);
 input_hash=hash(bytes,sizeof(bytes));
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_OK);
 CHECK(out.cpu_address==0x02010010&&out.buffer_offset==16&&out.payload_offset==144&&out.payload_length==16&&out.wire_length==144);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,(struct nf_rx_view *)bytes)==NF_RX_ALIAS);
 CHECK(hash(bytes,sizeof(bytes))==input_hash);
 fill(dst,sizeof(dst),0xcc);copied=0xabcdef01;
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,sizeof(dst),&copied)==NF_RX_OK&&copied==16);
 for(unsigned i=0;i<16;i++)CHECK(dst[i]==(uint8_t)(i*7+3));
 CHECK(dst[16]==0xcc&&hash(bytes,sizeof(bytes))==input_hash);
 fill(dst,sizeof(dst),0xcc);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,7,&copied)==NF_RX_OK&&copied==7&&dst[7]==0xcc);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,NULL,0,&copied)==NF_RX_OK&&copied==0);
 copied=0xa5a5a5a5;
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,NULL,2,&copied)==NF_RX_ARGUMENT&&copied==0xa5a5a5a5);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,bytes+144,16,&copied)==NF_RX_ALIAS&&copied==0xa5a5a5a5);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,16,(uint32_t *)bytes)==NF_RX_ALIAS);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,16,(uint32_t *)dst)==NF_RX_ALIAS);
 CHECK(hash(bytes,sizeof(bytes))==input_hash);
 bad=out;bad.payload_offset++;
 CHECK(nf_rx_snapshot_copy_prefix(&bad,&s,dst,16,&copied)==NF_RX_VIEW&&copied==0xa5a5a5a5);
 bad=out;bad.cpu_address=0xf0000000;
 CHECK(nf_rx_snapshot_copy_prefix(&bad,&s,dst,16,&copied)==NF_RX_VIEW);
 bad=out;bad.profile=0x8004;
 CHECK(nf_rx_snapshot_copy_prefix(&bad,&s,dst,16,&copied)==NF_RX_VIEW);
 len16(bytes+16+0x60,145);
 CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,16,&copied)==NF_RX_VIEW);
 len16(bytes+16+0x60,144);
 be32(bytes+16+0x40,0xecececec);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&bad)==NF_RX_FORMAT);
 be32(bytes+16+0x40,0x0000ecec);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&bad)==NF_RX_FORMAT);
 be32(bytes+16+0x40,0xecec0000);
 CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==NF_RX_OK&&out.marker_be==0xecec0000);
 be32(bytes+16+0x40,0);
 /* Alle Laengen um Unterlauf und exakt letztes zulaessiges Byte. */
 for(uint32_t length=0;length<=512;length++){
  len16(bytes+16+0x60,length);out=keep;input_hash=hash(bytes,sizeof(bytes));
  int expected=length<128?NF_RX_LENGTH:length>496?NF_RX_TRUNCATED:NF_RX_OK;
  CHECK(nf_rx_snapshot_parse(0x8006,slots,slots,&s,&out)==expected);
  if(expected)CHECK(equal(&out,&keep));
  else{
   CHECK(out.payload_offset==144&&out.payload_length==length-128&&out.wire_length==length);
   fill(dst,sizeof(dst),0xcc);copied=0xa5a5a5a5;
   CHECK(nf_rx_snapshot_copy_prefix(&out,&s,dst,32,&copied)==NF_RX_OK&&copied==(length-128<32?length-128:32));
   CHECK(dst[copied]==0xcc);
   for(uint32_t i=0;i<copied;i++)CHECK(dst[i]==bytes[144+i]);
  }
  CHECK(hash(bytes,sizeof(bytes))==input_hash);
 }
 /* Byteweise Dekodierung muss auch ungerade Puffer-/Slotpositionen erlauben. */
 fill(bytes,sizeof(bytes),0);len16(bytes+17+0x60,144);le32(slots+1,base+1);
 CHECK(nf_rx_snapshot_parse(0x8006,slots+1,slots+1,&s,&out)==NF_RX_OK&&out.buffer_offset==17&&out.payload_length==16);
 len16(bytes+17+0x60,0xffff);
 CHECK(nf_rx_snapshot_parse(0x8006,slots+1,slots+1,&s,&out)==NF_RX_TRUNCATED);
 /* Der Adapter berechnet den Cursor, schreibt aber keine Ring-Slots. */
 for(uint32_t i=0;i<256;i++){
  uint32_t next=0xabcdef01;
  CHECK(nf_rx_ring_next(0x2000+4*i,0x2000,0x2400,&next)==NF_RX_OK);
  CHECK(next==(i==255?0x2000:0x2004+4*i));
 }
 uint32_t next=0xabcdef01;
 CHECK(nf_rx_ring_next(0x2000,0x2000,0x2000,&next)==NF_RX_RING&&next==0xabcdef01);
 CHECK(nf_rx_ring_next(0x2002,0x2000,0x2400,&next)==NF_RX_RING);
 CHECK(nf_rx_ring_next(0x2400,0x2000,0x2400,&next)==NF_RX_RING);
 CHECK(nf_rx_ring_next(0x1ffc,0x2000,0x2400,&next)==NF_RX_RING);
 CHECK(nf_rx_ring_next(0x2000,0x2000,0x2008,&next)==NF_RX_RING);
 CHECK(nf_rx_ring_next(0xfffff3fc,0xfffff000,0xfffff400,&next)==NF_RX_OK&&next==0xfffff000);
 CHECK(nf_rx_ring_next(0xfffffffc,0xfffffc00,0,&next)==NF_RX_RING);
 CHECK(nf_rx_ring_next(0x2000,0x2000,0x2400,NULL)==NF_RX_ARGUMENT);
 return 0;
}
#ifdef NF_RX_SELFTEST_STANDALONE
#include <stdio.h>
int main(void){uint32_t checks=0,result=nf_rx_snapshot_selftest(&checks);
 printf("{\"ok\":%s,\"checks\":%u,\"failure_line\":%u}\n",result?"false":"true",(unsigned)checks,(unsigned)result);return result?1:0;}
#endif
