/* Bounded byte-sink: nur Stubausfuehrung; UART-Linkeinheit niemals ausfuehren. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {readPPCBuild} from './read_ppc_build_3_310.mjs';import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),options={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||options[k])throw Error('--zig PFAD --out NEUER_ORDNER');options[k]=v;}
if(!options['--zig']||!options['--out']||process.platform!=='win32')throw Error('Windows --zig/--out erforderlich');
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']),base=path.join(ROOT,'build/stream-sink-3.334'),rel=path.relative(base,out);
if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(out))throw Error('Neuer Ordner unter build/stream-sink-3.334 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(parent));
if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabevorfahr ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const sources=['src/export/notfunk_stream_sink.c','src/export/test_stream_sink.c'];
const tracked=[...sources,'src/export/notfunk_stream_sink.h','src/export/notfunk_stream_uart.c','src/analysis/run_stream_sink_3_334.mjs',
 'src/host/notfunk_rx_combined.S','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'];
const hashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const chainPath='evidence/export-chain-final.3.333.json',otshPath='evidence/otsh-export-final.3.333.json';
const chain=JSON.parse(fs.readFileSync(path.join(ROOT,chainPath))),otsh=JSON.parse(fs.readFileSync(path.join(ROOT,otshPath)));
const bindingHashes={[chainPath]:sha256(fs.readFileSync(path.join(ROOT,chainPath))),[otshPath]:sha256(fs.readFileSync(path.join(ROOT,otshPath)))};
if(!chain.ok||!otsh.ok||chain.positives.length!==7)throw Error('Erfolgreiche333-Belege erforderlich');
const payloads=[];
for(const row of chain.positives){const b=fs.readFileSync(path.join(ROOT,row.artifact));if(b.length!==row.actual_PCAPNG_bytes||sha256(b)!==row.actual_PCAPNG_sha256)throw Error('C-PCAPNG-Artefakt');payloads.push({path:row.artifact,kind:'PCAPNG',bytes:b});}
const otshDir=path.join(ROOT,'build/otsh-export-3.333/attempt-d');
for(const n of[1,257]){const row=otsh.JS_reader_compatibility.find(r=>r.snapshot_bytes===n&&r.input_format===2&&r.source_kind===2);if(!row)throw Error('OTSH-Fixture fehlt');
 const p=path.join(otshDir,row.artifact),b=fs.readFileSync(p);if(b.length!==row.record_bytes||sha256(b)!==row.record_sha256)throw Error('C-OTSH-Artefakt');payloads.push({path:path.relative(ROOT,p).replaceAll(path.sep,'/'),kind:'OTSH',bytes:b});}
if(payloads.some(p=>p.bytes.length>512))throw Error('Kleine Stubpayloads erforderlich');
fs.mkdirSync(out,{recursive:true});
const header=['#ifndef STREAM_PAYLOADS_H','#define STREAM_PAYLOADS_H','#include <stdint.h>','struct nf_stream_payload {const uint8_t *bytes;uint32_t length;};'];
payloads.forEach((p,i)=>header.push('static const uint8_t nf_payload_'+i+'['+p.bytes.length+']={'+Array.from(p.bytes).join(',')+'};'));
header.push('#define NF_STREAM_PAYLOAD_COUNT '+payloads.length,'static const struct nf_stream_payload nf_stream_payloads[]={'+payloads.map((p,i)=>'{nf_payload_'+i+','+p.bytes.length+'}').join(',')+'};');
const failIndices=[payloads.findIndex(p=>p.kind==='OTSH'&&p.bytes.length===49),payloads.findIndex(p=>p.kind==='PCAPNG'&&p.bytes.length===116)];
if(failIndices.some(i=>i<0))throw Error('Failureprefix-Fixture fehlt');
header.push('static const struct nf_stream_payload nf_stream_failure_payloads[]={'+failIndices.map(i=>'{nf_payload_'+i+','+payloads[i].bytes.length+'}').join(',')+'};','#endif');
fs.writeFileSync(path.join(out,'stream_payloads.h'),header.join('\n')+'\n',{flag:'wx'});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
function run(exe,argv,expected=0){const r=spawnSync(exe,argv,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});
 if(r.error||status!==expected)throw Error('Offlineaufruf '+JSON.stringify(commands.at(-1))+' '+(r.error||''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const equal=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
try{
 check(run(zig,['version'])==='0.13.0','Compiler-Version');
 const common=['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-Wcast-function-type','-I',out,'-I',path.join(ROOT,'src/export')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_stream_sink_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'stream-sink.exe'),countExe=path.join(out,'stream-sink-count.exe'),exitExe=path.join(out,'exit-control.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<sources.length;i++){const obj=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[i]),'-o',obj]);objects.push(obj);}
 const ld=path.join(out,'stream-sink.ld'),elfPath=path.join(out,'stream-sink.elf');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_stream_test_capture)) KEEP(*(.text.nf_stream_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_stream_sink_selftest','-T',ld,'-femit-bin='+elfPath]);
 const elf=readPPCBuild(elfPath,sha256(fs.readFileSync(elfPath))),m=ownModelMemory(elf);m.map('result',0x45000000,1024,'rw',Buffer.alloc(1024,0xa5));
 const selftest=invokeOwn(m,elf.symbols.get('nf_stream_sink_selftest'),[0x45000000],20000000),checks=m.read32(0x45000000);
 check(selftest.result===0,'C-Selbsttest '+JSON.stringify({selftest,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(m,elf.symbols.get('nf_stream_test_abi'),[0x45000000]),abi=Array.from({length:4},(_,i)=>m.read32(0x45000000+4*i));
 check(abiCall.result===0&&JSON.stringify(abi)==='[12,4,8,524]','PPC-Sink-ABI');
 const sink=elf.symbols.get('nf_stream_test_sink');if(!sink)throw Error('Typisierter Stub fehlt');
 const cases=[],failures=[];let guardSteps=0;
 for(let i=0;i<payloads.length;i++){
  const p=payloads[i],mm=ownModelMemory(elf),IN=0x46000001,OUT=0x47000000;mm.map('exact-RO-payload',IN,p.bytes.length,'r',p.bytes);mm.map('capture-with-guards',OUT-16,560,'rw',Buffer.alloc(560,0xa5));
  const r=invokeOwn(mm,elf.symbols.get('nf_stream_test_capture'),[IN,p.bytes.length,0xffffffff,OUT],2000000);guardSteps+=r.steps;
  check(r.result===0&&[0,4,8].every(o=>mm.read32(OUT+o)===p.bytes.length)&&mm.read32(OUT+12)===0,'Successful exact capture');
  check(equal(mm.readBytes(OUT+16,p.bytes.length),p.bytes)&&equal(mm.readBytes(OUT+16+p.bytes.length,512-p.bytes.length),Buffer.alloc(512-p.bytes.length,0xa5)),'Actual 333 bytes delivered to C stub');
  check(equal(mm.readBytes(IN,p.bytes.length),p.bytes)&&equal(mm.readBytes(OUT-16,16),Buffer.alloc(16,0xa5))&&equal(mm.readBytes(OUT+528,16),Buffer.alloc(16,0xa5)),'Immutable source and output guards');
  cases.push({artifact:p.path,kind:p.kind,bytes:p.bytes.length,sha256:sha256(p.bytes),stub_capture_sha256:sha256(Buffer.from(mm.readBytes(OUT+16,p.bytes.length))),model:r});
 }
 for(const i of failIndices){const p=payloads[i];for(let at=0;at<=p.bytes.length;at++){
  const mm=ownModelMemory(elf),IN=0x46000001,OUT=0x47000000;mm.map('exact-RO-payload',IN,p.bytes.length,'r',p.bytes);mm.map('capture',OUT,528,'rw',Buffer.alloc(528,0xa5));
  let reads=0;const read=mm.read8.bind(mm);mm.read8=a=>{if(a>=IN&&a<IN+p.bytes.length)reads++;return read(a);};
  const r=invokeOwn(mm,elf.symbols.get('nf_stream_test_capture'),[IN,p.bytes.length,at,OUT],2000000);guardSteps+=r.steps;
  const want=at<p.bytes.length?-704:0,attempts=at<p.bytes.length?at+1:at;
  check(r.result===want&&mm.read32(OUT)===at&&mm.read32(OUT+4)===at&&mm.read32(OUT+8)===attempts,'Every failure prefix status/count/callbackstop');
  check(reads===attempts&&equal(mm.readBytes(OUT+16,at),p.bytes.subarray(0,at))&&equal(mm.readBytes(OUT+16+at,512-at),Buffer.alloc(512-at,0xa5)),'No reads or sink bytes after first failure');
  failures.push({kind:p.kind,bytes:p.bytes.length,fail_at:at,result:r.result,successful_prefix:at,callback_attempts:attempts,source_byte_reads:reads,steps:r.steps});
 }}
 const D=0x46000000,IN=0x47000001,CTX=0x48000000,SENT=0x49000000;
 const invalid=[
  ['null-sink',{},[0,IN,8,8,SENT],-700],['null-source',{},[D,0,8,8,SENT],-700],['null-sent',{},[D,IN,8,8,0],-700],
  ['unaligned-sink',{},[D+1,IN,8,8,SENT],-700],['unaligned-sent',{},[D,IN,8,8,SENT+1],-700],
  ['sink-range',{},[0xfffffffc,IN,8,8,SENT],-701],['source-range',{},[D,0xfffffffe,8,8,SENT],-701],['sent-range',{},[D,IN,8,8,0xfffffffc],-701],
  ['context-range',{ctx:0xfffffffc,ctxBytes:8},[D,IN,8,8,SENT],-701],['sent-source',{},[D,IN,8,8,IN+3],-702],
  ['sent-descriptor',{},[D,IN,8,8,D],-702],['sent-context',{},[D,IN,8,8,CTX+4],-702],
  ['source-context',{},[D,CTX+520,8,8,SENT],-702],['context-descriptor',{ctx:D,ctxBytes:12},[D,IN,8,8,SENT],-702],
  ['null-callback',{put:0},[D,IN,8,8,SENT],-700],['null-context',{ctx:0},[D,IN,8,8,SENT],-700],['missing-context-size',{ctxBytes:0},[D,IN,8,8,SENT],-700],
  ['short-budget',{},[D,IN,8,7,SENT],-703],['oversize-budget',{},[D,IN,8,1048577,SENT],-703]
 ];const rejected=[];
 for(const[name,o,argv,want]of invalid){
  const mm=ownModelMemory(elf),desc=Buffer.alloc(12),context=Buffer.alloc(524,0xa5),source=Buffer.from([0,255,10,13,128,127,1,0]);
  [o.put??sink,o.ctx??CTX,o.ctxBytes??524].forEach((v,i)=>desc.writeUInt32BE(v,4*i));context.writeUInt32BE(0,0);context.writeUInt32BE(0,4);context.writeUInt32BE(0xffffffff,8);
  mm.map('immutable-descriptor',D,12,'r',desc);mm.map('immutable-payload',IN,8,'r',source);mm.map('mutable-context',CTX,524,'rw',context);mm.map('sent',SENT,4,'rw',Buffer.from('deadbeef','hex'));
  let calls=0,writes=0;const changed=mm.changed.bind(mm);mm.changed=(a,n)=>{if(a<0x44000000||a>=0x44010000)writes++;changed(a,n);};
  // Callbackentry observer, without replacing execution or touching return registers.
  const originalFetch=mm.fetch.bind(mm);mm.fetch=a=>{if(a===sink)calls++;return originalFetch(a);};
  const r=invokeOwn(mm,elf.symbols.get('nf_stream_send'),argv,20000);guardSteps+=r.steps;
  check(r.result===want&&calls===0&&writes===0,'Preflight rejection before callback/stores '+name);
  check(mm.read32(SENT)===0xdeadbeef&&equal(mm.readBytes(CTX,524),context)&&equal(mm.readBytes(D,12),desc)&&equal(mm.readBytes(IN,8),source),'All outputs/context/inputs preserved '+name);
  rejected.push({name,result:r.result,callbacks:calls,external_writes:writes,steps:r.steps});
 }
 // Adapter-LINK: nur unveraenderter bekannter UART-Provider, KEINE Ausfuehrung.
 const wrapperObj=path.join(out,'uart-wrapper.o'),providerObj=path.join(out,'existing-uart-provider.o');
 run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,'src/export/notfunk_stream_uart.c'),'-o',wrapperObj]);
 run(zig,['cc',...ppc,'-c',path.join(ROOT,'src/host/notfunk_rx_combined.S'),'-o',providerObj]);
 const linkLd=path.join(out,'uart-link-only.ld'),uartElf=path.join(out,'uart-link-only.elf');
 fs.writeFileSync(linkLd,'SECTIONS { . = 0x40000000; .text : { *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',objects[0],wrapperObj,providerObj,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_stream_uart_send','-T',linkLd,'-femit-bin='+uartElf]);
 const linked=readPPCBuild(uartElf,sha256(fs.readFileSync(uartElf)));check(linked.symbols.has('nf_boot_uart_putc')&&linked.symbols.has('nf_stream_uart_send'),'Known UART provider resolves typed wrapper');
 check(!linked.symbols.has('nf_notfunk_c_entry')||linked.symbols.get('nf_notfunk_c_entry')===0,'Original startup not linked');
 for(const[p,h]of Object.entries(hashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);
 for(const[p,h]of Object.entries(bindingHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged333 binding '+p);
 const report={ok:true,work_milestone:'3.334',component:'bounded byte sink with typed callback and link-only boot-UART adapter',created_utc:new Date().toISOString(),
  source_sha256:hashes,binding_sha256:bindingHashes,compiler_sha256:compilerSHA,C_checks:checks,native_Windows_exit:0,native_count_exit:checks,native_exit_control:17,
  ELF_bytes:elf.bytes,ELF_sha256:elf.sha256,undefined_symbols:elf.undefinedSymbols,C_selftest_model:selftest,PPC_sink_layout:abi,ABI_query:abiCall,
  observer_assertions:assertions,guard_steps:guardSteps,actual333_payloads:cases,all_failure_prefixes:failures,preflight_rejections:rejected,
  generated_payload_header_sha256:sha256(fs.readFileSync(path.join(out,'stream_payloads.h'))),
  UART_adapter_link_only:{ELF_bytes:linked.bytes,ELF_sha256:linked.sha256,undefined_symbols:linked.undefinedSymbols,provider:'src/host/notfunk_rx_combined.S',executed:false,register_writes_added:false},
  callback_uses_function_pointer_casts:false,maximum_bytes:1048576,preflight_errors_preserve_sent:true,sink_failure_reports_successful_prefix:true,rollback_or_output_atomicity_claimed:false,
  hardware_access:false,network_access:false,new_AP_boot_image:false,live_RX_or_RF_proven:false,
  limits:['Callbacks must honor exclusive context/input/sent contracts; numeric spans cannot prove object validity.','Callback return0 acknowledges one byte. A failed callback may already have physical effects; no retry or rollback.','Only stub callbacks executed; UART wrapper and original provider linked but never called.','UART alone is not Ethernet forwarding or demonstrated live reception.'],commands};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 const evidence=path.join(ROOT,'evidence/stream-sink-final.3.334.json');if(!fs.existsSync(evidence))fs.writeFileSync(evidence,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_steps:selftest.steps,payloads:cases.length,every_prefix_cases:failures.length,preflight_guards:rejected.length,observer_assertions:assertions,UART_adapter_executed:false,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,source_sha256:hashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
