/* Gebundene Originalfragmente in explizitem synthetischem RAM.
 * node check_arm_done_descriptor_3_304.mjs ORIGINAL_RECORDS NEUER_BELEG
 * '-' schreibt nur die Kurzmeldung. Keine unbekannten Callees/MMIO-Stores.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork303} from './verify_preservation_3_304.mjs';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
import {runA32Controls} from './a32_controls_3_304.mjs';
const [inputPath,outputPath]=process.argv.slice(2);
if(process.argv.length!==4||!inputPath||!outputPath)throw Error('ORIGINAL_RECORDS NEUER_BELEG erforderlich');
if(outputPath!=='-'&&fs.existsSync(outputPath))throw Error('Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork303(root);
const image=loadOriginalARM(inputPath),controls=runA32Controls();let assertions=0,totalSteps=0;
const check=(v,msg)=>{assertions++;if(!v)throw Error(msg);};
const ranges={
 constructor:[0xd1022230,0xd1022300,'a8e91134b0291d91749a4abae73e0f3fa6fdf5cfdf8690af31fe3993346bb280'],
 literals:[0xd102237c,0xd102238c,'4bae5b7031a169ae4000b89acaa26fc42d759b3a02a892ce2aa5b33faceff628'],
 source_writer:[0x195ac,0x19610,'0478d432dd02a00826a69bd7a4f094613ae22de18da8f91ef0b389c097820e29'],
 cached_word:[0x19080,0x19120,'76af7f104cc4426b90474bb1a08e3e3e07d0c1fd003b8c8b27baefcdd0527e9e'],
 dispatch:[0x192a4,0x19370,'cffb088e3df71ae7e8025145d79d12579d9a9ac7aa0020d0de2106c3ba6948fd'],
 done_callback:[0x1921c,0x19240,'08f01affa1bf0d23192b9c0a606efd3f16c61b5c59a3511e2955afdf71904557'],
 cursor:[0x19120,0x19150,'6d08f07c8f0d885ec04b989f229354f5a041209003f743a10479d48ad3be6bbc']
};
for(const [a,b,h] of Object.values(ranges))check(sha256(image.read(a,b-a))===h,'Bereichshash');
const anchors=new Map([
 [0xd1022238,0xe5934094],[0xd1022244,0xe2844050],[0xd102224c,0xe3a06000],
 [0xd1022260,0xe302a0b0],[0xd1022264,0xe34da103],[0xd1022268,0xe59f8110],
 [0xd102226c,0xe2445050],[0xd102227c,0xe12fff39],[0xd1022280,0xe504000c],
 [0xd1022298,0xe59f10e4],[0xd10222a0,0xe5043048],[0xd10222b0,0xe5832004],
 [0xd10222b8,0xe1c320b0],[0xd10222cc,0xe5832010],[0xd10222d0,0xe5835014],
 [0xd10222e8,0xe3560c01],[0xd10222ec,0x1affffde],
 [0xd1022300,0xe3a02001],[0xd1022304,0xe3a03103],[0xd1022308,0xe5832560],
 [0xd1022380,0xd10340b0],[0xd1022384,0xd10360b0],
 [0x195b8,0xebfffeb0],[0x195bc,0xe584002c],[0x19608,0xebffff25],
 [0x190e8,0xe7930102],[0x19100,0xe6ef2072],[0x19104,0xe1c323b4],
 [0x192e8,0xe5922560],[0x192f0,0x0a00000c],[0x192fc,0xe5803024],[0x19308,0xe5813040],
 [0x19320,0xe12fff3c],[0x19224,0xebffffbd],[0x19228,0xe5840008],[0x19238,0xebfffe5e],
 [0x1a0b4,0xe3023010],[0x1a0bc,0xe12fff33]
]);
for(const [a,w] of anchors)check(image.word(a)===w,'Anker '+a.toString(16));
const STATE=0x2e9cc,FRAME=0x40000000,CACHE=0x41000000,MODE=0xc0000560,SP=0x42000f00;
const CBASE=0xd10320b0,ABASE=0xd10340b0,BBASE=0xd10360b0,DONE=0x2200357c;
function fixture(base,index,mode=1) {
 const m=new A32Memory();
 for(const [name,[a,b]] of Object.entries(ranges))m.map(name,a,b-a,'rx',image.read(a,b-a));
 m.map('B-callback-entry',0x1a0ac,0x14,'rx',image.read(0x1a0ac,0x14));
 m.map('synthetic-state',STATE,0x600,'rw');m.write32(STATE+0x94,base);
 const obj=base+index*0x50,A=ABASE+index*32,B=BBASE+index*32,C=CBASE+index*32;
 for(const [name,address,bytes] of [['Obj',obj,0x50],['A',A,32],['B',B,32],['C',C,32]])
  m.map('synthetic-'+name,address,bytes,'rw',new Uint8Array(bytes).fill(0xa5));
 m.map('synthetic-frame',FRAME,0x200,'rw');m.write16(FRAME+0x60,144);
 m.map('synthetic-cache',CACHE,1024,'rw');m.write32(STATE+0x40,CACHE);
 m.write16(STATE+0x2e,0x6c0);m.write16(STATE+0x34,0);m.write16(STATE+0x38,0);
 m.write32(STATE+0x64,DONE);m.write32(STATE+0x68,DONE+1020);m.write32(STATE+0x6c,DONE);
 m.map('synthetic-stack',0x42000000,0x1000,'rw');
 const modeBytes=Buffer.alloc(4);modeBytes.writeUInt32LE(mode);
 m.map('synthetic-read-only-mode',MODE,4,'r',modeBytes);
 m.map('synthetic-untouched-Done-ring',DONE,1024,'r',new Uint8Array(1024).fill(0x5a));
 return {m,obj,A,B,C,index,base};
}
function cpuAt(f,pc) {const cpu=new A32Subset(f.m);cpu.pc=pc;cpu.r[13]=SP;cpu.r[14]=0x43000000;return cpu;}
function execute(cpu,stops,budget=200) {
 const before=cpu.steps;while(!stops.includes(cpu.pc)){
  if(cpu.steps-before>=budget)throw Error('ARM-Modellbudget');
  try{cpu.step();}catch(e){throw Error(e.message+' bei PC='+cpu.pc.toString(16)+'; letztePCs='+cpu.trace.slice(-8).map(t=>t.PC.toString(16)).join(','));}
 }
 const n=cpu.steps-before;totalSteps+=n;return n;
}
const prefixCases=[];
for(const base of [0,0x30000000]) {
 const f=fixture(0x30000000,0);f.m.write32(STATE+0x94,base);const c=cpuAt(f,0xd1022230);
 const steps=execute(c,[0x3270,0xd1022300]);
 check(c.pc===(base?0x3270:0xd1022300),'Konstruktorgrenze vor unbekanntem Callee/Modusstore');
 if(base)check(c.r[0]===0x88&&c.r[1]===0&&c.r[2]===0x2c9a0&&c.r[8]===ABASE&&c.r[10]===CBASE,'Konstruktorargumente/Literal');
 prefixCases.push({synthetic_pool:base,stop:c.pc,steps,unknown_callee_executed:false});
}
function construct(f,allocation=0x50000000) {
 const c=cpuAt(f,0xd1022280);c.r[0]=allocation;c.r[4]=f.obj+0x50;c.r[5]=f.obj;c.r[6]=f.index;
 c.r[7]=STATE+0xa8+f.index*4;c.r[8]=ABASE;c.r[10]=CBASE;
 const steps=execute(c,[0xd102226c,0xd10222f0]);
 check(f.m.read32(f.obj)===f.C&&f.m.read32(f.obj+4)===f.A&&f.m.read32(f.obj+8)===f.B,'Obj-Deskriptoridentitaeten');
 check(f.m.read32(f.B+4)===f.obj+0x2c&&f.m.read16(f.B)===4,'B-Quelle/Laenge');
 check(f.m.read16(f.B+2)===0xa5a5&&f.m.read32(f.B+8)===0xa5a5a5a5,'B-Kontrollfeld/Ziel noch ungesetzt');
 check(f.m.read32(f.B+0xc)===0&&f.m.read32(f.B+0x10)===0x1a0ac&&f.m.read32(f.B+0x14)===f.obj,'B-Callback/Argument');
 check(f.m.read32(f.obj+0x44)===allocation&&f.m.read32(f.A+0x14)===f.obj,'Synthetisches Nachaufrufergebnis');
 check(c.r[6]===f.index+1&&c.pc===(f.index===255?0xd10222f0:0xd102226c),'Schleifengrenze');
 check(f.m.read32(STATE+0xac+f.index*4)===f.obj,'Objektzeigerliste');
 return {index:f.index,object:f.obj,B:f.B,source:f.obj+0x2c,bytes:4,callback:0x1a0ac,
  callback_argument:f.obj,allocation_result:allocation,steps,stop:c.pc,post_call_state_synthetic:true};
}
const constructorCases=[];
for(let index=0;index<256;index++)constructorCases.push(construct(fixture(0x30000000,index)));
for(const base of [0x31000000,0x3fff0000])for(const index of [0,1,127,255])constructorCases.push(construct(fixture(base,index)));
for(const index of [0,255])constructorCases.push(construct(fixture(0x30000000,index),0));
const transferCases=[];
for(const index of [0,255])for(const sourceValue of [0,0x22010000,0x22010003,0xfffffffc])
 for(const cacheIndex of [0,255])for(const doneIndex of [0,255])for(const mode of [0,1]) {
  const f=fixture(0x30000000,index,mode);construct(f);
  f.m.write32(f.obj+0x30,FRAME);f.m.write16(STATE+0x34,cacheIndex);f.m.write32(CACHE+cacheIndex*4,sourceValue);
  f.m.write32(STATE+0x6c,DONE+doneIndex*4);
  const sourceCPU=cpuAt(f,0x195ac),beforeB=Buffer.from(f.m.readBytes(f.B,32));sourceCPU.r[0]=f.obj;
  const steps=execute(sourceCPU,[0x195c8,0x18c6c,0x18bb8,0xcb1c]);
  check(f.m.read32(f.obj+0x2c)===sourceValue,'Cachewort unveraendert nach Obj+2C');
  check(f.m.read16(STATE+0x34)===(sourceValue?(cacheIndex+1)&255:cacheIndex),'Cachecursor');
  check(sourceCPU.pc===(!sourceValue?0x195c8:mode?0xcb1c:0x18bb8),'Modus-/Nullgrenze');
  check(Buffer.from(f.m.readBytes(f.B,32)).equals(beforeB),'B bis zum getrennten Callback unveraendert');
  if(sourceValue&&mode) {
   check(f.m.read32(f.obj+0x24)===0x1921c&&f.m.read32(FRAME+0x40)===0xecec0000,'Nichtnullmodus-Callback/Marker');
   check(Buffer.from(f.m.readBytes(FRAME+0x40,4)).readUInt32BE()===0x0000ecec,'PPC-BE-Marker des Nichtnullmodus');
   check(sourceCPU.r[0]===f.obj&&sourceCPU.r[1]===1&&sourceCPU.r[2]===0&&sourceCPU.r[3]===0,'CB1C-Argumente');
  } else if(sourceValue) {
   check(sourceCPU.r[0]===f.A&&f.m.read32(f.A+4)===FRAME&&f.m.read32(f.A+8)===sourceValue,'Nullmodus-DeskriptorA');
   check(f.m.read16(f.A)===144&&f.m.read32(FRAME+0x40)===0,'Nullmodus-Laenge/Marker');
  }
  let callbackSteps=0;
  if(sourceValue) {
   // Neuer synthetischer Einstieg: kein ausgefuehrter Scheduler/CB1C/Submit.
   const c=cpuAt(f,0x1921c);c.r[0]=f.obj;callbackSteps=execute(c,[0x18bb8]);
   check(c.r[0]===f.B&&f.m.read32(f.B+8)===DONE+doneIndex*4,'B-Ziel reservierter alter Slot');
   check(f.m.read32(STATE+0x6c)===DONE+(doneIndex===255?0:(doneIndex+1)*4),'Done-Cursorfortschaltung');
   check(f.m.read32(f.B+4)===f.obj+0x2c&&f.m.read16(f.B)===4&&f.m.read32(f.obj+0x2c)===sourceValue,'B-Quellwort/Laenge im Teilmodell');
   check([...f.m.readBytes(DONE,1024)].every(v=>v===0x5a),'Kein CPU-Schreiben in Done-Ring');
  }
  transferCases.push({index,source_value:sourceValue,cache_index:cacheIndex,done_index:doneIndex,mode,
   source_stage_stop:sourceCPU.pc,source_steps:steps,callback_steps:callbackSteps,
   callback_entry_synthetic:!!sourceValue,actual_DMA_copy:false,source_word_at_stop:f.m.read32(f.obj+0x2c),
   B_source:f.m.read32(f.B+4),B_length:f.m.read16(f.B),B_target:f.m.read32(f.B+8)});
 }
const boundaryCases=[];
for(const [length,credit] of [[0x6c1,0],[144,1],[144,2]]) {
 const f=fixture(0x30000000,0);construct(f);f.m.write32(f.obj+0x30,FRAME);f.m.write16(FRAME+0x60,length);
 f.m.write16(STATE+0x38,credit);f.m.write32(CACHE,0x22010000);const c=cpuAt(f,0x195ac);c.r[0]=f.obj;
 const steps=execute(c,[0x195c8,0x18c6c,0xcb1c]);
 check(c.pc===(length>0x6c0?0x195c8:credit===1?0x18c6c:0xcb1c),'Groessen-/Refillgrenze');
 check(f.m.read32(f.obj+0x2c)===(length>0x6c0?0:credit===1?0xa5a5a5a5:0x22010000),'Quelle vor/ nach unbekanntem Refill');
 boundaryCases.push({length,credit,stop:c.pc,steps,unknown_callee_executed:false});
}
const callbackBCases=[];
for(const base of [0x30000000,0x31000000]) {
 const f=fixture(base,0);construct(f);f.m.write32(f.obj+0x2c,0x22010000);
 const c=cpuAt(f,0x1a0ac);c.r[0]=f.obj;const steps=execute(c,[0x2010]);
 check(c.r[4]===f.obj&&f.m.read32(f.obj+0x2c)===0x22010000,'B-Callbackgrenze vor2010');
 callbackBCases.push({object:f.obj,stop:c.pc,steps,callback_entry_synthetic:true,unknown_callee_executed:false});
}
if(sha256(fs.readFileSync(inputPath))!==ORIGINAL_ARM_RECORD_SHA256)throw Error('Original geaendert');
const after=verifyWork303(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geaendert');
const sources=['src/analysis/check_arm_done_descriptor_3_304.mjs','src/analysis/a32_subset_3_304.mjs',
 'src/analysis/a32_controls_3_304.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/verify_preservation_3_304.mjs'];
if(controls.cases!==348||controls.assertions!==671||constructorCases.length!==266||transferCases.length!==64||
 prefixCases.length!==2||boundaryCases.length!==3||callbackBCases.length!==2||assertions!==2969)
 throw Error('Fest gebundener ARM-Pruefumfang abweichend');
const report={ok:true,work_milestone:'3.304',created_utc:new Date().toISOString(),hardware_access:false,
 original_ARM_record_sha256:ORIGINAL_ARM_RECORD_SHA256,record_summary:image.summary,
 ranges:Object.fromEntries(Object.entries(ranges).map(([name,[a,b,h]])=>[name,{begin:a,end_exclusive:b,sha256:h}])),
 anchors:[...anchors].map(([ARM,word])=>({ARM,word:word.toString(16).padStart(8,'0')})),
 controls,prefix_cases:prefixCases,constructor_cases:constructorCases,source_and_callback_cases:transferCases,
 boundary_cases:boundaryCases,B_callback_boundary_cases:callbackBCases,assertions,original_instruction_steps:totalSteps,
 mode_store_static_value:1,mode_store_ARM:0xd1022308,mode_store_executed_in_model:false,
 original_unknown_callees_executed:false,DMA_MMIO_RF_executed:false,hardware_ARM_execution:false,
 live_constructor_retention_proven:false,high_original_memory_ready_proven:false,
 complete_original_bytes_exported:false,preservation:after,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Nur synthetische Nachaufrufzustande hinter3270; kein kompletter Konstruktorlauf.',
  'Callback1921C wird getrennt synthetisch betreten; CB1C, Scheduler und Submit18BB8 werden nicht ausgefuehrt.',
  'Initialisierer setzt statisch Modus1; Modus0 ist ein separat vorgegebener Vergleichsfall.',
  'Mode1 erzeugt den vom eigenen Normalparser abgewiesenen PPC-Marker0000ECEC.',
  'Vier Quellbytes und Zieladresse belegen weder ausgefuehrte DMA-Kopie noch PPC-Sichtbarkeit oder Lebensdauer.',
  'Hohe Originalbytes sind keine Messung ihrer Zugreifbarkeit aus dem eigenen Minimalstart.']};
if(outputPath!=='-')fs.writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,constructors:constructorCases.length,source_cases:transferCases.length,
 controls:controls.cases,assertions,original_steps:totalSteps,hardware:false}));
