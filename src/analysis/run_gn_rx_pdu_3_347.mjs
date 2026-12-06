/* Neue Windows-/PPC-Pruefung der nativen GN-RX/PDU-Komposition.
 * Synthetische Inputs, keine privaten Capturebytes/Original-CPU/Hardware. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {PPC32} from './ppc32_integer_model.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig PFAD --out NEUER_ORDNER');opt[k]=v;}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(opt['--zig']),out=path.resolve(opt['--out']);
if(!within(path.join(ROOT,'build/gn-rx-pdu-3.347'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/gn-rx-pdu-3.347 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/its/notfunk_gn_rx_pdu.c','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_its_pdu_header.c','src/its/test_gn_rx_pdu.c'];
const tracked=[...units,'src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_its_pdu_header.h','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_gn_shb.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.c','src/its/notfunk_its_g5.c','src/analysis/run_gn_rx_pdu_3_347.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of [...units,'src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_its_pdu_header.h','src/analysis/run_gn_rx_pdu_3_347.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_gn_rx_pdu_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'gn-rx-pdu-test.exe'),countExe=path.join(out,'gn-rx-pdu-count.exe'),exitExe=path.join(out,'gn-rx-pdu-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',f]);objects.push(f);}
 const ld=path.join(out,'gn-rx.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_gn_rx_pdu_test_abi)) KEEP(*(.text.nf_gn_rx_pdu_decode)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'gn-rx-pdu-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_rx_pdu_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,64,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_gn_rx_pdu_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_gn_rx_pdu_test_abi'),[0x45000000]),abi=Array.from({length:5},(_,i)=>tm.read32(0x45000000+4*i));
 check(JSON.stringify(abi)===JSON.stringify([92,4,68,68,24]),'PPC ABI');
 const production=path.join(out,'gn-rx-pdu-production.elf'),windowsObject=path.join(out,'gn-rx-pdu-production.windows.o');
 run(zig,['build-exe',...objects.slice(0,3),'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_rx_pdu_decode','-T',ld,'-femit-bin='+production]);
 run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production)));
 const productionObjects=objects.slice(0,3).map((p,i)=>({path:relative(p),sha256:sha256(fs.readFileSync(p)),source:units[i]}));
 check(elf.undefinedSymbols.length===0,'Production has no unresolved functions');
 check(!elf.symbols.has('nf_gn_rx_pdu_selftest')&&!elf.sections.some(s=>s.flags&1),'Production excludes tests and writable state');
 const entry=elf.symbols.get('nf_gn_rx_pdu_decode'),gnEntry=elf.symbols.get('nf_gn_shb_rx_decode'),pduEntry=elf.symbols.get('nf_its_pdu_header_decode');
 check([entry,gnEntry,pduEntry].every(Number.isInteger)&&new Set([entry,gnEntry,pduEntry]).size===3,'Three separately linked real typed C entries');
 const G=0x45000001,O=0x46000000,rows=[];
 /* Dieselbe unveraenderte CPU-Klasse und ABI wie invokeOwn, mit Beobachtung
  * ihrer realen internen Entries. Keine Dienste oder Rueckgabepresets. */
 function observedCall(mm,args){
  const c=new PPC32(mm),SP=0x4400ff00,RET=0x0a0025b4,kept=[2,...Array.from({length:19},(_,i)=>i+13)],calls=[];
  kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const saved=kept.map(r=>c.r[r]);
  c.r[1]=SP;c.minimumSP=SP;c.pc=entry;c.lr=RET;c.cr=0x5a5a5a5a;args.forEach((v,i)=>c.r[3+i]=v);
  while(c.pc!==RET){
   if(c.steps>=10000)throw Error('Eigenes 347-Produktionsbudget');
   const last=calls.at(-1);if(last&&last.return_step===undefined&&c.pc===last.LR){last.return_step=c.steps;last.return_value=c.r[3]|0;}
   if(c.pc===gnEntry||c.pc===pduEntry){
    const callPC=(c.lr-4)>>>0,w=mm.fetch(callPC);let delta=w&0x3fffffc;if(delta&0x2000000)delta-=0x4000000;
    check(w>>>26===18&&(w&3)===1&&((callPC+delta)>>>0)===c.pc,'Actual internal BL/entry, no mock');
    calls.push({name:c.pc===gnEntry?'nf_gn_shb_rx_decode':'nf_its_pdu_header_decode',entry:c.pc,call_PC:callPC,LR:c.lr,SP:c.r[1],entry_step:c.steps,arguments:Array.from(c.r.slice(3,7)),CPU_context:1});
   }
   mm.observed_step=c.steps;
   c.step();
  }
  check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000)&&mm.misalignedCount===0,'PPC ABI and alignment');
  return{result:c.r[3]|0,steps:c.steps,SP_restored:true,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:mm.misalignedCount,minimum_SP:c.minimumSP,observed_max_SP_drop:SP-c.minimumSP,internal_calls:calls,single_CPU_context:true,services_used:0};
 }
 function modelCase(name,expected,q={}){
  const n=q.bytes??53,capacity=q.capacity??132,gn=Buffer.alloc(Math.max(128,Math.min(n,65536)),0x6d),output=Buffer.alloc(Math.max(92,Math.min(capacity,65536))+8,0xa5);
  const profile=q.profile??1,transport=q.transport??2,remaining=q.remaining??1,maximum=q.maximum??1,next=q.next??1,app=q.app??9;
  gn.fill(0,0,128);gn[0]=0x10|next;gn[2]=0x0d;gn[3]=remaining;gn[4]=transport<<4;gn[5]=0x50;gn[6]=0xa5;gn[7]=0x80;gn.writeUInt16BE(q.payload??(app+4),8);gn[10]=maximum;
  for(let i=12;i<36;i++)gn[i]=(i*3+7)&255;gn.writeUInt32BE(0x12345678,36);gn.writeUInt16BE(0xcafe,40);gn.writeUInt16BE(0x0103,42);
  for(let i=0;i<app;i++)gn[44+i]=(0x80+i)&255;
  if(app>=6){gn[44]=0xff;gn[45]=0x7e;gn.writeUInt32BE(0x11223344,46);}
  for(const [offset,value]of q.mutations??[])gn[offset]=value;
  const mm=ownModelMemory(elf);mm.map('immutable-exclusive-synthetic-GN',G,gn.length,'r',gn);mm.map('exclusive-output-with-whole-tail-and-guards',O-4,output.length,'rw',output);
  const methods={},reads=[],outputReads=[],stores=[];let inputWrites=0,lowestStackStore=0x44010000,highestStackStoreEnd=0;
  for(const [method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){
   methods[method]=mm[method];mm[method]=function(a,...rest){
    if(a>=G&&a<G+gn.length){if(write)inputWrites++;else reads.push({offset:a-G,width,PC:this.currentPC,step:this.observed_step});}
    if(a>=O-4&&a<O-4+output.length){if(write)stores.push({offset:a-O,width,value:rest[0]>>>0,PC:this.currentPC,step:this.observed_step});else outputReads.push({offset:a-O,width,PC:this.currentPC,step:this.observed_step});}
    if(write&&a>=0x44000000&&a<0x44010000){lowestStackStore=Math.min(lowestStackStore,a);highestStackStoreEnd=Math.max(highestStackStoreEnd,a+width);}
    return methods[method].call(this,a,...rest);
   };
  }
  const args=q.args??[profile,q.gnPointer??G,n,q.outPointer??O,capacity],call=observedCall(mm,args);Object.assign(mm,methods);
  check(call.result===expected,name+' return');check(inputWrites===0&&same(mm.readBytes(G,gn.length),gn),name+' whole immutable input preserved');
  if(expected===0){
   const words=[1,3000,remaining,maximum,0xa5,1,transport,12,0x12345678,40,q.payload??app+4,0xcafe,transport===1?0x0103:0,transport===2?0x0103:0,44,app,(remaining!==1||maximum!==1?1:0)|(next===0?2:0),1,0xff,0x7e,0x11223344,6,app-6];
   const expectedOut=Buffer.from(output);words.forEach((v,i)=>expectedOut.writeUInt32BE(v,4+i*4));
   check(same(mm.readBytes(O-4,output.length),expectedOut),name+' complete 92B result and whole tails/guards');
   check(stores.length===23&&stores.every(s=>s.width===4)&&JSON.stringify(stores.map(s=>s.offset).sort((a,b)=>a-b))===JSON.stringify(Array.from({length:23},(_,i)=>i*4)),name+' 23 distinct external wordstores');
   check(call.internal_calls.length===2&&call.internal_calls.every(c=>c.return_value===0)&&stores.every(s=>s.step>=call.internal_calls[1].return_step),name+' commit after both real successful typed returns');
  }else check(stores.length===0&&same(mm.readBytes(O-4,output.length),output),name+' error preserves all output, no partial publication');
  check(outputReads.length===0,name+' no external output reads');
  check(reads.every(r=>r.width===1&&r.offset<Math.min(n,50)),name+' bytewise header reads only, no opaque body decoding');
  const gnCalls=call.internal_calls.filter(c=>c.name==='nf_gn_shb_rx_decode'),pduCalls=call.internal_calls.filter(c=>c.name==='nf_its_pdu_header_decode');
  check(gnCalls.length===(q.gnCalls??1)&&pduCalls.length===(q.pduCalls??1),name+' exact actual internal entry counts');
  if(gnCalls.length)check(gnCalls[0].arguments[0]===G&&gnCalls[0].arguments[1]===n&&gnCalls[0].arguments[3]===68,name+' actual GN arguments');
  if(pduCalls.length)check(pduCalls[0].arguments[0]===1&&pduCalls[0].arguments[1]===G+44&&pduCalls[0].arguments[2]===app&&pduCalls[0].arguments[3]===gnCalls[0].arguments[2]+68,name+' actual bounded App and local PDU arguments');
  if(q.noInputReads)check(reads.length===0,name+' preflight before all GN/PDU reads');
  if(q.noReadsFrom!==undefined)check(reads.every(r=>r.offset+r.width<=q.noReadsFrom),name+' no reads from later fields');
  rows.push({name,expected,call,GN_bytes:n,output_capacity:capacity,arguments:args,raw_synthetic_fields:{basic_next:next,remaining_hops:remaining,maximum_hops:maximum,transport},GN_and_PDU_reads:reads,output_reads:outputReads,output_writes:stores,observed_stack_store_interval:highestStackStoreEnd?{begin:lowestStackStore,end_exclusive:highestStackStoreEnd}:null,whole_input_preserved:true,whole_output_oracle:true,synthetic_input:true});
 }
 modelCase('BTP-B-default',0);modelCase('BTP-A-received-1-10',0,{transport:1,maximum:10});
 modelCase('NH0-zero-hop-observations',0,{next:0,remaining:0,maximum:0});
 modelCase('NH0-maximum-hop-observations',0,{next:0,remaining:255,maximum:255});
 modelCase('PDU-empty-body',0,{app:6,bytes:50});modelCase('minimum-output-capacity',0,{capacity:92});
 modelCase('GN-maximum-budget',0,{bytes:65535,app:65491,payload:65495});modelCase('output-maximum-budget',0,{capacity:65535});
 for(const app of [0,5])modelCase('GN-success-PDU-truncated-'+app,-502,{app,bytes:44+app,noReadsFrom:44});
 modelCase('GN-version-before-security',-302,{next:2,mutations:[[0,2]],pduCalls:0});
 modelCase('GN-secured',-303,{next:2,pduCalls:0});
 modelCase('GN-hops-before-SHB-truncation',-306,{bytes:12,remaining:2,maximum:1,pduCalls:0});
 modelCase('GN-reserved',-305,{mutations:[[1,1]],pduCalls:0});
 modelCase('GN-length-mismatch',-307,{bytes:52,pduCalls:0});
 modelCase('GN-truncated-before-byteread',-301,{bytes:3,pduCalls:0,noInputReads:true});
 const preflight=[
  ['unsupported-profile-before-GN',-501,{profile:0,next:2}],
  ['GN-null',-300,{gnPointer:0}],['output-null',-300,{outPointer:0}],
  ['GN-end-wrap',-1300,{gnPointer:0xfffffff0}],['output-end-wrap',-1300,{outPointer:0xfffffff0}],
  ['alignment-before-capacity',-1301,{outPointer:O+1,capacity:91}],
  ['GN-in-whole-output-tail',-308,{gnPointer:O+131,bytes:1}],
  ['output-in-GN-tail',-308,{outPointer:G+51}],
  ['alias-before-budget',-308,{gnPointer:O+131,bytes:65536}],
  ['GN-budget',-1303,{bytes:65536}],['output-budget',-1303,{capacity:65536}],
  ['capacity-before-profile',-1302,{capacity:91,profile:0}]
 ];for(const [name,status,q]of preflight)modelCase(name,status,{...q,gnCalls:0,pduCalls:0,noInputReads:true});
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Sources preserved '+p);
 const report={ok:true,work_milestone:'3.347',created_utc:new Date().toISOString(),component:'native bounded GN-RX to explicitly profiled ItsPduHeader composition',source_sha256:sourceHashes,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_output_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_PPC_objects:productionObjects,production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},production_cases:rows,production_model_steps:rows.reduce((sum,r)=>sum+r.call.steps,0),observed_max_SP_drop:Math.max(...rows.map(r=>r.call.observed_max_SP_drop)),internal_GN_entry_count:rows.reduce((n,r)=>n+r.call.internal_calls.filter(c=>c.name==='nf_gn_shb_rx_decode').length,0),internal_PDU_entry_count:rows.reduce((n,r)=>n+r.call.internal_calls.filter(c=>c.name==='nf_its_pdu_header_decode').length,0),defensive_APP_SPAN:{dynamically_exercised:false,reason:'Under honest unchanged GNsuccess, application_offset=44 and application_bytes=GNbytes-44. The subtraction guard is statically reviewed; no local-view/return mutation or mocks are used.'},tracked_old_sources_unchanged:true,old_suites_reexecuted:false,embedded_vendor_or_capture_bytes:false,original_CPU_instructions_executed:0,MMIO_access:false,hardware_access:false,network_access:false,commands,limits:['Eigene synthetische Inputs, keine privaten Capture-/Stations-/Positionsbytes.','Ein CPU-Kontext pro Kompositionsaufruf, echte unveraenderte GN- und PDU-C-Callees; keine Hostdienste, nachtraeglichen Localviewaenderungen oder Rueckgabepresets.','Beobachtete SP-Absenkung und Stackstoreintervalle gelten nur fuer diese Testpfade, keine allgemeine Worst-Case-Stackgrenze.','Explizites PDU-Aufruferprofil ist keine Schemaerkennung oder CAM-/Body-/Signatur-/Identitaets-/Frische-/RF-/vollstaendige GN-Receiverpruefung.','Eigener freestanding RAM-Modellcode, kein AP-Bootimage oder installierbarer Empfaenger.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,observed_max_SP_drop:report.observed_max_SP_drop,GN_entries:report.internal_GN_entry_count,PDU_entries:report.internal_PDU_entry_count,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
