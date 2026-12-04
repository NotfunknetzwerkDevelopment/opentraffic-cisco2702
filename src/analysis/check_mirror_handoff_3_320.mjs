/* Getrennte Originalfragmente; eigene Mirrorbytes, keine Hardware.
 * node check_mirror_handoff_3_320.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';import {A32BlockIA,blockControls} from './a32_block_ia_3_320.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {verifyWork319} from './verify_preservation_3_320.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),X=0xd3555a10,M=0xd35a1e88,K=0xd34f1aac,READY=X+0x82,OBJ=0xd35e9eb0,SP=0x51000f00;
const RANGES={producer:[0xd302da4c,0xd302da70,'ad7206863ed0691af87dc67af56b69858188b04091d1f7c54e01afe8211ea4b8'],
 prefix:[0xd302e9ec,0xd302ea04,'ffb4b011a0db9d2492723bb9ea77b8a1108ac244f3a6299eeddaf891735bc1b6'],
 wait_setup:[0xd302ea1c,0xd302ea54,'4434c21ce3495fa77e1c9969a1cd7e798c0dfb7337460059c9855028034abfe2'],
 ready:[0xd302ea70,0xd302ea8c,'73621e63d4f82c1a6607c8a2d169d3f3ea7e0a635b6eac5538e55f254cfe5bcf'],
 copy:[0xd302ea90,0xd302eac4,'66e6b30826351e371cfa7af17198d3f7347729924738c15337bc8cf3c2053baa']};
class AccessMemory extends A32Memory {
 constructor(){super();this.accesses=[];this.record=false;}
 read32(a){const v=super.read32(a);if(this.record)this.accesses.push({op:'r32',address:a,PC:this.currentPC});return v;}
 write32(a,v){super.write32(a,v);if(this.record)this.accesses.push({op:'w32',address:a,PC:this.currentPC});}
 write8(a,v){super.write8(a,v);if(this.record)this.accesses.push({op:'w8',address:a,PC:this.currentPC});}
}
export function checkMirror(file) {
 const before=verifyWork319(ROOT),im=loadOriginalARM(file),controls=blockControls();let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};for(const [a,b,h] of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd302da58,0xe5c32082],[0xd302da64,0xe3063bed],[0xd302da6c,0xe12fff33],
  [0xd302ea1c,0xe3090eb0],[0xd302ea20,0xe34d035e],[0xd302ea28,0xe3063ba5],[0xd302ea30,0xe12fff33],[0xd302ea50,0xe12fff34],
  [0xd302ea70,0xe5db3082],[0xd302ea94,0xe5cb3082],[0xd302eaac,0xe8be000f],[0xd302eab0,0xe8ac000f],
  [0xd302eab4,0xe8be000f],[0xd302eab8,0xe8ac000f],[0xd302eabc,0xe89e0003],[0xd302eac0,0xe88c0003]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 function fixture(seed,oldReady=0,mutable=false) {
  const m=new AccessMemory();for(const [name,[a,b]] of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  const original=Buffer.from(Array.from({length:40},(_,i)=>(seed+17*i+((i*i)>>>2))&255));m.map('synthetic-M',M,40,mutable?'rw':'r',original);
  const x=Buffer.alloc(0x90,0xa5);x[0x82]=oldReady;m.map('synthetic-X',X,x.length,'rw',x);m.map('synthetic-K-and-neighbours',K-8,56,'rw',Buffer.alloc(56,0x5a));
  m.map('synthetic-stack',0x51000000,0x1000,'rw',Buffer.alloc(0x1000,0x6b));return {m,original,x,mutable};
 }
 const cpu=f=>{const c=new A32BlockIA(f.m);c.r[13]=SP;return c;};
 function run(c,stops,budget=80){const start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget');c.step();}const n=c.steps-start;steps+=n;return n;}
 function producer(f) {
  const c=cpu(f);c.pc=0xd302da4c;const n=run(c,[0xd302da6c]);const want=Buffer.from(f.x);want[0x82]=1;
  check(Buffer.from(f.m.readBytes(X,0x90)).equals(want),'Exakte Ready-Vorwirkung');check(c.r[0]===OBJ&&c.r[3]===0x26bed,'Producerargument vor Thumb');
  return {steps:n,stop:c.pc,notification_completed:false};
 }
 function prefix(f) {
  const c=cpu(f);c.pc=0xd302e9ec;const n=run(c,[0xd302ea04]);
  check(c.r[11]===X&&f.m.read32(SP)===0x4c478,'Echter Präfix bildet X und Stackoffset');return {c,steps:n};
 }
 function ready(f,c) {
  const value=f.m.read8(READY);c.pc=0xd302ea70;const n=run(c,[0xd302f0dc,0xd302ea88]);
  check(c.pc===(value===0?0xd302f0dc:0xd302ea88),'Readygate');if(value)check(c.r[0]===0x80&&c.r[3]===0xc8,'CPSR-Helfergrenze');
  check(f.m.read8(READY)===value&&Buffer.from(f.m.readBytes(K-8,56)).equals(Buffer.alloc(56,0x5a)),'Gate kopiert/löscht keine Daten');
  return {ready:value,steps:n,stop:c.pc,CPSR_or_wait_executed:false};
 }
 const readyCases=[];for(const value of [0,1,2,128,255]){const f=fixture(1,value),p=prefix(f);readyCases.push({prefix_steps:p.steps,...ready(f,p.c)});}
 const waitArguments=[];
 for(const [entry,stop,argument] of [[0xd302ea1c,0xd302ea30,0x13],[0xd302ea34,0xd302ea50,0]]) {
  const f=fixture(1),c=cpu(f);c.pc=entry;const n=run(c,[stop]);
  check(c.r[0]===OBJ&&c.r[1]===argument&&c.r[entry===0xd302ea1c?3:4]===0x26ba5,'Originale Waitargumente vor Thumb-BLX');
  waitArguments.push({entry,steps:n,stop,argument0:c.r[0],argument1:c.r[1],target:0x26ba5,Thumb_executed:false});
 }
 function copyContext(f) {
  // Neuer Kontext nach unbetretenem C8; keine Helferrückkehr oder Sperrwirkung injiziert.
  const c=cpu(f);c.pc=0xd302ea90;c.r[11]=X;c.N=true;c.C=true;c.V=true;f.m.accesses=[];f.m.record=true;return c;
 }
 function verifyCopy(f,c,expected,afterSource=f.original) {
  const want=Buffer.alloc(56,0x5a);expected.copy(want,8);
  check(Buffer.from(f.m.readBytes(K-8,56)).equals(want),'Exakte40Zielbytes mit acht Nachbarn je Seite');
  check(Buffer.from(f.m.readBytes(M,40)).equals(afterSource),'Quellbytes am Ende');
  const wantX=Buffer.from(f.x);wantX[0x82]=0;check(Buffer.from(f.m.readBytes(X,0x90)).equals(wantX),'Nur Ready wurde gelöscht');
  check(c.r[14]===M+32&&c.r[12]===K+32&&c.r[4]===K&&c.r[13]===SP,'Letzte acht Bytes ohne Writeback');
  check(c.r[0]===expected.readUInt32LE(32)&&c.r[1]===expected.readUInt32LE(36),'Letzte Nutzregister');
  check(c.N&&!c.Z&&c.C&&c.V&&f.m.misalignedCount===0,'Flags/Alignment');
  const reads=f.m.accesses.filter(a=>a.op==='r32'&&a.address>=M&&a.address<M+40),writes=f.m.accesses.filter(a=>a.op==='w32'&&a.address>=K&&a.address<K+40),clear=f.m.accesses.findIndex(a=>a.op==='w8'&&a.address===READY);
  check(reads.length===10&&reads.every((a,i)=>a.address===M+i*4)&&writes.length===10&&writes.every((a,i)=>a.address===K+i*4),'Zehn ursprüngliche Modellwortzugriffe je Seite');
  check(clear>=0&&clear<f.m.accesses.findIndex(a=>a.op==='r32'&&a.address===M),'Ready vor erstem Quellread gelöscht');
  check(c.pc===0xd302eac4,'Kopiergrenze');
 }
 const copies=[];
 for(const seed of [0,1,0x55,0xaa,0x7f,0x80,0xfe,0xff])for(const oldReady of [0,255]) {
  const f=fixture(seed,oldReady),p=producer(f),pr=prefix(f),g=ready(f,pr.c),c=copyContext(f),n=run(c,[0xd302eac4]);
  verifyCopy(f,c,f.original);copies.push({seed,old_ready:oldReady,producer:p,prefix_steps:pr.steps,ready_probe:g,copy_steps:n,stop:c.pc,source_read_only:true,bytes_copied:40,final_pointer_delta:32});
 }
 const injected=[];
 for(const [at,captured] of [[0xd302eab0,16],[0xd302eab4,16],[0xd302eab8,32],[0xd302eabc,32],[0xd302eac0,40]]) {
  const f=fixture(11,1,true),pr=prefix(f),c=copyContext(f),n1=run(c,[at]);
  const newer=Buffer.from(f.original.map(x=>x^0xff));f.m.writeBytes(M,newer);const n2=run(c,[0xd302eac4]);
  const expected=Buffer.concat([f.original.subarray(0,captured),newer.subarray(captured)]);verifyCopy(f,c,expected,newer);
  injected.push({injection_PC:at,prefix_steps:pr.steps,copy_steps:n1+n2,already_loaded_source_bytes:captured,
   expected_old_prefix:captured,expected_new_suffix:40-captured,explicit_sequential_source_change:true,real_concurrency_or_race_proven:false});
 }
 const absent=[];for(const a of [READY,M,K,OBJ]){let missing=false;try{im.read(a,1);}catch(e){if(e.message!=='ARM-Sparsemap-Loch')throw e;missing=true;}check(missing,'Kein erfundener Datei-Globalwert');absent.push(a);}
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');const after=verifyWork319(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');
 check(copies.length===16&&readyCases.length===5&&injected.length===5,'Fester Fallumfang');
 if(assertions!==339||steps!==692||waitArguments.length!==2)throw Error('Fester Gesamtumfang 3.320 abweichend');
 const sources=['src/analysis/check_mirror_handoff_3_320.mjs','src/analysis/a32_block_ia_3_320.mjs','src/analysis/verify_preservation_3_320.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.320',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,original_ARM_sha256:im.source_sha256,record_summary:im.summary,
  ranges:RANGES,anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),X,M,K,ready:READY,notification_argument:OBJ,
  ready_cases:readyCases,wait_argument_probes:waitArguments,copy_cases:copies,sequential_source_changes:injected,IA_extension_controls:controls,assertions,ARM_steps:steps,absent_runtime_addresses:absent,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Producer beginnt im bereits qualifizierten Readyzweig. Thumb26BED und die Waits26BA5 sind nicht ausgeführt; gleiches Argument ist statische Herkunft, kein Schedulervertrag.',
   'Workerpräfix, Readygate und Copy sind getrennte Kontexte. Vorherige Helfer/MMIO und C8-CPSR-Helfer bleiben unbetreten; keine Rückkehr oder Sperrwirkung erfunden.',
   '40 eigene Bytes werden16+16+8 kopiert, Zeiger enden+32. Ready wird vorher gelöscht, ohne Generationstest oder erneuten Readyread.',
   'Änderungen zwischen Chunks sind ausdrücklich sequenzielle Harness-Injektionen, kein gemessenes Race oder IRQ-/Cache-/DMA-Modell.',
   'K=D34F1AAC ist nicht als Apply-StateD35557F0 oder dessen ausgewählter Context identifiziert. Keine RF-/MHz-/Passiv-/Empfangs-/Taktfreigabe.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkMirror(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,ready:r.ready_cases.length,copies:r.copy_cases.length,injections:r.sequential_source_changes.length,assertions:r.assertions,ARM_steps:r.ARM_steps,controls:r.IA_extension_controls,hardware:false}));
}
