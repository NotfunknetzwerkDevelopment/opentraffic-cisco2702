/* Getrennte Original-RAM-Fragmente: Contextstores und frischer Apply-Lookup.
 * node check_context_sources_3_323.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 * Kein Hardwarezugang und kein Netzwerk in diesem Testprogramm.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';import {loadOriginalARM} from './arm_records_3_304.mjs';
import {verifyWork322} from './verify_preservation_3_323.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),H=0xd35a29c0,R=0x61001000,T=0x63000300,T2=0x63100400,V=H+0x473e4,
 SP=0x62000f00,APPLYSP=0x65000f00,CWORDS=[0xd35a29e8,0xd35e3e90];
const RANGES={construct:[0xd3010630,0xd30106c0,'149018c89b7551b2cad92a9465d47999da026d0919b912354b79e56bfe35a5a8'],
 lookup:[0xd302a1f4,0xd302a21c,'26ea621bbe26329055589a04a77142c1f9e00222abea9dcfb8a8d408aff1b55e']};
class TraceMemory extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 read32(a){const v=super.read32(a);if(this.record)this.events.push({op:'r32',address:a,PC:this.currentPC,value:v});return v;}
 read8(a){const v=super.read8(a);if(this.record)this.events.push({op:'r8',address:a,PC:this.currentPC,value:v});return v;}
 write32(a,v){super.write32(a,v);if(this.record)this.events.push({op:'w32',address:a,PC:this.currentPC,value:v>>>0});}
 write8(a,v){super.write8(a,v);if(this.record)this.events.push({op:'w8',address:a,PC:this.currentPC,value:v&255});}
}
export function checkContextSources(file) {
 const before=verifyWork322(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};for(const [a,b,h] of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd3010640,0xe5935000],[0xd3010654,0xe3a00000],[0xd301065c,0xe59b500c],
  [0xd3010670,0xe7938002],[0xd301067c,0xe5934024],[0xd3010688,0xe584b004],[0xd3010690,0xe7845003],
  [0xd30106a4,0xe3c334ff],[0xd30106a8,0xe3c33a02],[0xd30106b0,0xe7843002],
  [0xd30106b4,0xe5db1020],[0xd30106bc,0xe7c41002],[0xd302a214,0xe7932102]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 function fixture(mode,C,rawFlags,index,gate=1) {
  const m=new TraceMemory();for(const [name,[a,b]] of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  const record=Buffer.alloc(0x24,0x5a);record.writeUInt32LE(T,12);record.writeUInt32LE(rawFlags,16);record[0x20]=index;
  if(mode!==2)m.map('synthetic-read-only-record',R,record.length,'r',record);
  const head=Buffer.alloc(4),globalT=Buffer.alloc(4),policy=Buffer.alloc(4);head.writeUInt32LE(C);globalT.writeUInt32LE(T2);policy.writeUInt32LE(0x7f012345);
  m.map('synthetic-read-only-head',H+0x24,4,'r',head);m.map('synthetic-global-table',H,4,'r',globalT);m.map('synthetic-policy',V,4,'r',policy);
  const context=Buffer.alloc(0x5ef8,0xa5);if(C)m.map('synthetic-C',C,context.length,'rw',context);
  const frame=Buffer.alloc(0x1000,0x6b);frame.writeUInt32LE(mode===1?1:0x11223344,SP-0x62000000+0x20);m.map('synthetic-outer-frame',0x62000000,frame.length,'rw',frame);
  m.map('synthetic-apply-stack',0x65000000,0x1000,'rw',Buffer.alloc(0x1000,0x7c));
  const Q=0x64001080+index*0x20,slot=T+4*(index+11),sb=Buffer.alloc(4);sb.writeUInt32LE(Q);if(mode===0&&C)m.map('synthetic-selected-slot',slot,4,'r',sb);
  const c=new A32Subset(m);c.pc=mode===0?0xd3010654:mode===1?0xd301065c:0xd3010630;c.r[11]=R;c.r[3]=gate;c.r[8]=0x89abcdef;c.r[13]=SP;m.record=true;
  return {m,c,record,context,frame,Q,slot};
 }
 function run(c,stops,budget=80){const start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget');c.step();}const n=c.steps-start;steps+=n;return n;}
 const cases=[];
 function one(mode,C,rawFlags,index,gate=1) {
  const f=fixture(mode,C,rawFlags,index,gate),{m,c}=f,n=run(c,[0xd30106c0,0xd30107e0,0xd300fe88,0xd300fec4]);m.record=false;
  const rejected=mode===2&&gate===0,expectedStop=rejected?0xd300fec4:!C?0xd300fe88:mode===0?0xd30106c0:0xd30107e0,
   wrote=!!C&&!rejected,recordRoute=mode!==2,expectedRecord=recordRoute?R:0,expectedTable=recordRoute?T:T2;
  const wantC=Buffer.from(f.context),wantFrame=Buffer.from(f.frame);if(!rejected&&mode!==1)wantFrame.writeUInt32LE(mode===2?2:0,SP-0x62000000+0x20);
  if(wrote){wantC.writeUInt32LE(expectedRecord,4);wantC.writeUInt32LE(expectedTable,0x5ee4);if(mode===0){wantC.writeUInt32LE((rawFlags&0x00ffdfff)>>>0,0x5ee8);wantC[0x5ef0]=index;}}
  check(c.pc===expectedStop,'Null-/Mode-/Konstruktorgrenze');check(c.r[13]===SP&&Buffer.from(m.readBytes(0x62000000,0x1000)).equals(wantFrame),'Voller eigener Frame und SP');
  check(m.read32(H+0x24)===C,'Head noch nicht entnommen');if(C)check(Buffer.from(m.readBytes(C,f.context.length)).equals(wantC),'Exakte Contextstores, andere Felder erhalten');
  if(recordRoute)check(Buffer.from(m.readBytes(R,f.record.length)).equals(f.record),'Record unverändert');
  const writes=m.events.filter(e=>e.op.startsWith('w')&&C&&e.address>=C&&e.address<C+0x5ef8),expectedAddresses=wrote?[C+4,C+0x5ee4,...(mode===0?[C+0x5ee8,C+0x5ef0]:[])]:[];
  check(JSON.stringify(writes.map(e=>e.address))===JSON.stringify(expectedAddresses),'Storefolge und keine zusätzliche Initialisierung');
  check(!rejected||!m.events.some(e=>e.op.startsWith('r')&&(e.address===H||e.address===H+0x24)),'Gate0 vor Pool-/Tabellenread');
  check(mode!==2||!m.events.some(e=>e.op.startsWith('r')&&e.address>=R&&e.address<R+0x24),'Fallback ohne Recorddereferenz');
  check(!(mode!==0||!wrote)||!m.events.some(e=>(e.address===R+0x10||e.address===R+0x20)&&e.op.startsWith('r')),'Flags/Index nur im passenden Recordpfad');
  if(!rejected)check(c.r[5]===expectedTable&&c.r[11]===expectedRecord,'Tabelle und Record sind getrennte tatsächliche Registerwerte');
  check(c.r[8]===(mode===2?0x89abcdef:0x7f012345),'Policyread im passenden Eingang');
  const constructorEvents=[...m.events];let bridge=null;
  if(mode===0&&wrote) {
   const consumer=new A32Subset(m);consumer.pc=0xd302a1f4;consumer.r[0]=c.r[4];consumer.r[13]=APPLYSP;consumer.r[14]=0x66000000;m.events=[];m.record=true;const bs=run(consumer,[0xd302a21c]);m.record=false;
   check(consumer.r[3]===T&&consumer.r[2]===f.Q&&consumer.r[13]===APPLYSP-128&&m.read32(APPLYSP-128+0x1c)===f.Q,'Frischer echter Apply-Lookup aus konstruierten Feldern');
   check(m.events.some(e=>e.op==='r32'&&e.address===C+0x5ee4)&&m.events.some(e=>e.op==='r8'&&e.address===C+0x5ef0)&&m.events.some(e=>e.op==='r32'&&e.address===f.slot),'T/Index/Slot tatsächlich neu gelesen');
   check(Buffer.from(m.readBytes(C,f.context.length)).equals(wantC),'Context im Lookup unverändert');
   bridge={entry_synthetic:true,steps:bs,stop:consumer.pc,T:consumer.r[3],slot:f.slot,Q:consumer.r[2],S_G_or_Q_data_dereferenced:false};
  }
  check(m.misalignedCount===0,'Alignment');cases.push({mode,C,raw_record_flags:rawFlags,index,gate,steps:n,stop:c.pc,context_written:wrote,
   constructed_table:wrote?expectedTable:null,constructed_index:wrote&&mode===0?index:null,constructed_flags:wrote&&mode===0?(rawFlags&0x00ffdfff)>>>0:null,
   constructor_read_addresses:constructorEvents.filter(e=>e.op.startsWith('r')).map(e=>e.address),bridge,head_removed:false,unknown_callee_or_RF_executed:false});
 }
 for(const C of [...CWORDS,0])for(const flags of [0,0x80,0x400,0x480,0xff002080])for(const index of [0,1,4,8,255])one(0,C,flags,index);
 for(const C of [CWORDS[1],0])for(const flags of [0,0xffffffff])for(const index of [0,255])one(1,C,flags,index);
 for(const C of [CWORDS[1],0])for(const gate of [0,0x12345678])one(2,C,0,0,gate);
 check(cases.length===87&&cases.filter(c=>c.bridge).length===50,'Fester Fallumfang');
 const after=verifyWork322(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 if(assertions!==1175||steps!==2325)throw Error('Eingefrorener Umfang 1175/2325');
 const sources=['src/analysis/check_context_sources_3_323.mjs','src/analysis/verify_preservation_3_323.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.323',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,original_ARM_sha256:im.source_sha256,record_summary:im.summary,ranges:RANGES,
  anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),cases,assertions,ARM_steps:steps,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Record-, alternative und Fallbackeingänge beginnen separat nach unbetretenen Auswahl-/Helferpfaden. C wird nur auf null geprüft; keine Livezuordnung oder Lease bewiesen.',
   'Mode0 endet nach dem ersten Indexstore, vor weiteren Contextfeldern und Flagänderungen. Mode1/2 enden vor ihrer gesonderten Konstruktion bei07E0.',
   'Apply-Lookup ist ein neuer CPU-Kontext im gleichen eigenen RAM. Dazwischenliegende Auswahl und Helfer werden nicht als ausgeführt behandelt.',
   'C1C wird weder konstruiert noch im frühen Lookup gelesen. Keine komplette Applybereitschaft oder K→C-/RF-/MHz-/Passiv-/DMA-/Taktbindung.',
   'Tabellenslots und Recordwerte sind eigene begrenzte RO-Vorgaben; Index255 ist kein Beweis einer Livekapazität.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');const r=checkContextSources(file);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,cases:r.cases.length,lookups:r.cases.filter(c=>c.bridge).length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false,network:false}));
}
