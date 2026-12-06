#include "notfunk_bootrom_owned_357.h"
#ifndef NF_BOOTROM_357_ENABLE_ACTIVE
#define NF_BOOTROM_357_ENABLE_ACTIVE 0
#endif
/* Compile-only production adapter. No startup/main/image calls this entry.
 * It deliberately uses actual PPC instructions/registers, not I/O callbacks.
 * Accessors below are linked from the unchanged own context_host.S. */
extern uint32_t nf_pcie_svr(void),nf_pcie_read_le32(uint32_t);
extern int nf_boot_tlb36_snapshot(uint32_t *);
extern void nf_pcie_settle(void),nf_dma_clean_line(uint32_t),nf_dma_pause(void);
extern int nf_boot_uart_putc(uint32_t);
static struct nf_bootrom_owned_357 owned;
static uint32_t full[76];
static uint32_t be(uint32_t a){uint32_t v=*(volatile uint32_t *)(uintptr_t)a;__asm__ volatile("sync":::"memory");return v;}
static uint32_t cfg(uint32_t bus,uint32_t off){
 uint32_t old=be(0xe0009000u);
 *(volatile uint32_t *)(uintptr_t)0xe0009000u=0x80000000u|(bus<<16)|(off&0xfcu)|((off&0xf00u)<<16);
 __asm__ volatile("sync":::"memory");nf_pcie_settle();
 uint32_t v=nf_pcie_read_le32(0xe0009004u);
 *(volatile uint32_t *)(uintptr_t)0xe0009000u=old;__asm__ volatile("sync":::"memory");return v;
}
static void command(uint32_t v){
 uint32_t old=be(0xe0009000u);
 *(volatile uint32_t *)(uintptr_t)0xe0009000u=0x80010004u;
 __asm__ volatile("sync":::"memory");nf_pcie_settle();
 *(volatile uint8_t *)(uintptr_t)0xe0009004u=(uint8_t)v;
 *(volatile uint8_t *)(uintptr_t)0xe0009005u=(uint8_t)(v>>8);
 __asm__ volatile("sync":::"memory");
 *(volatile uint32_t *)(uintptr_t)0xe0009000u=old;__asm__ volatile("sync":::"memory");
}
static void bar(uint32_t off,uint32_t v){
 *(volatile uint32_t *)(uintptr_t)(0x80100000u+off)=__builtin_bswap32(v);
 __asm__ volatile("sync":::"memory");
}
static int stop(uint32_t cap){
 uint32_t v=cfg(1,4)&65535u;if((v&~4u)!=2u)return NF_BR357_IO;
 command(v&~4u);if(cfg(1,4)&4u)return NF_BR357_IO;
 for(uint32_t i=0;i<128;i++)if(!(cfg(1,cap+8)&0x00200000u))return 0;
 return NF_BR357_IO;
}
static int capability(uint32_t *cap){
 uint32_t p=cfg(1,0x34)&255u,seen[16];
 for(uint32_t n=0;n<16u&&p;n++){
  if(p<0x40u||p>0xf0u||(p&3u))return NF_BR357_IO;
  for(uint32_t j=0;j<n;j++)if(seen[j]==p)return NF_BR357_IO;
  seen[n]=p;uint32_t h=cfg(1,p);
  if((h&255u)==0x10u){*cap=p;return 0;}p=(h>>8)&255u;
 }return NF_BR357_IO;
}
static int memory_range(const uint8_t *image,uint32_t bytes){
 uintptr_t a=(uintptr_t)&owned,im=(uintptr_t)image;
 if(!image)return NF_BR357_ARGUMENT;
 if((a&31u)||a<0x02003000u||a>0x20000000u-sizeof(owned)||
    im<0x02003000u||im>=0x20000000u||bytes>0x20000000u-im)return NF_BR357_RANGE;
 return 0;
}
static int guards(uint32_t *cap){
 uint32_t msr,pvr;__asm__ volatile("mfmsr %0":"=r"(msr));
 __asm__ volatile("mfspr %0,287":"=r"(pvr));
 if((msr&0xc031u)||pvr!=0x80212151u)return NF_BR357_IO;
 if(nf_pcie_svr()!=0x80fc0011u||nf_boot_tlb36_snapshot(full))return NF_BR357_IO;
 for(uint32_t i=0;i<6;i++)if(full[i]!=full[70u+i])return NF_BR357_IO;
 if(full[18]!=0xc0000a00u||full[19]!=0x8000000au||full[20]!=0x8000000fu||full[21]||
    full[42]!=0xc0000a00u||full[43]||full[44]!=0x3fu||full[45])return NF_BR357_IO;
 if(cfg(0,0)!=0x01301957u||(cfg(0,0x404)&127u)!=0x16u||cfg(0,0x18)!=0x00010100u||
    cfg(1,0)!=0xb15011abu||cfg(1,0x18)!=0x4010000cu||cfg(1,0x1c))return NF_BR357_IO;
 uint32_t c=cfg(1,4)&65535u;if(c!=2u&&c!=6u)return NF_BR357_IO;
 if(be(0xe0009c20u)!=0x40000u||be(0xe0009c24u)||be(0xe0009c28u)!=0x80000u||be(0xe0009c30u)!=0x8004401au)return NF_BR357_IO;
 if(be(0xe0009dc0u)||be(0xe0009dc8u)!=0x20000u||be(0xe0009dccu)||be(0xe0009dd0u)!=0xa0f5501cu||
    (be(0xe0009db0u)&0x80000000u)||(be(0xe0009df0u)&0x80000000u))return NF_BR357_IO;
 return capability(cap);
}
static void number(uint32_t v){
 static const char h[]="0123456789ABCDEF";
 for(uint32_t i=0;i<8;i++){if(nf_boot_uart_putc((uint8_t)h[v>>28]))return;v<<=4;}
}
static __attribute__((noreturn)) void resident(uint32_t cap,int status){
 int quiescence=stop(cap);
 const char *s="NFBR357:";while(*s){if(nf_boot_uart_putc((uint8_t)*s++))break;}
 number((uint32_t)status);number(owned.state);number(owned.publication_commits);
 number(owned.accepted_blocks);number((uint32_t)quiescence);
 (void)nf_boot_uart_putc(13);(void)nf_boot_uart_putc(10);
 /* Even BMEoff/Pending0 does NOT release slots or authorize monitor return. */
 for(;;)__asm__ volatile("sync":::"memory");
}
int nf_bootrom_owned_357_ppc_run(const uint8_t *image,uint32_t bytes,uint32_t conditions){
 /* No later invocation may reinitialize a previously quarantined context. */
 if(owned.publication_commits)for(;;)__asm__ volatile("sync":::"memory");
 if(!NF_BOOTROM_357_ENABLE_ACTIVE||conditions!=NF_BR357_ALL_CONDITIONS)return NF_BR357_BLOCKED;
 if(owned.state!=NF_BR357_EMPTY)return NF_BR357_STATE;
 uint32_t cap=0;int r=memory_range(image,bytes);if(r)return r;
 r=nf_bootrom_owned_357_plan(&owned,image,bytes);if(r)return r;
 r=guards(&cap);if(r)return r;
 r=stop(cap);if(r)return r;
 r=nf_bootrom_owned_357_stage(&owned);if(r)return r;
 for(uint32_t off=0;off<16896u;off+=32u)nf_dma_clean_line((uint32_t)(uintptr_t)&owned+off);
 /* All slots are now immutable; every slot has a distinct checked bus span. */
 for(;;){
  uint32_t cause=0,scratch=0;int ready=0;
  for(uint32_t i=0;i<65536u;i++){
   cause=nf_pcie_read_le32(0x80100c1cu);scratch=nf_pcie_read_le32(0x80100c40u);
   r=nf_bootrom_owned_357_commit(&owned,cause,scratch);
   if(r!=NF_BR357_WAIT){ready=1;break;}nf_dma_pause();
  }
  if(!ready||r){if(owned.publication_commits)resident(cap,ready?r:NF_BR357_TIMEOUT);return ready?r:NF_BR357_TIMEOUT;}
  const struct nf_br357_block *b=&owned.blocks[owned.current];
  uint32_t bus=0x20000000u+(uint32_t)(uintptr_t)&owned+b->arena_offset;
  /* commit was sticky BEFORE the first actual pointer write, conservatively. */
  bar(0xc10u,bus);bar(0xc14u,0);
  if(owned.publication_commits==1u){command(6);if((cfg(1,4)&65535u)!=6u)resident(cap,NF_BR357_IO);}
  __asm__ volatile("sync\n\tisync":::"memory");bar(0xc18u,2);
  for(uint32_t i=0;i<65536u;i++){
   nf_dma_pause();cause=nf_pcie_read_le32(0x80100c1cu);scratch=nf_pcie_read_le32(0x80100c40u);
   r=nf_bootrom_owned_357_observe(&owned,cause,scratch);
   if(r!=NF_BR357_WAIT)break;
  }
  if(r==NF_BR357_WAIT){r=nf_bootrom_owned_357_timeout(&owned);resident(cap,r);}
  if(r!=NF_BR357_OK)resident(cap,r);
 }
}
