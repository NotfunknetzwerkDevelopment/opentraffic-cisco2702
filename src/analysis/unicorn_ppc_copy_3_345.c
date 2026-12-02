/* Eigener begrenzter Windows-Pruefhost fuer private Originalausschnitte.
 * Nur CR-/Verzweigungs-/Pointerwertsemantik, kein vollstaendiger Copylauf.
 * Synthetische RAM-Abbildungen und MSR0 sind kein Live-IOS-/Hardwarezustand.
 * Originalbytes sowie Unicorn-DLL und -Header bleiben lokal und privat. */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <bcrypt.h>
#include <unicorn/unicorn.h>
#include <unicorn/ppc.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <inttypes.h>
enum { CB=0x01003000, PAGE=0x01308000, PACKET=0x10000000, G_DEST=0x10002000 };
_Static_assert(UC_ARCH_PPC==5 && UC_CPU_PPC32_E500V2_V22==92,"Pinned PPC API");
_Static_assert(UC_PPC_REG_31-UC_PPC_REG_0==31,"Pinned contiguous GPR API");
typedef struct {
 unsigned (*version)(unsigned*,unsigned*);
 uc_err (*open)(uc_arch,uc_mode,uc_engine**),(*close)(uc_engine*);
 uc_err (*ctl)(uc_engine*,uc_control_type,...);
 uc_err (*map)(uc_engine*,uint64_t,uint64_t,uint32_t);
 uc_err (*protect)(uc_engine*,uint64_t,uint64_t,uint32_t);
 uc_err (*write)(uc_engine*,uint64_t,const void*,size_t),(*read)(uc_engine*,uint64_t,void*,size_t);
 uc_err (*rw)(uc_engine*,int,const void*),(*rr)(uc_engine*,int,void*);
 uc_err (*hook)(uc_engine*,uc_hook*,int,void*,void*,uint64_t,uint64_t,...);
 uc_err (*start)(uc_engine*,uint64_t,uint64_t,uint64_t,size_t),(*stop)(uc_engine*);
} API;
static API a;static unsigned assertions=0,width32=1;
static void die(const char *s){fprintf(stderr,"probe_error:%s:%lu\n",s,(unsigned long)GetLastError());exit(2);}
static void ok(uc_err e,const char *s){if(e){fprintf(stderr,"unicorn_error:%s:%d\n",s,(int)e);exit(2);}}
static void check(int yes,const char *s){assertions++;if(!yes)die(s);}
static void put32(uint8_t *p,uint32_t v){p[0]=(uint8_t)(v>>24);p[1]=(uint8_t)(v>>16);p[2]=(uint8_t)(v>>8);p[3]=(uint8_t)v;}
static uint32_t get32(const uint8_t *p){return(uint32_t)p[0]<<24|(uint32_t)p[1]<<16|(uint32_t)p[2]<<8|p[3];}
static uint32_t reg(uc_engine *u,int id){uint64_t v=UINT64_C(0x6e6e6e6e00000000);ok(a.rr(u,id,&v),"register_read");if((v>>32)!=0x6e6e6e6e)width32=0;return(uint32_t)v;}
static void set(uc_engine *u,int id,uint32_t v){uint64_t x=v;ok(a.rw(u,id,&x),"register_write");}
static void verify_page(const uint8_t *page){
 BCRYPT_ALG_HANDLE alg=NULL;BCRYPT_HASH_HANDLE hash=NULL;DWORD size=0,n=0;
 if(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)||BCryptGetProperty(alg,BCRYPT_OBJECT_LENGTH,(PUCHAR)&size,sizeof(size),&n,0))die("page_SHA256_provider");
 PUCHAR object=HeapAlloc(GetProcessHeap(),0,size);if(!object||BCryptCreateHash(alg,&hash,object,size,NULL,0,0))die("page_SHA256_create");uint8_t digest[32];
 if(BCryptHashData(hash,(PUCHAR)page,4096,0)||BCryptFinishHash(hash,digest,32,0))die("page_SHA256");
 static const uint8_t expected[32]={0x14,0xdb,0x62,0x3c,0xaf,0xcc,0xc1,0x41,0xb8,0x05,0x20,0xb6,0xfd,0xe8,0x87,0x53,0x4c,0xbb,0x16,0x34,0x5c,0x77,0xbd,0x0c,0x81,0x5b,0xa9,0xac,0xf5,0x9e,0x47,0xea};
 if(memcmp(digest,expected,32))die("private_page_pin");BCryptDestroyHash(hash);BCryptCloseAlgorithmProvider(alg,0);HeapFree(GetProcessHeap(),0,object);
}
static HANDLE dll_lock(const char *name){
 char full[32768];if(!GetFullPathNameA(name,sizeof(full),full,NULL)||_stricmp(full,name))die("absolute_DLL_path");
 HANDLE f=CreateFileA(name,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);if(f==INVALID_HANDLE_VALUE)die("DLL_file");
 LARGE_INTEGER size;if(!GetFileSizeEx(f,&size)||size.QuadPart!=9598976)die("DLL_size");
 BCRYPT_ALG_HANDLE alg=NULL;BCRYPT_HASH_HANDLE hash=NULL;DWORD objSize=0,n=0;
 if(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)||BCryptGetProperty(alg,BCRYPT_OBJECT_LENGTH,(PUCHAR)&objSize,sizeof(objSize),&n,0))die("SHA256_provider");
 PUCHAR object=HeapAlloc(GetProcessHeap(),0,objSize);if(!object||BCryptCreateHash(alg,&hash,object,objSize,NULL,0,0))die("SHA256_create");
 uint8_t chunk[16384],digest[32];for(;;){if(!ReadFile(f,chunk,sizeof(chunk),&n,NULL))die("DLL_read");if(!n)break;if(BCryptHashData(hash,chunk,n,0))die("SHA256_update");}
 if(BCryptFinishHash(hash,digest,32,0))die("SHA256_finish");
 static const uint8_t expected[32]={0x01,0x0d,0x85,0xdc,0xe8,0x4b,0x8f,0x6f,0xfa,0xec,0x3d,0x54,0x20,0xf1,0xb5,0xf7,0x76,0x8f,0x85,0x9e,0xb8,0x31,0xbe,0x57,0x4c,0x7d,0xa2,0x3e,0x65,0x6e,0xe8,0xf1};
 if(memcmp(digest,expected,32))die("DLL_SHA256");BCryptDestroyHash(hash);BCryptCloseAlgorithmProvider(alg,0);HeapFree(GetProcessHeap(),0,object);return f;
}
typedef struct {uint32_t pcs[128],stop,read_bytes,write_bytes,bad;size_t steps;int phase;} Trace;
static void code(uc_engine *u,uint64_t pc,uint32_t size,void *user){
 Trace *t=user;if(size!=4||t->steps>=128){t->bad=1;ok(a.stop(u),"stop_bad_code");return;}
 t->pcs[t->steps++]=(uint32_t)pc;
 if(t->phase==1){if(pc!=CB+0x3056e4)t->bad=1;}
 else if(t->phase==2){
  if(pc==CB+0x305768||pc==CB+0x30577c){t->stop=(uint32_t)pc;ok(a.stop(u),"stop_before_copy_call");}
  else if(pc<CB+0x305750||pc>=CB+0x305780)t->bad=1;
 }else if(pc<CB+0x305780||pc>=CB+0x30588c)t->bad=1;
 if(t->bad)ok(a.stop(u),"stop_outside_slice");
}
static void memory(uc_engine *u,uc_mem_type type,uint64_t address,int size,int64_t value,void *user){
 (void)value;Trace *t=user;
 if(t->phase!=3||size!=4||(type==UC_MEM_READ?(address<PACKET||address+4>PACKET+4096):(address<G_DEST||address+4>G_DEST+4096))){t->bad=1;ok(a.stop(u),"stop_bad_memory");return;}
 if(type==UC_MEM_READ)t->read_bytes+=(uint32_t)size;else t->write_bytes+=(uint32_t)size;
}
static bool invalid(uc_engine *u,uc_mem_type type,uint64_t address,int size,int64_t value,void *user){
 (void)u;(void)type;(void)address;(void)size;(void)value;((Trace*)user)->bad=1;return false;
}
static uc_engine *engine(const uint8_t *page,Trace *t,int *model){
 uc_engine *u=NULL;ok(a.open(UC_ARCH_PPC,UC_MODE_PPC32|UC_MODE_BIG_ENDIAN,&u),"open_PPC32_BE");
 ok(a.ctl(u,UC_CTL_WRITE(UC_CTL_CPU_MODEL,1),(int)UC_CPU_PPC32_E500V2_V22),"set_CPU_first");
 ok(a.ctl(u,UC_CTL_READ(UC_CTL_CPU_MODEL,1),model),"get_CPU");check(*model==UC_CPU_PPC32_E500V2_V22,"CPU_readback");
 ok(a.map(u,PAGE,4096,UC_PROT_READ|UC_PROT_WRITE),"map_code");ok(a.write(u,PAGE,page,4096),"load_private_slice");ok(a.protect(u,PAGE,4096,UC_PROT_READ|UC_PROT_EXEC),"RX_code");
 set(u,UC_PPC_REG_MSR,0);check(reg(u,UC_PPC_REG_MSR)==0,"synthetic_MSR_zero");
 for(int i=0;i<32;i++)set(u,UC_PPC_REG_0+i,0x81000000u+(uint32_t)i*0x10101u);
 set(u,UC_PPC_REG_CR,0xa5a55a5a);set(u,UC_PPC_REG_XER,0);set(u,UC_PPC_REG_LR,0x12345678);set(u,UC_PPC_REG_CTR,0x55555555);
 uc_hook h[3];ok(a.hook(u,&h[0],UC_HOOK_CODE,(void*)code,t,1,0),"code_hook");ok(a.hook(u,&h[1],UC_HOOK_MEM_READ|UC_HOOK_MEM_WRITE,(void*)memory,t,1,0),"memory_hook");ok(a.hook(u,&h[2],UC_HOOK_MEM_INVALID,(void*)invalid,t,1,0),"invalid_hook");return u;
}
static void print_trace(const Trace *t){printf("[");for(size_t i=0;i<t->steps;i++){if(i)putchar(',');printf("%u",t->pcs[i]-CB);}printf("]");}
int main(int argc,char **argv){
 if(argc!=3)die("DLL_and_private_page_required");uint8_t page[4096];FILE *f=fopen(argv[2],"rb");if(!f||fread(page,1,4096,f)!=4096||fgetc(f)!=EOF)die("code_page");fclose(f);
 verify_page(page);
 HANDLE locked=dll_lock(argv[1]);HMODULE lib=LoadLibraryExA(argv[1],NULL,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_SYSTEM32);if(!lib)die("LoadLibraryEx");
#define LOAD(field,name) do{FARPROC p=GetProcAddress(lib,name);if(!p||sizeof(p)!=sizeof(a.field))die(name);memcpy(&a.field,&p,sizeof(p));}while(0)
 LOAD(version,"uc_version");LOAD(open,"uc_open");LOAD(close,"uc_close");LOAD(ctl,"uc_ctl");LOAD(map,"uc_mem_map");LOAD(protect,"uc_mem_protect");LOAD(write,"uc_mem_write");LOAD(read,"uc_mem_read");LOAD(rw,"uc_reg_write");LOAD(rr,"uc_reg_read");LOAD(hook,"uc_hook_add");LOAD(start,"uc_emu_start");LOAD(stop,"uc_emu_stop");
 unsigned major=0,minor=0,version=a.version(&major,&minor);check(major==2&&minor==1&&version==0x020104ff,"pinned_API_version");
 printf("{\"api_version\":%u,\"CPU_enum\":%d,\"MSR\":0,\"branch_cases\":[",version,UC_CPU_PPC32_E500V2_V22);
 for(unsigned i=0;i<3;i++){
  Trace t={0};int model=-1;uc_engine *u=engine(page,&t,&model);uint32_t old=PACKET,newp=i==2?G_DEST:PACKET,source=0x20000000,dest=i==1?0x1ffff000:0x20001000;
  set(u,UC_PPC_REG_28,old);set(u,UC_PPC_REG_31,newp);set(u,UC_PPC_REG_25,source);set(u,UC_PPC_REG_23,dest);set(u,UC_PPC_REG_0,24);
  t.phase=1;ok(a.start(u,CB+0x3056e4,CB+0x3056e8,1000000,1),"single_original_cmpw");check(t.steps==1&&!t.bad,"cmpw_only");uint32_t cr=reg(u,UC_PPC_REG_CR);check(((cr>>12)&15)==(i==2?8u:2u),"CR4_compare_result");
  t.steps=0;t.phase=2;ok(a.start(u,CB+0x305750,CB+0x305780,1000000,16),"original_copy_selection");uint32_t expected=CB+(i==0?0x305768:0x30577c);check(!t.bad&&t.stop==expected,"actual_copy_callsite");check(reg(u,UC_PPC_REG_PC)==expected,"stop_before_BL");
  check(reg(u,UC_PPC_REG_3)==(i==0?source+24:source)&&reg(u,UC_PPC_REG_4)==(i==0?dest+24:dest)&&reg(u,UC_PPC_REG_5)==24,"copy_args");check(reg(u,UC_PPC_REG_LR)==0x12345678&&reg(u,UC_PPC_REG_CTR)==0x55555555,"BL_not_executed_CTR_preserved");check(!t.read_bytes&&!t.write_bytes,"no_selection_memory");
  if(i)putchar(',');printf("{\"case\":%u,\"same_packet\":%s,\"source_lt_dest\":%s,\"stop_FILE\":%u,\"CR4_nibble\":%u,\"PCs_FILE\":",i,i==2?"false":"true",i==1?"false":"true",t.stop-CB,(cr>>12)&15);print_trace(&t);printf("}");ok(a.close(u),"close_branch");
 }
 printf("],\"pointer_cases\":[");const uint32_t offsets[]={4,8,12,16,36,40,44,92,48,52};
 for(unsigned id=0;id<3;id++){
  Trace t={0};int model=-1;uc_engine *u=engine(page,&t,&model);uint8_t input[4096],output[4096],observed[4096],after[4096];memset(input,0x73,sizeof(input));memset(output,0xa5,sizeof(output));uint32_t values[10],delta=0x1000;
  for(unsigned i=0;i<10;i++){values[i]=(id==0||(id==2&&(i&1)))?0:0x81000000u+i*0x100;put32(input+offsets[i],values[i]);}
  ok(a.map(u,PACKET,4096,UC_PROT_READ|UC_PROT_WRITE),"map_source");ok(a.write(u,PACKET,input,4096),"source_values");ok(a.protect(u,PACKET,4096,UC_PROT_READ),"RO_source");ok(a.map(u,G_DEST,4096,UC_PROT_READ|UC_PROT_WRITE),"map_dest");ok(a.write(u,G_DEST,output,4096),"destination_baseline");
  set(u,UC_PPC_REG_28,PACKET);set(u,UC_PPC_REG_31,G_DEST);set(u,UC_PPC_REG_25,0x20000000);set(u,UC_PPC_REG_23,0x20001000);t.phase=3;
  ok(a.start(u,CB+0x305780,CB+0x30588c,1000000,100),"original_pointer_relocation");check(!t.bad&&t.steps==67&&reg(u,UC_PPC_REG_PC)==CB+0x30588c,"exact_pointer_slice");check(t.read_bytes==40&&t.write_bytes==40,"exact_10_scalar_loads_stores");
  ok(a.read(u,PACKET,after,4096),"source_after");ok(a.read(u,G_DEST,observed,4096),"dest_after");check(!memcmp(after,input,4096),"whole_source_preserved");
  for(unsigned i=0;i<10;i++){uint32_t expected=values[i]?values[i]+delta:0;check(get32(observed+offsets[i])==expected,"zero_or_delta_pointer");put32(output+offsets[i],expected);}check(!memcmp(output,observed,4096),"whole_output_guard");check(reg(u,UC_PPC_REG_MSR)==0&&reg(u,UC_PPC_REG_LR)==0x12345678,"MSR_LR_unchanged");
  if(id)putchar(',');printf("{\"case\":%u,\"steps\":%zu,\"read_bytes\":%u,\"write_bytes\":%u,\"pointer_fields\":10,\"whole_RAM_oracle\":true}",id,t.steps,t.read_bytes,t.write_bytes);ok(a.close(u),"close_pointers");
 }
 check(width32,"PPC32_register_API_width");printf("],\"register_API_32bit\":true,\"assertions\":%u,\"hardware\":false,\"copy_helpers_executed\":false}\n",assertions);FreeLibrary(lib);CloseHandle(locked);return 0;
}
