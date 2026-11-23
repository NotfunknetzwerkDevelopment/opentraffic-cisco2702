#include <stddef.h>
#include <stdint.h>
#include "notfunk_radio_fwdl.h"
extern int nf_boot_uart_putc(uint32_t);
extern uint32_t nf_pcie_svr(void);
extern int nf_boot_tlb1_snapshot(uint32_t *);

void *memset(void *p,int value,size_t bytes){volatile uint8_t *d=(volatile uint8_t *)p;for(size_t i=0;i<bytes;i++)d[i]=(uint8_t)value;return p;}


static uint32_t tlb[56];
static int text(const char *s){while(*s){int v=nf_boot_uart_putc((uint8_t)*s++);if(v)return v;}return 0;}
static int hex(uint32_t v){static const char h[]="0123456789ABCDEF";for(unsigned i=0;i<8;i++){int r=nf_boot_uart_putc((uint8_t)h[v>>28]);if(r)return r;v<<=4;}return 0;}
static int frame(const char *prefix,const uint32_t *p,unsigned n){int r=text(prefix);if(r)return r;for(unsigned i=0;i<n;i++)if((r=hex(p[i])))return r;return text("\r\n");}
extern uint32_t nf_pcie_read_le32(uint32_t);
extern void nf_pcie_settle(void);
static uint32_t be_read(uint32_t addr){uint32_t v=*(volatile uint32_t *)(uintptr_t)addr;__asm__ volatile("sync" ::: "memory");return v;}
static uint32_t cfg(uint32_t bus,uint32_t off){
 const uint32_t ctrl=0xe0009000u;uint32_t saved=be_read(ctrl);
 *(volatile uint32_t *)(uintptr_t)ctrl=0x80000000u|(bus<<16)|(off&0xfcu)|((off&0xf00u)<<16);
 __asm__ volatile("sync" ::: "memory");nf_pcie_settle();uint32_t value=nf_pcie_read_le32(ctrl+4);
 *(volatile uint32_t *)(uintptr_t)ctrl=saved;__asm__ volatile("sync" ::: "memory");return value;
}
static int radio_status_probe(void){
 uint32_t row[16]={0},selector[2]={0},regs[8]={0xb15011ab,0x80100000,0,0,0,0,0,1};int status=0,r;
 /* Fixed observed ROM-boot low32 mapping only; no MAS7 or DMA claim. */
 row[12]=tlb[17];row[13]=tlb[18];row[14]=tlb[19];
 if(row[12]!=0xc0000a00u||row[13]!=0x8000000au||row[14]!=0x8000000fu){status=-630;goto emit;}
 selector[0]=be_read(0xe0009000u);
 row[1]=cfg(0,0);if(row[1]!=0x01301957u){status=-631;goto selected;}
 row[2]=cfg(0,0x404);row[3]=cfg(0,0x18);
 if((row[2]&127u)!=0x16u||row[3]!=0x00010100u){status=-632;goto selected;}
 row[4]=cfg(1,0);if(row[4]!=0xb15011abu){status=-633;goto selected;}
 row[5]=cfg(1,4);row[6]=cfg(1,0x18);row[7]=cfg(1,0x1c);
 if(!(row[5]&2u)||row[6]!=0x4010000cu||row[7]){status=-634;goto selected;}
 row[8]=be_read(0xe0009c20u);row[9]=be_read(0xe0009c24u);row[10]=be_read(0xe0009c28u);row[11]=be_read(0xe0009c30u);
 if(row[8]!=0x00040000u||row[9]||row[10]!=0x00080000u||row[11]!=0x8004401au){status=-635;goto selected;}
 row[15]=(row[10]<<12)+((row[6]&0xfffffff0u)-(row[8]<<12));
 if(row[15]!=0x80100000u){status=-636;goto selected;}
selected:
 selector[1]=be_read(0xe0009000u);if(selector[0]!=selector[1])status=-639;
 r=frame("NFMSEL1:",selector,2);if(r)return r;
emit:
 row[0]=(uint32_t)status;r=frame("NFMRVLGATE1:",row,16);if(r)return r;if(status)return status;
 /* Two native polled status registers only. No interrupt-cause clear,reset,
  * DMA-pointer publication,doorbell,firmware load or SoftAP-mode write. */
 regs[2]=nf_pcie_read_le32(row[15]+0xc14u);regs[4]=1;
 if(regs[2]!=0xffffffffu){regs[3]=nf_pcie_read_le32(row[15]+0xc40u);regs[4]=2;}
 r=frame("NFMRVL1:",regs,8);if(r)return r;
 return regs[2]==0xffffffffu?-637:regs[3]==0xffffffffu?-638:0;
}


static uint32_t full[76];
uint8_t nf_dma_buffer[512] __attribute__((aligned(32)));
extern int nf_boot_tlb36_snapshot(uint32_t *);
static int capability(uint32_t *where,uint32_t *device_status){
 uint32_t p=cfg(1,0x34)&255u,seen[16];
 for(unsigned n=0;n<16&&p;n++){
  if(p<0x40u||p>0xf0u||(p&3u))return -646;
  for(unsigned i=0;i<n;i++)if(seen[i]==p)return -646;
  seen[n]=p;uint32_t h=cfg(1,p);
  if((h&255u)==0x10u){*where=p;*device_status=cfg(1,p+8);return 0;}
  p=(h>>8)&255u;
 }
 return -646;
}
const uint8_t nf_radio_input[]={65,105,114,111,110,101,116,32,87,105,114,101,108,101,115,115,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,128,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,6,46,79,129,14,0,0,234,32,1,0,234,254,255,255,234,254,255,255,234,82,1,0,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,254,255,255,234,192,0,12,241,20,12,0,227,0,0,72,227,0,75,5,227,70,78,68,227,0,80,160,227,16,31,16,238,246,0,0,235,16,31,17,238,244,0,0,235,0,16,15,225,242,0,0,235,16,31,28,238,240,0,0,235,16,31,18,238,238,0,0,235,48,31,18,238,236,0,0,235,80,31,18,238,234,0,0,235,48,31,16,238,232,0,0,235,48,31,17,238,230,0,0,235,16,31,28,238,0,0,81,227,245,0,0,26,16,31,16,238,144,32,12,227,63,33,68,227,2,0,81,225,240,0,0,26,16,31,17,238,2,42,193,227,120,48,0,227,197,48,64,227,3,0,82,225,234,0,0,26,79,240,127,245,16,47,1,238,111,240,127,245,16,31,17,238,211,0,0,235,16,31,28,238,209,0,0,235,16,31,17,238,2,10,17,227,102,126,111,210,1,0,0,0,252,0,0,0,0,1,0,0,141,172,248,187,224,0,0,26,16,31,28,238,0,0,81,227,221,0,0,26,0,96,0,227,0,96,64,227,6,16,160,225,209,0,0,235,0,16,150,229,197,0,0,235,12,96,2,227,0,96,72,227,6,16,160,225,203,0,0,235,0,16,150,229,191,0,0,235,28,96,2,227,0,96,72,227,6,16,160,225,197,0,0,235,0,16,150,229,185,0,0,235,108,96,2,227,0,96,72,227,6,16,160,225,191,0,0,235,0,16,150,229,179,0,0,235,192,96,2,227,0,96,72,227,6,16,160,225,185,0,0,235,0,16,150,229,173,0,0,235,32,96,2,227,0,96,72,227,6,16,160,225,179,0,0,235,0,16,150,229,167,0,0,235,0,16,15,225,165,0,0,235,240,0,240,231,0,16,15,225,162,0,0,235,16,31,17,238,160,0,0,235,16,31,28,238,158,0,0,235,49,22,4,227,68,21,69,227,155,0,0,235,16,31,17,238,153,0,0,235,120,48,0,227,197,48,64,227,3,0,81,225,167,0,0,26,2,32,129,227,79,240,127,245,16,47,1,238,111,240,127,245,16,31,17,238,80,195,33,16,1,0,0,0,248,1,0,0,0,1,0,0,168,189,254,53,143,0,0,235,122,48,0,227,197,48,64,227,3,0,81,225,157,0,0,26,0,16,15,225,137,0,0,235,1,96,0,227,0,96,64,227,0,16,150,229,0,16,15,225,132,0,0,235,16,31,17,238,130,0,0,235,120,48,0,227,197,48,64,227,3,0,81,225,144,0,0,26,0,96,0,227,0,96,64,227,0,16,150,229,122,0,0,235,49,18,4,227,65,20,68,227,119,0,0,235,49,31,16,238,117,0,0,235,0,96,160,227,5,0,85,225,17,31,17,238,1,192,160,225,6,16,160,225,111,0,0,235,12,16,160,225,109,0,0,235,0,96,160,227,5,0,85,225,48,31,28,238,1,192,160,225,6,16,160,225,103,0,0,235,12,16,160,225,101,0,0,235,0,96,160,227,5,0,85,225,81,31,17,238,1,192,160,225,6,16,160,225,95,0,0,235,12,16,160,225,93,0,0,235,0,16,15,225,91,0,0,235,16,31,17,238,89,0,0,235,16,31,28,238,87,0,0,235,0,96,160,227,0,16,150,229,84,0,0,235,49,19,4,227,69,19,69,227,81,0,0,235,181,72,199,241,1,0,0,0,244,2,0,0,0,1,0,0,199,142,245,167,0,96,160,227,8,16,160,227,44,16,128,229,79,240,127,245,0,32,6,227,70,46,68,227,6,32,130,225,0,32,128,229,79,240,127,245,4,32,16,229,34,60,160,225,165,0,83,227,251,255,255,26,34,56,160,225,255,48,3,226,6,0,83,225,247,255,255,26,34,116,160,225,255,112,7,226,255,128,2,226,1,0,88,227,14,0,0,58,4,0,88,227,12,0,0,138,8,144,135,224,8,0,89,227,12,0,0,138,0,16,160,227,52,0,0,235,40,166,0,227,0,160,64,227,7,161,138,224,4,16,154,228,47,0,0,235,1,128,88,226,251,255,255,26,4,0,0,234,1,16,160,227,42,0,0,235,1,0,0,234,2,16,160,227,39,0,0,235,1,96,134,226,4,0,86,227,211,255,255,58,49,18,5,227,68,18,69,227,33,0,0,235,36,96,2,227,0,96,72,227,6,16,160,225,39,0,0,235,0,16,150,229,27,0,0,235,40,96,2,227,0,96,72,227,6,16,160,225,33,0,0,235,0,16,150,229,21,0,0,235,44,96,2,227,0,96,72,227,6,16,160,225,60,137,59,63,1,0,0,0,240,3,0,0,0,1,0,0,226,159,243,41,27,0,0,235,0,16,150,229,15,0,0,235,72,96,2,227,0,96,72,227,6,16,160,225,21,0,0,235,0,16,150,229,9,0,0,235,48,96,2,227,0,96,72,227,6,16,160,225,15,0,0,235,0,16,150,229,3,0,0,235,49,16,5,227,77,19,68,227,0,0,0,235,254,255,255,234,44,16,128,229,79,240,127,245,5,32,132,225,0,32,128,229,79,240,127,245,4,32,16,229,5,0,82,225,252,255,255,26,1,80,133,226,30,255,47,225,44,16,128,229,79,240,127,245,0,35,6,227,70,46,68,227,5,32,130,225,0,32,128,229,79,240,127,245,30,255,47,225,0,33,15,227,95,0,0,234,14,128,160,225,0,144,79,225,0,176,15,225,38,0,85,227,24,0,0,10,40,0,85,227,25,0,0,10,42,0,85,227,26,0,0,10,18,0,85,227,15,0,0,26,168,161,0,227,0,160,64,227,10,0,88,225,11,0,0,26,211,161,0,227,0,160,70,227,10,0,89,225,7,0,0,26,11,16,160,225,214,255,255,235,9,16,160,225,212,255,255,235,8,16,160,225,28,96,125,153,1,0,0,0,236,4,0,0,0,1,0,0,25,232,226,131,210,255,255,235,8,224,160,225,14,240,176,225,0,16,160,227,0,34,15,227,65,0,0,234,112,162,0,227,0,160,64,227,5,0,0,234,144,162,0,227,0,160,64,227,2,0,0,234,176,162,0,227,0,160,64,227,255,255,255,234,10,0,88,225,241,255,255,26,211,161,0,227,0,160,70,227,10,0,89,225,237,255,255,26,219,161,0,227,0,160,70,227,10,0,91,225,233,255,255,26,1,96,160,227,0,16,160,227,8,224,160,225,14,240,176,225,14,128,160,225,0,144,79,225,0,176,15,225,28,0,85,227,35,0,0,26,36,162,0,227,0,160,64,227,10,0,88,225,31,0,0,26,211,161,0,227,0,160,70,227,10,0,89,225,27,0,0,26,16,31,21,238,15,160,1,226,1,0,90,227,23,0,0,26,3,11,17,227,21,0,0,26,162,255,255,235,16,31,22,238,1,0,81,227,17,0,0,26,158,255,255,235,11,16,160,225,156,255,255,235,9,16,160,225,154,255,255,235,8,16,160,225,152,255,255,235,16,31,17,238,122,48,0,227,197,48,64,227,3,0,81,225,31,145,67,121,1,0,0,0,232,5,0,0,100,0,0,0,122,46,210,43,5,0,0,26,2,32,193,227,79,240,127,245,16,47,1,238,111,240,127,245,8,224,160,225,4,240,94,226,16,31,22,238,0,32,15,227,70,46,68,227,5,32,130,225,44,16,128,229,79,240,127,245,0,32,128,229,79,240,127,245,248,255,255,234,66,82,70,78,103,69,35,1,239,205,171,137,0,0,0,0,255,255,255,255,0,0,0,128,223,155,87,19,224,172,104,36,59,117,201,193,4,0,0,0,0,0,0,0,0,0,0,0,31,219,140,24};
const uint32_t nf_radio_input_bytes=2020;

#include "notfunk_radio_fwdl.h"
extern void nf_dma_clean_line(uint32_t),nf_dma_pause(void);
static struct nf_radio_fwdl transfer;
static uint32_t nf_dma_report[28];
__attribute__((noinline)) static uint32_t byte_swap(uint32_t x){return __builtin_bswap32(x);}
static void bar_write(uint32_t off,uint32_t value){
 uint32_t swapped=byte_swap(value);*(volatile uint32_t *)(uintptr_t)(0x80100000u+off)=swapped;
 __asm__ volatile("sync" ::: "memory");
}
static void command_write(uint32_t command){
 const uint32_t ctrl=0xe0009000u;uint32_t saved=be_read(ctrl);
 *(volatile uint32_t *)(uintptr_t)ctrl=0x80010004u;__asm__ volatile("sync" ::: "memory");nf_pcie_settle();
 *(volatile uint8_t *)(uintptr_t)(ctrl+4)=(uint8_t)command;
 *(volatile uint8_t *)(uintptr_t)(ctrl+5)=(uint8_t)(command>>8);
 __asm__ volatile("sync" ::: "memory");*(volatile uint32_t *)(uintptr_t)ctrl=saved;__asm__ volatile("sync" ::: "memory");
}
static int stop_master(uint32_t cap,uint32_t *command,uint32_t *device_status){
 uint32_t current=cfg(1,4)&65535u;if((current&~4u)!=2u)return -654;command_write(current&~4u);*command=cfg(1,4)&65535u;
 if(*command&4u)return -654;
 for(unsigned i=0;i<128;i++){*device_status=cfg(1,cap+8);if(!(*device_status&0x00200000u))return 0;}
 return -655;
}
__attribute__((noreturn,noinline)) void nf_dma_quiescence_failure(void){
 for(;;)__asm__ volatile("sync" ::: "memory");
}

static int wait_pending_clear(uint32_t cap,uint32_t *last){
 for(unsigned i=0;i<128;i++){*last=cfg(1,cap+8);if(!(*last&0x00200000u))return 0;}
 return -655;
}
static uint32_t stream_crc(uint32_t c,const uint8_t *p,uint32_t n){
 for(uint32_t i=0;i<n;i++){c^=(uint32_t)p[i]<<24;for(unsigned bit=0;bit<8;bit++)c=(c<<1)^((c&0x80000000u)?0x04c11db7u:0u);}
 return c;
}

static int dma_probe_radio(uint32_t cap,uint32_t bus){
 uint32_t *v=nf_dma_report;for(unsigned i=0;i<28;i++)v[i]=0;
 int status=0,r,published=0,armed=0;uint32_t request,next=0,raw=0;
 v[13]=(uint32_t)(uintptr_t)nf_dma_buffer;v[14]=bus;v[10]=cfg(1,4)&65535u;
 request=nf_pcie_read_le32(0x80100c40u);v[8]=request;v[7]=request;
 if(request!=16u||v[10]!=6u||(nf_pcie_read_le32(0x80100c1cu)&2u)){status=-650;goto finish;}
 status=nf_radio_fwdl_init(&transfer,nf_radio_input,nf_radio_input_bytes,0xb15011abu);if(status)goto finish;
 if(transfer.all_records!=8u||transfer.selected_records!=8u||transfer.skipped_records){status=-660;goto finish;}
 status=stop_master(cap,&v[11],&v[12]);if(status)goto finish;
 for(unsigned attempt=0;attempt<60;attempt++){
  v[7]=request;uint32_t phase=transfer.phase;
  int terminal=phase==NF_FW_HEADER&&transfer.body_bytes==0u;
  if(phase!=NF_FW_HEADER&&phase!=NF_FW_BODY){status=-662;goto cleanup;}
  if(terminal&&(request!=16u||transfer.record!=2004u||v[2]!=14u||v[4]!=7u||v[5]!=7u||transfer.acknowledged_bytes!=1748u)){status=-661;goto cleanup;}
  next=phase==NF_FW_HEADER?transfer.body_bytes:16u;
  if(!terminal&&(next==request||!next||next>512u)){status=-663;goto cleanup;}
  status=nf_radio_fwdl_prepare(&transfer,request,nf_dma_buffer,512);if(status)goto cleanup;
  if(request>v[15])v[15]=request;
  for(uint32_t offset=0;offset<request;offset+=32u)nf_dma_clean_line(v[13]+offset);
  bar_write(0xc10u,bus);published=1;bar_write(0xc14u,0);
  if(!armed){command_write(6);if((cfg(1,4)&65535u)!=6u){status=-656;goto cleanup;}armed=1;}
  if(terminal){v[16]=1;v[20]++;}
  bar_write(0xc18u,2);v[1]++;
  status=-653;int retry=0;
  for(unsigned poll=0;poll<65536;poll++){
   nf_dma_pause();v[9]++;uint32_t cause=nf_pcie_read_le32(0x80100c1cu);raw=nf_pcie_read_le32(0x80100c40u);v[23]=raw;
   if(cause==0xffffffffu||raw==0xffffffffu){status=-657;break;}
   if(terminal){
    v[25]=nf_pcie_read_le32(0x80100c14u);v[26]=raw;v[27]=poll+1;
    if(v[25]==0xffffffffu){status=-657;break;}
    if(!(cause&2u)&&v[25]==0x4e465b00u){status=0;break;}
    if(v[25]==0xf1f2f4a5u){status=-674;break;}
    if(!(cause&2u)&&(raw&1u)&&((raw&~1u)==request)){status=0;retry=1;break;}
   }else if(!(cause&2u)){
    if(raw==next){status=0;break;}
    if((raw&1u)&&((raw&~1u)==request)){status=0;retry=1;break;}
    if(raw!=request){status=-664;break;}
   }
  }
  if(status)goto cleanup;
  status=wait_pending_clear(cap,&v[12]);if(status){v[18]++;goto cleanup;}
  if(retry){v[3]++;status=nf_radio_fwdl_ack(&transfer,1);if(status!=NF_FW_RETRY)goto cleanup;request=raw&~1u;continue;}
  v[24]=stream_crc(v[24],nf_dma_buffer,request);
  status=nf_radio_fwdl_ack(&transfer,0);if(status)goto cleanup;
  v[2]++;if(phase==NF_FW_HEADER)v[4]++;else v[5]++;
  v[6]=transfer.acknowledged_bytes;request=next;
  uint32_t step[5]={v[2],phase,v[7],next,v[6]};r=frame("NFARMSTEP1:",step,5);if(r){status=r;goto cleanup;}
  if(terminal){
   if(transfer.phase!=NF_FW_FINISH_WAIT||v[2]!=15u||v[6]!=1764u||v[25]!=0x4e465b00u){status=-675;goto cleanup;}
   status=nf_radio_fwdl_prepare(&transfer,0,nf_dma_buffer,512);
   if(status!=NF_FW_COMPLETE){status=-675;goto cleanup;}
   status=0;goto cleanup;
  }
 }
 status=-665;
cleanup:
 r=stop_master(cap,&v[11],&v[12]);
 if(r){v[0]=(uint32_t)r;v[6]=transfer.acknowledged_bytes;v[21]=transfer.phase;v[22]=transfer.record;
  frame("NFARMHALT1:",v,28);nf_dma_quiescence_failure();}
 v[17]=1;
finish:
 if(!published)v[17]=1;v[0]=(uint32_t)status;v[6]=transfer.acknowledged_bytes;v[21]=transfer.phase;v[22]=transfer.record;
 r=frame("NFARM1:",v,28);if(r)return r;return status;
}


static int radio_core_readout(uint32_t cap){
 uint32_t result[10]={0},row[3],sig=0,data=0,seen=0,pre_udf_cpsr=0,context_status[3]={2,2,2};int status=0,r;
 static const uint32_t address[6]={0x00000000u,0x8000200cu,0x8000201cu,0x8000206cu,0x800020c0u,0x80002020u};
 result[5]=cfg(1,4)&65535u;result[6]=cfg(1,cap+8);
 if(result[5]!=2u||(result[6]&0x00200000u)){status=-682;goto end;}
 for(uint32_t index=0;index<49u;index++){
  int ready=0;
  for(unsigned poll=0;poll<65536u;poll++){
   nf_dma_pause();sig=nf_pcie_read_le32(0x80100c14u);data=nf_pcie_read_le32(0x80100c40u);
   uint32_t again=nf_pcie_read_le32(0x80100c14u);
   if(sig==0xffffffffu||again==0xffffffffu){status=-657;goto end;}
   if(sig!=again)continue;
   if((sig&0xfffff000u)==0x4e46f000u){
    row[0]=index;row[1]=sig;row[2]=data;r=frame("NFCOREFAULT1:",row,3);status=r?r:-680;goto end;
   }
   if(sig==(0x4e465b00u|index)){ready=1;break;}
   if(index>=11u&&index<17u&&sig==(0x4e466300u|index)){
    /* Payload can change before the following normal signature;retry that
     * coherent transition instead of accepting an address as a result. */
    if(data==address[index-11u]&&!(seen&(1u<<(index-11u)))){
     seen|=1u<<(index-11u);result[7]=seen;
     row[0]=index;row[1]=sig;row[2]=data;r=frame("NFPRELOAD1:",row,3);if(r){status=r;goto end;}
    }
    continue;
   }
   if(index&&sig==(0x4e465b00u|(index-1u)))continue;
   status=-683;goto end;
  }
  if(!ready){status=-684;goto end;}
  if(!index&&data!=0x413fc090u){status=-685;goto end;}
  if(index==11u&&data!=0xea00000eu){status=-687;goto end;}
  /* The intentional UDF must deliver the expected banked exception state,
   * exact own return address and restored supervisor state before success. */
  if((index==17u&&data!=0x600001d3u)||
     (index==18u&&data!=((pre_udf_cpsr&~31u)|27u))||
     (index==19u&&data!=pre_udf_cpsr)||
     (index==20u&&data!=0x000001a8u)||
     (index==21u&&data!=pre_udf_cpsr)||
     (index==22u&&data!=0x00c50078u)||
     (index==23u&&data!=0u)||
     (index==24u&&data!=0x55444631u)){status=-688;goto end;}
  if((index==25u&&data!=0x00c50078u)||
     (index==26u&&data!=0x00c5007au)||
     (index==27u&&data!=pre_udf_cpsr)||
     (index==28u&&(data&0x00000c0fu)!=1u)||
     (index==29u&&data!=1u)||
     (index==30u&&data!=((pre_udf_cpsr&~31u)|23u))||
     (index==31u&&data!=pre_udf_cpsr)||
     (index==32u&&data!=0x00000224u)||
     (index==33u&&data!=pre_udf_cpsr)||
     (index==34u&&data!=0x00c50078u)||
     (index==35u&&data!=0xea00000eu)||
     (index==36u&&data!=0x44414231u)){status=-689;goto end;}
  if(index==38u||index==40u||index==42u){
   if(data>1u){status=-690;goto end;}
   context_status[(index-38u)/2u]=data;
  }
  if((index==39u||index==41u||index==43u)&&context_status[(index-39u)/2u]==1u&&data){status=-691;goto end;}
  if((index==44u&&data!=pre_udf_cpsr)||
     (index==45u&&data!=0x00c50078u)||
     (index==46u&&data!=0u)||
     (index==47u&&data!=0xea00000eu)||
     (index==48u&&data!=0x53454331u)){status=-692;goto end;}
  if(index==17u)pre_udf_cpsr=data;
  row[0]=index;row[1]=sig;row[2]=data;r=frame("NFCORE1:",row,3);if(r){status=r;goto end;}
  result[1]++;bar_write(0xc10u,index);result[2]++;
  uint32_t observed=nf_pcie_read_le32(0x80100c10u);result[8]++;result[9]=observed;
  row[0]=index;row[1]=index;row[2]=observed;r=frame("NFACK1:",row,3);if(r){status=r;goto end;}
  if(observed!=index){status=-686;goto end;}
 }
end:
 result[0]=(uint32_t)status;result[3]=sig;result[4]=data;
 result[5]=cfg(1,4)&65535u;result[6]=cfg(1,cap+8);
 r=frame("NFCOREEND1:",result,10);if(r)return r;return status;
}


static int owned_wait(uint32_t expected,uint32_t *data){
 for(unsigned poll=0;poll<65536u;poll++){
  nf_dma_pause();uint32_t sig=nf_pcie_read_le32(0x80100c14u);
  uint32_t value=nf_pcie_read_le32(0x80100c40u),again=nf_pcie_read_le32(0x80100c14u);
  if(sig==0xffffffffu||again==0xffffffffu)return -657;
  if(sig!=again)continue;
  if((sig&0xfffff000u)==0x4e46f000u)return -680;
  if(sig==expected){*data=value;return 0;}
 }
 return -694;
}
static int owned_ack(uint32_t stage){
 bar_write(0xc10u,stage);uint32_t actual=nf_pcie_read_le32(0x80100c10u);
 uint32_t row[3]={stage,stage,actual};int r=frame("NFREADACK1:",row,3);
 return r?r:actual==stage?0:-693;
}
static int owned_reader_test(uint32_t cap){
 static const uint32_t requests[4][3]={{0,4,0},{4,4,0},{7,2,2},{0,0,1}};
 static const uint32_t expected[8]={0x4e465242u,0x01234567u,0x89abcdefu,0,0xffffffffu,0x80000000u,0x13579bdfu,0x2468ace0u};
 uint32_t stage=49,data=0,words=0,done=0,statuses=0,acks=0;int status=0,r;
 if((cfg(1,4)&65535u)!=2u||(cfg(1,cap+8)&0x00200000u)){status=-682;goto end;}
 for(uint32_t sequence=0;sequence<4;sequence++){
  status=owned_wait(0x4e466000u|sequence,&data);if(status)goto end;
  if(data!=8u){status=-695;goto end;}
  uint32_t offset=requests[sequence][0],count=requests[sequence][1];
  uint32_t request=0xa5000000u|(sequence<<16)|(offset<<8)|count;
  bar_write(0xc10u,request);uint32_t actual=nf_pcie_read_le32(0x80100c10u);
  uint32_t req[3]={sequence,request,actual};if((r=frame("NFREADREQ1:",req,3))){status=r;goto end;}
  if(actual!=request){status=-693;goto end;}
  status=owned_wait(0x4e465b00u|stage,&data);if(status)goto end;
  uint32_t result[3]={sequence,stage,data};if((r=frame("NFREADSTATUS1:",result,3))){status=r;goto end;}
  if(data!=requests[sequence][2]){status=-695;goto end;}
  statuses++;status=owned_ack(stage++);if(status)goto end;acks++;
  if(!data)for(uint32_t index=0;index<count;index++){
   status=owned_wait(0x4e465b00u|stage,&data);if(status)goto end;
   uint32_t word[3]={sequence,index,data};if((r=frame("NFREADDATA1:",word,3))){status=r;goto end;}
   if(data!=expected[offset+index]){status=-696;goto end;}
   words++;status=owned_ack(stage++);if(status)goto end;acks++;
  }
  done++;
 }
 status=owned_wait(0x4e465b00u|stage,&data);if(status)goto end;
 if(stage!=61u||data!=0x52445231u){status=-697;goto end;}
 status=owned_ack(stage);if(status)goto end;acks++;
end:
 {uint32_t result[9]={(uint32_t)status,done,statuses,words,acks,stage,data,cfg(1,4)&65535u,cfg(1,cap+8)};
  r=frame("NFREADEND1:",result,9);return r?r:status;}
}


static int init_reference_readout(uint32_t cap){
 static const uint32_t address[5]={0x80002024u,0x80002028u,0x8000202cu,0x80002048u,0x80002030u};
 uint32_t done=0,acks=0,sig=0,data=0,seen=0,stage=62,reads=0,last=61,row[3];int status=0,r;
 if((cfg(1,4)&65535u)!=2u||(cfg(1,cap+8)&0x00200000u)){status=-682;goto end;}
 for(stage=62;stage<68;stage++){
  int ready=0;
  for(unsigned poll=0;poll<65536u;poll++){
   nf_dma_pause();sig=nf_pcie_read_le32(0x80100c14u);data=nf_pcie_read_le32(0x80100c40u);
   uint32_t again=nf_pcie_read_le32(0x80100c14u);
   if(sig==0xffffffffu||again==0xffffffffu){status=-657;goto end;}
   if(sig!=again)continue;
   if((sig&0xfffff000u)==0x4e46f000u){
    row[0]=stage;row[1]=sig;row[2]=data;r=frame("NFINITFAULT1:",row,3);status=r?r:-680;goto end;
   }
   if(sig==(0x4e465b00u|stage)){ready=1;break;}
   if(stage<67u&&sig==(0x4e466300u|stage)){
    if(data==address[stage-62u]&&!(seen&(1u<<(stage-62u)))){
     seen|=1u<<(stage-62u);row[0]=stage;row[1]=sig;row[2]=data;
     if((r=frame("NFINITPRE1:",row,3))){status=r;goto end;}
    }
    continue;
   }
   if(sig==(0x4e465b00u|(stage-1u)))continue;
   status=-703;goto end;
  }
  if(!ready){status=-704;goto end;}
  if(stage==67u&&data!=0x434d5031u){status=-707;goto end;}
  row[0]=stage;row[1]=sig;row[2]=data;if((r=frame("NFINIT1:",row,3))){status=r;goto end;}
  done++;bar_write(0xc10u,stage);acks++;last=nf_pcie_read_le32(0x80100c10u);reads++;
  row[0]=stage;row[1]=stage;row[2]=last;if((r=frame("NFINITACK1:",row,3))){status=r;goto end;}
  if(last!=stage){status=-706;goto end;}
 }
end:
 {uint32_t result[11]={(uint32_t)status,done,acks,sig,data,seen,stage,cfg(1,4)&65535u,cfg(1,cap+8),reads,last};
  r=frame("NFINITEND1:",result,11);return r?r:status;}
}

int nf_notfunk_c_main(void){
 int r=text("NFDMASTART1\r\n");if(r)return r;
 if(nf_pcie_svr()!=0x80fc0011)return -623;
 int status=nf_boot_tlb36_snapshot(full);uint32_t ctx[12];
 if(status)return status;
 for(unsigned i=0;i<6;i++){ctx[i]=full[i];ctx[6+i]=full[70+i];}
 if((r=frame("NFTLB36CTX1:",ctx,12)))return r;
 for(unsigned i=0;i<16;i++){
  uint32_t row[5]={i,full[6+4*i],full[7+4*i],full[8+4*i],full[9+4*i]};
  if((r=frame("NFTLB36:",row,5)))return r;
  for(unsigned j=0;j<3;j++)tlb[8+3*i+j]=full[6+4*i+j];
 }
 if(full[21])return -642;
 if((status=radio_status_probe()))return status;
 uint32_t in[12];for(unsigned w=0;w<3;w++){
  uint32_t a=0xe0009da0u+w*32u;
  in[4*w]=be_read(a);in[4*w+1]=be_read(a+8);in[4*w+2]=be_read(a+12);in[4*w+3]=be_read(a+16);
 }
 if((r=frame("NFINBOUND1:",in,12)))return r;
 uint32_t cap=0,dev=0;status=capability(&cap,&dev);
 uint32_t buf=(uint32_t)(uintptr_t)nf_dma_buffer;
 uint32_t map[12]={(uint32_t)status,buf,512,0,full[18],full[19],full[20],full[21],full[42],full[43],full[44],full[45]};
 if(full[18]!=0xc0000a00u||full[19]!=0x8000000au||full[20]!=0x8000000fu||full[21]||
    full[42]!=0xc0000a00u||full[43]||full[44]!=0x3fu||full[45])status=-642;
 if(in[4]||in[5]!=0x20000u||in[6]||in[7]!=0xa0f5501cu||(in[3]&0x80000000u)||(in[11]&0x80000000u))status=-643;
 if((buf&31u)||buf<0x02003000u||buf>0x1ffffe00u)status=-644;
 if(!status)map[3]=0x20000000u+buf;
 map[0]=(uint32_t)status;
 if((r=frame("NFDMMAP1:",map,12)))return r;
 uint32_t caps[4]={cap,dev,(dev>>21)&1u,0};if((r=frame("NFPCIECAP1:",caps,4)))return r;
 if(status)return status;
 status=dma_probe_radio(cap,map[3]);if(status)return status;
 status=radio_core_readout(cap);if(status)return status;
 status=owned_reader_test(cap);if(status)return status;
 status=init_reference_readout(cap);if(status)return status;
 return text("NFCOREALLDONE1\r\n");
}
