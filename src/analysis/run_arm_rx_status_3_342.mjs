/* Eigener Windows/PPC-Build und Produktionsaufrufe des Statusslot-Decoders.
 * Keine Hardware, fremden Codebytes, Originalausfuehrung oder Netzwerkdienste. */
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
if(!within(path.join(ROOT,'build/arm-rx-status-3.342'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/arm-rx-status-3.342 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/rx/notfunk_arm_rx_status.c','src/rx/test_arm_rx_status.c'];
const tracked=[...units,'src/rx/notfunk_arm_rx_status.h','src/analysis/run_arm_rx_status_3_342.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs','src/analysis/check_rx_status_source_3_338.mjs','evidence/rx-status-source-final.3.338.json'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of [...units,'src/rx/notfunk_arm_rx_status.h','src/analysis/run_arm_rx_status_3_342.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/rx')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_arm_rx_status_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'status-test.exe'),countExe=path.join(out,'status-count.exe'),exitExe=path.join(out,'status-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',f]);objects.push(f);}
 const ld=path.join(out,'status.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_arm_rx_status_test_abi)) KEEP(*(.text.nf_arm_rx_status_decode)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'status-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_arm_rx_status_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,64,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_arm_rx_status_selftest'),[0x45000000],3000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_arm_rx_status_test_abi'),[0x45000000]),abi=Array.from({length:10},(_,i)=>tm.read32(0x45000000+4*i));
 check(JSON.stringify(abi)===JSON.stringify([28,4,4,8,12,16,20,24,20,4]),'PPC ABI');
 const production=path.join(out,'status-production.elf'),windowsObject=path.join(out,'status-production.windows.o');
 run(zig,['build-exe',objects[0],'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_arm_rx_status_decode','-T',ld,'-femit-bin='+production]);
 run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production))),object=readPPCBuild(objects[0],sha256(fs.readFileSync(objects[0])));
 check(elf.undefinedSymbols.length===0&&object.undefinedSymbols.length===0,'Production has no unresolved functions');
 check(!elf.symbols.has('nf_arm_rx_status_selftest')&&!elf.symbols.has('oversized_span'),'Production excludes selftest');
 const I=0x45000000,S=0x46000000,F=0x47000000,O=0x48000000,rows=[];
 function modelCase(name,expected,q={}){
  const mm=ownModelMemory(elf),sc=q.sc??16,sb=q.sb??8,fc=q.fc??16,fb=q.fb??2,cap=q.cap??48;
  const si=q.slotAddress??S,fi=q.copyAddress??F,oi=q.outAddress??O,ii=q.inputAddress??I;
  const slot=Buffer.alloc(q.slotMapped??Math.max(8,Math.min(sc,65536)),0x6d),copy=Buffer.alloc(Math.max(2,Math.min(fc,65536)),0x63);
  const ready=q.ready??true,n=q.length??128,frame=q.armFrame??0x31000000,base=q.base??((frame+0x60)>>>0),off=q.copyOffset??0;
  const status=q.status??((0xa0000005|(ready?0x100000:0)|(n<<4))>>>0);
  slot.writeUInt32LE(status);if(slot.length>=8)slot.writeUInt32LE(frame,4);
  if(off+2<=copy.length)copy.writeUInt16LE(q.frameLength??n,off);
  const request=Buffer.alloc(28);[q.slotPointer??si,sc,sb,q.copyPointer??fi,fc,fb,base].forEach((v,k)=>request.writeUInt32BE(v>>>0,k*4));
  const output=Buffer.alloc(Math.max(20,Math.min(cap,65536))+8,0xa5);
  mm.map('immutable-request',ii,28,'r',request);mm.map('immutable-slot',si,slot.length,'r',slot);
  if(!q.unmappedCopy)mm.map('immutable-frame-window',fi,copy.length,'r',copy);
  mm.map('exclusive-output-with-guards',oi-4,output.length,'rw',output);
  let slotReads=[],frameReads=[],frameMetadataReads=[],writes=[],otherInputWrites=0;
  const methods={};for(const [method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){
   methods[method]=mm[method];mm[method]=function(a,...rest){
    if(!write&&a>=si&&a<si+slot.length)slotReads.push({offset:a-si,width});
    if(!write&&a>=fi&&a<fi+copy.length)frameReads.push({offset:a-fi,width});
    if(!write&&a>=ii+12&&a<ii+28)frameMetadataReads.push({offset:a-ii,width});
    if(write&&a>=oi-4&&a<oi-4+output.length)writes.push({offset:a-oi,width});
    if(write&&(a>=si&&a<si+slot.length||a>=fi&&a<fi+copy.length||a>=ii&&a<ii+28))otherInputWrites++;
    return methods[method].call(this,a,...rest);
   };
  }
  const call=invokeOwn(mm,elf.symbols.get('nf_arm_rx_status_decode'),q.args??[ii,oi,cap],10000);Object.assign(mm,methods);
  check(call.result===expected,name+' status');check(otherInputWrites===0,name+' no input writes');
  check(same(mm.readBytes(ii,28),request)&&same(mm.readBytes(si,slot.length),slot),name+' whole request/slot preserved');
  if(!q.unmappedCopy)check(same(mm.readBytes(fi,copy.length),copy),name+' whole framecopy preserved');
  if(expected===0){const outBytes=Buffer.from(mm.readBytes(oi,20)),words=Array.from({length:5},(_,k)=>outBytes.readUInt32BE(k*4));
   check(JSON.stringify(words)===JSON.stringify([status,frame,n,n,off]),name+' independently expected output fields');
   check(writes.length===5&&writes.every(w=>w.width===4)&&JSON.stringify(writes.map(w=>w.offset).sort((a,b)=>a-b))===JSON.stringify([0,4,8,12,16]),name+' exactly five distinct aligned output word stores, no publish order');
   check(same(mm.readBytes(oi-4,4),Buffer.alloc(4,0xa5))&&same(mm.readBytes(oi+20,output.length-24),Buffer.alloc(output.length-24,0xa5)),name+' all output tails/guards');
  }else check(writes.length===0&&same(mm.readBytes(oi-4,output.length),output),name+' no stores and whole output unchanged');
  if(expected===1){check(JSON.stringify(slotReads)===JSON.stringify([0,1,2,3].map(offset=>({offset,width:1}))),name+' exactly four slot byte reads');check(frameReads.length===0&&frameMetadataReads.length===0,name+' no frame bytes or frame metadata read');}
  if(expected===0||expected===-1008){check(slotReads.length===8&&slotReads.every((r,k)=>r.offset===k&&r.width===1),name+' exact eight slot byte reads');check(JSON.stringify(frameReads)===JSON.stringify([off,off+1].map(offset=>({offset,width:1}))),name+' exact two frame byte reads before length guard');}
  rows.push({name,expected,call,status_word:status,arm_frame:frame,descriptor_length:n,frame_length:q.frameLength??n,copy_base:base,slot_capacity:sc,slot_bytes:sb,frame_capacity:fc,frame_bytes:fb,output_capacity:cap,slot_reads:slotReads,frame_reads:frameReads,frame_metadata_reads:frameMetadataReads,output_writes:writes,original_hardware_behavior_claimed:false});
 }
 for(const length of [0,1,8192])modelCase('fields-match-'+length,0,{length});
 modelCase('numeric-null-frame',0,{armFrame:0});modelCase('numeric-and-CPU-unaligned',0,{armFrame:0x31000001,slotAddress:S+1,copyAddress:F+1});
 modelCase('two-byte-copy-only',0,{fc:2});modelCase('length-word-inside-larger-copy',0,{base:0x3100005d,fb:8,copyOffset:3});
 modelCase('numeric-last-byte-FFFFFFFF',0,{armFrame:0xffffff9e,base:0xfffffffe,fc:2});
 modelCase('maximum-capacities',0,{sc:65535,fc:65535,cap:65535});
 modelCase('not-ready-minimum-four',1,{ready:false,sc:4,sb:4,slotMapped:4,unmappedCopy:true,copyPointer:0xffffffff,fc:0xffffffff,fb:0xffffffff,base:0xffffffff});
 modelCase('not-ready-frame-alias-ignored',1,{ready:false,sc:4,sb:4,copyPointer:O,fc:48,fb:48});
 for(const length of [8193,65535])modelCase('descriptor-limit-'+length,-1008,{length});
 modelCase('different-lengths',-1008,{frameLength:129});
 const errors=[
  ['slot-three-valid-bytes',-1005,{sb:3}],['ready-only-seven-bytes',-1005,{sb:7}],['slot-bytes-exceed-capacity',-1005,{sb:17}],
  ['output-too-small',-1006,{cap:19}],['slot-zero-capacity',-1004,{sc:0}],['slot-budget',-1004,{sc:65536}],['frame-budget',-1004,{fc:65536}],['output-budget',-1004,{cap:65536}],
  ['frame-bytes-exceed-capacity',-1005,{fb:17}],['empty-frame-copy',-1007,{copyPointer:0,fc:0,fb:0,unmappedCopy:true}],
  ['length-word-before-window',-1007,{base:0x31000061}],['length-word-after-window',-1007,{base:0x3100005d,fb:4}],['length-window-one-byte',-1007,{fb:1}],
  ['numeric-copy-end-wrap',-1001,{base:0xffffffff}],['numeric-field-end-wrap',-1001,{armFrame:0xffffff9f}],
  ['null-slot',-1000,{slotPointer:0}],['null-copy',-1000,{copyPointer:0}],
  ['CPU-slot-end-wrap',-1001,{slotPointer:0xfffffff0}],['CPU-copy-end-wrap',-1001,{copyPointer:0xfffffff0}],
  ['slot-request-tail-alias',-1003,{slotPointer:I+27}],['frame-request-tail-alias',-1003,{copyPointer:I+27}],
  ['slot-output-tail-alias',-1003,{slotPointer:O+47}],['frame-output-tail-alias',-1003,{copyPointer:O+47}],
  ['slot-frame-tail-alias',-1003,{copyPointer:S+15,fc:1,fb:1}],
  ['null-request',-1000,{args:[0,O,48]}],['null-output',-1000,{args:[I,0,48]}],
  ['request-end-wrap',-1001,{args:[0xfffffff0,O,48]}],['output-end-wrap',-1001,{args:[I,0xfffffff0,48]}],
  ['request-unaligned',-1002,{args:[I+1,O,48]}],['output-unaligned',-1002,{args:[I,O+1,48]}],
  ['output-request-alias',-1003,{args:[I,I,48]}],['output-request-tail-alias',-1003,{args:[I,I+24,48]}]
 ];for(const[name,status,q]of errors)modelCase(name,status,q);
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Sources preserved '+p);
 const report={ok:true,work_milestone:'3.342',created_utc:new Date().toISOString(),component:'exclusive-copy ARM statusslot field decoder',source_sha256:sourceHashes,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_input_and_output_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_PPC_object:{path:relative(objects[0]),sha256:object.sha256,undefined_symbols:object.undefinedSymbols},production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},production_cases:rows,production_model_steps:rows.reduce((sum,r)=>sum+r.call.steps,0),original_binding:{record_sha256:'961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89',status_reader_begin:0x1b15c,status_guard_end_exclusive:0x1b188,original_instructions_executed_here:0,prior_338_report_bound:true},fields_match_is_temporal_coherence:false,claimed_frame_byte_availability:false,host_ring_token_or_BUS_bias:false,MMIO_access:false,numeric_pointer_dereference:false,slot_clear:false,IRQ_cache_DMA_actions:false,hardware_access:false,network_access:false,embedded_vendor_bytes:false,old_suites_reexecuted:false,commands,limits:['Only exclusive immutable CPU copies are consumed. Input/slot/output valid-object and ownership prerequisites remain caller obligations.','NotReady reads exactly four slot bytes and ignores frame request fields. Ready validates entire frame capacity and reads only the specified two-byte ARM-addressed window.','FIELDS_MATCH compares numeric lengths only; it proves no temporal generation match, live lease, body availability, frame/FCS/Flag80 validity or RF reception.','Odd or zero numeric frame addresses are not rejected merely for that value. NoWrap/window/alias/budget checks are own C safeguards, not original ARM guards.','The production ELF is freestanding own code for RAM models, not an installable boot image. ARM crossbuild and original-ARM differential checks are separate tasks.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
