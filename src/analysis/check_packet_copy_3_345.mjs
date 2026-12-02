/* Enger Original-PPC-Softwarecopyvertrag mit eigenen Postallocatorobjekten.
 * Keine Livequelle, Allocatorrueckgabe, Format- oder DMA-/Leasemechanik. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';

const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CB=0x01003000,va=x=>(x+CB)>>>0,OP=0x60000000,NP=0x60002000;
const PS=0x61000000,PD=0x61001000,BS=0x65000000,BD=0x66000000;
const STACK=0x62000000,SP=STACK+0xf00,RET=0x70000000,H=0x84;
const ranges=[[0x30560c,0x3058c8],[0x303dac,0x303e40],[0x304508,0x304718],[0x4080ac,0x4080c4],[0x4080e0,0x408370]];
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends Memory {
 constructor(){super();this.active=false;this.events=[];}
 note(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.note('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.note('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.note('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.note('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.note('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.note('w',a,4,v);}
}
function mapCode(m,raw){for(const[a,z]of ranges)m.map('original-'+a.toString(16),va(a),z-a,'rx',raw.subarray(a,z));}
function cpu(m,entry,args){const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.r[1]=SP;c.pc=va(entry);c.lr=RET;c.cr=0x5a5aa5a5;args.forEach((v,i)=>c.r[3+i]=v>>>0);return c;}
function packet(base,data,pool,len,fill){
 const b=Buffer.alloc(0x4c0,fill);for(const off of[0,0x44,0x80,0xa8,0xb4,0x1b4,0x304,0x308,0x3bc,0x4a8,0x4ac])b.writeUInt32BE(0,off);
 b.writeUInt16BE(7,0x1c);b.writeUInt16BE(0,0x14c);b.writeUInt16BE(0,0x314);
 b.writeUInt32BE(base,0x20);b.writeUInt32BE(pool,0xb0);b.writeUInt16BE(len,0x48);
 for(const[off,v]of[[4,data+1],[8,0],[12,data+3],[16,0],[0x24,data],[0x28,data+2],[0x2c,0],[0x30,data+4],[0x34,data+4],[0x5c,data+6]])b.writeUInt32BE(v>>>0,off);
 return b;
}
const pointerFields=[4,8,12,16,0x24,0x28,0x2c,0x30,0x34,0x5c];
function wantedPacket(source,destination,delta,sameP){
 const out=Buffer.from(source);
 if(!sameP){
  for(const[off,n]of[[0x78,4],[0x7c,4],[0x80,4],[0x84,4],[0xac,2],[0xa8,4],[0xb0,4],[0x20,4],[0x38,4],[0xb8,4],[0x4b8,4],[0x4bc,4],[0x4b0,4],[0x4b4,4]])destination.copy(out,off,off,off+n);
  out.writeUInt16BE(destination.readUInt16BE(0xac)&1,0xac);
  out.writeUInt32BE(source.readUInt32BE(0x44)&~0x200,0x44);out.writeUInt32BE((source.readUInt32BE(0x1b4)&~4)>>>0,0x1b4);
  out.writeUInt16BE(1,0x1c);out.writeUInt16BE(0,0x14c);out.writeUInt16BE(0,0x314);
  for(const off of[0,0xb4,0x304,0x308])out.writeUInt32BE(0,off);
 }
 for(const off of pointerFields){const old=source.readUInt32BE(off);out.writeUInt32BE(old?(old+delta)>>>0:0,off);}
 return out;
}
function guarded(m,name,address,bytes){m.map(name,address-16,bytes.length+32,'rw',Buffer.concat([Buffer.alloc(16,0x79),bytes,Buffer.alloc(16,0x79)]));}
function runCopy(raw,spec){
 const m=new Trace();mapCode(m,raw);m.map('own-stack',STACK,0x1000,'rw',Buffer.alloc(0x1000,0x6d));
 m.map('own-global-debug',0x0563e470,4,'r',Buffer.alloc(4));const hb=Buffer.alloc(2);hb.writeUInt16BE(H);m.map('own-global-prefix',0x0404fd50,2,'r',hb);
 const sameP=!!spec.sameP,alias=sameP||!!spec.alias,sourceData=BS+(spec.dataOffset??H),destData=alias?sourceData+(spec.shift??0):BD+(spec.destOffset??H);
 const len=spec.len??64,request=spec.request??len,sourceCap=spec.sourceCap??0,destCap=spec.destCap??128;
 const old=packet(BS,sourceData,PS,len,0xa5),initialNew=packet(alias?BS:BD,destData,PD,0x1234,0xc3);
 if(spec.variedMetadata){for(const[off,v]of[[0,0x01020304],[0x44,0x12345678],[0x1b4,0xcafebabe],[0xb4,0x77777777],[0x304,0x33333333],[0x308,0x44444444]])old.writeUInt32BE(v>>>0,off);old.writeUInt16BE(0xabcd,0x14c);old.writeUInt16BE(0xbeef,0x314);}
 if(spec.externalPointers){old.writeUInt32BE(sourceData-2,4);old.writeUInt32BE(sourceData+48,12);}
 const source8c=spec.source8c??0,dest8c=spec.dest8c??0;
 const sourcePool=Buffer.alloc(0xa0);sourcePool.writeUInt32BE(sourceCap,0x80);sourcePool.writeUInt32BE(source8c,0x8c);
 const destPool=Buffer.alloc(0xa0);destPool.writeUInt32BE(destCap,0x80);destPool.writeUInt32BE(dest8c,0x8c);
 m.map('own-source-pool',PS,sourcePool.length,'r',sourcePool);if(!sameP)m.map('own-dest-pool',PD,destPool.length,'r',destPool);
 guarded(m,'old-packet',OP,old);if(!sameP)guarded(m,'new-packet',NP,initialNew);
 const srcBacking=Buffer.from(Array.from({length:0x400},(_,i)=>(i*73+0x29^(i>>>2))&255)),dstBacking=Buffer.alloc(0x400,0xcc);
 guarded(m,'source-backing',BS,srcBacking);if(!alias)guarded(m,'dest-backing',BD,dstBacking);
 const c=cpu(m,0x30560c,[OP,sameP?OP:NP,sourceData,destData,request]),saved=Array.from(c.r),initialCR=c.cr;
 const clamp=(end,start,n)=>end<((start+n)>>>0)?Math.min(n,(end-start)>>>0):n;
 const srcEnd=sourceCap?(BS+H+sourceCap+source8c)>>>0:(sourceData+len)>>>0;
 const sourceN=clamp(srcEnd,sourceData,request),dstEnd=sameP?(sourceCap?(BS+H+sourceCap+source8c)>>>0:0):(alias?BS:BD)+H+destCap+dest8c;
 const effective=sameP&&!sourceCap?sourceN:clamp(dstEnd>>>0,destData,sourceN);
 const copyCalls=[],visits=[];m.active=true;let failure=null;
 try{while(c.pc!==RET){if(c.steps>=30000)throw Error('Budget');const f=(c.pc-CB)>>>0;visits.push(f);if(f===0x4080e0||f===0x408270)copyCalls.push({FILE:f,args:Array.from(c.r.slice(3,6))});c.step();}}catch(e){failure={error:e.message,pc:(c.pc-CB)>>>0,trace:c.trace()};}finally{m.active=false;}
 if(failure)return{name:spec.name,spec,failure,steps:c.steps};
 const delta=(destData-sourceData)>>>0,want=wantedPacket(old,initialNew,delta,sameP),got=Buffer.from(m.readBytes(sameP?OP:NP,0x4c0));
 const dataWrites=m.events.filter(e=>e.op==='w'&&((e.a>=BS&&e.a<BS+0x400)||(e.a>=BD&&e.a<BD+0x400)));
 const wantSrc=Buffer.from(srcBacking),wantDst=Buffer.from(dstBacking),srcOff=sourceData-BS,destOff=destData-(alias?BS:BD);
 if(alias){if(sameP){srcBacking.copy(wantSrc,destOff,srcOff,srcOff+effective);}else for(let i=0;i<effective;i++)wantSrc[destOff+i]=wantSrc[srcOff+i];}
 else srcBacking.copy(wantDst,destOff,srcOff,srcOff+effective);
 const mismatch=[];for(let i=0;i<got.length;i++)if(got[i]!==want[i])mismatch.push({offset:i,got:got[i],want:want[i]});
 const stackN=m.read32(SP-0x38),actualP48=got.readUInt16BE(0x48),newRef=got.readUInt16BE(0x1c);
 const guard=(base,n)=>same(m.readBytes(base-16,16),Buffer.alloc(16,0x79))&&same(m.readBytes(base+n,16),Buffer.alloc(16,0x79));
 const dataReads=m.events.filter(e=>e.op==='r'&&((e.a>=BS&&e.a<BS+0x400)||(e.a>=BD&&e.a<BD+0x400)));
 const readBytes=new Set(dataReads.flatMap(e=>Array.from({length:e.n},(_,i)=>e.a+i)));
 const target=sameP?OP:NP,bodyCalls=copyCalls.filter(x=>x.args[2]===effective&&(x.args[0]===sourceData||x.args[0]===(sourceData+effective)>>>0));
 const validation={
  real_return:c.pc===RET,
  exact_destination_packet:same(got,want),
  exact_source_backing:same(m.readBytes(BS,0x400),wantSrc),
  exact_dest_backing:alias||same(m.readBytes(BD,0x400),wantDst),
  all_packet_and_backing_guards:guard(OP,0x4c0)&&(sameP||guard(NP,0x4c0))&&guard(BS,0x400)&&(alias||guard(BD,0x400)),
  source_object_unchanged:sameP||same(m.readBytes(OP,old.length),old),
  exact_effective_count:stackN===effective,
  count_matches_body_stores:dataWrites.reduce((n,e)=>n+e.n,0)===effective,
  body_writes_only_effective_span:dataWrites.every(e=>e.a>=destData&&e.a+e.n<=destData+effective),
  body_reads_only_source_span:dataReads.every(e=>e.a>=sourceData&&e.a+e.n<=sourceData+effective),
  all_source_bytes_read:readBytes.size===effective,
  exactly_one_real_body_callee:bodyCalls.length===1,
  correct_copy_direction:bodyCalls.length===1&&bodyCalls[0].FILE===(sameP&&sourceData<destData?0x408270:0x4080e0),
  explicit_body_callee_destination:bodyCalls.length===1&&bodyCalls[0].args[1]===(sameP&&sourceData<destData?(destData+effective)>>>0:destData),
  declared_P48_not_replaced_by_count:actualP48===len,
  reference_one_only_for_distinct_object:newRef===(sameP?7:1),
  return_is_rebased_P04:c.r[3]===want.readUInt32BE(4),
  target_allocation_base_preserved:got.readUInt32BE(0x20)===(sameP?BS:initialNew.readUInt32BE(0x20)),
  target_pool_preserved:got.readUInt32BE(0xb0)===(sameP?PS:PD),
  ABI_restored:c.r[1]===SP&&c.r.slice(14).every((v,i)=>v===saved[14+i])&&(c.cr&0x00fff000)===(initialCR&0x00fff000),
  all_writes_inside_stack_target_or_body:m.events.filter(e=>e.op==='w').every(e=>(e.a>=SP-0x100&&e.a+e.n<=SP+8)||(e.a>=target&&e.a+e.n<=target+0x4c0)||(e.a>=destData&&e.a+e.n<=destData+effective))
 };
 return{name:spec.name,spec,steps:c.steps,sourceData,destData,request,sourceN,effective,stackN,actualP48,newRef,return_r3:c.r[3],expected_return_r3:want.readUInt32BE(4),copyCalls,
  exact_destination_packet:same(got,want),packet_mismatches:mismatch.slice(0,30),exact_source_backing:same(m.readBytes(BS,0x400),wantSrc),exact_destination_backing:alias?null:same(m.readBytes(BD,0x400),wantDst),data_store_bytes:dataWrites.reduce((n,e)=>n+e.n,0),dataWrites,
  old_packet_unchanged:sameP?null:same(m.readBytes(OP,old.length),old),ABI_restored:c.r[1]===SP&&c.r.slice(14).every((v,i)=>v===saved[14+i])&&(c.cr&0x00fff000)===(initialCR&0x00fff000),misaligned:m.misalignedCount,
  pointer_positions:spec.externalPointers?[4,12].map(off=>({offset:off,old:old.readUInt32BE(off),new:got.readUInt32BE(off),source_relative:old.readUInt32BE(off)-sourceData,dest_relative:got.readUInt32BE(off)-destData,inside_actual_copy:got.readUInt32BE(off)>=destData&&got.readUInt32BE(off)<destData+effective,original_source_byte:srcBacking[old.readUInt32BE(off)-BS],actual_target_byte:m.read8(got.readUInt32BE(off))})):[],validation,visits,events:m.events};
}
function runNumeric(raw,spec){
 const m=new Trace();mapCode(m,raw);m.map('own-stack',STACK,0x1000,'rw',Buffer.alloc(0x1000,0x6d));
 const hb=Buffer.alloc(2);hb.writeUInt16BE(H);m.map('own-global-prefix',0x0404fd50,2,'r',hb);
 const base=spec.wrap?0:BD,cap=spec.wrap?124:32,end=(base+H+cap)>>>0,start=spec.wrap?0xfffffffc:end+4,n=8,L=STACK+0x100;
 const p=packet(base,0,PD,64,0xa5),pool=Buffer.alloc(0xa0);pool.writeUInt32BE(cap,0x80);guarded(m,'own-numeric-packet',NP,p);m.map('own-numeric-pool',PD,pool.length,'r',pool);m.write32(L,n);
 const c=cpu(m,0x303dec,[NP,L,start]),saved=Array.from(c.r),oldCR=c.cr;m.active=true;while(c.pc!==RET){if(c.steps>=60)throw Error('Numeric budget');c.step();}m.active=false;
 const validation={real_return:c.pc===RET,length_unchanged:m.read32(L)===n,return_is_Pool80:c.r[3]===cap,one_length_read:m.events.filter(e=>e.op==='r'&&e.a===L).length===1,
  exact_length_store_count:m.events.filter(e=>e.op==='w'&&e.a===L).length===(spec.wrap?0:1),writes_only_length_word:m.events.filter(e=>e.op==='w').every(e=>e.a===L&&e.n===4),packet_unchanged:same(m.readBytes(NP,p.length),p),ABI_restored:c.r[1]===SP&&c.r.slice(14).every((v,i)=>v===saved[14+i])&&(c.cr&0x00fff000)===(oldCR&0x00fff000)};
 return{name:spec.name,spec,steps:c.steps,numeric_control:true,start,end,requested:n,actual:m.read32(L),return_r3:c.r[3],expected_return_r3:cap,length_reads:m.events.filter(e=>e.op==='r'&&e.a===L).length,length_stores:m.events.filter(e=>e.op==='w'&&e.a===L).length,
  ABI_restored:c.r[1]===SP&&c.r.slice(14).every((v,i)=>v===saved[14+i]),validation,events:m.events};
}
const cases=[
 {name:'disjoint-full',sourceCap:96,source8c:0x44,destCap:300,dest8c:0x44,destOffset:0x16c,standard_caller_geometry:true,variedMetadata:true},
 {name:'destination-exact',sourceCap:96,destCap:64},
 {name:'destination-clamp',destCap:32,externalPointers:true},
 {name:'source-clamp',sourceCap:32},
 {name:'direct-zero-request',request:0},
 {name:'same-P-positive-overlap',sameP:true,len:8,sourceCap:64,dataOffset:H+1,shift:2},
 {name:'same-P-negative-overlap',sameP:true,len:8,sourceCap:64,dataOffset:H+1,shift:-2},
 {name:'distinct-P-positive-overlap',alias:true,len:8,sourceCap:64,destCap:64,dataOffset:H+1,shift:2},
 {name:'numeric-past-end',numeric:true},
 {name:'numeric-wrap',numeric:true,wrap:true}
];
export function checkPacketCopy(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Original SHA');
 const rows=cases.map(s=>s.numeric?runNumeric(raw,s):runCopy(raw,s));
 const failures=rows.flatMap(r=>r.failure?[{name:r.name,runtime:r.failure}]:Object.entries(r.validation).filter(([,v])=>!v).map(([check])=>({name:r.name,check})));
 const tracked=['src/analysis/check_packet_copy_3_345.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/verify_preservation_3_301.mjs'];
 return{ok:failures.length===0,work_milestone:'3.345',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  original_code_slices:ranges.map(([start,end])=>({FILE_start:start,FILE_end_exclusive:end,sha256:sha256(raw.subarray(start,end))})),
  cases:rows,copy_cases:rows.filter(x=>!x.numeric_control).length,numeric_controls:rows.filter(x=>x.numeric_control).length,
  assertions:rows.reduce((n,r)=>n+Object.keys(r.validation??{}).length,0),original_model_steps:rows.reduce((n,r)=>n+r.steps,0),failures,
  scope:{entry_FILE:0x30560c,return_FILE:0x3058c4,isolated_numeric_entry_FILE:0x303dec,
   own_postallocator_objects:true,allocator_executed:false,source_P80:0,destination_P80:0,source_metadata_4A8_4AC:0,own_global_prefix:0x84,
   extension_callbacks_or_logger_executed:false,actual_source_generation_or_exclusive_lease_proven:false},
  runtime_return_presets:false,host_mutation_after_CPU_start:false,old_engine_changes:false,hardware_access:false,network_access:false,
  limits:[
   'Eigene Postallocatorobjekte und Backingbytes; keine urspruengliche Allokatorrueckgabe oder reale RXquelle vorausgesetzt.',
   'Nur ein eigener koharenter Standardcallerpoststate; kleinere/widerspruechliche Pools, requested0/P4864, verschiedenePs mitBackingalias sowie PastEnd/Wrap sind ausdrueckliche Gegenkontrollen, keine Original-Livefehler.',
   'P+80 ist Objektzustand, Pool+80 ist eine andere Groesse. Die Nutzfaelle setzen P80=0 sowie Source4A8/4AC=0; Logger und Extensionpfade werden nicht uebersprungen oder mit Rueckgabewerten ersetzt.',
   '303DEC beiPool80=0 hat keinen symmetrischen P24/P48-Fallback. Die zwei isolierten Numerikfaelle besitzen Pool80!=0 und pruefen keine hohe Datenquelle.',
   'R3 am Ruecklauf ist beobachteter rebasiertenP04-Restwert, kein gesicherter Copycount-/Error-APIvertrag.',
   'NewP48 und Metadatenpointer werden getrennt von der tatsaechlich kopierten Bytezahl geprueft; rebasiert bedeutet nicht innerhalb der kopierten Spanne.',
   'Referenz1 nach getrennten Paketobjekten beweist keinen Acquire, keine atomare Lease und keine Cache-/DMA-Sichtbarkeit.',
   'P34-P24 ist ein numerischer Anchoroffset, keine Behauptung eines Backingendes, MAC-Headers oder FCSformats.',
   'Memory.misalignedCount ist eine Beobachtung dieses begrenzten Modells und keine native Ausrichtungsfreigabe.'
  ]};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_PROJEKTBELEG_ODER_-');
 let target=null;
 if(out!=='-'){
  target=path.resolve(ROOT,out);const rel=path.relative(ROOT,target);
  if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Projektbeleg erforderlich');
  const parent=fs.realpathSync(path.dirname(target)),physicalRoot=fs.realpathSync(ROOT),physical=path.relative(physicalRoot,parent);
  if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Physischer Parent ausserhalb Projekt');
 }
 const r=checkPacketCopy(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,copy_cases:r.copy_cases,numeric_controls:r.numeric_controls,assertions:r.assertions,steps:r.original_model_steps,failures:r.failures,hardware:false}));
 if(!r.ok)process.exitCode=1;
}
