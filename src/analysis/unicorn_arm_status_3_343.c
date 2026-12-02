/* Eigener Windows-Testhost: nur eigener A32-C-Code in Unicorn-G_RAM.
 * Kein AP-/MMIO-/Betriebssystemmodell fuer den Gast. Vendor-DLL bleibt privat.
 * Parameter/Request werden als 32Bit-Gastwerte gepackt, nie als Win64-Pointer.
 */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <bcrypt.h>
#include <unicorn/unicorn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <inttypes.h>
#include <errno.h>

enum { G_CODE=0x41000000, G_TEXT_BYTES=864, G_REQ=0x42000020, G_OUT=0x43000020,
       G_SLOT=0x44000011, G_COPY=0x45000013, G_STACK=0x46000000,
       G_SP=0x4600ff00, G_RET=0x47000000, G_PAGE=4096, G_RAM=65536 };
_Static_assert(UC_ARCH_ARM==1 && UC_CPU_ARM_CORTEX_A7==14,"Pinned API enums");
typedef struct {
 unsigned int (*version)(unsigned int*,unsigned int*);
 uc_err (*open)(uc_arch,uc_mode,uc_engine**);uc_err (*close)(uc_engine*);
 uc_err (*ctl)(uc_engine*,uc_control_type,...);
 uc_err (*map)(uc_engine*,uint64_t,uint64_t,uint32_t);
 uc_err (*protect)(uc_engine*,uint64_t,uint64_t,uint32_t);
 uc_err (*write)(uc_engine*,uint64_t,const void*,size_t);
 uc_err (*read)(uc_engine*,uint64_t,void*,size_t);
 uc_err (*reg_write)(uc_engine*,int,const void*);
 uc_err (*reg_read)(uc_engine*,int,void*);
 uc_err (*hook_add)(uc_engine*,uc_hook*,int,void*,void*,uint64_t,uint64_t,...);
 uc_err (*start)(uc_engine*,uint64_t,uint64_t,uint64_t,size_t);
 uc_err (*stop)(uc_engine*);
} API;
static API a;
static void die(const char *s){fprintf(stderr,"host_error:%s:%lu\n",s,(unsigned long)GetLastError());exit(2);}
static void ok(uc_err e,const char *s){if(e!=UC_ERR_OK){fprintf(stderr,"unicorn_setup:%s:%d\n",s,(int)e);exit(2);}}
static uint32_t number(const char *s){char *end;errno=0;unsigned long long n=strtoull(s,&end,0);if(errno||!*s||*end||n>UINT32_MAX)die("uint32_argument");return(uint32_t)n;}
static void le32(uint8_t *p,uint32_t n){for(unsigned i=0;i<4;i++)p[i]=(uint8_t)(n>>(8*i));}
static uint32_t get32(const uint8_t *p){return(uint32_t)p[0]|(uint32_t)p[1]<<8|(uint32_t)p[2]<<16|(uint32_t)p[3]<<24;}
static int inside(uint64_t p,size_t n,uint64_t base,size_t size){return p>=base&&n<=size&&p-base<=size-n;}

/* Hash over a locked file handle, held until FreeLibrary: no DLL replacement
 * between checking the approved PyPI bytes and loading them. Process-local.
 */
static HANDLE verified_dll(const char *name){
 char full[32768];if(!GetFullPathNameA(name,sizeof(full),full,NULL)||_stricmp(full,name))die("absolute_DLL_path");
 HANDLE f=CreateFileA(name,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);if(f==INVALID_HANDLE_VALUE)die("DLL_file");
 LARGE_INTEGER size;if(!GetFileSizeEx(f,&size)||size.QuadPart!=9598976)die("DLL_size");
 BCRYPT_ALG_HANDLE alg=NULL;BCRYPT_HASH_HANDLE hash=NULL;DWORD objectSize=0,received=0;
 if(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)||BCryptGetProperty(alg,BCRYPT_OBJECT_LENGTH,(PUCHAR)&objectSize,sizeof(objectSize),&received,0))die("SHA256_provider");
 PUCHAR object=HeapAlloc(GetProcessHeap(),0,objectSize);if(!object||BCryptCreateHash(alg,&hash,object,objectSize,NULL,0,0))die("SHA256_create");
 uint8_t chunk[16384],digest[32];DWORD n;for(;;){if(!ReadFile(f,chunk,sizeof(chunk),&n,NULL))die("DLL_read");if(!n)break;if(BCryptHashData(hash,chunk,n,0))die("SHA256_update");}
 if(BCryptFinishHash(hash,digest,sizeof(digest),0))die("SHA256_finish");
 static const uint8_t expected[32]={0x01,0x0d,0x85,0xdc,0xe8,0x4b,0x8f,0x6f,0xfa,0xec,0x3d,0x54,0x20,0xf1,0xb5,0xf7,0x76,0x8f,0x85,0x9e,0xb8,0x31,0xbe,0x57,0x4c,0x7d,0xa2,0x3e,0x65,0x6e,0xe8,0xf1};
 if(memcmp(digest,expected,32))die("DLL_SHA256");
 BCryptDestroyHash(hash);BCryptCloseAlgorithmProvider(alg,0);HeapFree(GetProcessHeap(),0,object);return f;
}
typedef struct{uc_mem_type type;uint64_t address;int size;int64_t value;uint32_t pc;} Event;
typedef struct {Event events[2048],invalid[16];uint32_t pcs[4096];size_t count,bad_count,steps;uint32_t min_sp;int overflow,bad_code,active;} Trace;
static void code_hook(uc_engine *u,uint64_t address,uint32_t size,void *user){
 Trace *t=user;if(!t->active)return;uint32_t sp;ok(a.reg_read(u,UC_ARM_REG_SP,&sp),"hook_SP");if(sp<t->min_sp)t->min_sp=sp;
 if(size!=4||!inside(address,size,G_CODE,G_TEXT_BYTES)){t->bad_code=1;ok(a.stop(u),"stop_code");return;}
 if(t->steps>=4096){t->overflow=1;ok(a.stop(u),"stop_trace");return;}t->pcs[t->steps++]=(uint32_t)address;
}
static void memory_hook(uc_engine *u,uc_mem_type type,uint64_t address,int size,int64_t value,void *user){
 Trace *t=user;if(!t->active)return;if(t->count>=2048){t->overflow=1;ok(a.stop(u),"stop_memory_trace");return;}
 uint32_t pc;ok(a.reg_read(u,UC_ARM_REG_PC,&pc),"hook_PC");t->events[t->count++]=(Event){type,address,size,value,pc};
}
static bool invalid_hook(uc_engine *u,uc_mem_type type,uint64_t address,int size,int64_t value,void *user){
 Trace *t=user;if(!t->active)return false;uint32_t pc;ok(a.reg_read(u,UC_ARM_REG_PC,&pc),"invalid_PC");if(t->bad_count<16)t->invalid[t->bad_count++]=(Event){type,address,size,value,pc};else t->overflow=1;
 return false; /* Keine Nachabbildung und kein fingierter Devicewert. */
}
typedef struct {uint32_t base,size,permissions;uint8_t *before,*after;} Region;
static void host_write(uc_engine *u,Region *r,size_t count,uint32_t at,const void *bytes,size_t n){
 for(size_t i=0;i<count;i++)if(inside(at,n,r[i].base,r[i].size)){ok(a.write(u,at,bytes,n),"initialize_guest");return;}die("guest_setup_window");
}
static void print_events(const Event *ev,size_t count){
 putchar('[');for(size_t i=0;i<count;i++){if(i)putchar(',');printf("{\"type\":%d,\"address\":%" PRIu64 ",\"size\":%d,\"pc\":%" PRIu32,(int)ev[i].type,ev[i].address,ev[i].size,ev[i].pc);if(ev[i].type==UC_MEM_WRITE)printf(",\"write_value\":%" PRIu64,(uint64_t)ev[i].value);putchar('}');}putchar(']');
}
int main(int argc,char **argv){
 if(argc!=19)die("DLL_PAGE_ID_REQUEST_OUT_OUTCAP_SLOT_SLOTCAP_SLOTBYTES_COPY_COPYCAP_COPYBYTES_ARMBASE_STATUS_FRAME_LEN_LENCPU_BUDGET");
 uint32_t id=number(argv[3]),request=number(argv[4]),output=number(argv[5]),capacity=number(argv[6]);
 uint32_t words[7]={number(argv[7]),number(argv[8]),number(argv[9]),number(argv[10]),number(argv[11]),number(argv[12]),number(argv[13])};
 uint32_t status=number(argv[14]),frame=number(argv[15]),length=number(argv[16]),lengthCPU=number(argv[17]),budget=number(argv[18]);
 if(!budget||budget>3000)die("step_budget");
 uint8_t code[G_PAGE];FILE *cf=fopen(argv[2],"rb");if(!cf||fread(code,1,G_PAGE,cf)!=G_PAGE||fgetc(cf)!=EOF)die("own_code_page");fclose(cf);
 HANDLE lock=verified_dll(argv[1]);
 HMODULE lib=LoadLibraryExA(argv[1],NULL,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_SYSTEM32);if(!lib)die("LoadLibraryEx");
#define API_LOAD(field,name) do{FARPROC fp=GetProcAddress(lib,name);if(!fp||sizeof(fp)!=sizeof(a.field))die(name);memcpy(&a.field,&fp,sizeof(fp));}while(0)
 API_LOAD(version,"uc_version");API_LOAD(open,"uc_open");API_LOAD(close,"uc_close");API_LOAD(ctl,"uc_ctl");API_LOAD(map,"uc_mem_map");API_LOAD(protect,"uc_mem_protect");API_LOAD(write,"uc_mem_write");API_LOAD(read,"uc_mem_read");API_LOAD(reg_write,"uc_reg_write");API_LOAD(reg_read,"uc_reg_read");API_LOAD(hook_add,"uc_hook_add");API_LOAD(start,"uc_emu_start");API_LOAD(stop,"uc_emu_stop");
 unsigned major=0,minor=0,version=a.version(&major,&minor);if(major!=2||minor!=1)die("API_version");
 uc_engine *u=NULL;ok(a.open(UC_ARCH_ARM,UC_MODE_ARM|UC_MODE_LITTLE_ENDIAN,&u),"open");
 /* CPU setter is deliberately the first engine API after uc_open. */
 ok(a.ctl(u,UC_CTL_WRITE(UC_CTL_CPU_MODEL,1),(int)UC_CPU_ARM_CORTEX_A7),"set_CPU");int cpu=-1;ok(a.ctl(u,UC_CTL_READ(UC_CTL_CPU_MODEL,1),&cpu),"get_CPU");if(cpu!=UC_CPU_ARM_CORTEX_A7)die("CPU_readback");
 Region regions[]={
  {G_CODE,G_PAGE,UC_PROT_READ|UC_PROT_EXEC,NULL,NULL},
  {G_REQ&~4095u,G_PAGE,UC_PROT_READ,NULL,NULL},
  {G_OUT&~4095u,G_RAM,UC_PROT_READ|UC_PROT_WRITE,NULL,NULL},
  {G_SLOT&~4095u,G_RAM,UC_PROT_READ,NULL,NULL},
  {G_COPY&~4095u,G_RAM,UC_PROT_READ,NULL,NULL},
  {G_STACK,G_RAM,UC_PROT_READ|UC_PROT_WRITE,NULL,NULL},
  {G_RET,G_PAGE,UC_PROT_READ|UC_PROT_EXEC,NULL,NULL}
 };const size_t regionCount=sizeof(regions)/sizeof(regions[0]);
 for(size_t i=0;i<regionCount;i++){
  Region *r=&regions[i];r->before=malloc(r->size);r->after=malloc(r->size);if(!r->before||!r->after)die("host_buffers");
  memset(r->before,(int)(0x51+i*7),r->size);if(i==0)memcpy(r->before,code,G_PAGE);if(i==6)le32(r->before,0xe7f000f0u);
  ok(a.map(u,r->base,r->size,UC_PROT_READ|UC_PROT_WRITE),"map_owned_RAM");ok(a.write(u,r->base,r->before,r->size),"seed_owned_RAM");
 }
 uint8_t packed[28],slot[8],len[2];for(unsigned i=0;i<7;i++)le32(packed+4*i,words[i]);le32(slot,status);le32(slot+4,frame);len[0]=(uint8_t)length;len[1]=(uint8_t)(length>>8);
 host_write(u,regions,regionCount,G_REQ,packed,28);
 /* For rejected aliases, initialize the actual aliased source before taking
  * the output baseline; no false pre-initialization preservation oracle. */
 uint32_t slotCPU=words[0];if(!inside(slotCPU,8,G_OUT&~4095u,G_RAM)&&!inside(slotCPU,8,G_SLOT&~4095u,G_RAM))slotCPU=G_SLOT;
 host_write(u,regions,regionCount,slotCPU,slot,8);host_write(u,regions,regionCount,lengthCPU,len,2);
 for(size_t i=0;i<regionCount;i++){ok(a.read(u,regions[i].base,regions[i].before,regions[i].size),"snapshot_before");ok(a.protect(u,regions[i].base,regions[i].size,regions[i].permissions),"final_guest_permissions");}
 uint32_t cpsr=0xa0000010u;ok(a.reg_write(u,UC_ARM_REG_CPSR,&cpsr),"User_ARM_LE_first");
 uint32_t initial[13];for(unsigned i=0;i<13;i++){initial[i]=0x12340000u+i*0x10101u;ok(a.reg_write(u,UC_ARM_REG_R0+(int)i,&initial[i]),"seed_GPR");}
 ok(a.reg_write(u,UC_ARM_REG_R0,&request),"arg0");ok(a.reg_write(u,UC_ARM_REG_R1,&output),"arg1");ok(a.reg_write(u,UC_ARM_REG_R2,&capacity),"arg2");
 uint32_t sp=G_SP,ret=G_RET;ok(a.reg_write(u,UC_ARM_REG_SP,&sp),"G_SP");ok(a.reg_write(u,UC_ARM_REG_LR,&ret),"LR");
 Trace t={0};t.min_sp=G_SP;uc_hook hooks[3];
 ok(a.hook_add(u,&hooks[0],UC_HOOK_CODE,(void*)code_hook,&t,1,0),"code_hook");
 ok(a.hook_add(u,&hooks[1],UC_HOOK_MEM_READ|UC_HOOK_MEM_WRITE,(void*)memory_hook,&t,1,0),"memory_hook");
 ok(a.hook_add(u,&hooks[2],UC_HOOK_MEM_INVALID,(void*)invalid_hook,&t,1,0),"invalid_hook");
 t.active=1;uc_err result=a.start(u,G_CODE,G_RET,2000000,budget);t.active=0;
 uint32_t pc,r0,finalSP,finalCPSR;ok(a.reg_read(u,UC_ARM_REG_PC,&pc),"final_PC");ok(a.reg_read(u,UC_ARM_REG_R0,&r0),"final_r0");ok(a.reg_read(u,UC_ARM_REG_SP,&finalSP),"final_SP");ok(a.reg_read(u,UC_ARM_REG_CPSR,&finalCPSR),"final_CPSR");
 int abi=finalSP==G_SP;for(unsigned i=4;i<=11;i++){uint32_t v;ok(a.reg_read(u,UC_ARM_REG_R0+(int)i,&v),"saved_GPR");if(v!=initial[i])abi=0;}
 for(size_t i=0;i<regionCount;i++)ok(a.read(u,regions[i].base,regions[i].after,regions[i].size),"snapshot_after");
 int inputs=1,outputGuard=1,outputWhole=1,stackGuard=1;for(size_t i=0;i<regionCount;i++){
  Region *r=&regions[i];if(i!=2&&i!=5&&memcmp(r->before,r->after,r->size))inputs=0;
  if(i==2){outputWhole=!memcmp(r->before,r->after,r->size);for(uint32_t k=0;k<r->size;k++)if(!inside(r->base+k,1,output,20)&&r->before[k]!=r->after[k])outputGuard=0;}
  if(i==5){if(t.min_sp<G_STACK||t.min_sp>G_SP)stackGuard=0;for(uint32_t k=0;k<r->size;k++)if(!(r->base+k>=t.min_sp&&r->base+k<G_SP)&&r->before[k]!=r->after[k])stackGuard=0;}
 }
 uint8_t view[20]={0};int viewMapped=inside(output,20,G_OUT&~4095u,G_RAM)||inside(output,20,G_REQ&~4095u,G_PAGE);if(viewMapped)ok(a.read(u,output,view,20),"observed_View");
 printf("{\"id\":%u,\"api_version\":%u,\"cpu_model\":%d,\"emu_error\":%d,\"returned\":%s,\"pc\":%u,\"signed_r0\":%" PRId32 ",\"SP\":%u,\"CPSR\":%u,\"minimum_SP\":%u,\"ABI_preserved\":%s,\"inputs_unchanged\":%s,\"output_whole_unchanged\":%s,\"output_guards_unchanged\":%s,\"stack_guards_unchanged\":%s,\"trace_overflow\":%s,\"bad_code\":%s,\"view_words\":[",id,version,cpu,(int)result,pc==G_RET?"true":"false",pc,(int32_t)r0,finalSP,finalCPSR,t.min_sp,abi?"true":"false",inputs?"true":"false",outputWhole?"true":"false",outputGuard?"true":"false",stackGuard?"true":"false",t.overflow?"true":"false",t.bad_code?"true":"false");
 for(unsigned i=0;i<5;i++){if(i)putchar(',');printf("%u",get32(view+4*i));}printf("],\"memory_events\":");print_events(t.events,t.count);printf(",\"invalid_memory\":");print_events(t.invalid,t.bad_count);printf(",\"code_PCs\":[");for(size_t i=0;i<t.steps;i++){if(i)putchar(',');printf("%u",t.pcs[i]);}printf("]}\n");
 ok(a.close(u),"close");for(size_t i=0;i<regionCount;i++){free(regions[i].before);free(regions[i].after);}FreeLibrary(lib);CloseHandle(lock);return 0;
}
