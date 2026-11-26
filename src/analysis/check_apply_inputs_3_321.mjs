/* Originaler Apply-Caller bis zur ersten expliziten Grenze, nur Modell-RAM.
 * node check_apply_inputs_3_321.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';import {A32ApplyOps,applyControls} from './a32_apply_ops_3_321.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {verifyWork320} from './verify_preservation_3_321.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const CODE=[0xd302a1f4,0xd302a3a8,'4e56dc41479ec2a78116b5c35c73b620156de7d3deb0d720c2747ae43991fa02'],
 LITERAL=[0xd302ac48,0xd302ac4c,'5138be0beb78337526feebd7720fc6e218ef3113e509cea6b902c10b9bf01303'],
 G_INITIAL=[0xd3096784,0xd309678c,'9422d75f4c893cff48178846da5fc100408998080b8abd8a7056e6c110acb712'];
const C=0x60001000,S=0xd35557f0,G=0xd3096784,SP=0x65001000,RETURN=0x66000000;
class AuditMemory extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 read32(a){const v=super.read32(a);if(this.record)this.events.push({op:'r32',address:a,value:v,PC:this.currentPC});return v;}
 read8(a){const v=super.read8(a);if(this.record)this.events.push({op:'r8',address:a,value:v,PC:this.currentPC});return v;}
 write32(a,v){super.write32(a,v);if(this.record)this.events.push({op:'w32',address:a,value:v>>>0,PC:this.currentPC});}
 write16(a,v){super.write16(a,v);if(this.record)this.events.push({op:'w16',address:a,value:v&65535,PC:this.currentPC});}
 write8(a,v){super.write8(a,v);if(this.record)this.events.push({op:'w8',address:a,value:v&255,PC:this.currentPC});}
}
const s16=v=>v&0x8000?v-0x10000:v;
function nextG(a,b,c){return b&0x8000||s16(b)>s16(a)||s16(c)<=s16(a)?b:(a+1)&65535;}
export function checkApply(file) {
 const before=verifyWork320(ROOT),im=loadOriginalARM(file),controls=applyControls();let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const [a,b,h] of [CODE,LITERAL,G_INITIAL])check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd302a204,0xe7903003],[0xd302a20c,0xe7d02002],[0xd302a214,0xe7932102],
  [0xd302a22c,0xe1c313b2],[0xd302a238,0xe3130b01],[0xd302a248,0xe3e01000],
  [0xd302a284,0xe5932028],[0xd302a2ac,0xe6bf0073],[0xd302a2c4,0xe1d100f4],
  [0xd302a2f8,0xe595201c],[0xd302a320,0xe595300c],[0xd302a334,0xe5832004],
  [0xd302a340,0xe5c32035],[0xd302a368,0xe12fff33],[0xd302a394,0xe5930004],[0xd302a398,0xe5d31035],[0xd302a3a4,0xe12fff33]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 function fixture(o) {
  const f={flags:0,index:0,situation:'unchanged',g:[5,3,9],mapSlot:true,...o},m=new AuditMemory();
  const T=0x61000300+(f.index%2)*0x10000,Q=0x62000380+f.index*0x20,slot=T+4*(f.index+11),candidate=f.flags&0x80?0x89abcdef:0x12345678;
  const context=Buffer.alloc(0x5f00,0xa5);context.writeUInt32LE(0x12345678,0x1c);context.writeUInt32LE(T,0x5ee4);context.writeUInt32LE(f.flags,0x5ee8);context[0x5ef0]=f.index;
  const state=Buffer.alloc(0x40,0x5a),changedWord=['changed-word','active'].includes(f.situation),oldWord=changedWord?(candidate^0x100)>>>0:candidate,
   qword=f.situation==='high-word-same-low'?0x12340023:['changed-byte','active'].includes(f.situation)?0x9a:0x23;
  state.writeUInt32LE(oldWord,4);state.writeUInt32LE(0x89abcdef,0x28);state.writeUInt16LE(0x8123,0x2c);state.writeUInt16LE(0xa005,0x32);state[0x34]=f.situation==='active'?1:0;state[0x35]=0x23;
  const g=Buffer.alloc(8,0x6b);f.g.forEach((v,i)=>g.writeUInt16LE(v,i*2));
  m.map('original-code',CODE[0],CODE[1]-CODE[0],'rx',im.read(CODE[0],CODE[1]-CODE[0]));
  m.map('original-logger-literal',LITERAL[0],4,'r',im.read(LITERAL[0],4));
  m.map('synthetic-read-only-C',C,context.length,'r',context);m.map('synthetic-S',S,state.length,'rw',state);m.map('synthetic-G',G,g.length,'rw',g);
  const slotBytes=Buffer.alloc(4);slotBytes.writeUInt32LE(Q);if(f.mapSlot)m.map('synthetic-selected-T-slot',slot,4,'r',slotBytes);
  if(!(f.flags&0x400)){const b=Buffer.alloc(4);b.writeUInt32LE(qword);m.map('synthetic-Q-dataword',Q+12,4,'r',b);}
  m.map('synthetic-stack',0x65000000,0x2000,'rw',Buffer.alloc(0x2000,0x7c));
  const cpu=new A32ApplyOps(m);cpu.pc=CODE[0];cpu.r[0]=C;cpu.r[13]=SP;cpu.r[14]=RETURN;m.record=true;
  return {f,m,cpu,T,Q,slot,candidate,oldWord,qword,context,state,g};
 }
 function run(c){const initial=c.steps;while(![0xd302a3e4,0xd30821c8,0xd1004d0c].includes(c.pc)){if(c.steps-initial>=160)throw Error('Modellbudget');c.step();}const n=c.steps-initial;steps+=n;return n;}
 function one(o) {
  const a=fixture(o),{f,m,cpu,T,Q,slot,candidate,oldWord,qword,context,state,g}=a,n=run(cpu),skip=!!(f.flags&0x400),
   changed=!skip&&(oldWord!==candidate||state[0x35]!==qword),expectedStop=skip||!changed?0xd302a3e4:state[0x34]?0xd30821c8:0xd1004d0c;
  const expectedS=Buffer.from(state),expectedG=Buffer.from(g);expectedS.writeUInt16LE(state.readUInt16LE(0x32)|(skip?0x2140:0x2040),0x32);
  expectedG.writeUInt16LE(skip?0xffff:f.flags&0x80?state.readUInt16LE(0x2c):nextG(...f.g),0);
  if(changed){expectedS.writeUInt32LE(candidate,4);expectedS[0x35]=qword&255;}
  check(cpu.pc===expectedStop,'Echter Stopp/Aufruf');check(Buffer.from(m.readBytes(S,state.length)).equals(expectedS),'Exakte S-Nebenwirkungen');
  check(Buffer.from(m.readBytes(G,g.length)).equals(expectedG),'Exakte G-Nebenwirkungen');check(Buffer.from(m.readBytes(C,context.length)).equals(context),'C unverändert');
  check(cpu.r[13]===SP-128&&m.read32(SP-4)===RETURN&&m.read32(SP-128+0xc)===C&&m.read32(SP-128+0x1c)===Q,'Aktiver echter Stackframe/gesicherte Zeiger');
  const readSlot=m.events.findIndex(e=>e.op==='r32'&&e.address===slot),readFlags=m.events.findIndex(e=>e.op==='r32'&&e.address===C+0x5ee8);
  check(readSlot>=0&&readFlags>readSlot,'Tabellenread vor Flags');check(!skip||!m.events.some(e=>e.op==='r32'&&e.address===Q+12),'400h dereferenziert Q nicht');
  check(!(f.flags&0x480)||!m.events.some(e=>e.op==='r32'&&e.address===C+0x1c),'400h/80h verwenden C+1C nicht');
  if(!skip&&!(f.flags&0x80))check(m.events.some(e=>e.op==='r32'&&e.address===C+0x1c),'Normaler Kandidat wirklich gelesen');
  if(changed){const first=m.events.findIndex(e=>e.op==='w32'&&e.address===S+4),second=m.events.findIndex(e=>e.op==='w8'&&e.address===S+0x35);check(first>=0&&second>first,'Wortstore vor Bytestore');}
  if(cpu.pc===0xd1004d0c)check(cpu.r[0]===candidate&&cpu.r[1]===(qword&255)&&cpu.r[14]===0xd302a3a8,'Tatsächlich zurückgelesene Applyargumente/LR');
  if(cpu.pc===0xd30821c8)check(cpu.r[0]===0xd3096c9c&&cpu.r[1]===1&&cpu.r[2]===0xd10263a0&&cpu.r[14]===0xd302a36c,'Erster Loggeraufruf ohne Rückkehr');
  check(m.misalignedCount===0,'Alignment');
  return {flags:f.flags,index:f.index,slot_index:f.index+11,T,Q,slot,situation:f.situation,g_before:f.g,g_after:m.read16(G),
   candidate:skip?null:candidate,Q_word_dereferenced:!skip,Q_word:skip?null:qword,comparison_changed:changed,stored_low_byte:m.read8(S+0x35),
   stop:cpu.pc,steps:n,frame_active:true,unknown_callee_or_RF_executed:false};
 }
 const cases=[];for(const flags of [0,0x80,0x400,0x480])for(const index of [0,1,127,255])for(const situation of ['unchanged','changed-word','changed-byte','high-word-same-low','active'])cases.push(one({flags,index,situation}));
 const counters=[];for(const g of [[0,0,1],[1,0,1],[5,3,9],[2,3,9],[5,0x8001,9],[0xffff,0,0x7fff],[0x7ffe,0,0x7fff],[0x7fff,0,0x7fff],[0x8000,0,0x7fff],[0x7fff,0x7fff,0xffff],[0,0,0x8000],[0x8001,0xffff,0x1234],[0xffff,0xffff,0xffff]])counters.push(one({g,index:255}));
 const missing=fixture({flags:0x400,mapSlot:false});let fault=null;try{run(missing.cpu);}catch(e){if(!e.message.startsWith('Unmapped/forbidden r4 at '))throw e;fault=e.message;steps+=missing.cpu.steps;}
 check(fault!==null&&missing.cpu.pc===0xd302a214,'Auch 400h benötigt den ausgewählten Tabellenread');
 check(Buffer.from(missing.m.readBytes(S,0x40)).equals(missing.state)&&Buffer.from(missing.m.readBytes(G,8)).equals(missing.g),'Fehlender Tabellenslot vor S/G-Stores');
 const after=verifyWork320(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 check(cases.length===80&&counters.length===13,'Fester Fallumfang');
 if(assertions!==959||steps!==4172)throw Error('Fester Gesamtumfang 3.321 abweichend');
 const sources=['src/analysis/check_apply_inputs_3_321.mjs','src/analysis/a32_apply_ops_3_321.mjs','src/analysis/verify_preservation_3_321.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.321',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,
  original_ARM_sha256:im.source_sha256,record_summary:im.summary,ranges:{code:CODE,logger_literal:LITERAL,G_initial:G_INITIAL},original_G_initial_hex:im.read(G,8).toString('hex'),
  anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),cases,counter_cases:counters,missing_slot_case:{flags:0x400,stop:missing.cpu.pc,error:fault,own_memory_fault_only:true},
  own_opcode_controls:controls,assertions,ARM_steps:steps,preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['C/T/Q, S und G sind eigene getrennte RAM-Vorgaben; G besitzt Dateianfangsbytes, die keine Livewerte beweisen. Kein Mirror-K-Identitätsbeweis.',
   'A3E4 ist nur der übersprungene Applyabschnitt, kein Funktionsrücklauf. Logger und D1004D0C bleiben vor erster Calleeinstruktion gestoppt.',
   'Wortvergleich vor Lowbyte-Store und frühe Status-/G-Stores sind keine atomare Veröffentlichung oder Requestgeneration.',
   'Fehlender Tabellenslot ist ein Modellfehlerfall, keine Hardware-Abortsemantik oder Originalbugbehauptung.',
   'Keine RF-/MMIO-/PSR-/IRQ-/DMA-Ausführung oder 5900-/10MHz-/Passiv-/Sampletaktfreigabe.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');const r=checkApply(file);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,cases:r.cases.length,counters:r.counter_cases.length,missing_slot:1,assertions:r.assertions,ARM_steps:r.ARM_steps,controls:r.own_opcode_controls,hardware:false}));
}
