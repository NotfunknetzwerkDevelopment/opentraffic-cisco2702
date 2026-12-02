/* Gezielter Domänenreview: Original-ARM-Präfix und zwei unveränderte eigene
 * C-Decoder. Keine produktive Übersetzung, kein RF-/Frame-/Livevertrag. */
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';import{spawnSync}from'node:child_process';
import{loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256}from'./arm_records_3_304.mjs';import{A32Memory}from'./a32_subset_3_304.mjs';import{A32Ubfx}from'./a32_ubfx_3_338.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),ARM_FRAME=0x61000000;
const SPECS=[
 ...[0,1,97,98,127,128,8192,8193].map(length=>({name:'length-'+length,length,frameLength:length,hostSize:Math.max(128,length),hostWant:length<128?-6:0})),
 {name:'length-mismatch',length:128,frameLength:129,hostSize:129,hostWant:0},
 {name:'marker-ecececec',length:128,frameLength:128,hostSize:128,marker:0xecececec,hostWant:-7},
 {name:'marker-0000ecec',length:128,frameLength:128,hostSize:128,marker:0xecec,hostWant:-7},
 {name:'not-ready-independent-host-copy',length:128,frameLength:128,hostSize:128,ready:false,hostWant:0},
 {name:'ARM-status-as-token',length:128,frameLength:128,hostSize:128,tokenKind:1,hostWant:-5},
 {name:'ARM-status-as-token-contrived-base',length:128,frameLength:128,hostSize:128,tokenKind:2,hostWant:0},
 {name:'plain-ARM-pointer-as-token',length:128,frameLength:128,hostSize:128,tokenKind:3,hostWant:-5},
 {name:'two-byte-window-correct-base',length:8192,frameLength:8192,hostSize:2,tokenKind:4,hostWant:-4},
 {name:'two-byte-window-false-frame-base',length:8192,frameLength:8192,hostSize:2,tokenKind:5,hostWant:-5}
];
function buildC(){return`#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "notfunk_arm_rx_status.h"
#include "notfunk_rx_snapshot.h"
_Static_assert(sizeof(struct nf_arm_rx_status_view)==20,"ARM numeric view");
_Static_assert(sizeof(struct nf_rx_view)==28,"Host view remains distinct");
struct test { const char *name; uint32_t length,frame_length,size,marker,ready,token_kind; int host_want; };
static const struct test tests[]={
${SPECS.map(s=>`{"${s.name}",${s.length}u,${s.frameLength}u,${s.hostSize}u,${s.marker??0}u,${s.ready===false?0:1}u,${s.tokenKind??0}u,${s.hostWant}}`).join(',\n')}
};
static unsigned checks;
#define CHECK(v) do{checks++;if(!(v)){fprintf(stderr,"check %u at line %d\\n",checks,__LINE__);return 3;}}while(0)
static void le16(uint8_t*p,uint32_t n){p[0]=(uint8_t)n;p[1]=(uint8_t)(n>>8);}
static void le32(uint8_t*p,uint32_t n){le16(p,n);le16(p+2,n>>16);}
int main(void){
 printf("{\\"pointer_bytes\\":%u,\\"cases\\":[",(unsigned)sizeof(void*));
 for(unsigned i=0;i<sizeof(tests)/sizeof(tests[0]);i++){
  const struct test*t=tests+i;uint8_t slot[8],window[2],host[8300],before[4],after[4];
  uint32_t status=0xa0000005u|(t->ready?0x100000u:0u)|(t->length<<4),arm=0x61000000u;
  le32(slot,status);le32(slot+4,arm);le16(window,t->frame_length);
  struct nf_arm_rx_status_input in={slot,8u,t->ready?8u:4u,window,2u,2u,arm+0x60u};
  if(!t->ready){in.frame_copy=0;in.frame_capacity=0xffffffffu;in.frame_bytes=0xffffffffu;in.arm_copy_base=0xffffffffu;}
  struct { struct nf_arm_rx_status_view v; uint8_t tail[12]; } out,oldout;
  memset(&out,0xa5,sizeof(out));memcpy(&oldout,&out,sizeof(out));
  int ar=nf_arm_rx_status_decode(&in,&out.v,sizeof(out));
  int aw=!t->ready?1:(t->length==t->frame_length&&t->length<=0x2000u?0:-1008);
  CHECK(ar==aw);CHECK(!memcmp(out.tail,oldout.tail,sizeof(out.tail)));
  if(ar)CHECK(!memcmp(&out,&oldout,sizeof(out)));
  else CHECK(out.v.status_word==status&&out.v.arm_frame==arm&&out.v.descriptor_length==t->length&&out.v.frame_length==t->frame_length&&out.v.length_copy_offset==0u);
  memset(host,0,sizeof(host));if(t->size>=128u){le16(host+0x60,t->frame_length);host[0x40]=(uint8_t)(t->marker>>24);host[0x41]=(uint8_t)(t->marker>>16);host[0x42]=(uint8_t)(t->marker>>8);host[0x43]=(uint8_t)t->marker;}
  else le16(host,t->frame_length);
  uint32_t token=0x22010000u,base=0x02010000u;
  if(t->token_kind==1u)token=status;
  if(t->token_kind==2u){token=status;base=status-0x20000000u;}
  if(t->token_kind==3u)token=arm;
  if(t->token_kind==4u){token=arm+0x20000000u;base=arm+0x60u;}
  if(t->token_kind==5u){token=arm+0x20000000u;base=arm;}
  le32(before,token);le32(after,token);struct nf_rx_snapshot s={host,t->size,base};
  struct nf_rx_view hv,oldhv;memset(&hv,0xa5,sizeof(hv));memcpy(&oldhv,&hv,sizeof(hv));
  int hr=nf_rx_snapshot_parse(0x8006u,before,after,&s,&hv);CHECK(hr==t->host_want);
  if(hr)CHECK(!memcmp(&hv,&oldhv,sizeof(hv)));
  else CHECK(hv.cpu_address==token-0x20000000u&&hv.payload_offset==128u&&hv.payload_length==t->frame_length-128u);
  printf("%s{\\"name\\":\\"%s\\",\\"status_word\\":%u,\\"arm_result\\":%d,\\"ARM_frame\\":%u,\\"frame_copy_bytes\\":2,\\"arm_length_offset\\":%u,\\"host_token\\":%u,\\"host_snapshot_base\\":%u,\\"host_snapshot_bytes\\":%u,\\"host_result\\":%d,\\"host_cpu_address\\":%u,\\"host_payload_offset\\":%u,\\"host_payload_bytes\\":%u}",i?",":"",t->name,(unsigned)status,ar,(unsigned)arm,ar?0u:(unsigned)out.v.length_copy_offset,(unsigned)token,(unsigned)base,(unsigned)t->size,hr,hr?0u:(unsigned)hv.cpu_address,hr?0u:(unsigned)hv.payload_offset,hr?0u:(unsigned)hv.payload_length);
 }
 printf("],\\"assertions\\":%u}\\n",checks);return 0;
}
`;}
export function reviewArmHostDomains({armFile,zigPath,outDir}){
 const out=path.resolve(outDir),relative=path.relative(path.join(ROOT,'build','arm-host-domains-3.342'),out);
 if(!relative||relative.startsWith('..')||path.isAbsolute(relative)||fs.existsSync(out))throw Error('Neuer Buildordner unter build/arm-host-domains-3.342 erforderlich');
 const zig=fs.realpathSync(zigPath),compilerHash=sha256(fs.readFileSync(zig));if(compilerHash!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Zig0.13.0-Pin');
 const sourceFiles=['src/analysis/review_arm_host_domains_3_342.mjs','src/rx/notfunk_arm_rx_status.c','src/rx/notfunk_arm_rx_status.h','src/rx/notfunk_rx_snapshot.c','src/rx/notfunk_rx_snapshot.h',
  'src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_ubfx_3_338.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
 const hashes=Object.fromEntries(sourceFiles.map(f=>[f,sha256(fs.readFileSync(path.join(ROOT,f)))]));
 fs.mkdirSync(out,{recursive:true});const source=path.join(out,'review.c'),exe=path.join(out,'review.exe'),cSource=buildC();fs.writeFileSync(source,cSource,{flag:'wx'});
 const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
 function run(program,args){const r=spawnSync(program,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true});commands.push({executable:program===zig?'zig':path.basename(program),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$ROOT')),exit:r.status,stdout:r.stdout,stderr:r.stderr});if(r.error||r.status!==0)throw Error('Klassifikationsreview-Aufruf '+JSON.stringify(commands.at(-1)));return r.stdout;}
 const version=run(zig,['version']).trim();if(version!=='0.13.0')throw Error('Zigversion');
 run(zig,['cc','-target','x86_64-windows-gnu','-std=c11','-O2','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/rx'),source,path.join(ROOT,'src/rx/notfunk_arm_rx_status.c'),path.join(ROOT,'src/rx/notfunk_rx_snapshot.c'),'-o',exe]);
 const native=JSON.parse(run(exe,[])),image=loadOriginalARM(armFile);let assertions=0,ARMsteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 check(sha256(image.read(0x1b15c,0x2c))==='cb6ecdfb42d0df57c5f519c9aaedf5fe70042e03319641d1067ab776e7331ec8','Original-Statuspraefix');
 check(native.pointer_bytes===8&&native.cases.length===SPECS.length,'Native64/gezielter Fallumfang');const cases=[];
 for(const spec of SPECS){const n=native.cases.find(c=>c.name===spec.name),m=new A32Memory(),slot=Buffer.alloc(8),length=Buffer.alloc(2);slot.writeUInt32LE(n.status_word);slot.writeUInt32LE(ARM_FRAME,4);length.writeUInt16LE(spec.frameLength);
  m.map('original-prefix',0x1b15c,0x2c,'rx',image.read(0x1b15c,0x2c));m.map('own-slot',0x60000000,8,'r',slot);m.map('own-length-only',ARM_FRAME+0x60,2,'r',length);
  const c=new A32Ubfx(m);c.pc=0x1b15c;c.r[4]=0x60000000;c.r[13]=0x62000100;c.r[14]=0x70000000;
  while(![0x1c610,0x1c524,0x1c4f8].includes(c.pc)){if(c.steps>=16)throw Error('ARM-Praefixbudget');c.step();}ARMsteps+=c.steps;
  const expected=spec.ready===false?0x1c610:spec.length!==spec.frameLength||spec.length>0x2000?0x1c524:0x1c4f8;
  check(c.pc===expected,'Original-Guardroute '+spec.name);check(n.arm_result===(expected===0x1c610?1:expected===0x1c524?-1008:0),'C-Felder gegen Originalpraefix '+spec.name);
  check(!m.regions.some(r=>r.base<=ARM_FRAME+0x54&&r.end>ARM_FRAME+0x54||r.base<=ARM_FRAME+0x62&&r.end>ARM_FRAME+0x62||r.base<=ARM_FRAME+0x80&&r.end>ARM_FRAME+0x80),'Marker/Flag80/FC/Body nicht gemappt '+spec.name);
  cases.push({...n,original_ARM_stop:c.pc,original_ARM_steps:c.steps,original_only_two_length_bytes_mapped:true});
 }
 const falseAccept=cases.find(c=>c.name==='ARM-status-as-token-contrived-base');check(falseAccept.host_result===0&&falseAccept.host_cpu_address!==ARM_FRAME&&falseAccept.host_token===falseAccept.status_word,'Tatsaechliche falsche Domaenenakzeptanz');
 check(cases.find(c=>c.name==='length-8193').host_result===0&&cases.find(c=>c.name==='length-8193').arm_result===-1008,'Host und ARM Laengenvertraege sind nicht ineinander enthalten');
 for(const[f,h]of Object.entries(hashes))check(sha256(fs.readFileSync(path.join(ROOT,f)))===h,'Quellen waehrend Review unveraendert '+f);
 return{ok:true,work_milestone:'3.342',component:'independent ARM-status/normal8006-host-token domain classification',created_utc:new Date().toISOString(),
  source_sha256:hashes,original_ARM_SHA256:ORIGINAL_ARM_RECORD_SHA256,compiler_version:version,compiler_sha256:compilerHash,generated_C_SHA256:sha256(Buffer.from(cSource)),native_EXE_SHA256:sha256(fs.readFileSync(exe)),
  build_directory:path.relative(ROOT,out),commands,counts:{cases:cases.length,native_C_assertions:native.assertions,review_assertions:assertions,original_ARM_steps:ARMsteps},cases,
  limits:['Unchanged production C modules compiled together for native Windows64 only. This targeted review is not a new independent A32/PPC ABI validation.',
   'OriginalARM1B15C executes only the ready/length prefix in private RAM. Successful stop1C4F8 remains before MMIO; pointer/length sources are synthetic copies.',
   'The two-byte window is a field source, never a full header/frame/body. Host normal8006 decoding has independent token/address/marker/minimum128/full-span requirements.',
   'A raw ARMstatus value is demonstrably acceptable as a host token under contrived metadata. Decoder success cannot identify the input ABI or justify a bridge.',
   'No ARM/PPC address mapping, normal8006 publication, minimum128 as originalARM guard, CRC/FCS/Flag80, full MPDU, RX/RF/5900MHz/10MHz, temporal coherence or live lease is established.',
   'No adapter, transport export, device, COM15, network, firmware, RF, restart or push action. All generated/build files stay in the project.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const o={};for(let i=2;i<process.argv.length;i+=2){if(!['--arm','--zig','--out','--report'].includes(process.argv[i])||!process.argv[i+1]||o[process.argv[i]])throw Error('--arm records --zig exe --out new-build-folder --report new-evidence|-');o[process.argv[i]]=process.argv[i+1];}
 if(Object.keys(o).length!==4)throw Error('Vier Optionen erforderlich');const report=reviewArmHostDomains({armFile:o['--arm'],zigPath:o['--zig'],outDir:o['--out']}),json=JSON.stringify(report,null,2)+'\n';
 if(o['--report']==='-')process.stdout.write(json);else{const dest=path.resolve(o['--report']),rel=path.relative(ROOT,dest);if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Neuer Beleg im Projekt erforderlich');fs.writeFileSync(dest,json,{flag:'wx'});process.stdout.write(JSON.stringify({ok:true,counts:report.counts,out:rel,sha256:sha256(Buffer.from(json))})+'\n');}
}
