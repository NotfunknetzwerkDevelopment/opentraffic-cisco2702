/* Nur virtuelle UART-Register im bestehenden PPC-Modell, niemals COM/Hardware.
 * node check_uart_export_3_335.mjs UART_LINK_ELF NEUER_BELEG_ODER_-
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {Memory,PPC32} from './ppc32_integer_model.mjs';import {parsePcapngFrames,PcapngError} from '../bridge/pcapng_frames.mjs';
import {parseRecord} from './snapshot_record_3_311.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[elfPath,output]=process.argv.slice(2);
if(process.argv.length!==4||!elfPath||!output)throw Error('UART_LINK_ELF NEUER_BELEG_ODER_- erforderlich');
let reportPath=null;if(output!=='-'){reportPath=path.resolve(output);if(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^uart-export-.+\.3\.335\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath))throw Error('Neuer evidence/uart-export-*.3.335.json-Beleg erforderlich');}
const bindingFiles=['evidence/stream-sink-final.3.334.json','evidence/export-chain-final.3.333.json','evidence/otsh-export-final.3.333.json'];
const bindingHashes=Object.fromEntries(bindingFiles.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const [sink,chain,otsh]=bindingFiles.map(p=>JSON.parse(fs.readFileSync(path.join(ROOT,p))));
for(const report of[sink,chain,otsh]){if(!report.ok)throw Error('Erfolgreicher Ausgangsbeleg erforderlich');for(const[p,h]of Object.entries(report.source_sha256))if(sha256(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Ausgangsquelle geaendert '+p);}
const elf=readPPCBuild(elfPath,sink.UART_adapter_link_only.ELF_sha256);if(elf.bytes!==sink.UART_adapter_link_only.ELF_bytes)throw Error('UART-Link-ELF-Laenge');
const ENTRY=elf.symbols.get('nf_stream_uart_send'),HELPER=elf.symbols.get('nf_boot_uart_putc'),CALLBACK=elf.symbols.get('uart_byte');
if(!ENTRY||!HELPER||!CALLBACK)throw Error('Getrennter originaler Provider und typisierter C-Adapter erforderlich');
const UART=0xe0004500,LCR=UART+3,LSR=UART+5,THR=UART,STACK=0x44000000,SP=STACK+0xff00,INPUT=0x45000001,SENT=0x46000000,RET=0x0a0025b4;
const sourceFiles=['src/analysis/check_uart_export_3_335.mjs','src/export/notfunk_stream_sink.c','src/export/notfunk_stream_sink.h','src/export/notfunk_stream_uart.c',
 'src/host/notfunk_rx_combined.S','src/analysis/ppc32_integer_model.mjs','src/analysis/read_ppc_build_3_310.mjs','src/bridge/pcapng_frames.mjs','src/analysis/snapshot_record_3_311.mjs'];
const sourceHashes=Object.fromEntries(sourceFiles.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
let assertions=0,totalSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};const equal=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class VirtualUARTMemory extends Memory{
 constructor(scenario){super();this.scenario=scenario;this.events=[];this.tx=[];this.lcrReads=0;this.lsrReads=0;this.poll=0;this.syncs=0;
  this.map('VIRTUAL-UART-LCR',LCR,1,'r');this.map('VIRTUAL-UART-LSR',LSR,1,'r');this.map('VIRTUAL-UART-THR',THR,1,'w');}
 event(op,address,value,pc=this.currentPC,width=1){const e=this.events.at(-1);if(e&&e.op===op&&e.address===address&&e.value===value&&e.PC===pc&&e.width===width)e.repeat++;
  else this.events.push({op,address,value,PC:pc,width,repeat:1});}
 read8(a){
  if(a===LCR){this.locate(a,1,'r');this.lcrReads++;this.poll=0;const v=this.scenario.mode==='DLAB'&&this.tx.length===this.scenario.fail_at?0x80:0;
   this.event('LCR-read',a,v);return v;}
  if(a===LSR){this.locate(a,1,'r');this.lsrReads++;let value;
   if(this.scenario.mode==='timeout')value=0;else if(this.scenario.mode==='delayed')value=[0,0x20,0x40,0x60][Math.min(this.poll,3)];else value=0x60;
   this.poll++;this.event('LSR-read',a,value);return value;}
  return super.read8(a);
 }
 write8(a,v){if(a===THR){this.locate(a,1,'w');check((v>>>0)<=255,'UART argument is one byte');super.write8(a,v);this.tx.push(v);this.event('THR-write',a,v);return;}super.write8(a,v);}
 changed(a,n){super.changed(a,n);if(a>=STACK&&a<STACK+0x10000)return;if(a===THR&&n===1)return;
  if(a===SENT&&n===4){this.event('sent-store',a,super.read32(SENT),this.currentPC,4);return;}throw Error('Unerwarteter nichtprivater Modellstore '+a.toString(16)+'/'+n);}
 fetch(a){const word=super.fetch(a);this.fetched={PC:a,word};return word;}
 sync(pc){this.syncs++;this.event('SYNC',null,null,pc,0);}
}
function memory(payload,scenario){const m=new VirtualUARTMemory(scenario);elf.sections.forEach((s,i)=>m.map('bound-ELF-'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
 m.map('private-stack',STACK,0x10000,'rw',Buffer.alloc(0x10000,0xa5));m.map('immutable-export-bytes',INPUT,payload.length,'r',payload);m.map('sent-and-guards',SENT-4,12,'rw',Buffer.alloc(12,0xa5));return m;}
function inspectEvents(m,payload,scenario){
 let index=0;function expect(op,a,v,repeat=1,pc){const e=m.events[index++];check(!!e&&e.op===op&&e.address===a&&e.value===v&&e.repeat===repeat&&(pc===undefined||e.PC===pc),'Exact UART/Counter/SYNC event '+index+' '+JSON.stringify({expected:{op,a,v,repeat,pc},actual:e}));}
 expect('sent-store',SENT,0,1);
 for(let i=0;i<m.tx.length;i++){
  expect('LCR-read',LCR,0,1,HELPER+8);
  if(scenario.mode==='delayed')for(const value of[0,0x20,0x40,0x60])expect('LSR-read',LSR,value,1,HELPER+24);else expect('LSR-read',LSR,0x60,1,HELPER+24);
  expect('THR-write',THR,payload[i],1,HELPER+56);expect('SYNC',null,null,1,HELPER+60);expect('sent-store',SENT,i+1,1);
 }
 if(scenario.mode==='DLAB')expect('LCR-read',LCR,0x80,1,HELPER+8);
 if(scenario.mode==='timeout'){expect('LCR-read',LCR,0,1,HELPER+8);expect('LSR-read',LSR,0,1048576,HELPER+24);}
 check(index===m.events.length,'No events after failure/success tail');
}
function run(payload,scenario,label,kind,expected){
 const m=memory(payload,scenario),c=new PPC32(m),kept=[2,...Array.from({length:19},(_,i)=>i+13)];
 for(let i=0;i<32;i++)c.r[i]=(0x81000000+i*0x10203)>>>0;
 c.r[1]=SP;c.r[3]=INPUT;c.r[4]=payload.length;c.r[5]=payload.length;c.r[6]=SENT;
 c.pc=ENTRY;c.lr=RET;c.cr=0x5a5a5a5a;c.xer=0x80000000;c.ctr=0x12345678;c.minimumSP=SP;
 const initialGPR=Array.from(c.r),initialCR=c.cr,returns=[],budget=scenario.mode==='timeout'?8000000:500000;
 let helper=null,callbackCount=0,sourceReads=0,stackAligned=true;
 const read=m.read8.bind(m);m.read8=a=>{if(a>=INPUT&&a<INPUT+payload.length)sourceReads++;return read(a);};
 for(const[o,w]of [[8,0x880a0003],[20,0x3c800010],[24,0x880a0005],[48,0x3860fe7d],[52,0x4e800020],[56,0x986a0000],[60,0x7c0004ac],[68,0x4e800020],[72,0x3860fe7c],[76,0x4e800020]])check(m.read32(HELPER+o)===w,'Known original helper opcode '+o);
 while(c.pc!==RET){
  if(c.steps>=budget)throw Error('UART-Modellbudget '+label);
  if(c.pc===CALLBACK){callbackCount++;check(c.r[3]===0&&c.r[4]===payload[m.tx.length],'Actual typed C callback context/byte argument');}
  if(c.pc===HELPER){check(!helper&&c.r[3]===payload[m.tx.length],'Actual ASM entry argument');helper={registers:Array.from(c.r),cr:c.cr,xer:c.xer,ctr:c.ctr,lr:c.lr,sp:c.r[1],LSR_before:m.lsrReads,byte:c.r[3],ordinal:returns.length};}
  let returning=null;
  if(helper&&[HELPER+52,HELPER+68,HELPER+76].includes(c.pc)){
   const status=c.r[3]|0,wasPolling=c.pc!==HELPER+76,polls=m.lsrReads-helper.LSR_before,allowed=new Set([0,3,4,5,10]);
   const wantStatus=c.pc===HELPER+52?-387:c.pc===HELPER+76?-388:0;
   check(status===wantStatus&&c.lr===helper.lr&&c.r[1]===helper.sp&&c.ctr===helper.ctr,'Actual helper status/LR/SP/CTR');
   check(Array.from(c.r).every((v,i)=>allowed.has(i)||v===helper.registers[i]),'All other volatile/nonvolatile helper GPRs preserved');
   check((c.cr&0x0fffffff)===(helper.cr&0x0fffffff),'Helper modifies only volatile CR0');
   const SO=helper.xer>>>31,wantCR0=(status===-388?4:2)|SO;
   check(c.cr>>>28===wantCR0,'Exact helper CR0 including existing XER.SO');
   const expectedXER=wasPolling&&polls>1||status===-387?(helper.xer|0x20000000)>>>0:helper.xer;
   check(c.xer===expectedXER,'Exact XER carry changes only after real decrement');
   check(c.r[10]===UART&&(!wasPolling||c.r[4]===(status===-387?0:1048576-(polls-1))), 'Exact poll counter and UART address');
   check(wasPolling?c.r[5]===(status===-387?0:0x60):c.r[5]===helper.registers[5],'Exact volatile r5 pollmask/clobber');
   check(c.r[0]===(status===-388?0x80:status===-387?0:0x60),'Exact volatile r0 read/mask');
   returning={ordinal:helper.ordinal,byte:helper.byte,status,polls,entry_SP:helper.sp,return_SP:c.r[1],entry_LR:helper.lr,entry_XER:helper.xer,return_XER:c.xer,entry_CR:helper.cr,return_CR:c.cr,return_r4:c.r[4],return_r5:c.r[5],volatile_register_footprint_checked:[0,3,4,5,10]};
  }
  c.step();stackAligned&&=c.r[1]%16===0;
  if(m.fetched.word===0x7c0004ac)m.sync(m.fetched.PC);
  if(returning){check(c.pc===helper.lr&&m.fetched.word===0x4e800020,'Original BLR really returns without PC substitution');returns.push(returning);helper=null;}
 }
 const failed=scenario.mode==='DLAB'||scenario.mode==='timeout',prefix=scenario.mode==='timeout'?0:scenario.mode==='DLAB'?scenario.fail_at:payload.length;
 check(!helper&&(c.r[3]|0)===(failed?-704:0)&&m.read32(SENT)===prefix,'Outer C result and successful sent prefix');
 check(c.r[1]===SP&&kept.every(i=>c.r[i]===initialGPR[i])&&(c.cr&0x00fff000)===(initialCR&0x00fff000)&&c.lr===RET&&stackAligned,'Complete C ABI/GPR/CR/SP return');
 check(m.misalignedCount===0&&c.services.size===0,'No unaligned access, PC service or host-return preset');
 check(equal(m.tx,payload.subarray(0,prefix))&&m.syncs===prefix,'Actual virtual THR bytes and one real SYNC per write');
 check(callbackCount===prefix+(failed?1:0)&&returns.length===callbackCount&&sourceReads===callbackCount&&m.lcrReads===callbackCount,'No subsequent callback/byte read after helper error');
 check(equal(m.readBytes(INPUT,payload.length),payload)&&m.read32(SENT-4)===0xa5a5a5a5&&m.read32(SENT+4)===0xa5a5a5a5,'Input and sent guards preserved');
 check(m.regions.filter(r=>r.base>=0xe0000000).length===3,'Only the three explicit virtual UART bytes mapped, no radio/GPIO');
 inspectEvents(m,payload,scenario);
 const actual=Buffer.from(m.tx);let parsed=null,error=null;
 if(kind==='PCAPNG'){
  try{const frames=parsePcapngFrames(actual);if(!failed){check(frames.length===1&&sha256(frames[0].mpdu)===expected.fixture_MPDU_sha256&&frames[0].fcs_bits_declared===(expected.fixture_with_FCS?32:0),'Actual UART TX -> unchanged host PCAPNG parser');parsed={frames:frames.length,MPDU_sha256:sha256(frames[0].mpdu),FCS_bits_declared:frames[0].fcs_bits_declared};}
   else check(frames.length===0,'No frame from incomplete failed transfer');}
  catch(e){check(failed&&e instanceof PcapngError,'Only expected partial PCAPNG rejection');error=e.code;}
 }else if(kind==='OTSH'){const record=parseRecord(actual);check(!failed&&record.snapshot.length===expected.snapshot_bytes&&sha256(actual)===expected.record_sha256,'Actual UART TX -> unchanged OTSH parser');parsed={snapshot_bytes:record.snapshot.length,format:record.format,source_kind_declared:record.source_kind_declared};}
 totalSteps+=c.steps;
 return {name:label,kind,virtual_scenario:scenario,input_bytes:payload.length,input_sha256:sha256(payload),result:c.r[3]|0,sent:prefix,actual_virtual_TX_sha256:sha256(actual),actual_virtual_TX_bytes:Array.from(actual),
  PPC_steps:c.steps,minimum_SP:c.minimumSP,own_stack_bytes:SP-c.minimumSP,callback_entries:callbackCount,source_byte_reads:sourceReads,LCR_reads:m.lcrReads,LSR_reads:m.lsrReads,SYNC_instructions:m.syncs,
  ABI:{SP_restored:true,GPRs_preserved:kept,CR_fields_preserved:[2,3,4],SP_always_16_aligned:stackAligned,misaligned_accesses:m.misalignedCount},
  helper_returns:returns,register_and_barrier_events_RLE:m.events,host_parser_result:parsed,host_partial_error:error,real_hardware_or_serial_test:false};
}
const cases=[];
try{
 const payloads=[];
 for(const row of chain.positives){const bytes=fs.readFileSync(path.join(ROOT,row.artifact));check(sha256(bytes)===row.actual_PCAPNG_sha256&&bytes.length===row.actual_PCAPNG_bytes,'Actual333 C-PCAPNG binding');payloads.push({row,bytes});
  for(const mode of['ready','delayed'])cases.push(run(bytes,{mode},row.name+'/'+mode,'PCAPNG',row));}
 for(const n of[1,257]){const row=otsh.JS_reader_compatibility.find(r=>r.snapshot_bytes===n&&r.input_format===2&&r.source_kind===2);const bytes=fs.readFileSync(path.join(ROOT,'build/otsh-export-3.333/attempt-d',row.artifact));
  check(bytes.length===row.record_bytes&&sha256(bytes)===row.record_sha256,'Actual333 C-OTSH binding');cases.push(run(bytes,{mode:'ready'},'OTSH-'+n,'OTSH',row));}
 const one=payloads[0];for(const fail_at of[0,1,28,60,one.bytes.length-1])cases.push(run(one.bytes,{mode:'DLAB',fail_at},'DLAB-after-'+fail_at,'PCAPNG',one.row));
 cases.push(run(one.bytes.subarray(0,1),{mode:'timeout'},'one-byte-real-poll-exhaustion','timeout',null));
 const timeout=cases.at(-1);check(timeout.LSR_reads===1048576&&timeout.PPC_steps>6*1048576&&timeout.helper_returns.at(-1).status===-387&&timeout.sent===0,'Full real 1048576-poll timeout, no loop skip');
 check(cases.length===22,'Fixed virtual-device scope');
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);
 for(const[p,h]of Object.entries(bindingHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged previous evidence '+p);
 check(sha256(fs.readFileSync(elfPath))===elf.sha256,'Original linked334 ELF preserved');
 const report={ok:true,work_milestone:'3.335',component:'actual334 C UART adapter and known ASM poller executed only against explicit virtual UART bytes',created_utc:new Date().toISOString(),
  source_sha256:sourceHashes,binding_sha256:bindingHashes,ELF_sha256:elf.sha256,ELF_bytes:elf.bytes,original_UART_helper_sha256:sha256(Buffer.from(memory(Buffer.from([0]),{mode:'ready'}).readBytes(HELPER,80))),
  entry:ENTRY,typed_callback:CALLBACK,original_helper:HELPER,virtual_registers:{THR,LCR,LSR},assertions,PPC_steps:totalSteps,cases,
  successful_virtual_PCAPNG_transfers:14,successful_virtual_OTSH_transfers:2,DLAB_cases:5,full_timeout_cases:1,timeout_poll_limit:1048576,
  CPU_engine_changed:false,PC_or_return_register_substitution:false,old_C_suites_reexecuted:false,new_C_build:false,new_AP_boot_image:false,
  virtual_MMIO_only:true,real_hardware_access:false,COM15_access:false,network_access:false,radio_or_GPIO_mapping:false,RF_reception_proven:false,
  limits:['All UART values are explicit invented virtual-device scenarios, not measurements.','SYNC is observed as a real executed instruction in a sequential model; no hardware cache/coherence guarantee.',
   'No serial receiver, baud/clock, throughput or physical TX acceptance is measured.','A helper error maps to C SINK_ERROR(-704); original helper returns -388(DLAB) or -387(timeout) are separately observed.',
   'Existing synthetic C export files provide the payloads; no live RF/Cisco payload identity is established.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cases:cases.length,assertions,PPC_steps:totalSteps,PCAPNG_virtual_successes:14,OTSH_virtual_successes:2,DLAB_cases:5,timeout_polls:timeout.LSR_reads,real_hardware:false}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes},null,2)+'\n',{flag:'wx'});throw e;}
