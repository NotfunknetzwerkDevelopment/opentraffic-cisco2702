/* Zwei getrennt gestartete Originalaufrufe mit durchgehend erhaltenem RAM.
 * Keine Live-Poolgleichheit, Backingbytes, Hardware oder erfundenen Rücksprünge.
 * node check_ppc_cache_cycle_3_313.mjs ORIGINAL_PPC NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork312} from './verify_preservation_3_313.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),ORIGINAL='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const CB=0x01003000,DB=0x021177a0,va=p=>(p+CB)>>>0,P=0x60000000,P2=P+0x800,POOL=0x61000000,ARRAY=0x61100000,STACK=0x62000000,SP=STACK+0x3f00;
const OBJ=0x64000000,H=0x66000000,HEADROOM=0x0404fd50,GP=0x0563f4d8,FOREIGN=0x70001000,RET_PUSH=va(0x8ee050),RET_POP=va(0x924a80);
const RANGES={release_caller:[0x8ee048,0x8ee050,'ebd13873cd42d5489cb9817390a245d34fc47ad09152a918140a859c0ea43f46'],
 release:[0x61d0b0,0x61d54c,'a5f9135f9a29310131e1f6a0cc5c102c23dc112b4c44bf321f1bf83ff95a17cd'],
 refill_caller:[0x924a78,0x924a80,'c562420e34810520a0e116ee3aeb087c20295cfb44cb97575ac55eb7d44a10d4'],
 pop:[0x61e010,0x61e1a8,'bad3d0d9ade6f4d00e62dc55900827b0fd81498b7e520dab4afa118742abfe17'],
 stack_reader:[0x408b70,0x408b80,'d9f6b9fb1f54394fa95e8157019d2d7405312da7def11c7833d8211fcc37c85e'],
 retain:[0x2fd268,0x2fd278,'8240110bebfa0e021f5245bfaf5d242d242dc7d84b1da2e59dded026cd59730d']};
const ANCHORS=new Map([[0x924a78,0x807e1058],[0x924a7c,0x4bcf9595],[0x61e024,0x90010034],[0x61e034,0x4bdeab3d],
 [0x61e048,0x7f890000],[0x61e054,0x83dd016c],[0x61e074,0x801e0004],[0x61e110,0x801e00f4],
 [0x61e11c,0x817e0140],[0x61e120,0x2f8b0000],[0x61e168,0x917e0140],[0x61e178,0x801e0018],
 [0x61e17c,0x913e014c],[0x61e184,0x7feb502e],[0x61e18c,0x4e800421],[0x61e0b0,0x900a0034],
 [0x61e0b4,0x900a0024],[0x61e108,0x900a0024],[0x61e0d0,0x936a00b8],[0x61e0d4,0x900a017c],[0x61e0fc,0x4e800020]]);
export function checkCacheCycle(input) {
 const prior=verifyWork312(ROOT),original=fs.readFileSync(input);if(original.length!==44866296||sha256(original)!==ORIGINAL)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[k,[a,b,h]]of Object.entries(RANGES))check(sha256(original.subarray(a,b))===h,'Bereich '+k);
 for(const[a,w]of ANCHORS)check(original.readUInt32BE(a)===w,'Anker '+a.toString(16));
 const table=original.subarray(0x04733d74-DB,0x04733d74-DB+36);
 check(sha256(table)==='94717476d3007ad829f525a2cf095e9954889a2f61b8a296e7655bad11ea9791'&&table.readUInt32BE(16)===va(0x2fd268),'Datei-Standardtabelle');
 function fixture(o={}) {
  const m=new Memory(),capacity=o.capacity??256;for(const[k,[a,b]]of Object.entries(RANGES))m.map(k,va(a),b-a,'rx',original.subarray(a,b));
  m.map('own-stack',STACK,0x4000,'rw');m.map('synthetic-packets',P,0x1000,'rw');m.map('synthetic-pool',POOL,0x200,'rw',Buffer.alloc(0x200,0xa5));
  m.map('exact-array',ARRAY,capacity*4,'rw',Buffer.alloc(capacity*4,0xa5));m.map('synthetic-object',OBJ,0x600,'rw',Buffer.alloc(0x600,0xa5));
  const pointer=Buffer.alloc(4);pointer.writeUInt32BE(OBJ);m.map('synthetic-H-object-pointer',H+0x1058,4,'r',pointer);
  const g=Buffer.alloc(4);g.writeUInt32BE(POOL);m.map('synthetic-global-pool',GP,4,'r',g);
  const hr=Buffer.alloc(2);hr.writeUInt16BE(o.headroom??132);m.map('synthetic-headroom',HEADROOM,2,'r',hr);
  m.writeBytes(POOL+8,table);m.write32(POOL+4,o.magic??0xdeadb10b);m.write32(POOL+0xf4,o.poolFlags??0);
  m.write32(POOL+0x134,ARRAY);m.write32(POOL+0x138,capacity);m.write32(POOL+0x140,o.count??0);m.write32(POOL+0x14c,o.hits??0xffffffff);m.write32(POOL+0x150,0xffffffff);
  if(o.callback!==undefined)m.write32(POOL+0x18,o.callback);
  m.write32(OBJ+0x16c,o.nullPool?0:POOL);m.write32(OBJ+0x3fc,o.used??0);m.write32(OBJ+0x400,o.limit??0);m.write32(OBJ+0x210,o.adjust??0);
  for(const p of [P,P2]) {
   m.write16(p+0x1c,o.reference??1);m.write32(p+0x20,o.base??0x65001000);m.write32(p+0x24,0x65001080);m.write32(p+0xb0,o.foreignOwner?POOL+0x1000:POOL);
   for(const at of [0x34,0x3c,0xa4,0xb8,0xc4,0xc8,0xcc,0x118,0x17c,0x214,0x238])m.write32(p+at,0xabcdef01);
   m.write32(p+0xa8,0x8000);m.write8(p+0x9d,0x7f);m.write16(p+0x1a,0xa55a);m.write16(p+0x4a,0x5aa5);
  }
  const c=new PPC32ScalarMSR(m,o.msr??0x02009200);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.r[1]=SP;c.r[24]=P;c.r[30]=H;c.cr=0x5a5a5a5a;c.lr=0x70000000;
  const f={m,c,o,capacity,stores:[],reads:[],visited:[],active:false,phase:''};
  for(const name of ['write8','write16','write32']){const fn=m[name].bind(m);m[name]=(a,v)=>{
   if(f.active)f.stores.push({phase:f.phase,FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(5))/8,value:v>>>0,scalar_MSR:c.scalarMSR});return fn(a,v);};}
  for(const name of ['read8','read16','read32']){const fn=m[name].bind(m);m[name]=a=>{
   if(f.active)f.reads.push({phase:f.phase,FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(4))/8});return fn(a);};}
  return f;
 }
 function snapshot(f){return {packet:Buffer.from(f.m.readBytes(P,0x1000)),pool:Buffer.from(f.m.readBytes(POOL,0x200)),array:Buffer.from(f.m.readBytes(ARRAY,f.capacity*4)),obj:Buffer.from(f.m.readBytes(OBJ,0x600))};}
 function run(f,phase,start,stops) {
  const {c}=f,before=c.steps;f.phase=phase;c.pc=va(start);f.active=true;
  try{while(!stops.has(c.pc)){if(c.steps-before>=400)throw Error('Zyklusbudget');f.visited.push({phase,FILE:(c.pc-CB)>>>0});c.step();}}finally{f.active=false;}
  const n=c.steps-before;steps+=n;check(!f.visited.some(v=>v.phase===phase&&va(v.FILE)===c.pc),'Ziel vor erster Instruktion');check(f.m.misalignedCount===0,'Alignment');return n;
 }
 function fullBytes(f,expected,label) {
  const actual=snapshot(f);for(const k of Object.keys(expected))check(actual[k].equals(expected[k]),label+' vollständige '+k+'-Bytes');
 }
 function abi(f,regs,msr,ret) {check(f.c.r[1]===SP&&f.c.lr===ret,'Stack und echter Linkrücklauf');
  check([2,...Array.from({length:19},(_,i)=>i+13)].every(i=>f.c.r[i]===regs[i])&&(f.c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000),'Nichtflüchtige GPR/CR');check(f.c.scalarMSR===msr,'Skalarer MSR erhalten');}
 function release(f,p=P) {
  f.c.r[24]=p;const expected=snapshot(f),at=p-P,n=f.m.read32(POOL+0x140),regs=Array.from(f.c.r),msr=f.c.scalarMSR;
  const count=run(f,'release-'+p.toString(16),0x8ee048,new Set([RET_PUSH]));
  const b=expected.packet;b[at+0x9d]=0;b.writeUInt32BE(0,at+0xa8);
  for(const x of [0x3c,0xc4,0xc8,0xa4,0x44,0x2e4,0xcc,0x118,0x238,0x214])b.writeUInt32BE(0,at+x);
  for(const x of [0x1a,0x4a,0x1c])b.writeUInt16BE(0,at+x);
  expected.array.writeUInt32BE(p,4*n);expected.pool.writeUInt32BE(n+1,0x140);fullBytes(f,expected,'Release');abi(f,regs,msr,RET_PUSH);return count;
 }
 function pop(f,p=P,label='pop') {
  const expected=snapshot(f),at=p-P,n=f.m.read32(POOL+0x140),hits=f.m.read32(POOL+0x14c),regs=Array.from(f.c.r),msr=f.c.scalarMSR;
  const count=run(f,label,0x924a78,new Set([RET_POP]));
  const base=f.m.read32(p+0x20),d=(base+(f.o.headroom??132))>>>0,adjust=f.o.adjust??0;
  expected.packet.writeUInt16BE((expected.packet.readUInt16BE(at+0x1c)+1)&65535,at+0x1c);expected.packet.writeUInt32BE(d,at+0x34);expected.packet.writeUInt32BE(adjust?(base+adjust)>>>0:d,at+0x24);
  expected.packet.writeUInt32BE(va(0x924a7c),at+0xb8);expected.packet.writeUInt32BE(0,at+0x17c);
  expected.pool.writeUInt32BE(n-1,0x140);expected.pool.writeUInt32BE((hits+1)>>>0,0x14c);fullBytes(f,expected,'Pop');abi(f,regs,msr,RET_POP);
  check(f.c.r[3]===p&&f.m.read32(ARRAY+4*(n-1))===p,'Rückgabe desselben P, alter Slot bleibt');
  const trace=f.stores.filter(s=>s.phase===label&&!(s.address>=STACK&&s.address+s.width<=STACK+0x4000));
  const files=[0x61e168,0x61e17c,0x2fd270,0x61e0b0,0x61e0b4,...(adjust?[0x61e108]:[]),0x61e0d0,0x61e0d4];
  const addresses=[POOL+0x140,POOL+0x14c,p+0x1c,p+0x34,p+0x24,...(adjust?[p+0x24]:[]),p+0xb8,p+0x17c];
  check(trace.length===files.length&&trace.every((s,i)=>s.FILE===files[i]&&s.address===addresses[i]&&s.width===(i===2?2:4)),'Exakte Popstore-Reihenfolge/Adressen/Breiten');
  check(trace.slice(0,3).every(s=>s.scalar_MSR===((msr&~0x8000)>>>0))&&trace.slice(3).every(s=>s.scalar_MSR===msr),'Maskierter Cacheteil und wiederhergestellter Nachlauf');
  const seen=f.visited.filter(v=>v.phase===label).map(v=>v.FILE);
  check([0x408b7c,0x2fd274,0x61e0fc].every(a=>seen.includes(a)),'Echte Stackleser-/Referenz-/Entnahmerücksprünge');
  check(!f.reads.some(r=>r.phase===label&&[POOL+0x138,p+0xb0].includes(r.address)),'Keine Capacity-/Paketpoollesung im Cachehit');
  return {steps:count,stores:trace,data_cursor:f.m.read32(p+0x24),data_saved:f.m.read32(p+0x34),caller_marker:f.m.read32(p+0xb8)};
 }
 const cycles=[];
 for(const capacity of [1,2,16,256])for(const count of new Set([0,capacity-1]))for(const msr of [0x02001200,0x02009200])
 for(const headroom of [0,32,132])for(const adjust of [0,64])for(const base of [0x65001000,0xfffffff0]) {
  const f=fixture({capacity,count,msr,headroom,adjust,base}),pushSteps=release(f),out=pop(f);
  check(f.m.read16(P+0x1c)===1&&f.m.read32(POOL+0x140)===count,'Bilanz1→0→1 und n→n+1→n');
  check(f.m.regions.every(r=>r.base<0x80000000)&&!f.reads.some(r=>r.address===base),'Keine Backing-/MMIOlesung');
  cycles.push({inputs:f.o,release_steps:pushSteps,pop_steps:out.steps,reference_in_cache:0,reference_after_pop:1,final_count:count,
   data_base:base,data_cursor:out.data_cursor,data_saved:out.data_saved,caller_marker:out.caller_marker,pop_nonstack_stores:out.stores});
 }
 // Zwei vollständige Ablagen/Entnahmen im selben RAM; keine Neuanlage zwischen Phasen.
 const lifo=[];for(const adjust of [0,64]) {
  const f=fixture({capacity:2,count:0,adjust});const phaseSteps=[release(f,P),release(f,P2),pop(f,P2,'pop-second').steps,pop(f,P,'pop-first').steps];
  check(f.m.read32(POOL+0x140)===0&&f.m.read32(ARRAY)===P&&f.m.read32(ARRAY+4)===P2,'Vollständiges LIFO mit erhaltenen alten Slots');
  lifo.push({adjust,phase_steps:phaseSteps,returned_packets:[P2,P],final_count:0});
 }
 const boundaries=[];
 for(const [name,o]of [['empty',{count:0}],['bad-magic',{count:1,magic:0}],['pool-blocked',{count:1,poolFlags:64}],['null-pool',{nullPool:true}],
  ['budget-exceeded',{used:1,limit:0}],['foreign-callback',{count:1,callback:FOREIGN}],['zero-callback',{count:1,callback:0}]])for(const msr of [0x02001200,0x02009200]) {
  const f=fixture({...o,msr,reference:0});f.m.write32(ARRAY,P);const before=snapshot(f),stop=name==='budget-exceeded'?RET_POP:name.includes('callback')?(o.callback):va(0x61e140);
  const n=run(f,'boundary',0x924a78,new Set([stop]));
  const expected=before;if(name==='empty')expected.pool.writeUInt32BE(0,0x150);
  if(name.includes('callback')){expected.pool.writeUInt32BE(0,0x140);expected.pool.writeUInt32BE(0,0x14c);check(f.c.r[3]===P&&f.c.ctr===o.callback,'Callbackziel/Argument vor erster Instruktion');}
  fullBytes(f,expected,'Boundary');check(f.m.read16(P+0x1c)===0,'Keine Referenzänderung bis Grenze');
  if(name==='budget-exceeded'){check(f.c.r[3]===0,'Regulärer Nullrücklauf');abi(f,Array.from({length:32},(_,i)=>i===1?SP:i===24?P:i===30?H:(0xa5000000+i*0x10101)>>>0),msr,RET_POP);}
  boundaries.push({name,inputs:o,steps:n,stop_FILE:[0,FOREIGN].includes(stop)?null:stop-CB,stop_VA:stop,reference:0,count:f.m.read32(POOL+0x140)});
 }
 const countControls=[];
 for(const count of [3,0x80000000,0xffffffff]) {
  const f=fixture({capacity:2,count,reference:0}),n=run(f,'count-control',0x924a78,new Set([va(0x61e184)]));
  const slot=(f.c.r[10]+f.c.r[11])>>>0;check(slot===((ARRAY+((count-1)>>>0)*4)>>>0),'Numerisches Indexziel');
  check(!f.reads.some(r=>r.address===POOL+0x138)&&!f.reads.some(r=>r.address>=ARRAY&&r.address<ARRAY+8),'Kein Capacity-/Slotread bis Grenze');
  check(f.m.read32(POOL+0x140)===((count-1)>>>0)&&f.m.read32(POOL+0x14c)===0,'Count/Statistik bereits vor Slotread geändert');
  countControls.push({count_bits:count,steps:n,stop_FILE:0x61e184,prospective_slot_address:slot,slot_read_executed:false,valid_live_count_proven:false});
 }
 // Absichtlich beschädigte Cachevorgaben sind getrennte Kontrollen, keine gültigen Zyklen.
 const corruptControls=[];
 for(const [name,o]of [['foreign-owner',{foreignOwner:true,reference:0}],['reference-FFFF',{reference:65535}],['reference-7FFF',{reference:32767}]]) {
  const f=fixture({count:1,...o});f.m.write32(ARRAY,P);const out=pop(f,P,'corrupt-pop');
  check(f.m.read16(P+0x1c)===((o.reference+1)&65535)&&f.m.read32(P+0xb0)===(o.foreignOwner?POOL+0x1000:POOL),'Beschädigte Vorgabe wird nicht als Cacheinvariante geprüft');
  corruptControls.push({name,steps:out.steps,reference_before:o.reference,reference_after:f.m.read16(P+0x1c),owner_after:f.m.read32(P+0xb0),
   stop_FILE:0x924a80,valid_cache_state_proven:false,original_bug_proven:false});
 }
 const zeroSlot=fixture({count:1,reference:0});zeroSlot.m.write32(ARRAY,0);const zeroBefore=snapshot(zeroSlot),zeroSteps=run(zeroSlot,'zero-slot',0x924a78,new Set([va(0x2fd268)]));
 zeroBefore.pool.writeUInt32BE(0,0x140);zeroBefore.pool.writeUInt32BE(0,0x14c);fullBytes(zeroSlot,zeroBefore,'Nullslot');
 check(zeroSlot.c.r[3]===0&&zeroSlot.c.ctr===va(0x2fd268),'Nullslot vor erstem Referenzload angehalten');
 corruptControls.push({name:'zero-slot',steps:zeroSteps,stop_FILE:0x2fd268,callback_argument:0,callback_executed:false,valid_cache_state_proven:false,original_bug_proven:false});
 if(sha256(fs.readFileSync(input))!==ORIGINAL)throw Error('Original geändert');const after=verifyWork312(ROOT);if(JSON.stringify(prior)!==JSON.stringify(after))throw Error('Basis geändert');
 if(cycles.length!==168||lifo.length!==2||boundaries.length!==14||countControls.length!==3||corruptControls.length!==4||assertions!==4499||steps!==39283)
  throw Error('Fester Prüfumfang 3.313 abweichend');
 const sources=['src/analysis/check_ppc_cache_cycle_3_313.mjs','src/analysis/verify_preservation_3_313.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_scalar_msr_3_303.mjs'];
 return {ok:true,work_milestone:'3.313',created_utc:new Date().toISOString(),hardware_access:false,original_PPC_sha256:ORIGINAL,original_PPC_bytes:original.length,
  ranges:Object.fromEntries(Object.entries(RANGES).map(([k,[a,b,h]])=>[k,{begin_FILE:a,end_FILE_exclusive:b,sha256:h}])),anchors:[...ANCHORS].map(([FILE,w])=>({FILE,word:w.toString(16).padStart(8,'0')})),
  default_table_sha256:sha256(table),default_pool_table_injected:true,full_pool_constructor_executed:false,cycles,lifo,boundaries,count_controls:countControls,corrupt_controls:corruptControls,assertions,original_model_steps:steps,misaligned_model_accesses:0,
  preserved_RAM_between_calls:true,caller_dispatch_between_functions_synthetic:true,release_outer_function_completed:false,refill_outer_function_completed:false,
  callback_8EE044_executed:false,unknown_helper_returns_injected:false,backing_bytes_mapped:false,MMIO_mapped:false,live_pool_equality_proven:false,live_copy_or_lease_proven:false,RF_proven:false,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Zwei getrennt gestartete Originalcaller, keine ausgeführte Verbindung der äußeren RX-Funktionen. RAM wird zwischen den Phasen erhalten.',
   'Gültige Slots, Ref0 und dieselbe synthetische Poolbelegung werden vorausgesetzt. Cachehit prüft weder Capacity noch Paketpoolgleichheit oder Referenz0.',
   'Numerische P+24/P+34/P+B8-Werte belegen keine Backing-Gültigkeit, Paketgeneration oder Livekopierberechtigung.',
   'Signierte Objektbudget- und Nichtnullcounttests sind keine allgemeine Boundsprüfung. Ungültige Countkontrollen stoppen vor Slotread.',
   'MSR nur skalar, Barrieren nur sequenziell; keine IRQ-, CPU-Cache-, DMA-, Timing- oder RF-Semantik.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const [input,output]=process.argv.slice(2);if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
 if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');const r=checkCacheCycle(input);
 if(output!=='-')fs.writeFileSync(output,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cycles:r.cycles.length,lifo:r.lifo.length,boundaries:r.boundaries.length,count_controls:r.count_controls.length,corrupt_controls:r.corrupt_controls.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
