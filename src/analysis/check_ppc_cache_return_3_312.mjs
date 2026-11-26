/* Verbundener Original-RAM-Pfad ab angenommener Callbackrückkehr.
 * Kein AP, MMIO, fremder Helferrücklauf oder Live-Kopiervertrag.
 * node check_ppc_cache_return_3_312.mjs ORIGINAL_PPC NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork311} from './verify_preservation_3_312.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const ORIGINAL='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=p=>(p+CB)>>>0;
const P=0x60000000,POOL=0x61000000,ARRAY=0x61100000,STACK=0x62000000,SP=STACK+0x3f00,CTX=0x63000000;
const GLOBAL=0x0563f000,GLOBAL_POOL=0x0563f4d8,TAGCOUNT=0x0563f59c,REFCOUNT=0x0563f5c0,CTXBASE=0x04bdff20;
const RET=va(0x8ee050),FOREIGN=0x70001000;
const RANGES={post_callback:[0x8ee048,0x8ee050,'ebd13873cd42d5489cb9817390a245d34fc47ad09152a918140a859c0ea43f46'],
 cache_and_entry:[0x61d0b0,0x61d54c,'a5f9135f9a29310131e1f6a0cc5c102c23dc112b4c44bf321f1bf83ff95a17cd'],
 context_reader:[0x530800,0x530810,'ebfaec645449b9d2dfe3f8aeeb28abbdc4b7e6a5ba9df1ffd956fd1ef333c854']};
const ANCHORS=new Map([[0x61d134,0x4bffff7d],[0x61d0c8,0x881f0174],[0x61d0e4,0x4e800020],
 [0x61d140,0x839f00b0],[0x61d14c,0x913f00a8],[0x61d160,0x70090200],[0x61d198,0x7d000028],
 [0x61d1a0,0x7d00012d],[0x61d254,0x801c0140],[0x61d25c,0x7f804800],[0x61d260,0x409c0088],
 [0x61d294,0xb13f001c],[0x61d298,0x813c0140],[0x61d2a8,0x7fe9592e],[0x61d2ac,0x901c0140],
 [0x61d2f8,0x4e800421],[0x61d494,0x4bf1336d],[0x61d530,0x7fa00124],[0x61d444,0x4e800020],
 [0x530804,0x8069ff20],[0x53080c,0x4e800020]]);
export function checkCacheReturn(input) {
 const preservation=verifyWork311(ROOT),bytes=fs.readFileSync(input);
 if(bytes.length!==44866296||sha256(bytes)!==ORIGINAL)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[name,[a,b,h]]of Object.entries(RANGES))check(sha256(bytes.subarray(a,b))===h,'Originalbereich '+name);
 for(const[a,w]of ANCHORS)check(bytes.readUInt32BE(a)===w,'Originalanker '+a.toString(16));
 function fixture(o={}) {
  const cap=o.capacity??256,count=o.count??0,m=new Memory();
  for(const[name,[a,b]]of Object.entries(RANGES))m.map(name,va(a),b-a,'rx',bytes.subarray(a,b));
  m.map('own-stack',STACK,0x4000,'rw');m.map('synthetic-packet',P,0x500,'rw');m.map('synthetic-pool',POOL,0x200,'rw',Buffer.alloc(0x200,0xa5));
  m.map('exact-synthetic-array',ARRAY,cap*4,'rw',Buffer.alloc(cap*4,0xa5));
  m.map('synthetic-globals',GLOBAL,0x1000,'rw');m.map('synthetic-context',CTX,0x100,'rw');
  const pointer=Buffer.alloc(4);pointer.writeUInt32BE(CTX);m.map('synthetic-context-base',CTXBASE,4,'r',pointer);
  m.write32(GLOBAL_POOL,POOL);m.write32(TAGCOUNT,o.counter??0);m.write32(REFCOUNT,0);
  m.write32(POOL+0x134,ARRAY);m.write32(POOL+0x138,cap);m.write32(POOL+0x140,count);m.write32(POOL+0x14,o.callback??FOREIGN);
  m.write16(P+0x1c,o.reference??1);m.write32(P+0x20,0x65001000);m.write32(P+0x24,0x65001080);m.write32(P+0xb0,o.foreignPool?POOL+0x1000:POOL);
  // Nichtnullige Startdaten zeigen die tatsächlichen Resetstores; Backing bleibt ungemappt.
  for(const at of [0x3c,0xa4,0xc4,0xc8,0xcc,0x118,0x214,0x238])m.write32(P+at,0xabcdef01);
  m.write16(P+0x1a,0xa55a);m.write16(P+0x4a,0x5aa5);m.write32(P+0xa8,0x00808010);
  m.write32(P+0x44,o.flag44??0x10000000);m.write32(P+0x2e4,o.flag2e4??0x100);
  m.write32(P,o.firstWord??0);m.write8(P+0x174,o.byte174??0);m.write8(P+0x9d,o.byte9d??0);
  m.write32(P+0x4a8,o.field4a8??0);m.write32(P+0x4ac,o.field4ac??0);
  m.write32(P+0x1a8,o.tag?0xfacd1010:0);m.write32(CTX+0x60,o.nonemptyContext?CTX+0x80:0);m.write32(CTX+0x84,11);
  const c=new PPC32ScalarMSR(m,o.msr??0x02009200);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.r[1]=SP;c.r[24]=o.nullPacket?0:P;c.pc=va(0x8ee048);c.lr=0x70000000;c.cr=0x5a5a5a5a;
  const before={packet:Buffer.from(m.readBytes(P,0x500)),pool:Buffer.from(m.readBytes(POOL,0x200)),array:Buffer.from(m.readBytes(ARRAY,cap*4)),
   globals:Buffer.from(m.readBytes(GLOBAL,0x1000)),context:Buffer.from(m.readBytes(CTX,0x100)),regs:Array.from(c.r),msr:c.scalarMSR};
  const stores=[],visited=[];
  for(const name of ['write8','write16','write32']){const write=m[name].bind(m);m[name]=(a,v)=>{
   stores.push({address:a>>>0,width:Number(name.slice(5))/8,value:v>>>0,FILE:(c.pc-CB)>>>0,scalar_MSR:c.scalarMSR});return write(a,v);};}
  return {m,c,o,cap,count,before,stores,visited};
 }
 const STOPS=new Set([RET,0,FOREIGN,va(0x301fd8),va(0x292dac),va(0xe4d3c0),va(0x61d31c),va(0x61d168),va(0x61d1fc),va(0x61d35c)]);
 function execute(f,stops=STOPS) {
  const {c}=f,begin=c.steps;while(!stops.has(c.pc)){if(c.steps>=400)throw Error('Cache-Rücklaufbudget');f.visited.push(c.pc);c.step();}
  steps+=c.steps-begin;check(!f.visited.includes(c.pc),'Stopp vor erster Zielinstruktion');check(f.m.misalignedCount===0,'Keine ungeraden Modellzugriffe');
 }
 function snapshots(f,success) {
  const p=Buffer.from(f.before.packet),pool=Buffer.from(f.before.pool),array=Buffer.from(f.before.array),g=Buffer.from(f.before.globals),ctx=Buffer.from(f.before.context);
  if(!f.o.nullPacket)p[0x9d]=0;
  const passedCache=f.visited.includes(va(0x61d14c));if(passedCache)p.writeUInt32BE(p.readUInt32BE(0xa8)&~0x8000,0xa8);
  for(const [pc,at]of [[0x61d1f0,0x3c],[0x61d23c,0xc8],[0x61d240,0xc4]])if(f.visited.includes(va(pc)))p.writeUInt32BE(0,at);
  if(success){for(const at of [0x3c,0xa4,0x44,0x2e4,0xcc,0x118,0x238,0x214])p.writeUInt32BE(0,at);
   p.writeUInt16BE(0,0x1a);p.writeUInt16BE(0,0x4a);p.writeUInt16BE(0,0x1c);array.writeUInt32BE(P,4*f.count);pool.writeUInt32BE(f.count+1,0x140);}
  if(f.o.tag){g.writeUInt32BE(((f.o.counter??0)+1)>>>0,TAGCOUNT-GLOBAL);if(f.o.nonemptyContext)ctx.writeUInt32BE(12,0x84);}
  check(Buffer.from(f.m.readBytes(P,0x500)).equals(p),'Vollständige Paketbytes einschließlich Resetfelder');
  check(Buffer.from(f.m.readBytes(POOL,0x200)).equals(pool),'Nur erwarteter Cachecount');
  check(Buffer.from(f.m.readBytes(ARRAY,f.cap*4)).equals(array),'Nur erwarteter Arrayslot und erhaltene Nachbarslots');
  check(Buffer.from(f.m.readBytes(GLOBAL,0x1000)).equals(g),'Nur erwarteter Tagzähler');
  check(Buffer.from(f.m.readBytes(CTX,0x100)).equals(ctx),'Nur erwarteter Kontextknotenzähler');
  check(f.m.read32(P+0x20)===0x65001000&&f.m.read32(P+0x24)===0x65001080,'Numerische Datenzeiger erhalten');
  const allowed=new Set([P+0x9d,P+0xa8,P+0x3c,P+0xc4,P+0xc8,...(success?[P+0x4a,P+0xa4,P+0x44,P+0x1a,P+0x2e4,P+0xcc,P+0x118,P+0x238,P+0x214,P+0x1c,ARRAY+4*f.count,POOL+0x140]:[]),
   ...(f.o.tag?[TAGCOUNT,...(f.o.nonemptyContext?[CTX+0x84]:[])]:[])]);
  const width=a=>a===P+0x9d?1:[P+0x1a,P+0x1c,P+0x4a].includes(a)?2:4;
  check(f.stores.every(s=>s.address>=STACK&&s.address+s.width<=STACK+0x4000||allowed.has(s.address)&&s.width===width(s.address)),'Alle Stores mit exakter Breite auf Stack/benannten RAM beschränkt');
  check(!f.m.regions.some(r=>r.base===0x65001000||r.base>=0x80000000),'Kein Backing oder MMIO gemappt');
 }
 function row(name,f) {return {name,inputs:f.o,stop_FILE:[0,FOREIGN].includes(f.c.pc)?null:(f.c.pc-CB)>>>0,stop_VA:f.c.pc,steps:f.c.steps,
  reference:f.m.read16(P+0x1c),count:f.m.read32(POOL+0x140),scalar_MSR:f.c.scalarMSR,
  nonstack_stores:f.stores.filter(s=>!(s.address>=STACK&&s.address+s.width<=STACK+0x4000))};}
 const positives=[],boundaries=[],guardControls=[],reloadControls=[];
 for(const capacity of [1,2,16,256])for(const count of new Set([0,capacity-1]))for(const msr of [0x02001200,0x02009200])
 for(const byte9d of [0,0x7f])for(const tag of [false,true])for(const flag2e4 of [0x100,0x20000100]) {
  const f=fixture({capacity,count,msr,byte9d,tag,flag2e4});execute(f);check(f.c.pc===RET,'Echter Rücklauf zur Instruktion nach BL');snapshots(f,true);
  check(f.c.r[1]===SP&&f.c.lr===RET,'SP und tatsächlicher Linkrücklauf');
  check([2,...Array.from({length:19},(_,i)=>i+13)].every(i=>f.c.r[i]===f.before.regs[i])&&(f.c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000),'Nichtflüchtige GPR/CR erhalten');
  check(f.c.scalarMSR===msr,'Skalarer MSR wiederhergestellt');
  const published=f.stores.filter(s=>[0x61d294,0x61d2a8,0x61d2ac].includes(s.FILE));
  check(published.length===3&&published.every((s,i)=>s.FILE===[0x61d294,0x61d2a8,0x61d2ac][i]&&s.width===[2,4,4][i]&&s.scalar_MSR===((msr&~0x8000)>>>0)),'Referenz/Array/Countstores in Reihenfolge und maskiertem skalaren Zustand');
  check(f.visited.includes(va(0x61d0e4))&&f.visited.includes(va(0x61d2cc))&&f.visited.includes(va(0x61d444)),'Alle echten Helfer-/Cache-/Einstiegsrücksprünge ausgeführt');
  check(!f.visited.includes(va(0x8ee044))&&!f.visited.includes(va(0x61d198))&&!f.visited.includes(va(0x61d1a0)),'Unbekannter Verarbeiter/andere Atomik nicht ausgeführt');
  positives.push(row('cache-return',f));
 }
 const cases=[];
 for(const capacity of [1,2,16,256])for(const count of [capacity,capacity+1])cases.push(['full-or-over-capacity',{capacity,count},FOREIGN]);
 cases.push(['reference-two',{reference:2},va(0x301fd8)],['foreign-pool',{foreignPool:true},va(0x301fd8)],
  ['nonzero-byte174',{byte174:1},va(0x292dac)],['first-word-no-permit-bit',{firstWord:1},va(0x61d31c)],
  ['other-object-atomic-branch',{flag44:0x200},va(0x61d168)],['field4a8',{field4a8:1},va(0x61d1fc)],['field4ac',{field4ac:1},va(0x61d1fc)],
  ['flag2',{flag2e4:2},va(0x61d35c)],['flag4',{flag2e4:4},va(0x61d35c)],
  ['nonempty-tag-context',{tag:true,nonemptyContext:true},va(0xe4d3c0)],['null-packet',{nullPacket:true},RET],
  ['zero-full-cache-callback',{count:256,callback:0},0]);
 for(const[name,o,stop]of cases)for(const msr of [0x02001200,0x02009200]) {
  const f=fixture({...o,msr});execute(f);check(f.c.pc===stop,name+' erwartete Grenze');snapshots(f,false);
  check(f.m.read16(P+0x1c)===(o.reference??1)&&f.m.read32(POOL+0x140)===(o.count??0),'Kein Referenz-/Countstore bis Grenze');
  if(o.count>= (o.capacity??256))check(f.c.r[3]===POOL&&f.c.r[4]===P&&f.c.ctr===(o.callback??FOREIGN),'Tatsächliche Fallbackargumente Pool/P und geladenes Callbackziel');
  boundaries.push(row(name,f));
 }
 // Ausschließlich arithmetische Guardkontrollen; kein Zugriff mit ungültigem Count.
 for(const count of [0,1,255,256,0x7fffffff,0x80000000,0xffffffff])for(const capacity of [0,256,0x7fffffff,0x80000000]) {
  const m=new Memory();m.map('original-count-guard',va(0x61d254),16,'rx',bytes.subarray(0x61d254,0x61d264));
  m.map('scalar-pool',POOL,0x144,'rw');m.write32(POOL+0x140,count);m.write32(POOL+0x138,capacity);
  const c=new PPC32ScalarMSR(m);c.pc=va(0x61d254);c.r[28]=POOL;while(![va(0x61d264),va(0x61d2e8)].includes(c.pc))c.step();steps+=c.steps;
  const less=(count|0)<(capacity|0);check(c.pc===va(less?0x61d264:0x61d2e8)&&c.steps===4,'Signierter CMPW-Guard');
  check(m.read32(POOL+0x140)===count&&m.read32(POOL+0x138)===capacity,'Guard verändert keinen Count');
  guardControls.push({count_bits:count,capacity_bits:capacity,signed_less:less,stop_FILE:c.pc-CB,steps:c.steps,array_access_executed:false,live_validity_proven:false});
 }
 // Eigene gezielte RAM-Injektion zwischen den beiden Countreads, keine Nebenläufigkeitsemulation.
 for(const [beforeCount,afterCount]of [[0,1],[0,2],[1,0]]) {
  const f=fixture({capacity:2,count:beforeCount});execute(f,new Set([va(0x61d298)]));
  Memory.prototype.write32.call(f.m,POOL+0x140,afterCount);
  execute(f,new Set([va(0x61d2a8)]));const target=(f.c.r[9]+f.c.r[11])>>>0;
  check(target===ARRAY+4*afterCount&&f.c.r[0]===afterCount+1,'Zweiter Countread bestimmt späteres Storeziel');
  check(f.m.read16(P+0x1c)===0&&f.m.read32(POOL+0x140)===afterCount,'Referenz bereits0, Count nur von eigener Injektion geändert');
  check(Buffer.from(f.m.readBytes(ARRAY,8)).equals(f.before.array)&&!f.stores.some(s=>s.FILE===0x61d2a8||s.FILE===0x61d2ac),'Stopp vor Array-/Countstore');
  reloadControls.push({count_at_guard:beforeCount,explicit_injected_count_after_reference_store:afterCount,
   prospective_array_address:target,prospective_slot_within_array:target>=ARRAY&&target+4<=ARRAY+8,
   steps:f.c.steps,stop_FILE:0x61d2a8,array_store_executed:false,count_publish_executed:false,
   concurrent_CPU_or_DMA_execution_emulated:false,original_bug_proven:false});
 }
 if(sha256(fs.readFileSync(input))!==ORIGINAL)throw Error('Original geändert');
 const after=verifyWork311(ROOT);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
 if(positives.length!==112||boundaries.length!==40||guardControls.length!==28||reloadControls.length!==3||assertions!==2503||steps!==19046)
  throw Error('Fester Prüfumfang 3.312 abweichend');
 const sources=['src/analysis/check_ppc_cache_return_3_312.mjs','src/analysis/verify_preservation_3_312.mjs',
  'src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_scalar_msr_3_303.mjs'];
 return {ok:true,work_milestone:'3.312',created_utc:new Date().toISOString(),hardware_access:false,original_PPC_sha256:ORIGINAL,original_PPC_bytes:bytes.length,
  ranges:Object.fromEntries(Object.entries(RANGES).map(([k,[a,b,h]])=>[k,{begin_FILE:a,end_FILE_exclusive:b,sha256:h}])),anchors:[...ANCHORS].map(([FILE,word])=>({FILE,word:word.toString(16).padStart(8,'0')})),
  positives,boundaries,signed_guard_controls:guardControls,count_reload_controls:reloadControls,assertions,original_model_steps:steps,misaligned_model_accesses:0,
  synthetic_entry_after_unexecuted_callback:true,outer_RX_function_completed:false,return_boundary_FILE:0x8ee050,
  actual_helper_returns_executed:true,unknown_helper_returns_injected:false,backing_memory_mapped:false,MMIO_mapped:false,
  live_pool_equality_proven:false,live_copy_or_lease_proven:false,cache_DMA_visibility_proven:false,RF_proven:false,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Count/Capacity und alle Objekt-/Globalwerte sind synthetisch. Erfolgsarrays exakt Capacity*4 Byte, 0<=Count<Capacity.',
   'Signierte Guardkontrollen mit höchsten Bits stoppen vor Arrays und belegen keine gültigen Livewerte oder Originalfehler.',
   '8EE050 ist die Instruktion nach dem BL, nicht der vollständige äußere RX-Rücklauf. 8EE044 bleibt unausgeführt.',
   'Count-Injektionen sind eigene RAM-Änderungen zwischen getrennten Abschnitten; keine konkurrierende CPU-/DMA-Ausführung oder Originalfehler bewiesen.',
   'MSR ist nur skalar, SYNC/ISYNC nur sequenzielle Beobachtungen; keine IRQ-/Lock-/Cache-/DMA-Semantik.',
   'P+20/P+24 sind erhaltene ungemappte Zahlen, keine Backing-Lebensdauer. Cacheablage ist kein Haltefenster.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const [input,output]=process.argv.slice(2);if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
 if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
 const r=checkCacheReturn(input);if(output!=='-')fs.writeFileSync(output,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,positives:r.positives.length,boundaries:r.boundaries.length,guard_controls:r.signed_guard_controls.length,count_reload_controls:r.count_reload_controls.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
