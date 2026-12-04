/* Zwei getrennte unveränderliche Kopien, keine ABA-/DMA- oder Liveemulation.
 * node check_snapshot_contract_3_308.mjs EIGENES_SNAPSHOT_ELF NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork307} from './verify_preservation_3_308.mjs';
import {loadOwnELF,ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const [input,output]=process.argv.slice(2);
if(process.argv.length!==4||!input||!output)throw Error('EIGENES_SNAPSHOT_ELF NEUER_BELEG erforderlich');
if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork307(root);
const legacy='evidence/offline-tests-3.302.json',elf=loadOwnELF(input,'snapshot',path.join(root,legacy));
const PARSE=elf.symbols.get('nf_rx_snapshot_parse'),COPY=elf.symbols.get('nf_rx_snapshot_copy_prefix');
const A=0x46000001,B=0x47000003,VIEW=0x48000000,VIEW_B=VIEW+0x40,T0=0x49000000,T1=T0+8,SA=0x4a000000,SB=SA+0x10,DST=0x4b000000,COPIED=0x4c000000;
const CPU=0x02010000,N=16,WIRE=128+N;
let assertions=0,steps=0,calls=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
function frame(start){const b=Buffer.alloc(WIRE);b.writeUInt16LE(WIRE,0x60);for(let i=0;i<N;i++)b[128+i]=start+i;return b;}
function struct(ptr,size,base){const b=Buffer.alloc(12);[ptr,size,base].forEach((v,i)=>b.writeUInt32BE(v,i*4));return b;}
function invoke(m,address,args){const r=invokeOwn(m,address,args);steps+=r.steps;calls++;return r;}
function fixture(o={}) {
 const m=ownModelMemory(elf),a=frame(0x10),b=frame(0x80);if(o.changeB)o.changeB(b);
 const aRegion=m.map('immutable-A',A,a.length,'r',a);const bsize=o.snapshotSize??b.length;
 const bRegion=m.map('immutable-B',B,bsize,'r',b.subarray(0,bsize));
 m.map('immutable-A-structure',SA,12,'r',struct(A,a.length,CPU));m.map('immutable-B-structure',SB,12,'r',struct(B,bsize,o.cpuBase??CPU));
 const token=Buffer.alloc(4);token.writeUInt32LE(CPU+0x20000000);m.map('immutable-before-token',T0,4,'r',token);m.map('immutable-after-token',T1,4,'r',token);
 m.map('view-A',VIEW,28,'rw',Buffer.alloc(28,0xa5));m.map('view-B',VIEW_B,28,'rw',Buffer.alloc(28,0xa5));
 const copiedExtent=o.copiedExtent??4;
 m.map('copied-output',COPIED,copiedExtent,'rw',Buffer.alloc(copiedExtent,0xa5));
 const parsed=invoke(m,PARSE,[0x8006,T0,T1,SA,VIEW]);check(parsed.result===0,'Parse A');
 check(JSON.stringify(Array.from({length:7},(_,i)=>m.read32(VIEW+i*4)))===JSON.stringify([0x8006,CPU,0,WIRE,128,N,0]),'Erwartete numerische View');
 if(o.viewField!==undefined)m.write32(VIEW+o.viewField*4,o.viewValue);
 m.regions.find(r=>r.base===VIEW).permissions='r';
 return {m,a,b,aRegion,bRegion,parsed};
}
const positives=[];
for(const which of ['A','B'])for(const capacity of [0,1,N-1,N,N+1]) {
 const f=fixture(),{m}=f;
 const pb=invoke(m,PARSE,[0x8006,T0,T1,SB,VIEW_B]);check(pb.result===0&&Buffer.from(m.readBytes(VIEW,28)).equals(Buffer.from(m.readBytes(VIEW_B,28))),'Gleiche Views, getrennte Arrays');
 if(capacity)m.map('exact-destination',DST,capacity,'rw',Buffer.alloc(capacity,0xa5));
 const destination=capacity?DST:0,r=invoke(m,COPY,[VIEW,which==='A'?SA:SB,destination,capacity,COPIED]),n=Math.min(N,capacity);
 check(r.result===0&&m.read32(COPIED)===n,'Erfolgreicher begrenzter Präfix');
 if(capacity)check(Buffer.from(m.readBytes(DST,capacity)).equals(Buffer.concat([(which==='A'?f.a:f.b).subarray(128,128+n),Buffer.alloc(capacity-n,0xa5)])),'Tatsächliche Quelle und erhaltenes Ende');
 check(Buffer.from(m.readBytes(A,WIRE)).equals(f.a)&&Buffer.from(m.readBytes(B,WIRE)).equals(f.b),'Unveränderte Eingabekopien');
 const copiedBefore=capacity?Buffer.from(m.readBytes(DST,capacity)):null;
 // Ausschließlich nach vollständig beendetem Call: keine gleichzeitige Mutation.
 const sourceRegion=which==='A'?f.aRegion:f.bRegion;sourceRegion.bytes.fill(0x33,128);
 if(capacity)check(sourceRegion.bytes[128]===0x33&&Buffer.from(m.readBytes(DST,capacity)).equals(copiedBefore),'Ziel nach Rückkehr von gewählter Quelle unabhängig');
 positives.push({source:which,capacity,result:r.result,copied:n,complete:n===N,source_arrays_distinct:true,
  views_numerically_equal:true,source_changed_only_after_return:true,source_first_byte_after_change:sourceRegion.bytes[128],
  destination_first_byte_after_source_change:n?m.read8(DST):null,copy_steps:r.steps});
}
const negatives=[];
const errors=[
 {name:'view-profile',viewField:0,viewValue:0,expected:-9},
 {name:'view-CPU-before-base',viewField:1,viewValue:CPU-1,expected:-4},
 {name:'view-buffer-offset',viewField:2,viewValue:1,expected:-9},
 {name:'view-wire-length',viewField:3,viewValue:WIRE+1,expected:-9},
 {name:'view-payload-offset',viewField:4,viewValue:129,expected:-9},
 {name:'view-payload-length',viewField:5,viewValue:N+1,expected:-9},
 {name:'view-marker',viewField:6,viewValue:1,expected:-9},
 {name:'B-other-allowed-marker',changeB:b=>b.writeUInt32BE(0x12345678,0x40),expected:-9},
 {name:'B-special-marker-1',changeB:b=>b.writeUInt32BE(0x0000ecec,0x40),expected:-7},
 {name:'B-special-marker-2',changeB:b=>b.writeUInt32BE(0xecececec,0x40),expected:-7},
 {name:'B-shorter-wire',changeB:b=>b.writeUInt16LE(WIRE-1,0x60),expected:-9},
 {name:'B-below-prefix-length',changeB:b=>b.writeUInt16LE(127,0x60),expected:-6},
 {name:'B-wire-outside-span',changeB:b=>b.writeUInt16LE(WIRE+1,0x60),expected:-5},
 {name:'B-truncated-span',snapshotSize:WIRE-1,expected:-5},
 {name:'B-CPU-base-shift',cpuBase:CPU+1,expected:-4}
];
for(const o of errors) {
 const f=fixture(o),{m}=f;m.map('exact-destination',DST,N,'rw',Buffer.alloc(N,0xa5));
 const r=invoke(m,COPY,[VIEW,SB,DST,N,COPIED]);
 check(r.result===o.expected,'Negativer Vertrag: '+o.name);
 check(m.read32(COPIED)===0xa5a5a5a5&&m.readBytes(DST,N).every(v=>v===0xa5),'Fehler erhält beide Ausgaben');
 negatives.push({name:o.name,result:r.result,outputs_unchanged:true,steps:r.steps});
}
const aliasCases=[];
for(const [name,destination,copied]of [['destination-in-B',B+128,COPIED],['copied-in-view',DST,VIEW],['destination-equals-copied',COPIED,COPIED]]) {
 const f=fixture({copiedExtent:destination===COPIED?N:4}),{m}=f;
 if(destination===DST)m.map('exact-destination',DST,N,'rw',Buffer.alloc(N,0xa5));
 const beforeView=Buffer.from(m.readBytes(VIEW,28)),beforeB=Buffer.from(m.readBytes(B,WIRE));
 const r=invoke(m,COPY,[VIEW,SB,destination,N,copied]);check(r.result===-8,'Ausgabealias abgewiesen');
 check(m.readBytes(COPIED,destination===COPIED?N:4).every(v=>v===0xa5)&&Buffer.from(m.readBytes(VIEW,28)).equals(beforeView)&&Buffer.from(m.readBytes(B,WIRE)).equals(beforeB),'Aliasfehler erhält Eingaben/Zähler/Ziel');
 if(destination===DST)check(m.readBytes(DST,N).every(v=>v===0xa5),'Aliasfehler erhält Ziel');
 aliasCases.push({name,result:r.result,steps:r.steps});
}
if(sha256(fs.readFileSync(input))!==elf.sha256)throw Error('ELF während Prüfung geändert');
const after=verifyWork307(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
if(positives.length!==10||negatives.length!==15||aliasCases.length!==3||assertions!==139||calls!==66||steps!==11477)
 throw Error('Fest gebundener Prüfumfang 3.308 abweichend');
const sources=['src/analysis/check_snapshot_contract_3_308.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/verify_preservation_3_308.mjs',
 'src/analysis/ppc32_integer_model.mjs','src/rx/notfunk_rx_snapshot.c','src/rx/notfunk_rx_snapshot.h'];
const report={ok:true,work_milestone:'3.308',created_utc:new Date().toISOString(),hardware_access:false,
 own_ELF:{suite:'snapshot',bytes:elf.bytes,sha256:elf.sha256,legacy_report:legacy,legacy_report_sha256:sha256(fs.readFileSync(path.join(root,legacy)))},
 own_C_sources_changed:false,C_functions_executed_in_PPC_model:true,native_execution:false,previous_C_selftests_reexecuted:false,
 positive_cases:positives,negative_cases:negatives,alias_cases:aliasCases,assertions,PPC_model_calls:calls,PPC_instruction_steps:steps,
 source_arrays_read_only_during_calls:true,zero_capacity_destination_unmapped:true,exact_source_and_destination_extents:true,
 source_changed_only_after_copy_return:true,all_ABI_checks_passed:true,misaligned_accesses:0,
 view_is_snapshot_identity:false,view_is_generation_token:false,successful_prefix_is_always_complete:false,
 live_lease_or_DMA_RF_proven:false,preservation:after,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Zwei getrennte unveränderliche synthetische Snapshots; keine parallele Mutation, ABA- oder DMA-Zeitfolge.',
  'Die View bindet nur numerische Metadaten; Kopie aus B trotz View aus A ist vertraglich zulässig und kein Parserfehler.',
  'Quelle wird nur nach vollständig beendeter Kopie geändert, um die unabhängige Zielkopie zu prüfen.',
  'Eigener PPC-Ganzzahlinterpreter, keine neue native Ausführung, keine RF-/MPDU-/Lease-/Cache-Semantik.']};
if(output!=='-')fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,positives:positives.length,negatives:negatives.length,aliases:aliasCases.length,assertions,calls,steps,hardware:false}));
