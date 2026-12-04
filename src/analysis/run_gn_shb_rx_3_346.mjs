/* Neue Windows-/PPC-Pruefung nur des eigenen GN-RX-Beobachtungsdecoders.
 * Synthetische Inputs, keine privaten Capturebytes/Original-CPU/Hardware. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig PFAD --out NEUER_ORDNER');opt[k]=v;}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(opt['--zig']),out=path.resolve(opt['--out']);
if(!within(path.join(ROOT,'build/gn-shb-rx-3.346'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/gn-shb-rx-3.346 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/its/notfunk_gn_shb_rx.c','src/its/test_gn_shb_rx.c'];
const tracked=[...units,'src/its/notfunk_gn_shb_rx.h','src/its/notfunk_gn_shb.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.c','src/its/notfunk_its_g5.c','src/analysis/run_gn_shb_rx_3_346.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of [...units,'src/its/notfunk_gn_shb_rx.h','src/analysis/run_gn_shb_rx_3_346.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_gn_shb_rx_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'gn-rx-test.exe'),countExe=path.join(out,'gn-rx-count.exe'),exitExe=path.join(out,'gn-rx-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',f]);objects.push(f);}
 const ld=path.join(out,'gn-rx.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_gn_shb_rx_test_abi)) KEEP(*(.text.nf_gn_shb_rx_decode)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'gn-rx-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_shb_rx_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,64,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_gn_shb_rx_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_gn_shb_rx_test_abi'),[0x45000000]),abi=Array.from({length:4},(_,i)=>tm.read32(0x45000000+4*i));
 check(JSON.stringify(abi)===JSON.stringify([68,4,64,64]),'PPC ABI');
 const production=path.join(out,'gn-rx-production.elf'),windowsObject=path.join(out,'gn-rx-production.windows.o');
 run(zig,['build-exe',objects[0],'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_shb_rx_decode','-T',ld,'-femit-bin='+production]);
 run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production))),object=readPPCBuild(objects[0],sha256(fs.readFileSync(objects[0])));
 check(elf.undefinedSymbols.length===0&&object.undefinedSymbols.length===0,'Production has no unresolved functions');
 check(!elf.symbols.has('nf_gn_shb_rx_selftest')&&!elf.sections.some(s=>s.flags&1),'Production excludes tests and writable state');
 const G=0x45000001,O=0x46000000,rows=[];
 function modelCase(name,expected,q={}){
  const n=q.bytes??51,capacity=q.capacity??128,gn=Buffer.alloc(Math.max(128,Math.min(n,65536)),0x6d),output=Buffer.alloc(Math.max(68,Math.min(capacity,65536))+8,0xa5);
  const transport=q.transport??2,remaining=q.remaining??1,maximum=q.maximum??1,next=q.next??1,app=q.app??7;
  gn.fill(0,0,128);gn[0]=(0x10|next);gn[2]=0x0d;gn[3]=remaining;gn[4]=transport<<4;gn[5]=0x50;gn[6]=0xa5;gn[7]=0x80;gn.writeUInt16BE(q.payload??(app+4),8);gn[10]=maximum;
  for(let i=12;i<36;i++)gn[i]=(i*3+7)&255;gn.writeUInt32BE(0x12345678,36);gn.writeUInt16BE(0xcafe,40);gn.writeUInt16BE(0x0103,42);
  for(let i=0;i<app;i++)gn[44+i]=(0xd0+i)&255;
  for(const [offset,value]of q.mutations??[])gn[offset]=value;
  const mm=ownModelMemory(elf);mm.map('immutable-exclusive-synthetic-GN',G,gn.length,'r',gn);mm.map('exclusive-output-with-whole-tail-and-guards',O-4,output.length,'rw',output);
  const methods={},reads=[],outputReads=[],stores=[];let inputWrites=0;
  for(const [method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){
   methods[method]=mm[method];mm[method]=function(a,...rest){if(a>=G&&a<G+gn.length){if(write)inputWrites++;else reads.push({offset:a-G,width});}if(a>=O-4&&a<O-4+output.length){if(write)stores.push({offset:a-O,width});else outputReads.push({offset:a-O,width});}return methods[method].call(this,a,...rest);};
  }
  const args=q.args??[q.gnPointer??G,n,q.outPointer??O,capacity];
  const call=invokeOwn(mm,elf.symbols.get('nf_gn_shb_rx_decode'),args,10000);Object.assign(mm,methods);
  check(call.result===expected,name+' return');check(inputWrites===0&&same(mm.readBytes(G,gn.length),gn),name+' entire input preserved');
  if(expected===0){
   const expectedWords=[1,3000,remaining,maximum,0xa5,1,transport,12,0x12345678,40,q.payload??app+4,0xcafe,transport===1?0x0103:0,transport===2?0x0103:0,44,app,(remaining!==1||maximum!==1?1:0)|(next===0?2:0)];
   const expectedOut=Buffer.from(output);expectedWords.forEach((v,i)=>expectedOut.writeUInt32BE(v,4+i*4));
   check(same(mm.readBytes(O-4,output.length),expectedOut),name+' complete 68-byte result and all declared tails/guards');
   check(stores.length===17&&stores.every(s=>s.width===4)&&JSON.stringify(stores.map(s=>s.offset).sort((a,b)=>a-b))===JSON.stringify(Array.from({length:17},(_,i)=>i*4)),name+' 17 distinct wordstores, no publish-order claim');
  }else check(stores.length===0&&same(mm.readBytes(O-4,output.length),output),name+' no stores and whole output preserved');
  check(reads.every(r=>r.width===1&&r.offset<Math.min(n,44)),name+' only bytewise bounded GN header reads, no LPV/body interpretation');
  check(outputReads.length===0,name+' no output-byte reads');
  if(q.noInputReads)check(reads.length===0,name+' preflight before all GN reads');
  if(q.noReadsFrom!==undefined)check(reads.every(r=>r.offset+r.width<=q.noReadsFrom),name+' rejects before later GN fields');
  rows.push({name,expected,call,GN_bytes:n,output_capacity:capacity,input_address:G,arguments:args,raw_fields:{basic_next:next,remaining_hops:remaining,maximum_hops:maximum,transport},GN_reads:reads,output_reads:outputReads,output_writes:stores,whole_input_preserved:true,whole_output_oracle:true,synthetic_input:true});
 }
 modelCase('BTP-B-default',0);modelCase('BTP-A-received-1-10',0,{transport:1,maximum:10});
 modelCase('NH0-nondefault-hop-observations',0,{next:0,maximum:10});
 modelCase('NH0-zero-hops',0,{next:0,remaining:0,maximum:0});
 modelCase('maximum-hops',0,{remaining:255,maximum:255});
 modelCase('empty-BTP-application',0,{app:0,bytes:44});
 modelCase('GN-maximum-budget',0,{bytes:65535,app:65491,payload:65495});
 modelCase('capacity-maximum-budget',0,{capacity:65535});
 modelCase('remaining-greater-than-maximum',-306,{remaining:11,maximum:10});
 modelCase('hops-before-SHB-truncated',-306,{bytes:12,remaining:2,maximum:1});
 modelCase('secured-precedence-at-four-bytes',-303,{next:2,bytes:4});
 modelCase('version-before-security',-302,{next:2,mutations:[[0,2]]});
 modelCase('unsupported-basic-next',-304,{next:3});
 modelCase('reserved-before-hops',-305,{remaining:2,maximum:1,mutations:[[1,1]]});
 modelCase('unsupported-SHB-subtype',-304,{mutations:[[5,0x51]]});
 modelCase('length-mismatch',-307,{bytes:50});modelCase('too-short-BTP',-301,{bytes:43,app:0,payload:3,noReadsFrom:36});
 modelCase('basic-truncated-no-read',-301,{bytes:3,noInputReads:true});
 modelCase('common-truncated',-301,{bytes:11});modelCase('SHB-truncated',-301,{bytes:39});
 const preflight=[
  ['GN-null',-300,{gnPointer:0}],['out-null',-300,{outPointer:0}],
  ['GN-end-wrap',-1200,{gnPointer:0xfffffff0}],['output-end-wrap',-1200,{outPointer:0xfffffff0}],
  ['output-unaligned',-1201,{outPointer:O+1}],
  ['output-unaligned-before-capacity',-1201,{outPointer:O+1,capacity:67}],
  ['input-in-output-capacity-tail',-308,{gnPointer:O+127,bytes:1}],
  ['output-aliases-input-end',-308,{outPointer:G+47}],
  ['GN-budget',-1203,{bytes:65536}],['output-budget',-1203,{capacity:65536}],
  ['output-capacity',-1202,{capacity:67}],
  ['null-before-range',-300,{args:[0,0xffffffff,0xfffffff0,128]}],
  ['range-before-alignment',-1200,{outPointer:0xfffffff1}],
  ['alias-before-budget',-308,{gnPointer:O+127,bytes:65536}],
  ['capacity-before-gn-syntax',-1202,{capacity:67,next:3}]
 ];for(const [name,status,q]of preflight)modelCase(name,status,{...q,noInputReads:true});
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Sources preserved '+p);
 const report={ok:true,work_milestone:'3.346',created_utc:new Date().toISOString(),component:'bounded exclusive-copy GNv1/unsecured SHB/BTP receiver observation parser',source_sha256:sourceHashes,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_output_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_PPC_object:{path:relative(objects[0]),sha256:object.sha256,undefined_symbols:object.undefinedSymbols},production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},production_cases:rows,production_model_steps:rows.reduce((sum,r)=>sum+r.call.steps,0),old_sources_unchanged:true,old_suites_reexecuted:false,embedded_vendor_or_capture_bytes:false,MMIO_access:false,hardware_access:false,network_access:false,commands,limits:['Eigene synthetische Inputs; oeffentliche private Referenzcaptures werden hier nicht eingebettet oder ausgewertet.','FIELDS_PARSED bestaetigt nur das dokumentierte enge Profil. Hopfelder werden roh erhalten; Diagnostik ersetzt keine vollstaendige GN-Receiver-/Security-/CAM-/Frische-/RF-Validierung.','Neue Guards zu Range/Alignment/Ganzspannenalias/Budget sind C-Vertrag; sie beweisen keinen Speicherbesitz oder Live-Lease.','PPC-ELF ist freestanding eigener RAM-Modellcode, kein AP-Bootimage oder installierbarer Empfaenger.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
