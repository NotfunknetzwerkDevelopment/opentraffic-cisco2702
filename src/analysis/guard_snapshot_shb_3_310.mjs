/* Exakte RO-Eingaben/Ergebnisgrenzen und mathematische Aliasproben, nur RAM. */
import {crc32} from 'node:zlib';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const DATA=0x46000001,S=0x47000000,REQ=0x48000000,T0=0x49000000,T1=T0+16,SCRATCH=0x4a000000,OUT=0x4b000000,CPU=0x02010000;
export function guardSnapshotSHB(elf) {
 const entry=elf.symbols.get('nf_snapshot_shb_decode');if(!entry)throw Error('Neues Wrappersymbol fehlt');
 let assertions=0,steps=0;const cases=[];const check=(v,m)=>{assertions++;if(!v)throw Error('Wrapperguard: '+m);};
 function fixture(o={}) {
  const qos=!!o.qos,fcs=o.fcs??true,t=o.t??2,offset=o.offset??0,h=qos?26:24,g=Buffer.alloc(50);
  g.set([0x11,0,0x0d,1,t<<4,0x50,0xa5,0x80,0,10,1,0]);for(let i=12;i<36;i++)g[i]=(3*i+7)&255;
  g.writeUInt32BE(0x12345678,36);g.writeUInt16BE(0x1234,40);g.writeUInt16BE(0x5678,42);
  g.set([0xa1,0xb2,0xc3,0xd4,0xe5,0xf6],44);if(o.secured)g[0]=0x12;if(o.badGN)g[9]=11;
  let p=Buffer.alloc(h+8+g.length+(fcs?4:0));p[0]=qos?0x88:8;if(qos)p[24]=7;
  p.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);p.set(g,h+8);
  if(fcs)p.writeUInt32LE(crc32(p.subarray(0,-4)),p.length-4);if(o.badFCS)p[p.length-1]^=1;
  if(o.emptyPayload)p=Buffer.alloc(0);const n=p.length,wire=128+n;
  const raw=Buffer.alloc(offset+wire);raw.writeUInt16LE(wire,offset+0x60);p.copy(raw,offset+128);
  if(o.marker)raw.writeUInt32BE(o.marker,offset+0x40);const data=o.truncated?raw.subarray(0,-1):raw;
  const boundary=Math.ceil(n/4)*4;
  const cap=o.cap??(o.tailOut?'alias'===o.tailOut?boundary+1:boundary:o.tailToken?boundary+1:n+(offset?1:0)||1);
  const outPointer=o.outPointer??(o.tailOut?SCRATCH+boundary:OUT),afterPointer=o.sameTokens?T0:o.tailToken?SCRATCH+boundary:T1;
  const scratchPointer=o.scratchPointer??SCRATCH,m=ownModelMemory(elf);
  m.map('immutable-source',DATA,data.length,'r',data);
  const source=Buffer.alloc(12);[o.nullBytes?0:DATA,data.length,CPU].forEach((v,i)=>source.writeUInt32BE(v,4*i));m.map('immutable-source-structure',S,12,'r',source);
  const token=Buffer.alloc(4),after=Buffer.alloc(4);token.writeUInt32LE(o.emptySlot?0:0x22010000+offset);token.copy(after);if(o.unstable)after[0]^=4;
  m.map('immutable-before-token',T0,4,'r',token);if(afterPointer!==T0)m.map('immutable-after-token',afterPointer,4,'r',after);
  const scratchMapped=o.tailOut||o.tailToken?boundary:cap;
  if(scratchMapped)m.map('scratch',SCRATCH,scratchMapped,'rw',Buffer.alloc(scratchMapped,0xa5));
  // Bei Aliasproben bleiben nur die echten Eingaberegionen gemappt; ein Write wäre ein Guardfehler.
  if(outPointer===OUT||o.tailOut)m.map('exact-result',outPointer,128,'rw',o.oldOutput??Buffer.alloc(128,0xa5));
  const req=Buffer.alloc(32);[o.profile??0x8006,o.kind??1,o.format??(fcs?1:2),o.nullBefore?0:T0,o.nullAfter?0:afterPointer,
   o.nullSnapshot?0:S,scratchPointer,cap].forEach((v,i)=>req.writeUInt32BE(v,4*i));m.map('immutable-request',REQ,32,'r',req);
  const before=m.regions.filter(r=>r.name!=='synthetic-stack').map(r=>[r,Buffer.from(r.bytes)]);
  return {m,p,n,cap,offset,qos,fcs,t,data,outPointer,scratchPointer,before};
 }
 function one(name,o,expected,copyDone=false) {
  const f=fixture(o),outBefore=f.m.regions.find(r=>r.name==='exact-result');
  const resultBefore=outBefore?Buffer.from(outBefore.bytes):null;
  const r=invokeOwn(f.m,entry,[o.nullRequest?0:REQ,f.outPointer]);steps+=r.steps;
  check(r.result===expected,name+' Status');
  const changed=f.before.filter(([region,b])=>!Buffer.from(region.bytes).equals(b));
  if(expected===0) {
   const values=Array.from({length:32},(_,i)=>f.m.read32(f.outPointer+4*i)),app=(f.qos?34:32)+44;
   const wanted=[0x8006,CPU+f.offset,f.offset,128+f.n,128+f.offset,f.n,0,f.fcs?1:2,f.qos?0x88:8,f.qos?26:24,
    f.qos?34:32,50,0x8947,f.qos?7:16,f.fcs?1:0,1,3000,1,1,0xa5,1,f.t,12,0x12345678,40,10,0x1234,
    f.t===1?0x5678:0,f.t===2?0x5678:0,44,6,app];
   check(JSON.stringify(values)===JSON.stringify(wanted),name+' alle32 Ergebnisfelder');
   check(Buffer.from(f.m.readBytes(SCRATCH,f.n)).equals(f.p),name+' vollständige Scratchkopie');
   check(f.m.readBytes(SCRATCH+f.n,(outBefore?.base===SCRATCH+Math.ceil(f.n/4)*4?Math.ceil(f.n/4)*4:f.cap)-f.n).every(v=>v===0xa5),name+' Reservebytes');
   check(Buffer.from(f.m.readBytes(SCRATCH+app,6)).equals(Buffer.from(f.m.readBytes(DATA+f.offset+128+app,6))),name+' Appbezug');
   check(changed.every(([region])=>['scratch','exact-result'].includes(region.name)),name+' nur Zielbereiche geändert');
  } else {
   if(resultBefore)check(Buffer.from(outBefore.bytes).equals(resultBefore),name+' gesamtes Ergebnis erhalten');
   if(copyDone){check(Buffer.from(f.m.readBytes(SCRATCH,f.n)).equals(f.p),name+' Copy vor Decodefehler');check(changed.every(([region])=>region.name==='scratch'),name+' nur Scratch geändert');}
   else check(changed.length===0,name+' alle gemappten Nichtstackbytes erhalten');
  }
  const record={name,result:r.result,steps:r.steps,qos:f.qos,with_FCS:f.fcs,transport:f.t,payload_length:f.n,
   source_offset:f.offset,scratch_capacity:f.cap,output_pointer:f.outPointer,
   alias_probe:expected===-403,copy_before_late_failure:copyDone};cases.push(record);
  return expected===0?Buffer.from(f.m.readBytes(f.outPointer,128)):null;
 }
 let oldOutput;
 for(const qos of [false,true])for(const fcs of [false,true])for(const t of [1,2])for(const offset of [0,7])
  oldOutput=one('MPDU/FCS/BTP/Offset',{qos,fcs,t,offset},0);
 const errors=[
  ['NULL-request',{nullRequest:true},-400],['NULL-out',{outPointer:0},-400],['NULL-scratch',{scratchPointer:0},-400],
  ['NULL-scratch-cap0',{scratchPointer:0,cap:0},-400],['NULL-before',{nullBefore:true},-400],['NULL-after',{nullAfter:true},-400],
  ['NULL-snapshot',{nullSnapshot:true},-400],['NULL-bytes',{nullBytes:true},-400],['kind0',{kind:0},-401],
  ['format0',{format:0},-201],['profile0',{profile:0},-2],['empty-slot',{emptySlot:true},1],['unstable',{unstable:true},-3],
  ['special-marker1',{marker:0x0000ecec},-7],['special-marker2',{marker:0xecececec},-7],['truncated',{truncated:true},-5],
  ['capacity0',{cap:0},-402],['capacity-N-minus1',{cap:85},-402],['empty-payload',{emptyPayload:true,cap:1},-202],
  ['FCS-error',{badFCS:true},-206,true],['secured-valid-FCS',{secured:true},-303,true],['GN-length',{badGN:true},-307,true],
  ['with-FCS-declared-without',{format:2},-307,true],['without-FCS-declared-with',{fcs:false,format:1},-206,true],
  ['old-success-after-failure',{secured:true,oldOutput},-303,true]
 ];
 for(const[name,o,status,copied]of errors)one(name,o,status,!!copied);
 // Teilueberlappung von beiden Seiten; die Aliasspannen sind absichtlich keine gueltigen Normalziele.
 for(const[name,start,length]of [['request',REQ,32],['snapshot-struct',S,12],['source-bytes',DATA,214],['before',T0,4],['after',T1,4],['out',OUT,128]])
  for(const delta of [0,length-1,-85])one('scratch-alias-'+name+'-'+delta,{scratchPointer:(start+delta)>>>0},-403);
 for(const[name,start,length]of [['request',REQ,32],['snapshot-struct',S,12],['source-bytes',DATA+3,212],['before',T0,4],['after',T1,4],['scratch',SCRATCH,86]])
  for(const delta of new Set([0,(length-1)&~3,-124]))one('out-alias-'+name+'-'+delta,{outPointer:(start+delta)>>>0},-403);
 one('identical-input-tokens',{sameTokens:true},0);
 one('adjacent-scratch-out',{tailOut:'adjacent'},0);
 one('tail-only-scratch-out-alias',{tailOut:'alias'},-403);
 one('tail-only-scratch-token-alias',{tailToken:true},-403);
 if(cases.length!==79||assertions!==280||steps!==99544)throw Error('Fest gebundener Wrapperguard-Umfang abweichend');
 return {cases:cases.length,assertions,PPC_instruction_steps:steps,records:cases,
  exact_normal_output_bytes:128,normal_sources_and_requests_read_only:true,source_buffers_may_be_odd:true,
  mathematical_alias_probes_may_point_into_RO_or_unmapped_regions:true,engine_changed:false,misaligned_accesses:0};
}
