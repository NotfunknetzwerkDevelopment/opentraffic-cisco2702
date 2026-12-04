/* Eigenständig injizierter Done-Eingang, kein Free->Done-/DMA-Nachweis.
 * Originalpräfix endet vor dem BL zum Nachfüller; keine Payload und kein Refill.
 * node check_ppc_done_tracking_3_315.mjs ORIGINAL_PPC NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork314} from './verify_preservation_3_315.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const CB=0x01003000,va=p=>(p+CB)>>>0,P=0x60000000,STACK=0x62000000,SP=STACK+0x3f00,D=0x650010e8,H=0x66000000,B=0x67000000,RING=B+0x357c,C=0x69000000;
const TL=H+0x4bf8,TU=H+0x5bd8,STOP=va(0x92a274);
const RANGES={consumer_prefix:[0x929bcc,0x929cbc,'e25fce3c9ebd5fd0a63305b0e296346e330cbd1dea073791a3f43674ee304871'],
 tracking_return:[0x92a1f0,0x92a274,'647812b3511f460c94e44a718b137e1380ccd61d170c2e6c5cefd0b5be4afaf4']};
const ANCHORS=new Map([[0x929bcc,0x9421ff90],[0x929c18,0x80dc4bf0],[0x929c58,0x3fcbe000],[0x929c7c,0x91660000],
 [0x929c94,0x90bc4bf0],[0x929ca4,0x83feffe0],[0x92a1f0,0x82feffdc],[0x92a208,0x901effe0],
 [0x92a218,0x381c5bd8],[0x92a228,0x917f01a8],[0x92a230,0x901f0010],[0x92a250,0x913c5bf8],
 [0x92a258,0x901c5bf0],[0x92a260,0x93dc5bf4],[0x92a264,0x917d0004],[0x92a26c,0x901d0000],[0x92a270,0x93bc5be8]]);
export function checkDoneTracking(input) {
 const prior=verifyWork314(ROOT),original=fs.readFileSync(input);if(original.length!==44866296||sha256(original)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[k,[a,b,h]]of Object.entries(RANGES))check(sha256(original.subarray(a,b))===h,'Bereich '+k);
 for(const[a,w]of ANCHORS)check(original.readUInt32BE(a)===w,'Anker '+a.toString(16));
 function fixture(o={}) {
  const m=new Memory();for(const[k,[a,b]]of Object.entries(RANGES))m.map(k,va(a),b-a,'rx',original.subarray(a,b));
  m.map('own-stack',STACK,0x4000,'rw');m.map('own-packet',P,0x500,'rw',Buffer.alloc(0x500,0xa5));
  m.map('own-host-and-tracking',H,0x5c04,'rw',Buffer.alloc(0x5c04,0xa5));m.map('exact-done-ring',RING,0x400,'rw',Buffer.alloc(0x400,0xa5));
  m.map('own-two-guard-words',D-0x24,8,'rw');
  const arg=Buffer.alloc(32);arg.writeUInt32BE(0x6a000000,0x18);arg.writeUInt32BE(H,0x1c);m.map('synthetic-consumer-input',C,32,'r',arg);
  const globals=new Map([[0x0563f040,o.lowerD??0x65000000],[0x0563f028,o.upperD??0x65002000],[0x0563ef44,o.lowerP??0x59000000]]);
  for(const[a,v]of globals){const b=Buffer.alloc(4);b.writeUInt32BE(v);m.map('synthetic-bound-'+a.toString(16),a,4,'r',b);}
  const t=o.tracking??TL+16*(o.trackingIndex??0),seq=o.lastSequence??0,number=o.trackingSequence??((seq+(o.gap?3:1))>>>0);
  const oldHead=o.nonemptyFreeHead?TL+16*(((o.trackingIndex??0)+1)%255):0,index=o.index??0;
  m.write32(H+0x1054,B);m.write32(H+0x4bf0,RING+4*index);m.write32(H+0x4bf4,RING+0x400);m.write32(H+0x5be8,oldHead);
  m.write32(H+0x5bf0,seq);m.write32(H+0x5bf4,0xabcdef01);m.write32(H+0x5bf8,0xffffffff);
  m.write16(P+0x1c,1);m.write32(P+0x10,t);m.write32(P+0x1a8,0xfacd1010);m.write32(P+0x20,0x65001000);m.write32(P+0x24,D);m.write32(P+0x34,0x65001084);
  if(t>=TL&&t+16<=H+0x5be8){m.write32(t,0xabcdef01);m.write32(t+4,o.wrongTrackingPair?P+0x1000:P);m.write32(t+8,o.wrongTrackingPair?D+4:D);m.write32(t+12,number);}
  m.write32(D-0x24,o.firstGuard??o.backref??P);m.write32(D-0x20,o.backref??P);
  const token=Buffer.alloc(4);token.writeUInt32LE(o.empty?0:(D+0x20000000)>>>0);m.writeBytes(RING+4*index,token);
  const c=new PPC32ScalarMSR(m,o.msr??0x02009200);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.r[1]=SP;c.r[3]=C;c.r[4]=0x6b000000;c.lr=0x70002000;c.cr=0x5a5a5a5a;c.pc=va(0x929bcc);
  const f={m,c,o,t,number,oldHead,index,stores:[],reads:[],visited:[],active:false};
  for(const name of ['write8','write16','write32']){const fn=m[name].bind(m);m[name]=(a,v)=>{if(f.active)f.stores.push({FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(5))/8,value:v>>>0});return fn(a,v);};}
  for(const name of ['read8','read16','read32']){const fn=m[name].bind(m);m[name]=a=>{if(f.active)f.reads.push({FILE:(c.pc-CB)>>>0,address:a>>>0,width:Number(name.slice(4))/8});return fn(a);};}
  return f;
 }
 function snapshot(f){return {packet:Buffer.from(f.m.readBytes(P,0x500)),host:Buffer.from(f.m.readBytes(H,0x5c04)),ring:Buffer.from(f.m.readBytes(RING,0x400)),guards:Buffer.from(f.m.readBytes(D-0x24,8))};}
 function verify(f,w){const actual=snapshot(f);for(const k of Object.keys(w))check(actual[k].equals(w[k]),'Vollständige '+k+'-Bytes');}
 function run(f,stop){f.active=true;try{while(f.c.pc!==stop){if(f.c.steps>=200)throw Error('Consumerpräfixbudget');f.visited.push(f.c.pc-CB);f.c.step();}}finally{f.active=false;}
  steps+=f.c.steps;check(!f.visited.includes(stop-CB),'Stopp vor erster Zielinstruktion');check(f.m.misalignedCount===0,'Alignment');return f.c.steps;}
 function expected(f,w,stage) {
  if(stage>=1){w.ring.writeUInt32BE(0,4*f.index);w.host.writeUInt32BE(RING+4*((f.index+1)%256),0x4bf0);}
  if(stage>=2)w.guards.writeUInt32BE(0xfeedbac2,4);
  if(stage>=3){w.packet.writeUInt32BE(0,0x1a8);w.packet.writeUInt32BE(0xfeedbac1,0x10);
   if(f.number!==(((f.o.lastSequence??0)+1)>>>0))w.host.writeUInt32BE(0,0x5bf8);
   w.host.writeUInt32BE(f.number,0x5bf0);w.host.writeUInt32BE(D,0x5bf4);w.host.writeUInt32BE(0,f.t-H+4);w.host.writeUInt32BE(f.oldHead,f.t-H);w.host.writeUInt32BE(f.t,0x5be8);}
 }
 function successful(o,corrupt=false) {
  const f=fixture(o),w=snapshot(f),n=run(f,STOP);expected(f,w,3);verify(f,w);
  check(f.c.r[3]===H&&f.c.r[1]===SP-0x70,'Argument H vor nicht ausgeführtem BL, Consumerframe bleibt aktiv');
  check(f.c.scalarMSR===(o.msr??0x02009200)&&f.c.msrTransfers.length===0&&f.c.barrierObservations.length===0,'Keine MSR-/Barrierensemantik ergänzt');
  const trace=f.stores.filter(s=>!(s.address>=STACK&&s.address+s.width<=STACK+0x4000)),gap=f.number!==(((o.lastSequence??0)+1)>>>0);
  const files=[0x929c7c,0x929c94,0x92a208,0x92a228,0x92a230,...(gap?[0x92a250]:[]),0x92a258,0x92a260,0x92a264,0x92a26c,0x92a270];
  const addresses=[RING+4*f.index,H+0x4bf0,D-0x20,P+0x1a8,P+0x10,...(gap?[H+0x5bf8]:[]),H+0x5bf0,H+0x5bf4,f.t+4,f.t,H+0x5be8];
  const values=[0,RING+4*((f.index+1)%256),0xfeedbac2,0,0xfeedbac1,...(gap?[0]:[]),f.number,D,0,f.oldHead,f.t];
  check(trace.length===files.length&&trace.every((s,i)=>s.FILE===files[i]&&s.address===addresses[i]&&s.value===values[i]&&s.width===4),'Exakte Consumerstorefolge/Adressen/Werte/Breiten');
  check(!f.reads.some(r=>[P+0x1c,f.t+4,f.t+8].includes(r.address)),'Keine Referenz-/T-Paarvalidierung im direkten Präfix');
  check(f.m.read16(P+0x1c)===1&&f.m.read32(P+0x24)===D&&f.m.read32(P+0x34)===0x65001084,'Ref und P24/P34 bleiben in diesem Präfix erhalten');
  return {inputs:o,steps:n,stop_FILE:0x92a274,tracking:f.t,final_sequence:f.number,sequence_gap_counter_increment:gap,
   packet_reference:1,next_done_cursor:RING+4*((f.index+1)%256),nonstack_stores:trace,valid_tracking_state_proven:!corrupt?null:false};
 }
 const cases=[];
 for(const index of [0,255])for(const trackingIndex of [0,127,254])for(const lastSequence of [0,0xffffffff])for(const gap of [false,true])for(const nonemptyFreeHead of [false,true])for(const msr of [0x02001200,0x02009200])
  cases.push(successful({index,trackingIndex,lastSequence,gap,nonemptyFreeHead,msr}));
 const boundaries=[];
 const modes=[['empty',{empty:true},0x929fbc,0],['D-below-lower',{lowerD:D+4},0x929ffc,0],['D-at-upper',{upperD:D},0x929ffc,0],
  ['P-below-lower',{lowerP:P+4},0x929cbc,1],['P-at-upper',{backref:0x65000000},0x929cbc,1],['guard-mismatch',{firstGuard:P+0x1000},0x929cbc,1],
  ['T-below-lower',{tracking:TL-16},0x92a4d4,2],['T-above-upper',{tracking:TU+16},0x92a4d4,2]];
 for(const[name,o,stop,stage]of modes)for(const msr of [0x02001200,0x02009200]){
  const f=fixture({...o,msr}),w=snapshot(f),n=run(f,va(stop));expected(f,w,stage);verify(f,w);
  check(f.m.read16(P+0x1c)===1,'Referenz vor Fehlergrenze erhalten');
  boundaries.push({name,inputs:o,msr,steps:n,stop_FILE:stop,done_slot_cleared:stage>=1,guard_marker_written:stage>=2,tracking_returned:false});
 }
 const corruptControls=[successful({tracking:TL+4},true),successful({wrongTrackingPair:true},true)];
 if(sha256(fs.readFileSync(input))!==SHA)throw Error('Original geändert');const after=verifyWork314(ROOT);if(JSON.stringify(prior)!==JSON.stringify(after))throw Error('Basis geändert');
 if(cases.length!==96||boundaries.length!==16||corruptControls.length!==2||assertions!==1209||steps!==9646)throw Error('Fester Prüfumfang 3.315 abweichend');
 const sources=['src/analysis/check_ppc_done_tracking_3_315.mjs','src/analysis/verify_preservation_3_315.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_scalar_msr_3_303.mjs'];
 return {ok:true,work_milestone:'3.315',created_utc:new Date().toISOString(),hardware_access:false,original_PPC_sha256:SHA,original_PPC_bytes:original.length,
  ranges:Object.fromEntries(Object.entries(RANGES).map(([k,[a,b,h]])=>[k,{begin_FILE:a,end_FILE_exclusive:b,sha256:h}])),anchors:[...ANCHORS].map(([FILE,w])=>({FILE,word:w.toString(16).padStart(8,'0')})),
  cases,boundaries,corrupt_controls:corruptControls,assertions,original_model_steps:steps,misaligned_model_accesses:0,
  independent_synthetic_Done_token:true,Done_producer_or_Free_to_Done_executed:false,full_consumer_completed:false,refill_BL_executed:false,transport_header_or_payload_mapped:false,
  own_guard_bytes:8,tracking_bounds_inclusive:[TL,TU],nominal_tracking_positions:255,Done_ring_slots:256,tracking_stride_validation_proven:false,
  live_lease_proven:false,DMA_completion_proven:false,RF_proven:false,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Done-Token, Guardwörter und Paket-/H-Metadaten sind eigenständige synthetische Vorgaben, keine Hardwarecompletion aus Free3.314.',
   'Stop vor BL92A274: kein Nachfülleraufruf, Consumerabschluss oder Header-/Payloaddecode. Consumerstack bleibt aktiv.',
   'Slotclear/Cursor geschehen vor Schutzprüfungen; FEEDBAC2 wird vor T-Guard geschrieben. Fehler sind nicht pauschal unverändert.',
   'T-Rückgabe bei Ref1 ist keine P-/D-Freigabe, Generation oder Live-Lease. T-Bereich ist nur numerisch inklusive.',
   'MSR/Barrieren/CPU-Cache/DMA/IRQ/Timing/RF werden nicht physisch modelliert; P24/P34-Erhalt gilt nur für den ausgeführten Präfix.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[input,output]=process.argv.slice(2);if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
 const r=checkDoneTracking(input);if(output!=='-')fs.writeFileSync(output,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cases:r.cases.length,boundaries:r.boundaries.length,corrupt_controls:r.corrupt_controls.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
