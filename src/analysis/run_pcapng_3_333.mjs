/* Frischer eigener PCAPNG-C-Build; keine Hardware und keine Netzverbindung. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),args=process.argv.slice(2),options={};
for(let i=0;i<args.length;i+=2){if(!['--zig','--out'].includes(args[i])||!args[i+1]||options[args[i]])throw Error('--zig PFAD [--out NEUER_ORDNER_UNTER_build/pcapng-3.333]');options[args[i]]=args[i+1];}
if(!options['--zig']||process.platform!=='win32')throw Error('Windows und --zig erforderlich');
const zig=fs.realpathSync(options['--zig']),base=path.join(root,'build/pcapng-3.333'),out=path.resolve(options['--out']||base),rel=path.relative(base,out);
if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(out))throw Error('Neuer PCAPNG-Buildordner erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physical=path.relative(fs.realpathSync(root),fs.realpathSync(parent));
if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabevorfahr ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Verifizierter Zig0.13.0 erforderlich');
const sources=['src/export/notfunk_pcapng.c','src/export/test_pcapng.c'];
const tracked=[...sources,'src/export/notfunk_pcapng.h','src/analysis/run_pcapng_3_333.mjs','src/analysis/native_offline_entry.c',
 'src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'];
const hashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
function run(exe,argv,expected=0,binary=false){
 const r=spawnSync(exe,argv,{cwd:root,env,timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(root,'$REPO')),
  expected_exit:expected,actual_exit:status,stdout:binary?{bytes:r.stdout?.length,sha256:r.stdout?sha256(r.stdout):null}:r.stdout?.toString('utf8'),stderr:r.stderr?.toString('utf8')});
 if(r.error||status!==expected)throw Error('Offline-Aufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));
 return binary?r.stdout:r.stdout.toString('utf8').trim();
}
const header=fcs=>{const b=Buffer.from('0a0d0d0a1c0000004d3c2b1a01000000ffffffffffffffff1c000000010000002000000069000000001000000d000100000000000000000020000000','hex');b[48]=fcs===2?32:0;return b;};
const packet=b=>{const n=16+Math.ceil(b.length/4)*4,d=Buffer.alloc(n);d.writeUInt32LE(3);d.writeUInt32LE(n,4);d.writeUInt32LE(b.length,8);b.copy(d,12);d.writeUInt32LE(n,n-4);return d;};
function guards(elf){
 const CFG=0x46000000,FRAME=0x47000010,OUT=0x48000020,COUNT=0x49000000;
 let assertions=0,cases=0,steps=0;const rows=[];
 const check=(v,s)=>{assertions++;if(!v)throw Error('PCAPNG-Guard '+s);};
 function once(kind,n,align,fcs,cap,override={}){
  const m=ownModelMemory(elf),cfg=Buffer.alloc(12);[1,fcs,override.snaplen??4096].forEach((v,i)=>cfg.writeUInt32BE(v,i*4));
  if(override.profile!==undefined)cfg.writeUInt32BE(override.profile,0);
  m.map('RO-config',CFG,12,'r',cfg);
  const bytes=Buffer.from(Array.from({length:n},(_,i)=>(i*43+n*7)&255)),input=FRAME+align;
  if(n)m.map('exact-RO-MPDU',input,n,'r',bytes);
  const output=OUT+align,size=4200;m.map('own-output',OUT-16,size,'rw',Buffer.alloc(size,0xa5));m.map('own-count',COUNT,4,'rw',Buffer.from('87654321','hex'));
  let reads=0,writes=[];const read=m.read8.bind(m),changed=m.changed.bind(m);
  m.read8=a=>{if(a>=input&&a<input+n)reads++;return read(a);};
  m.changed=(a,w)=>{if(a<0x44000000||a>=0x44010000)writes.push({a,w});changed(a,w);};
  const entry=elf.symbols.get(kind==='begin'?'nf_pcapng_begin':'nf_pcapng_packet');
  let argv=kind==='begin'?[CFG,output,cap,COUNT]:[CFG,override.input??input,override.n??n,output,cap,COUNT];
  if(override.args)argv=override.args({CFG,output,cap,COUNT,input});
  const r=invokeOwn(m,entry,argv,2000000);steps+=r.steps;cases++;
  const expected=override.expected??0;check(r.result===expected,'Status '+JSON.stringify({kind,n,align,fcs,cap,expected,actual:r.result}));
  const want=Buffer.alloc(size,0xa5),counter=expected?0x87654321:(kind==='begin'?60:packet(bytes).length);
  if(!expected)(kind==='begin'?header(fcs):packet(bytes)).copy(want,output-(OUT-16));
  check(Buffer.from(m.readBytes(OUT-16,size)).equals(want),'Ganze Ausgabe/Tail/Guards');check(m.read32(COUNT)===counter,'Counter');
  check(reads===(expected||kind==='begin'?0:n),'Exakte MPDU-Readspanne');
  check(!expected||writes.length===0,'Fehler vor erstem Store');
  check(expected||writes.every(x=>(x.a>=output&&x.a+x.w<=output+counter)||(x.a>=COUNT&&x.a+x.w<=COUNT+4)),'Erfolgsfootprint');
  if(n)check(Buffer.from(m.readBytes(input,n)).equals(bytes),'RO-MPDU erhalten');
  check(Buffer.from(m.readBytes(CFG,12)).equals(cfg),'Konfiguration erhalten');
  rows.push({kind,n,alignment:align,fcs,capacity:cap,result:r.result,steps:r.steps,MPDU_reads:reads,external_writes:writes.length});
 }
 for(const fcs of[1,2])for(let align=0;align<4;align++){
  once('begin',0,align,fcs,77);
  for(const n of[4,5,6,7,8,13,24,26,100,4096]){const total=16+Math.ceil(n/4)*4;once('packet',n,align,fcs,total);once('packet',n,align,fcs,total-1,{expected:-604});}
 }
 for(const cap of[0,1,59])once('begin',0,0,1,cap,{expected:-604});
 for(const n of[0,1,2,3])once('packet',n,1,2,80,{expected:-605});
 once('packet',1,0,1,80);once('packet',13,0,1,80,{snaplen:12,expected:-605});
 for(const o of[{profile:0},{fcs:0},{snaplen:0}])once('packet',8,0,o.fcs??1,80,{...o,expected:-601});
 once('packet',0,0,1,80,{input:0xffffffff,n:4,expected:-602});
 once('packet',0,0,1,80,{input:1,n:0xffffffff,expected:-602});
 once('begin',0,0,1,80,{expected:-602,args:x=>[x.CFG,0xfffffffe,4,x.COUNT]});
 once('begin',0,0,1,80,{expected:-602,args:x=>[0xfffffffc,x.output,x.cap,x.COUNT]});
 once('begin',0,0,1,80,{expected:-602,args:x=>[x.CFG,x.output,x.cap,0xfffffffc]});
 once('begin',0,0,1,80,{expected:-603,args:x=>[x.CFG,x.output,x.cap,x.output+68]});
 once('packet',0,0,1,80,{expected:-603,args:x=>[x.CFG,x.output+76,4,x.output,x.cap,x.COUNT]});
 once('begin',0,0,1,80,{expected:-603,args:x=>[x.CFG,x.output,x.cap,x.CFG]});
 return {cases,assertions,PPC_steps:steps,rows,exact_input_extents:true,whole_outputs_and_counters:true,errors_before_external_stores:true};
}
try{
 const version=run(zig,['version']);if(version!=='0.13.0')throw Error('Compiler-Version');
 const common=['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(root,'src/export')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console',
  '-DNF_OFFLINE_TEST=nf_pcapng_selftest',...sources.map(p=>path.join(root,p)),path.join(root,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'pcapng.exe'),countExe=path.join(out,'pcapng-count.exe');run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 const exitExe=path.join(out,'exit-control.exe');run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const dumpC=path.join(out,'native-byte-dump.c'),dumpExe=path.join(out,'native-byte-dump.exe');
 fs.writeFileSync(dumpC,'#include <stdint.h>\n__declspec(dllimport) void * __stdcall GetStdHandle(uint32_t);\n__declspec(dllimport) int __stdcall WriteFile(void *,const void *,uint32_t,uint32_t *,void *);\nextern uint32_t nf_pcapng_test_example(uint8_t *);\nuint32_t _tls_index=0;\nuint32_t nf_byte_entry(void){uint8_t b[92];uint32_t n=0;if(nf_pcapng_test_example(b))return 1;return WriteFile(GetStdHandle((uint32_t)-11),b,92,&n,0)&&n==92?0:2;}\n',{flag:'wx'});
 run(zig,['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_byte_entry','-Wl,--subsystem,console',...sources.map(p=>path.join(root,p)),dumpC,'-lkernel32','-o',dumpExe]);
 const nativeBytes=run(dumpExe,[],0,true),example=Buffer.concat([header(1),packet(Buffer.from('08000000ffffffffffff123456','hex'))]);
 if(!nativeBytes.equals(example))throw Error('Native echte PCAPNG-Bytes weichen von Normoracle ab');
 fs.writeFileSync(path.join(out,'native-example.pcapng'),nativeBytes,{flag:'wx'});
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<sources.length;i++){const obj=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(root,sources[i]),'-o',obj]);objects.push(obj);}
 const ld=path.join(out,'pcapng.ld'),elfFile=path.join(out,'pcapng.elf');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_pcapng_test_example)) KEEP(*(.text.nf_pcapng_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) } . = ALIGN(4096); .data : { *(.data*) } .bss : { *(.bss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_pcapng_selftest','-T',ld,'-femit-bin='+elfFile]);
 const elf=readPPCBuild(elfFile,sha256(fs.readFileSync(elfFile))),m=ownModelMemory(elf);m.map('selftest-result',0x45000000,128,'rw',Buffer.alloc(128,0xa5));
 const selftest=invokeOwn(m,elf.symbols.get('nf_pcapng_selftest'),[0x45000000],50000000),checks=m.read32(0x45000000);
 if(selftest.result!==0||checks<1000)throw Error('C-PPC-Selbsttest '+JSON.stringify({selftest,checks}));run(countExe,[],checks);
 const abi=invokeOwn(m,elf.symbols.get('nf_pcapng_test_abi'),[0x45000000]),layout=Array.from({length:3},(_,i)=>m.read32(0x45000000+4*i));
 if(abi.result||JSON.stringify(layout)!=='[12,4,8]')throw Error('PPC-Konfiglayout');
 const exampleResult=invokeOwn(m,elf.symbols.get('nf_pcapng_test_example'),[0x45000000]);
 if(exampleResult.result||!Buffer.from(m.readBytes(0x45000000,92)).equals(example))throw Error('Echte PPC-Ausgabebytes');
 fs.writeFileSync(path.join(out,'PPC-example.pcapng'),Buffer.from(m.readBytes(0x45000000,92)),{flag:'wx'});
 const guarded=guards(elf);
 for(const[p,h]of Object.entries(hashes))if(sha256(fs.readFileSync(path.join(root,p)))!==h)throw Error('Quelle waehrend Build geaendert '+p);
 const report={ok:true,work_milestone:'3.333',component:'PCAPNG opaque MAC-frame export',created_utc:new Date().toISOString(),source_sha256:hashes,
  compiler_version:version,compiler_sha256:compilerSHA,node_version:process.version,C_checks:checks,native_Windows_exit:0,native_count_exit:checks,native_exit_control:17,
  native_example_bytes:nativeBytes.length,native_example_sha256:sha256(nativeBytes),PPC_example_equals_native_and_independent_oracle:true,
  ELF_bytes:elf.bytes,ELF_sha256:elf.sha256,undefined_symbols:elf.undefinedSymbols,C_selftest_model:selftest,ABI_query:abi,PPC_config_layout:layout,example_model:exampleResult,guarded,
  header_bytes:60,linktype:105,if_fcslen_units:'bits',if_fcslen_values:[0,32],packet_type:'Simple Packet Block',timestamps_invented:false,
  whole_MPDU_export_no_GN_filter:true,hardware_access:false,network_access:false,broker_connection:false,new_AP_image:false,RF_reception_proven:false,
  limits:['Aufrufer deklariert vollstaendige exklusive MPDU und FCS; keine Cisco-D80-/RF-Identitaet bewiesen.','SPB ohne Zeit; Streamverkettung mit derselben Konfiguration ist Aufruferpflicht.','Modellpruefung verwendet bestehendes begrenztes PPC-Modell, keine unabhaengige ISA-Validierung.'],
  primary_sources:['https://datatracker.ietf.org/doc/html/draft-ietf-opsawg-pcapng-06#section-4.2','https://datatracker.ietf.org/doc/html/draft-ietf-opsawg-pcapng-06#section-4.4','https://github.com/the-tcpdump-group/tcpdump-htdocs/blob/master/linktypes.html'],commands};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 const evidence=path.join(root,'evidence/pcapng-build.3.333.json');if(!fs.existsSync(evidence))fs.writeFileSync(evidence,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_steps:selftest.steps,guard_cases:guarded.cases,guard_assertions:guarded.assertions,ELF_bytes:elf.bytes,actual_native_and_PPC_bytes:true,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,source_sha256:hashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
