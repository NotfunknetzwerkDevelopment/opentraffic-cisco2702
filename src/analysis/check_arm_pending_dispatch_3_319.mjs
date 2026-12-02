/* Getrennte Original-RAM-Fragmente; kein IRQ-/Thread-/Hardwaremodell.
 * node check_arm_pending_dispatch_3_319.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {A32Memory} from './a32_subset_3_304.mjs';
import {A32RegisterHalfword} from './a32_register_halfword_3_317.mjs';
import {verifyWork318} from './verify_preservation_3_319.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const RANGES={
 post:[0x1d98,0x1dc8,'8d611e06201aa5343c63ec73cbe8a23b2fa87e76be9d8064738d80b0da8139d8'],
 take:[0x28e0,0x28f0,'1da8664b5f6fb7ee342b22ad939f2ea28ec03f6ee42b5a6ac32512b475855d7c'],
 dispatch:[0x2ae4,0x2b2c,'ab7e9069426fee199f8034fc27f50f3f9244766878e3ad01854779c9b242171d'],
 gate:[0x4e58,0x4edc,'15c728475199d2b406a8a9400ad0153e08051f092571f132a5c3c5fe436d4c82'],
 epilogue:[0x51c4,0x51cc,'cfda9172ce9999e86d8b4f40abe0601df62314d7335eeadefb4938d06906df4b'],
 command_notice:[0x1f7c,0x1f8c,'296472f7f7015ddb7e26989f7487206e9286e4052a6e2f46913babdcf4a43135'],
 high_call:[0xd302dacc,0xd302dad8,'3e20cc0b0115490837ea6bc03d51354b01264e8f226089eb64984eca5f1e3adf']
};
export function checkPending(file) {
 const before=verifyWork318(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const [a,b,h] of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0x1f80,0xe3a00020],[0x1f84,0xebffff7f],[0x1da0,0xe5932408],[0x1da4,0xe1800002],
  [0x1da8,0xe5830408],[0x1db0,0x1a000004],[0x1dbc,0xe3063bed],[0x1dc4,0xe12fff33],
  [0x28e0,0xe5974408],[0x28e8,0xe5872408],[0x28ec,0xe587242c],[0x2b18,0xe3140020],
  [0x2b28,0xe12fff33],[0x4ed8,0xe5933300]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 const BASE=0x2cce0,P=BASE+0x408,Q=BASE+0x42c,S=0x30370,SP=0x51000f00;
 const defaultGate={flag:0,revision:0,stage16:180,active16:180,stage8:3,active8:3,busy:0};
 function fixture(old,gate={}) {
  const g={...defaultGate,...gate},m=new A32Memory();for(const [name,[a,b]] of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  const data=Buffer.alloc(0x500,0xa5);data.writeUInt32LE(old,0x408);m.map('synthetic-control',BASE,data.length,'rw',data);
  const state=Buffer.alloc(0x500,0xa5);state.writeUInt16LE(g.stage16,0x3c2);state.writeUInt16LE(g.active16,0x62);
  state[0x3c1]=g.stage8;state[0x67]=g.active8;state[0x38e]=g.busy;m.map('synthetic-read-only-state',S,state.length,'r',state);
  const revision=Buffer.alloc(4);revision.writeUInt32LE(g.revision);m.map('synthetic-revision',0x2f494,4,'r',revision);
  m.map('synthetic-runtime-flag',0xd34efe15,1,'r',Buffer.from([g.flag]));m.map('synthetic-stack',0x51000000,0x1000,'rw',new Uint8Array(0x1000).fill(0x5a));
  return {m,g,state};
 }
 const cpu=m=>{const c=new A32RegisterHalfword(m);c.r[13]=SP;return c;};
 function run(c,stops,budget=120){const start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget');c.step();}const n=c.steps-start;steps+=n;return n;}
 function post(f,mask) {
  const old=f.m.read32(P),expected=(old|mask)>>>0,bytes=Buffer.from(f.m.readBytes(BASE,0x500));bytes.writeUInt32LE(expected,0x408);
  const c=cpu(f.m);c.pc=0x1d98;c.r[0]=mask;const n=run(c,[0x1dc4,0x1dc8]);
  check(c.pc===(old===0?0x1dc4:0x1dc8),'Alter Pendingwert bestimmt Weckgrenze');
  check(Buffer.from(f.m.readBytes(BASE,0x500)).equals(bytes),'Exakte OR-Vorwirkung');
  if(old===0)check(c.r[0]===BASE+0x40c&&c.r[3]===0x26bed,'Numerische Thumb-/Weckobjektgrenze');
  else check(c.r[0]===expected,'Volle OR-Maske bleibt in r0');
  return {old,input_mask:mask,pending_after:expected,steps:n,stop:c.pc,Thumb_or_CPSR_executed:false};
 }
 function take(f) {
  const wanted=f.m.read32(P),bytes=Buffer.from(f.m.readBytes(BASE,0x500));bytes.writeUInt32LE(0,0x408);bytes.writeUInt32LE(0,0x42c);
  const c=cpu(f.m);c.pc=0x28e0;c.r[7]=BASE;const n=run(c,[0x28f0]);
  check(c.r[4]===wanted&&Buffer.from(f.m.readBytes(BASE,0x500)).equals(bytes),'Volle Maske übernommen und zwei Wörter gelöscht');
  return {c,summary:{snapshot:wanted,steps:n,stop:c.pc,CPSR_or_MMIO_executed:false}};
 }
 function dispatch(f,c) {
  const mask=c.r[4],g=f.g,priority=mask&4?0x162e8:mask&8?0x1c630:mask&16?0x2570:null;
  const enter=!priority&&!!(mask&32),ready=g.flag!==0&&(g.revision===0xb3||(g.stage16===g.active16&&g.stage8===g.active8&&g.busy===0));
  const expected=priority??(enter&&ready?0x4ed8:0x2b2c),control=Buffer.from(f.m.readBytes(BASE,0x500));
  c.pc=0x2ae4;const n=run(c,[0x162e8,0x1c630,0x2570,0x4ed8,0x2b2c]);
  check(c.pc===expected,'Priorität/Gate-Haltegrenze');check(c.trace.some(t=>t.PC===0x4e58)===enter,'20h-Handler nur nach früheren Guards');
  check(Buffer.from(f.m.readBytes(BASE,0x500)).equals(control)&&Buffer.from(f.m.readBytes(S,0x500)).equals(f.state),'Kontroll-/Statebytes im Dispatch unverändert');
  const returned=enter&&!ready;check(c.r[13]===SP-(enter&&ready?32:0),'Echter Gate-Rücklauf oder aktiver Frame');
  if(enter)check(f.m.read32(SP-4)===0x2b2c,'BLX-Rücksprung auf echtem Gate-Stack');
  if(enter&&ready)check(c.r[3]===0x8000a000,'Erster unbetretener MMIO-Read8000A300');
  check(c.r[4]===mask&&f.m.misalignedCount===0,'Snapshot/Alignment');
  return {snapshot:mask,steps:n,handler_entered:enter,handler_returned:returned,gate:g,stop:c.pc,earlier_callee:priority,
   actual_IRQ_or_wait_model:false,MMIO_or_unknown_callee_executed:false};
 }
 const cases=[];
 for(const old of [0,1,32,0x80000000,0xffffffff])for(const mask of [0,32,96,4,8,16,0x80000000,0xffffffff]) {
  const f=fixture(old),p=post(f,mask),t=take(f),d=dispatch(f,t.c);cases.push({post:p,take:t.summary,dispatch:d});
 }
 const gates=[];
 for(const g of [{flag:0},{flag:1,revision:0xb3,stage16:1,active16:2,stage8:4,active8:5,busy:1},
  {flag:1,stage16:1,active16:2},{flag:1,stage8:4,active8:5},{flag:1,busy:1},{flag:1}]) {
  const f=fixture(0,g),p=post(f,32),t=take(f),d=dispatch(f,t.c);gates.push({post:p,take:t.summary,dispatch:d});
 }
 // Explizite sequenzielle Injection zwischen getrennten Fragmenten, keine Nebenläufigkeit.
 const late=fixture(32),taken=take(late),later=post(late,64),lateDispatch=dispatch(late,taken.c);
 check(late.m.read32(P)===64&&lateDispatch.snapshot===32,'Neue Pendingmaske verändert alten Snapshot nicht');
 const absent=[];for(const a of [P,Q,BASE+0x40c,0xd34efe15,0x30732,0x303d2,0x30731,0x303d7,0x306fe]) {
  let missing=false;try{im.read(a,1);}catch(e){if(e.message!=='ARM-Sparsemap-Loch')throw e;missing=true;}check(missing,'Kein Datei-Nullwert erfunden');absent.push(a);
 }
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');const after=verifyWork318(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');
 check(cases.length===40&&gates.length===6,'Fester Fallumfang');
 if(assertions!==476||steps!==1182)throw Error('Fester Gesamtumfang 3.319 abweichend');
 const sources=['src/analysis/check_arm_pending_dispatch_3_319.mjs','src/analysis/verify_preservation_3_319.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.319',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,
  original_ARM_sha256:im.source_sha256,record_summary:im.summary,ranges:RANGES,anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),
  cases,gate_cases:gates,late_post:{take:taken.summary,post:later,dispatch:lateDispatch},absent_runtime_addresses:absent,assertions,ARM_steps:steps,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Posting beginnt nach der unmodellierten CPSR-Änderung, Take ebenfalls; Stopp jeweils vor Thumb/MSR. Keine IRQ-, Weck-, Wait- oder Threadausführung.',
   'Dispatch wird separat bei2AE4 gestartet. Früheres Bit1/Bit2-/Commandhandling ist nicht ausgeführt; zuerst erreichte weitere Callees bleiben unbetreten.',
   'Nur explizite sequenzielle RAM-Komposition mit unveränderten Modellbytes. OR/Read/Clear ist kein Atomizitäts-, Ereigniszähl- oder Generationstokenbeweis.',
   'Gatewerte synthetisch, aktuelle/staged Felder nicht die3.317-Hauptrequeststores. Keine Copykante zum Mirror-/Apply-State.',
   'Kein MMIO-Read, keine Radioänderung oder RF-/5900-/10MHz-/Passiv-/DMA-/Taktbehauptung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkPending(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cases:r.cases.length,gates:r.gate_cases.length,late:1,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false}));
}
