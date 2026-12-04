/* Original-ARM-Entscheidungsgrenzen gegen echte eigene PPC-C-Produktion.
 * Identische immutable Slot-/Laengenbytes, keine MMIO-/DMA-/Lease-Semantik.
 * Zusaetzliche C-Spannenregeln sind ausdruecklich keine Original-ARM-Guards. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32Ubfx} from './a32_ubfx_3_338.mjs';
import {Memory,PPC32} from './ppc32_integer_model.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const PRODUCTION_FILE='build/arm-rx-status-3.342/run-checked/status-production.elf';
const PRODUCTION_SHA='8850ec162eb7c65dcf0501fd34d45ebdb36b0afef400306c6af0fce94bf3b77a';
const PRODUCTION_REPORT='evidence/arm-rx-status-final.3.342.json';
const PRODUCTION_REPORT_SHA='30224c182dc2bf210e9c5eb6a70d9ef79a03af1dba2cde89d28b7073e2b0d91b';
const PRODUCTION_SOURCE_SHA=Object.freeze({
 'src/rx/notfunk_arm_rx_status.c':'f9c8b620aaacb111fa8071cca613da695b8572f0a4df5980891e44211c154ab6',
 'src/rx/notfunk_arm_rx_status.h':'5500b5105c2dbd25db9fb3cbbd3898daf15acd5c0968aae87f0b9c8d2f77746d'
});
const ORIGINAL_ENGINE_REPORT='evidence/rx-status-source-final.3.338.json';
const ORIGINAL_ENGINE_REPORT_SHA='bc201d4335f0c49f40ff1936383c974f48a16c336f158329c3827a86aa910e1f';
const ARM_START=0x1b15c,ARM_END=0x1b188,ARM_HASH='cb6ecdfb42d0df57c5f519c9aaedf5fe70042e03319641d1067ab776e7331ec8';
const NOT_READY=0x1c610,MISMATCH=0x1c524,FIELDS_MATCH=0x1c4f8;
const SLOT_ARM=0x60000000,FRAME_ARM=0x61000000;
const REQ=0x45000020,SLOT=0x46000011,COPY=0x46100013,OUT=0x47000020;
const STACK=0x44000000,STACK_BYTES=0x1000,SP=STACK+0xf00,RET=0x70000000;
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const seed=i=>(0xa5000000+i*0x10101)>>>0;
const flags=c=>[c.N,c.Z,c.C,c.V];
const readFields=b=>Array.from({length:5},(_,i)=>b.readUInt32BE(i*4));
function cmpFlags(a,b){
 const mask=0xffffffffn,left=BigInt(a>>>0),right=BigInt(b>>>0);
 const sum=left+(mask^right)+1n,value=sum&mask;
 const signed=x=>x>=0x80000000n?x-0x100000000n:x;
 const exact=signed(left)-signed(right);
 return [!!(value&0x80000000n),value===0n,sum>mask,exact<-0x80000000n||exact>0x7fffffffn];
}
class ArmReads extends A32Memory{
 constructor(){super();this.active=false;this.reads=[];this.writes=[];}
 read16(a){const v=super.read16(a);if(this.active)this.reads.push({PC:this.currentPC,address:a>>>0,width:2,value:v});return v;}
 read32(a){const v=super.read32(a);if(this.active)this.reads.push({PC:this.currentPC,address:a>>>0,width:4,value:v});return v;}
 write8(a,v){super.write8(a,v);if(this.active)this.writes.push({address:a>>>0,width:1,value:v&255});}
 write16(a,v){super.write16(a,v);if(this.active)this.writes.push({address:a>>>0,width:2,value:v&65535});}
 write32(a,v){super.write32(a,v);if(this.active)this.writes.push({address:a>>>0,width:4,value:v>>>0});}
}
class ProductionMemory extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 note(op,a,width,value){if(this.active)this.events.push({PC:this.currentPC,address:a>>>0,op,width,value:value>>>0});}
 read8(a){const v=super.read8(a);this.note('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.note('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.note('r',a,4,v);return v;}
 read32le(a){const v=super.read32le(a);this.note('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.note('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.note('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.note('w',a,4,v);}
}
function snapshots(m){return m.regions.map(r=>({region:r,bytes:Buffer.from(r.bytes)}));}
function intact(rows){return rows.every(({region,bytes})=>Buffer.from(region.bytes).equals(bytes));}
function statusWord(ready,length,unrelated=0xa0000005){
 return (((length&65535)<<4)|(ready?0x100000:0)|(unrelated&0xffe0000f))>>>0;
}
function makeVectors(){
 const rows=[];
 const add=(name,ready,length,frameLength,extra={})=>rows.push({name,ready,length,frameLength,status:statusWord(ready,length),frame:FRAME_ARM,...extra});
 for(const length of [0,1,0x1fff,0x2000,0x2001,0xffff]){
  add('length-equal-'+length,true,length,length);
  add('length-different-'+length,true,length,(length+1)&65535);
 }
 for(const length of [0,0x2000,0xffff])add('not-ready-'+length,false,length,0,{slotBytes:4});
 for(const bit of [0,3,21,31])add('unrelated-flag-'+bit,true,128,128,{status:statusWord(true,128,2**bit)});
 add('all-unrelated-flags',true,128,128,{status:statusWord(true,128,0xffe0000f)});
 for(let bit=0;bit<16;bit++)add('descriptor-single-bit-'+bit,true,2**bit,2**bit);
 add('numeric-frame-zero',true,128,128,{frame:0});
 add('numeric-last-two-bytes',true,128,128,{frame:0xffffff9e});
 add('even-frame-plus-two',true,128,128,{frame:FRAME_ARM+2});
 add('length-at-copy-offset-one',true,128,128,{copyOffset:1});
 add('not-ready-ignored-frame-request',false,128,0,{slotBytes:4,frameMetadata:[0xffffffff,0xffffffff,0xffffffff,0xffffffff]});
 return rows;
}

export function checkArmRxStatusParity(armFile,productionFile=path.join(ROOT,PRODUCTION_FILE)){
 let assertions=0;const check=(v,message)=>{assertions++;if(!v)throw Error(message);};
 const original=loadOriginalARM(armFile),code=original.read(ARM_START,ARM_END-ARM_START);
 check(sha(code)===ARM_HASH,'Originalpraefixhash');
 for(const[p,h]of Object.entries(PRODUCTION_SOURCE_SHA))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Gepinnte Produktionsquelle '+p);
 const buildBytes=fs.readFileSync(path.join(ROOT,PRODUCTION_REPORT));
 check(sha(buildBytes)===PRODUCTION_REPORT_SHA,'Versiegelter Produktionsbuildbeleg');
 const build=JSON.parse(buildBytes);
 check(build.ok&&build.production_ELF.sha256===PRODUCTION_SHA&&build.production_ELF.bytes===67076&&same(build.PPC_input_and_output_ABI,[28,4,4,8,12,16,20,24,20,4]),'Produktionsbuild-/ABI-Verbindung');
 for(const[p,h]of Object.entries(build.source_sha256))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Produktionsbuildquellen '+p);
 const oldEngineBytes=fs.readFileSync(path.join(ROOT,ORIGINAL_ENGINE_REPORT));
 check(sha(oldEngineBytes)===ORIGINAL_ENGINE_REPORT_SHA,'Eingefrorener Originalenginebeleg');
 const originalEngineBindings=JSON.parse(oldEngineBytes).source_sha256;
 for(const[p,h]of Object.entries(originalEngineBindings))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Eingefrorene Enginequelle '+p);
 const elf=readPPCBuild(productionFile,PRODUCTION_SHA),entry=elf.symbols.get('nf_arm_rx_status_decode');
 check(!!entry&&!elf.undefinedSymbols.length,'Produktionsfunktion ohne Fremdsymbole');
 check(![...elf.symbols.keys()].some(n=>/selftest|test_abi/.test(n)),'Produktions-ELF ohne Testwrapper');
 const instructionWords=new Map(),parity=[],guards=[];let armSteps=0,productionSteps=0;

 function armRun(vector,slotBytes,frameBytes){
  const m=new ArmReads();m.map('original-code',ARM_START,code.length,'rx',code);
  m.map('immutable-slot',SLOT_ARM,slotBytes.length,'r',slotBytes);
  const address=(vector.frame+0x60)>>>0;
  if(vector.ready)m.map('immutable-two-frame-bytes',address,2,'r',frameBytes);
  const before=snapshots(m),c=new A32Ubfx(m);for(let i=0;i<16;i++)c.r[i]=seed(i);
  c.r[4]=SLOT_ARM;c.r[5]=0x8000a000;c.r[13]=0x62000100;c.r[14]=RET;c.N=true;c.Z=false;c.C=true;c.V=true;c.pc=ARM_START;
  const wantRegisters=Array.from(c.r),trace=[];m.active=true;
  try{while(![NOT_READY,MISMATCH,FIELDS_MATCH].includes(c.pc)){
   if(c.steps>=11||c.pc<ARM_START||c.pc>=ARM_END)throw Error('ARM-Praefixbudget/-grenze');
   const PC=c.pc,word=original.word(PC);trace.push({PC,word});c.step();
  }}finally{m.active=false;}
  armSteps+=c.steps;
  const mismatch=vector.length!==vector.frameLength||vector.length>0x2000;
  const expectedStop=!vector.ready?NOT_READY:mismatch?MISMATCH:FIELDS_MATCH;
  wantRegisters[2]=vector.ready?vector.length:vector.status;
  if(vector.ready){wantRegisters[3]=vector.frameLength;wantRegisters[6]=vector.frame;}
  const wantFlags=!vector.ready?[false,true,false,true]:cmpFlags(vector.length,vector.length===vector.frameLength?0x2000:vector.frameLength);
  const expectedReads=[{PC:0x1b15c,address:SLOT_ARM,width:4,value:vector.status}];
  if(vector.ready)expectedReads.push({PC:0x1b16c,address:SLOT_ARM+4,width:4,value:vector.frame},{PC:0x1b170,address,width:2,value:vector.frameLength});
  check(c.pc===expectedStop,'Originale Entscheidungsgrenze '+vector.name);
  check(same(Array.from(c.r),wantRegisters)&&same(flags(c),wantFlags),'Unabhaengige ganze ARM-Register-/NZCVoracle '+vector.name);
  check(same(m.reads,expectedReads)&&m.writes.length===0,'Exakte Originalreads/keine Stores '+vector.name);
  check(intact(before),'Ganze immutable Original-RAM-Bytes '+vector.name);
  check(trace.length===c.steps&&trace.every(t=>t.PC>=ARM_START&&t.PC<ARM_END),'Keine Nachfolger/Helper/MMIO ausgefuehrt '+vector.name);
  check(!m.regions.some(r=>[0x8000a3f0,0x8000a600,0xa0004200].some(a=>r.base<=a&&a<r.end)),'Bekannte MMIO-Adressen ungemappt');
  return {entry:ARM_START,stop_PC:c.pc,steps:c.steps,instructions:trace,reads:m.reads,stores:0,final_registers:Array.from(c.r),final_NZCV:flags(c),whole_input_unchanged:true};
 }

 function productionRun(vector,slotBytes,frameBytes,change={}){
  const m=new ProductionMemory();elf.sections.forEach((s,i)=>m.map('production-ELF-'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
  m.map('own-C-stack',STACK,STACK_BYTES,'rw',Buffer.alloc(STACK_BYTES,0x6d));
  const copyOffset=vector.copyOffset??0;
  const slotCapacity=change.slot_capacity??slotBytes.length,copyCapacity=change.frame_capacity??(vector.ready?2+copyOffset:0),outCapacity=change.out_capacity??28;
  const slotSpan=Buffer.alloc(Math.max(slotCapacity,slotBytes.length)+32,0x53);slotBytes.copy(slotSpan,16);
  const copySpan=Buffer.alloc(Math.max(copyCapacity,frameBytes.length+copyOffset)+32,0x64);frameBytes.copy(copySpan,16+copyOffset);
  m.map('immutable-slot-with-guards',SLOT-16,slotSpan.length,'r',slotSpan);
  m.map('immutable-copy-with-guards',COPY-16,copySpan.length,'r',copySpan);
  const outSpan=Buffer.alloc(Math.max(outCapacity,28)+32,0xa5);outSpan.fill(0x71,0,16);outSpan.fill(0x72,outSpan.length-16);
  m.map('whole-output-and-guards',OUT-16,outSpan.length,'rw',outSpan);
  const values=[SLOT,slotCapacity,slotBytes.length,vector.ready?COPY:0,copyCapacity,vector.ready?2+copyOffset:0,(vector.frame+0x60-copyOffset)>>>0];
  if(vector.frameMetadata)values.splice(3,4,...vector.frameMetadata);
  for(const [index,key]of ['slot','slot_capacity','slot_bytes','frame_copy','frame_capacity','frame_bytes','arm_copy_base'].entries())if(change[key]!==undefined)values[index]=change[key];
  const request=Buffer.alloc(28+32,0x82);values.forEach((v,i)=>request.writeUInt32BE(v>>>0,16+i*4));
  m.map('immutable-request-with-guards',REQ-16,request.length,'r',request);
  const before=snapshots(m),c=new PPC32(m),kept=[2,...Array.from({length:19},(_,i)=>i+13)];
  for(let i=0;i<32;i++)c.r[i]=seed(i);const keptValues=kept.map(r=>c.r[r]);
  c.r[1]=SP;c.r[3]=change.request_pointer??REQ;c.r[4]=change.output_pointer??OUT;c.r[5]=outCapacity;c.pc=entry;c.lr=RET;c.cr=0x5a5a5a5a;
  const PCs=[];m.active=true;
  try{while(c.pc!==RET){
   if(c.steps>=10000)throw Error('Produktions-C-Budget');
   const PC=c.pc,word=m.fetch(PC);instructionWords.set(PC,word);PCs.push(PC);c.step();
  }}finally{m.active=false;}
  productionSteps+=c.steps;
  const result=c.r[3]|0,writes=m.events.filter(e=>e.op==='w'),dataReads=m.events.filter(e=>e.op==='r');
  check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===keptValues[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000),'Echte C-Rueckkehr/ABI '+vector.name);
  check(!c.services.size&&PCs.length===c.steps&&m.misalignedCount===0,'Keine Presets/Services; exakte Produktions-CPU-Spur '+vector.name);
  check(before.filter(x=>x.region.name!=='whole-output-and-guards'&&x.region.name!=='own-C-stack').every(x=>Buffer.from(x.region.bytes).equals(x.bytes)),'Ganze C-Eingaben/ELFbytes erhalten '+vector.name);
  const stack=m.regions.find(r=>r.name==='own-C-stack');
  check(stack.bytes.subarray(0,16).every(b=>b===0x6d)&&stack.bytes.subarray(-16).every(b=>b===0x6d),'C-Stackaussenguards '+vector.name);
  check(writes.every(e=>e.address>=STACK+16&&e.address+e.width<=STACK+STACK_BYTES-16||result===0&&e.address>=OUT&&e.address+e.width<=OUT+20),'Nur Stack/erfolgreiche Viewstores '+vector.name);
  const output=Buffer.from(m.readBytes(OUT-16,outSpan.length));
  const expected=Buffer.from(outSpan);
  if(result===0)[vector.status,vector.frame,vector.length,vector.frameLength,copyOffset].forEach((v,i)=>expected.writeUInt32BE(v>>>0,16+i*4));
  check(output.equals(expected),'Ganze Ausgabe/Tail/Guards '+vector.name);
  return {result,entry,return_PC:c.pc,steps:c.steps,minimum_SP:c.minimumSP,PC_trace:PCs,memory_events:m.events,request_values:values,output_fields:result===0?readFields(output.subarray(16,36)):null,whole_inputs_unchanged:true,whole_output_or_success_tail_preserved:true,
   private_observer:{slot_start:SLOT-16,slot_end:SLOT-16+slotSpan.length,copy_start:COPY-16,copy_end:COPY-16+copySpan.length,dataReads}};
 }

 for(const vector of makeVectors()){
  const slotBytes=Buffer.alloc(vector.slotBytes??8);slotBytes.writeUInt32LE(vector.status);
  if(slotBytes.length>=8)slotBytes.writeUInt32LE(vector.frame,4);
  const frameBytes=Buffer.alloc(2);frameBytes.writeUInt16LE(vector.frameLength);
  const arm=armRun(vector,slotBytes,frameBytes),c=productionRun(vector,slotBytes,frameBytes),p=c.private_observer;
  const wanted=!vector.ready?1:vector.length!==vector.frameLength||vector.length>0x2000?-1008:0;
  check(c.result===wanted,'Differentialer Entscheidungsstatus '+vector.name);
  check(arm.stop_PC===(c.result===1?NOT_READY:c.result===0?FIELDS_MATCH:MISMATCH),'C-Resultat entspricht Originalstopp '+vector.name);
  const slotReads=p.dataReads.filter(e=>e.address>=p.slot_start&&e.address<p.slot_end);
  const copyReads=p.dataReads.filter(e=>e.address>=p.copy_start&&e.address<p.copy_end);
  check(same(slotReads.map(e=>[e.address,e.width]),Array.from({length:vector.ready?8:4},(_,i)=>[SLOT+i,1])),'Produktions-C liest exakt gleiche Slotbytes '+vector.name);
  const copyOffset=vector.copyOffset??0;
  check(same(copyReads.map(e=>[e.address,e.width]),vector.ready?[[COPY+copyOffset,1],[COPY+copyOffset+1,1]]:[]),'Produktions-C liest exakt gleiche zwei Framebytes '+vector.name);
  if(!vector.ready)check(!p.dataReads.some(e=>e.address>=REQ+12&&e.address<REQ+28),'NotReady ignoriert alle Frame-Requestfelder '+vector.name);
  delete c.private_observer;
  parity.push({name:vector.name,status_word:vector.status,ready:vector.ready,descriptor_length:vector.length,frame_length:vector.ready?vector.frameLength:null,numeric_ARM_frame:vector.ready?vector.frame:null,
   immutable_slot_bytes:slotBytes.length,slot_sha256:sha(slotBytes),immutable_frame_bytes:vector.ready?2:0,C_copy_window_bytes:vector.ready?2+copyOffset:0,C_length_copy_offset:copyOffset,frame_length_bytes_sha256:vector.ready?sha(frameBytes):null,ARM:arm,production_C:c,additional_C_guards_satisfied:true,RF_or_live_validity_proven:false});
 }

 const base={name:'C-only',ready:true,length:128,frameLength:128,status:statusWord(true,128),frame:FRAME_ARM};
 const slotBytes=Buffer.alloc(8),frameBytes=Buffer.alloc(2);slotBytes.writeUInt32LE(base.status);slotBytes.writeUInt32LE(base.frame,4);frameBytes.writeUInt16LE(128);
 for(const [name,change,expected]of [
  ['null-request',{request_pointer:0},-1000],['request-end-wrap',{request_pointer:0xfffffff0},-1001],
  ['request-alignment',{request_pointer:REQ+1},-1002],['request-output-alias',{output_pointer:REQ},-1003],
  ['slot-in-output-unused-tail',{slot:OUT+20},-1003],['zero-slot-capacity',{slot_capacity:0},-1004],
  ['short-slot-size',{slot_bytes:3},-1005],['short-output-capacity',{out_capacity:19},-1006],
  ['one-valid-frame-byte',{frame_bytes:1},-1007],['numeric-frame-window-wrap',{arm_copy_base:0xffffffff},-1001],
  ['copy-in-output-unused-tail',{frame_copy:OUT+20},-1003],['frame-bytes-exceed-capacity',{frame_bytes:3},-1005],
  ['null-copy-with-capacity',{frame_copy:0},-1000]
 ]){
  const vector={...base,name:'C-only-'+name},result=productionRun(vector,slotBytes,frameBytes,change);
  check(result.result===expected,'Eigene zusaetzliche C-Spannenregel '+name);delete result.private_observer;
  guards.push({name,changes:change,expected_C_status:expected,actual_production_C:result,original_ARM_executed:false,original_ARM_guard_claimed:false});
 }
 const overflow=Buffer.from(slotBytes);overflow.writeUInt32LE(0xffffffa0,4);
 const guarded=productionRun({...base,name:'C-only-numeric-frame-plus60-wrap'},overflow,frameBytes);
 check(guarded.result===-1001,'Zusaetzlicher C-Guard gegen numerischen Framewrap');delete guarded.private_observer;
 guards.push({name:'numeric-frame-plus60-wrap',expected_C_status:-1001,actual_production_C:guarded,original_ARM_executed:false,original_ARM_guard_claimed:false});

 const sources=['src/analysis/check_arm_rx_status_parity_3_342.mjs','src/rx/notfunk_arm_rx_status.c','src/rx/notfunk_arm_rx_status.h','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/a32_ubfx_3_338.mjs'];
 check(sha(fs.readFileSync(armFile))===ORIGINAL_ARM_RECORD_SHA256,'Originalstream nach allen Laeufen erhalten');
 check(sha(fs.readFileSync(productionFile))===PRODUCTION_SHA,'Produktions-ELF nach allen Laeufen erhalten');
 for(const[p,h]of Object.entries({...PRODUCTION_SOURCE_SHA,...originalEngineBindings}))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Gepinnte Quellen nach allen Laeufen erhalten '+p);
 return {ok:true,work_milestone:'3.342',created_utc:new Date().toISOString(),component:'compiled production C versus immutable original ARM status-prefix inputs',
  original_ARM:{sha256:ORIGINAL_ARM_RECORD_SHA256,record_validation:original.summary,range:[ARM_START,ARM_END],range_sha256:ARM_HASH},
  original_engine_binding:{path:ORIGINAL_ENGINE_REPORT,sha256:ORIGINAL_ENGINE_REPORT_SHA,source_sha256:originalEngineBindings},
  production_ELF:{path:path.relative(ROOT,productionFile),bytes:elf.bytes,sha256:PRODUCTION_SHA,entry,symbol:'nf_arm_rx_status_decode',undefined_symbols:elf.undefinedSymbols},
  production_C_source_sha256:PRODUCTION_SOURCE_SHA,
  production_build_binding:{path:PRODUCTION_REPORT,sha256:PRODUCTION_REPORT_SHA,source_sha256:build.source_sha256},
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))])),
  counts:{paired_cases:parity.length,additional_C_only_cases:guards.length,production_C_calls:parity.length+guards.length,assertions,original_ARM_steps:armSteps,
   production_paired_PPC_steps:parity.reduce((n,r)=>n+r.production_C.steps,0),production_additional_guard_PPC_steps:guards.reduce((n,r)=>n+r.actual_production_C.steps,0),production_PPC_steps:productionSteps},
  production_instruction_catalogue:[...instructionWords].sort((a,b)=>a[0]-b[0]).map(([PC,word])=>({PC,word})),paired_cases:parity,additional_C_memory_guards:guards,
  hardware_access:false,network_access:false,MMIO_accesses_completed:0,original_helper_returns_inserted:false,
  limits:['Die Paare vergleichen denselben unveraenderlichen LE-Slot und zwei Laengenbytes in getrennten RAM-CPU-Modellen. Kein Originalproducer, DMA oder gemeinsam genutzter Livepuffer wird ausgefuehrt.',
   'NotReady stoppt vor1C610, abweichende oder >2000 grosse Laengen vor1C524, gleiche Laengen <=2000 vor1C4F8. Nachfolger und deren MMIO bleiben unbetreten.',
   'FIELDS_MATCH bezeichnet nur den numerischen Feldvergleich samt Grenze, einschliesslich0/1. Keine Verfuegbarkeit von Framebodybytes, zeitliche Kohaerenz, Generation, Lease, Raw-MPDU-, FCS- oder RF-Gueltigkeit folgt daraus.',
   'Numerischer Frame0 und das letzte Zweibytefenster sind eigene RAM-Kontrollen. C dereferenziert keine numerischen ARM-Zeiger, sondern liest seine explizite private Kopie.',
   'C-Zeiger-/Alignment-/Kapazitaets-/Ganzkapazitaetsalias-/NoWrap-Pruefungen sind zusaetzliche API-Schutzregeln. Sie laufen getrennt ohne Behauptung entsprechender Original-ARM-Guards.',
   'Fehlerhafte C-only-Zeiger pruefen die Abweisung vor einem ungemappten Modellzugriff. Sie beweisen weder native Objektgueltigkeit noch Hardware-Faultatomizitaet.',
   'Das strikte A32- und das PPC-Teilmodell sind bestehende begrenzte Instruktionsmodelle, keine unabhaengig validierten vollstaendigen CPU-/Hardwareimplementierungen.',
   'Das Produktions-ELF enthaelt eigenen freestanding Code. Kein AP-Bootimage, C-Selbsttestersatz, Softwareservice, Hardware-/COM-/Firmware-/RF-/Netzwerkzugriff oder Push.']};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [armFile,productionFile,out]=process.argv.slice(2);
 if(process.argv.length!==5||!armFile||!productionFile||!out)throw Error('ORIGINAL_ARM PRODUCTION_ELF NEUER_BELEG_ODER_- erforderlich');
 const target=out==='-'?null:path.resolve(out);
 if(target){const rel=path.relative(ROOT,target);if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Beleg nur im Projekt');
  const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(path.dirname(target)));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Physischer Belegpfad ausserhalb Projekt');}
 const result=checkArmRxStatusParity(armFile,path.resolve(productionFile));
 if(target)fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:result.ok,counts:result.counts,production_ELF_sha256:result.production_ELF.sha256,report:target?path.relative(ROOT,target):null}));
}
