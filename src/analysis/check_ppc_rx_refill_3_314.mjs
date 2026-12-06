/* Voller Original-Nachfüller nur im eigenen RAM-Modell. Free != Done/RF.
 * node check_ppc_rx_refill_3_314.mjs ORIGINAL_PPC NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork313} from './verify_preservation_3_314.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const CB=0x01003000,va=p=>(p+CB)>>>0,P=0x60000000,POOL=0x61000000,ARRAY=0x61100000,STACK=0x62000000,SP=STACK+0x3f00;
const OBJ=0x64000000,H=0x66000000,B=0x67000000,RING=B+0x317c,T=0x68000000,RET=0x70002000,HEADROOM=0x0404fd50;
const RANGES={release_caller:[0x8ee048,0x8ee050,'ebd13873cd42d5489cb9817390a245d34fc47ad09152a918140a859c0ea43f46'],
 release:[0x61d0b0,0x61d54c,'a5f9135f9a29310131e1f6a0cc5c102c23dc112b4c44bf321f1bf83ff95a17cd'],
 refill:[0x924988,0x924b34,'d999407cc57878eea34d841bc033017ecdf9029003ce1c61375c43d9aade50e6'],
 pop:[0x61e010,0x61e1a8,'bad3d0d9ade6f4d00e62dc55900827b0fd81498b7e520dab4afa118742abfe17'],
 stack_reader:[0x408b70,0x408b80,'d9f6b9fb1f54394fa95e8157019d2d7405312da7def11c7833d8211fcc37c85e'],
 retain:[0x2fd268,0x2fd278,'8240110bebfa0e021f5245bfaf5d242d242dc7d84b1da2e59dded026cd59730d']};
const ANCHORS=new Map([[0x924988,0x9421ffc8],[0x924a80,0x7c7f1b79],[0x924a8c,0x901e5be8],[0x924aa0,0x913d000c],
 [0x9249e0,0x93bf0010],[0x9249e8,0x937f01a8],[0x924a04,0x900a0000],[0x924a1c,0x913f0024],
 [0x924a20,0x913d0008],[0x924a28,0x93ebffdc],[0x924a2c,0x93ebffe0],[0x924a30,0x7c0004ac],
 [0x924a34,0x4c00012c],[0x924a64,0x901c0000],[0x924aec,0x939e4be4],[0x924af4,0x2b8000ff],
 [0x924b04,0x913e5c00],[0x924b30,0x4e800020]]);
export function checkRefill(input) {
 const prior=verifyWork313(ROOT),original=fs.readFileSync(input);if(original.length!==44866296||sha256(original)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[k,[a,b,h]]of Object.entries(RANGES))check(sha256(original.subarray(a,b))===h,'Bereich '+k);
 for(const[a,w]of ANCHORS)check(original.readUInt32BE(a)===w,'Anker '+a.toString(16));
 const table=original.subarray(0x04733d74-0x021177a0,0x04733d74-0x021177a0+36);check(sha256(table)==='94717476d3007ad829f525a2cf095e9954889a2f61b8a296e7655bad11ea9791','Standardtabelle');
 function fixture(o={}) {
  const n=o.n??1,m=new Memory();for(const[k,[a,b]]of Object.entries(RANGES))m.map(k,va(a),b-a,'rx',original.subarray(a,b));
  m.map('stack',STACK,0x4000,'rw');m.map('packets',P,0x1000,'rw');m.map('pool',POOL,0x200,'rw',Buffer.alloc(0x200,0xa5));
  m.map('exact-cache-array',ARRAY,n*4,'rw',Buffer.alloc(n*4,0xa5));m.map('object',OBJ,0x600,'rw',Buffer.alloc(0x600,0xa5));
  m.map('host-context',H,0x5c04,'rw',Buffer.alloc(0x5c04,0xa5));m.map('exact-free-ring',RING,0x400,'rw',Buffer.alloc(0x400,0xa5));
  m.map('exact-tracking-list',T,n*16,'rw',Buffer.alloc(n*16,0xa5));
  const gp=Buffer.alloc(4);gp.writeUInt32BE(POOL);m.map('synthetic-pool-global',0x0563f4d8,4,'r',gp);
  const hr=Buffer.alloc(2);hr.writeUInt16BE(o.headroom??132);m.map('synthetic-headroom',HEADROOM,2,'r',hr);
  m.writeBytes(POOL+8,table);m.write32(POOL+4,0xdeadb10b);m.write32(POOL+0xf4,0);m.write32(POOL+0x134,ARRAY);m.write32(POOL+0x138,n);
  m.write32(POOL+0x140,o.cached?n:0);m.write32(POOL+0x14c,0xffffffff);m.write32(POOL+0x150,0);
  m.write32(OBJ+0x16c,POOL);m.write32(OBJ+0x3fc,o.nullResult?1:0);m.write32(OBJ+0x400,0);m.write32(OBJ+0x210,o.adjust??0);
  const seq=o.seq??0,done=o.done??seq;m.write32(H+0x1054,B);m.write32(H+0x1058,OBJ);m.write32(H+0x4be0,o.radioOffset??0);
  m.write32(H+0x4be4,o.cursor??RING+4*(o.index??0));m.write32(H+0x4be8,RING+0x400);m.write32(H+0x5be8,o.noTracking?0:T);
  m.write32(H+0x5bec,seq);m.write32(H+0x5bf0,done);m.write32(H+0x5c00,0xffffffff);
  for(let i=0;i<n;i++) {
   const p=P+i*0x800,base=0x65001000+i*0x1000,d=(base+(o.headroom??132)+(o.radioOffset??0)+0x64)>>>0;
   m.map('own-guard-words-'+i,d-0x24,8,'rw',Buffer.alloc(8,0xa5));
   m.write16(p+0x1c,o.cached?0:1);m.write32(p+0x20,base);m.write32(p+0x24,0x65000080+i*0x1000);m.write32(p+0xb0,POOL);
   for(const at of [0x10,0x34,0x3c,0xa4,0xb8,0xc4,0xc8,0xcc,0x118,0x17c,0x214,0x238])m.write32(p+at,0xabcdef01);
   m.write32(p+0xa8,0x8000);m.write8(p+0x9d,0x7f);m.write16(p+0x1a,0xa55a);m.write16(p+0x4a,0x5aa5);m.write32(p+0x1a8,o.facd?0xfacd1010:0);
   m.write32(T+16*i,i+1<n?T+16*(i+1):0);if(o.cached)m.write32(ARRAY+4*i,p);
  }
  const c=new PPC32ScalarMSR(m,o.msr??0x02009200);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.r[1]=SP;c.r[24]=P;c.r[30]=H;c.cr=0x5a5a5a5a;c.lr=RET;
  const f={m,c,o,n,stores:[],events:[],reads:[],hits:[],visited:[],phase:'',active:false};
  for(const name of ['write8','write16','write32']){const fn=m[name].bind(m);m[name]=(a,v)=>{if(f.active){const s={phase:f.phase,FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(5))/8,value:v>>>0,scalar_MSR:c.scalarMSR};f.stores.push(s);f.events.push({...s,kind:'store'});}return fn(a,v);};}
  for(const name of ['read8','read16','read32']){const fn=m[name].bind(m);m[name]=a=>{if(f.active)f.reads.push({phase:f.phase,FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(4))/8});return fn(a);};}
  return f;
 }
 function snapshot(f) {
  const result={packet:Buffer.from(f.m.readBytes(P,0x1000)),pool:Buffer.from(f.m.readBytes(POOL,0x200)),array:Buffer.from(f.m.readBytes(ARRAY,f.n*4)),
   obj:Buffer.from(f.m.readBytes(OBJ,0x600)),host:Buffer.from(f.m.readBytes(H,0x5c04)),ring:Buffer.from(f.m.readBytes(RING,0x400)),tracking:Buffer.from(f.m.readBytes(T,f.n*16))};
  for(let i=0;i<f.n;i++){const d=f.m.read32(P+i*0x800+0x20)+(f.o.headroom??132)+(f.o.radioOffset??0)+0x64;result['guard'+i]=Buffer.from(f.m.readBytes(d-0x24,8));}return result;
 }
 function verifyBytes(f,w,label){const got=snapshot(f);for(const k of Object.keys(w))check(got[k].equals(w[k]),label+' volle '+k+'-Bytes');}
 function run(f,phase,start,stops) {
  const {c}=f,begin=c.steps;f.phase=phase;c.pc=va(start);f.active=true;
  try {while(!stops.has(c.pc)){
   if(c.steps-begin>=1000)throw Error('Nachfüllerbudget');
   if(phase==='refill'&&c.pc===va(0x924a80)){const p=c.r[3];f.hits.push({packet:p,reference:p?f.m.readBytes(p+0x1c,2).reduce((a,b)=>a*256+b,0):null,
    data_cursor:p?Buffer.from(f.m.readBytes(p+0x24,4)).readUInt32BE():null,data_saved:p?Buffer.from(f.m.readBytes(p+0x34,4)).readUInt32BE():null});}
   if(phase==='refill'&&[va(0x924a30),va(0x924a34)].includes(c.pc))f.events.push({phase,kind:c.pc===va(0x924a30)?'SYNC':'ISYNC',FILE:c.pc-CB});
   f.visited.push({phase,FILE:(c.pc-CB)>>>0});c.step();
  }}finally{f.active=false;}
  const n=c.steps-begin;steps+=n;check(f.m.misalignedCount===0,'Alignment');return n;
 }
 function abi(f,regs,msr,ret){check(f.c.r[1]===SP&&f.c.lr===ret,'SP/LR');check([2,...Array.from({length:19},(_,i)=>i+13)].every(i=>f.c.r[i]===regs[i])&&(f.c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000),'GPR/CR');check(f.c.scalarMSR===msr,'Skalarer MSR');}
 function releaseAll(f){let n=0;for(let i=0;i<f.n;i++) {
  const p=P+0x800*i,w=snapshot(f),at=p-P,regs=Array.from(f.c.r);regs[24]=p;f.c.r[24]=p;const msr=f.c.scalarMSR;
  n+=run(f,'release',0x8ee048,new Set([va(0x8ee050)]));w.packet[at+0x9d]=0;w.packet.writeUInt32BE(0,at+0xa8);
  for(const x of [0x3c,0xc4,0xc8,0xa4,0x44,0x2e4,0xcc,0x118,0x238,0x214])w.packet.writeUInt32BE(0,at+x);for(const x of [0x1a,0x4a,0x1c])w.packet.writeUInt16BE(0,at+x);
  w.array.writeUInt32BE(p,4*i);w.pool.writeUInt32BE(i+1,0x140);verifyBytes(f,w,'Ablage');abi(f,regs,msr,va(0x8ee050));
 }return n;}
 function expectedPop(w,f,p){const at=p-P,base=w.packet.readUInt32BE(at+0x20),d=(base+(f.o.headroom??132))>>>0;
  w.packet.writeUInt16BE(1,at+0x1c);w.packet.writeUInt32BE(d,at+0x34);w.packet.writeUInt32BE(f.o.adjust?(base+f.o.adjust)>>>0:d,at+0x24);
  w.packet.writeUInt32BE(va(0x924a7c),at+0xb8);w.packet.writeUInt32BE(0,at+0x17c);
  w.pool.writeUInt32BE(w.pool.readUInt32BE(0x140)-1,0x140);w.pool.writeUInt32BE((w.pool.readUInt32BE(0x14c)+1)>>>0,0x14c);}
 function success(o) {
  const f=fixture(o),releaseSteps=releaseAll(f),w=snapshot(f),regs=Array.from(f.c.r),msr=f.c.scalarMSR;
  f.c.r[3]=H;f.c.lr=RET;const refillSteps=run(f,'refill',0x924988,new Set([RET]));let index=o.index??0;
  const seq=o.seq??0,done=o.done??seq;
  for(let i=0;i<f.n;i++){
   const p=P+0x800*(f.n-1-i),at=p-P,t=T+16*i,base=w.packet.readUInt32BE(at+0x20),d=(base+(o.headroom??132)+(o.radioOffset??0)+0x64)>>>0,number=(seq+i+1)>>>0;
   expectedPop(w,f,p);w.packet.writeUInt32BE(t,at+0x10);w.packet.writeUInt32BE(0xfacd1010,at+0x1a8);w.packet.writeUInt32BE(d,at+0x24);
   w.tracking.writeUInt32BE(p,16*i+4);w.tracking.writeUInt32BE(d,16*i+8);w.tracking.writeUInt32BE(number,16*i+12);
   w['guard'+(f.n-1-i)].writeUInt32BE(p,0);w['guard'+(f.n-1-i)].writeUInt32BE(p,4);
   const next=(index+1)%256;w.ring.writeUInt32BE(0,4*next);w.ring.writeUInt32LE((d+0x20000000)>>>0,4*index);index=next;
   const hit=f.hits[i];check(hit.packet===p&&hit.reference===1&&hit.data_saved===((base+(o.headroom??132))>>>0)&&hit.data_cursor===(o.adjust?(base+o.adjust)>>>0:hit.data_saved),'Echter Cachehit vor erneuter D-Bildung');
  }
  w.host.writeUInt32BE(0,0x5be8);w.host.writeUInt32BE((seq+f.n)>>>0,0x5bec);w.host.writeUInt32BE(RING+4*index,0x4be4);
  const outstanding=((seq+f.n-done)>>>0),bumped=outstanding>255;if(bumped)w.host.writeUInt32BE(0,0x5c00);
  verifyBytes(f,w,'Nachfüller');abi(f,regs,msr,RET);check(f.hits.length===f.n,'Genau ein Cachehit pro T');
  const pubs=f.events.map((e,i)=>({...e,i})).filter(e=>e.phase==='refill'&&e.kind==='store'&&e.FILE===0x924a64);
  check(pubs.length===f.n,'Genau ein Free-Publish pro T');
  for(let i=0;i<f.n;i++){
   const a=i?pubs[i-1].i+1:0,events=f.events.slice(a,pubs[i].i+1).filter(e=>e.phase==='refill');
   const key=events.filter(e=>e.kind!=='store'||[0x924a04,0x924a28,0x924a2c,0x924a64].includes(e.FILE)).map(e=>e.kind==='store'?e.FILE:e.kind);
   check(JSON.stringify(key)===JSON.stringify([0x924a04,0x924a28,0x924a2c,'SYNC','ISYNC',0x924a64]),'Slotclear/Schutzreferenzen/Barrieren/Publish-Reihenfolge');
   const selected=events.filter(e=>e.kind==='store'&&[0x924a04,0x924a28,0x924a2c,0x924a64].includes(e.FILE));
   const p=f.hits[i].packet,base=w.packet.readUInt32BE(p-P+0x20),d=(base+(o.headroom??132)+(o.radioOffset??0)+0x64)>>>0;
   const encoded=Buffer.alloc(4);encoded.writeUInt32LE((d+0x20000000)>>>0);
   const targets=[RING+4*(((o.index??0)+i+1)%256),d-0x24,d-0x20,RING+4*(((o.index??0)+i)%256)],values=[0,p,p,encoded.readUInt32BE()];
   check(selected.length===4&&selected.every((s,j)=>s.address===targets[j]&&s.value===values[j]&&s.width===4),'Exakte Clear-/Schutz-/LE32-Publishziele und Werte');
  }
  check(f.visited.some(v=>v.phase==='refill'&&v.FILE===0x924b30)&&f.c.barrierObservations.filter(v=>[va(0x924a30),va(0x924a34)].includes(v.PC)).length===2*f.n,'Echter äußerer BLR und ausgeführte Publishbarrieren');
  const refillStores=f.stores.filter(s=>s.phase==='refill'&&!(s.address>=STACK&&s.address+s.width<=STACK+0x4000));
  const allowedFiles=new Set([0x61e168,0x61e17c,0x2fd270,0x61e0b0,0x61e0b4,0x61e108,0x61e0d0,0x61e0d4,0x924a8c,0x924a90,0x924a9c,0x924aa0,0x9249e0,0x9249e8,0x924a04,0x924a1c,0x924a20,0x924a28,0x924a2c,0x924a64,0x924aec,0x924b04]);
  check(refillStores.every(s=>allowedFiles.has(s.FILE)&&s.width===(s.FILE===0x2fd270?2:4)),'Exakte Nichtstackstorestellen und Breiten');
  check(refillStores.filter(s=>s.FILE>=0x924988&&s.FILE<0x924b34).every(s=>s.scalar_MSR===msr),'Alle Nachfüllerstores nach skalarer MSR-Restaurierung');
  check(!f.reads.some(r=>r.phase==='refill'&&r.address>=RING&&r.address<RING+0x400),'Keine Slotfrei-Lesung');
  check(!f.m.regions.some(r=>r.base>=0x80000000),'Kein MMIO gemappt');
  return {inputs:o,release_steps:releaseSteps,refill_steps:refillSteps,cache_hits:f.hits,final_cursor:RING+index*4,final_sequence:(seq+f.n)>>>0,
   outstanding_numeric:outstanding,post_publish_counter_increment:bumped,published_free_slots:pubs.map(e=>({address:e.address,BE_store_value:e.value})),
   final_packet_cursors:Array.from({length:f.n},(_,i)=>f.m.read32(P+0x800*i+0x24))};
 }
 const cases=[];
 for(const n of [1,2])for(const index of [0,254,255])for(const headroom of [0,132])for(const radioOffset of [0,64])for(const adjust of [0,64])for(const msr of [0x02001200,0x02009200])
  cases.push(success({n,index,headroom,radioOffset,adjust,msr,seq:index===255?0xffffffff:0}));
 const thresholds=[];for(const outstanding of [255,256])for(const msr of [0x02001200,0x02009200])thresholds.push(success({n:1,index:0,seq:0xffffffff,done:(-outstanding)>>>0,msr}));
 const boundaries=[];
 for(const mode of ['no-tracking','null-result','FACD'])for(const msr of [0x02001200,0x02009200]){
  const f=fixture({cached:true,noTracking:mode==='no-tracking',nullResult:mode==='null-result',facd:mode==='FACD',msr}),w=snapshot(f),regs=Array.from(f.c.r);
  f.c.r[3]=H;f.c.lr=RET;const stop=mode==='FACD'?va(0x924ab0):RET,n=run(f,'refill',0x924988,new Set([stop]));
  if(mode==='FACD'){expectedPop(w,f,P);w.host.writeUInt32BE(0,0x5be8);w.host.writeUInt32BE(1,0x5bec);w.tracking.writeUInt32BE(P,4);w.tracking.writeUInt32BE(1,12);}
  verifyBytes(f,w,'Grenze');if(stop===RET)abi(f,regs,msr,RET);
  check(!f.stores.some(s=>s.FILE===0x924a64),'Keine Free-Publikation bis Grenze');
  boundaries.push({mode,msr,steps:n,stop_FILE:stop===RET?null:stop-CB,stop_VA:stop,tracking_head:f.m.read32(H+0x5be8),cache_count:f.m.read32(POOL+0x140)});
 }
 const cursorControls=[];
 for(const cursor of [RING-4,RING+0x400,RING+2]){
  const f=fixture({cached:true,cursor});f.c.r[3]=H;f.c.lr=RET;const n=run(f,'refill',0x924988,new Set([va(0x924a04)]));
  const expected=cursor+4<RING+0x400?cursor+4:RING;check(f.c.r[10]===expected,'Nur obere Cursor-Wrapgrenze');
  check(!f.stores.some(s=>s.address>=RING&&s.address<RING+0x400),'Kein Ringstore vor nächstem Slotclear');
  cursorControls.push({cursor,prospective_next_slot:f.c.r[10],steps:n,stop_FILE:0x924a04,ring_store_executed:false,valid_cursor_proven:false,original_bug_proven:false});
 }
 if(sha256(fs.readFileSync(input))!==SHA)throw Error('Original geändert');const after=verifyWork313(ROOT);if(JSON.stringify(after)!==JSON.stringify(prior))throw Error('Basis geändert');
 if(cases.length!==96||thresholds.length!==4||boundaries.length!==6||cursorControls.length!==3||assertions!==4370||steps!==44799)throw Error('Fester Prüfumfang3.314 abweichend');
 const sources=['src/analysis/check_ppc_rx_refill_3_314.mjs','src/analysis/verify_preservation_3_314.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_scalar_msr_3_303.mjs'];
 return {ok:true,work_milestone:'3.314',created_utc:new Date().toISOString(),hardware_access:false,original_PPC_sha256:SHA,original_PPC_bytes:original.length,
  ranges:Object.fromEntries(Object.entries(RANGES).map(([k,[a,b,h]])=>[k,{begin_FILE:a,end_FILE_exclusive:b,sha256:h}])),anchors:[...ANCHORS].map(([FILE,w])=>({FILE,word:w.toString(16).padStart(8,'0')})),
  cases,thresholds,boundaries,cursor_controls:cursorControls,assertions,original_model_steps:steps,misaligned_model_accesses:0,
  complete_refill_function_returned:true,caller_dispatch_after_release_synthetic:true,unknown_helper_returns_injected:false,default_pool_table_injected:true,
  own_guard_words_mapped:true,payload_bytes_mapped:false,MMIO_mapped:false,physical_bus_mapping_proven:false,DMA_visibility_proven:false,
  Free_publication_is_Done_completion:false,RF_reception_proven:false,live_lease_proven:false,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Gültige getrennte P/T/Ring/Schutzwortbereiche und Pool-/Cacheinvarianten sind synthetisch vorgegeben.',
   'D selbst und Payload bleiben ungemappt; nur zwei eigene 32-Bit-Schutzreferenzwörter bei D−24/D−20 sind RAM.',
   'Free-Publikation stellt Speicher bereit; weder Done-Completion, ARM-Konsum, gültiges Frame noch RF folgen daraus.',
   'SYNC/ISYNC und MSR sind sequenzielle/scalare Modellbeobachtungen, keine CPU-Cache-/DMA-/IRQ-/Timingsemantik.',
   'Der optionale FACD-Diagnosezweig stoppt vor924AB0; dessen unbekannte Callees bleiben unbetreten.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [input,output]=process.argv.slice(2);if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
 const r=checkRefill(input);if(output!=='-')fs.writeFileSync(output,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cases:r.cases.length,thresholds:r.thresholds.length,boundaries:r.boundaries.length,cursor_controls:r.cursor_controls.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
