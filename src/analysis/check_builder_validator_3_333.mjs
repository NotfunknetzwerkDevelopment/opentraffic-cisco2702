/* Durchgehender Original-B0-Builder mit echter Kopierhelfer-Rueckkehr.
 * Expliziter Start hinter unbetretener Allokation; kein Hardwaremodell.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
import {A32BuilderStore} from './a32_builder_store_3_333.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const T=0x63001010,W=0xd34efef0,G=0xd35a2568,H=0xd35a29c0,STACK=0x62000000,SP=STACK+0x180;
const ENTRY=0xd308dbfc,LOGGER=0xd30821c8,ASSERT=0xd3001b14,COPY=0xd10046bc,SOURCE=0xd309c488,POLICY=0x30ccc;
const RANGES={
 prefix:[0xd30283c8,0xd3028400,'aca65b0bdf43079aff214c39323fd1428b80b3f7d462b9123bbc80683a3ce0f2'],
 builder:[0xd3028438,0xd302871c,'363e419f8839eb02ae22589581825bc0503d9cf2b21c1d6d94d6e515990e83c3'],
 copy:[COPY,0xd1004780,'59dba79738e976ce57e3640addbd2cc5af22e08f1f26de53c1a90b120f716046'],
 source:[SOURCE,SOURCE+6,'6188278802c1243a78e1db82e319137ca3416036ac835118caba00b07cfec62a'],
 pairs:[0xd102f65c,0xd102f67c,'13704813c59ba7ba77138e0df2f3be2de037659c6e12b1f6b690bd950197d219'],
 validator:[ENTRY,0xd308df1c,'2ddc5827840ad16503abdc9d5136e5e6ecfd509a1ba95bb76c1de59a3942f393'],
 divide:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2']
};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends A32Memory{
 constructor(){super();this.events=[];this.record=false;}
 event(op,a,n,v){if(this.record)this.events.push({op,a,n,v:v>>>0,pc:this.currentPC});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkBuilderValidator(file){
 const im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[n,[a,b,h]]of Object.entries(RANGES))check(sha256(im.read(a,b-a))===h,'Originalhash '+n);
 const anchors=[[0xd3028544,0xea00004e],[0xd3028708,0xe12fff33],[0xd302870c,0xe1a00004],
  [0xd3028718,0xe12fff33],[0xd1004768,0xe5f14001],[0xd100476c,0xe4cc4001],[0xd100477c,0xe12fff1e]];
 for(const[a,w]of anchors)check(im.word(a)===w,'Originalanker');
 const cases=[],copyBytes=im.read(SOURCE,6);
 const selections=[{mode:1,pointer:0xd102f664,count:1},{mode:2,pointer:0xd102f65c,count:1},{mode:3,pointer:0xd102f66c,count:2}];
 function run(c,stop){while(c.pc!==stop){if(c.steps>=4000)throw Error('Originalbudget');if(c.pc===ASSERT||c.pc===LOGGER)throw Error('Unerwarteter vorzeitiger Callee');c.step();}}
 for(const s of selections)for(let pairIndex=0;pairIndex<s.count;pairIndex++)for(const board of[0,1])for(const policy of[0,1,32,255]){
  const name=[s.mode,pairIndex,board,policy].join('/'),m=new Trace();
  for(const[n,[a,b]]of Object.entries(RANGES))m.map(n,a,b-a,n==='source'||n==='pairs'?'r':'rx',im.read(a,b-a));
  const config=Buffer.alloc(56,0x6d);config.writeUInt32LE(s.pointer,0x10);config.writeUInt32LE(s.count,0x14);config.writeUInt32LE(0xb0,0x1c);
  m.map('own-W',W,56,'r',config);m.map('own-board',0xd35a2590,1,'r',Buffer.from([board]));m.map('own-policy',POLICY,1,'r',Buffer.from([policy]));
  const initialT=Buffer.alloc(0x98,0x93);initialT.fill(0xa5,16,0x88);
  const initialG=Buffer.alloc(0x38,0x69);initialG.writeUInt32LE(0xa5a5a5a5,0x18);initialG.writeUInt32LE(0x5a5a5a5a,0x1c);initialG.writeUInt32LE(0,0x20);initialG.writeUInt32LE(0x12345678,0x24);
  const initialHead=Buffer.alloc(36,0x47);initialHead.writeUInt32LE(0x71000040,16);const initialStack=Buffer.alloc(0x300,0x6d);
  m.map('own-T-with-guards',T-16,initialT.length,'rw',initialT);m.map('own-G-with-guards',G-16,initialG.length,'rw',initialG);
  m.map('own-head-with-guards',H-16,initialHead.length,'rw',initialHead);m.map('own-stack-with-guards',STACK,initialStack.length,'rw',initialStack);
  const prefix=new A32Subset(m);prefix.pc=0xd30283c8;m.record=true;run(prefix,0xd3028400);m.record=false;
  check(prefix.r[6]===s.pointer&&prefix.r[7]===s.count-1&&prefix.r[5]===0xd309cbe0&&prefix.r[8]===2399999&&prefix.r[9]===2500000&&prefix.r[10]===0xd309c144,name+' echte Prefixregister');
  const pair=s.pointer+pairIndex*8,L=im.word(pair),R=im.word(pair+4),low=L===2400000;
  const p={L:low?(board?2400000:2400500):L-10000,TL:low&&!board?2401000:L,TR:R,R:low?2500000:R+10000,step:1000,err:0};
  const wantT=Buffer.from(initialT),put=(o,v)=>wantT.writeUInt32LE(v,16+o);
  wantT.writeUInt16LE(320,16+0xc);wantT[16+0xe]=wantT[16+0xf]=1;
  for(const[k,o]of Object.entries({L:0x10,R:0x14,TL:0x18,TR:0x1c,step:0x20,err:0x24}))put(o,p[k]);
  put(0x28,2000);wantT[16+0x2c]=2;
  for(const[o,v]of [[0x30,0xd309c144],[0x34,0xd309c174],[0x3c,0xd309c1a4],[0x4c,0xd309c1d4],[0x50,0xd309c204],[0x54,26],[0x58,0xd309c2d4],[0x5c,3]])put(o,v);
  wantT.writeInt16LE(0,16+0x60);wantT.writeInt16LE(10240,16+0x62);
  const c=new A32BuilderStore(m);c.r.set(prefix.r);c.pc=0xd3028438;c.r[4]=T;c.r[6]=pair;c.r[13]=SP;c.r[14]=0x66000000;
  m.events=[];m.record=true;run(c,0xd3028694);const earlySteps=c.steps;
  check(same(m.readBytes(T-16,0x98),wantT),name+' ganze fruehe Builderbytes');
  check(same(m.readBytes(STACK,0x300),initialStack),name+' vor Helper kein Stackstore');
  wantT[16+0x64]=(policy<<3)&255;wantT[16+0x65]=1;wantT.fill(0,16+0x66,16+0x6b);put(0x6c,0);wantT[16+0x70]=0xb0;wantT[16+0x71]=0;
  const gapStart=m.events.length;run(c,COPY);
  check(c.r[0]===T+0x72&&c.r[1]===SOURCE&&c.r[2]===6&&c.r[14]===0xd302870c&&c.r[13]===SP,name+' echter Kopiercall mit sechs Originalbytes');
  check(same(m.readBytes(T-16,0x98),wantT),name+' alle zusaetzlichen Builderbytes vor Kopie,6B erhalten');
  check(m.events.slice(gapStart).some(e=>e.op==='r'&&e.a===POLICY&&e.n===1&&e.v===policy),name+' tatsaechlicher Runtimebyte-Read30CCC');
  const copyRegisters=Array.from(c.r),copyStart=c.steps,copyEventsStart=m.events.length;
  run(c,0xd302870c);const copySteps=c.steps-copyStart,copyEvents=m.events.slice(copyEventsStart);
  copyBytes.copy(wantT,16+0x72);
  const expectedCopyStores=Array.from(copyBytes,(v,i)=>({a:T+0x72+i,n:1,v,pc:0xd100476c}));
  const actualCopyStores=copyEvents.filter(e=>e.op==='w'&&(e.a<STACK||e.a>=STACK+0x300)).map(({a,n,v,pc})=>({a,n,v,pc}));
  check(eq(actualCopyStores,expectedCopyStores),name+' sechs genaue Originalkopierstores');
  check(eq(copyEvents.filter(e=>e.op==='r'&&e.a>=SOURCE&&e.a<SOURCE+6).map(({a,n,v,pc})=>({a,n,v,pc})),Array.from(copyBytes,(v,i)=>({a:SOURCE+i,n:1,v,pc:0xd1004768}))),name+' sechs genaue Originalquellreads');
  const stackAfterCopy=Buffer.from(initialStack);[4,5,6].forEach((reg,i)=>stackAfterCopy.writeUInt32LE(copyRegisters[reg],SP-12-STACK+i*4));
  check(c.r[4]===copyRegisters[4]&&c.r[5]===copyRegisters[5]&&c.r[6]===copyRegisters[6]&&c.r[13]===SP&&c.r[14]===0xd302870c,name+' echter Helper-Restore und BXLR');
  check(same(m.readBytes(STACK,0x300),stackAfterCopy)&&same(m.readBytes(T-16,0x98),wantT),name+' ganzer Helperstack und vollstaendige Tbytes');
  check(copySteps===36&&c.trace.some(e=>e.PC===0xd100477c)&&!c.trace.some(e=>e.PC>=0xd10046d0&&e.PC<0xd1004754),name+' ausschliesslich Bytezweig und echte Rueckkehr');
  run(c,ENTRY);m.record=false;
  check(c.r[0]===T&&c.r[14]===0xd302871c&&c.r[4]===T,name+' echter Caller bis Validator ohne Kontexteingriff');
  check(same(m.readBytes(G-16,0x38),initialG)&&same(m.readBytes(H-16,36),initialHead),name+' G/Head vor Validator unveraendert');
  const completeBuilderSteps=c.steps,completeT=Buffer.from(wantT),saved=Array.from(c.r),calls=[];let minSP=SP;
  m.events=[];m.record=true;
  while(c.pc!==LOGGER&&c.pc!==ASSERT){if(c.steps>=4000)throw Error('Validatorbudget');if(c.pc===0x26fd4||c.pc===0x270c8)calls.push({entry:c.pc,n:c.r[0],d:c.r[1],lr:c.r[14]});c.step();minSP=Math.min(minSP,c.r[13]);}
  m.record=false;
  const wantG=Buffer.from(initialG),stores=[],gs=(o,v)=>{wantG.writeUInt32LE(v,16+o);stores.push({a:G+o,n:4,v});};
  gs(8,4);gs(12,320);gs(8,1);gs(12,80);gs(20,2147483647);gs(16,26843545);
  const wantCalls=[{entry:0x26fd4,n:0x7fffffff,d:1,lr:0xd308dd90},{entry:0x26fd4,n:0x7fffffff,d:80,lr:0xd308dda0}];
  for(const[n,lr]of [[p.TL,0xd308de50],[p.TR,0xd308de6c]])wantCalls.push({entry:0x270c8,n,d:1000,lr},{entry:0x26fd4,n,d:1000,lr:0x270d8});
  wantT.writeUInt32LE(0x71000040,16);const wantHead=Buffer.from(initialHead);wantHead.writeUInt32LE(T,16);stores.push({a:T,n:4,v:0x71000040},{a:H,n:4,v:T});
  const wantStack=Buffer.from(stackAfterCopy);[4,5,6,7,8,10,14].forEach((r,i)=>wantStack.writeUInt32LE(saved[r],SP-28-STACK+i*4));
  [p.TR,1000,0xd308de6c].forEach((v,i)=>wantStack.writeUInt32LE(v,SP-60-STACK+i*4));
  [p.TL,p.TR,p.R].forEach((v,i)=>wantStack.writeUInt32LE(v,SP-48-STACK+i*4));
  const writes=m.events.filter(e=>e.op==='w'),external=writes.filter(e=>e.a<STACK||e.a>=STACK+0x300).map(({a,n,v})=>({a,n,v}));
  check(eq(external,stores)&&eq(calls,wantCalls),name+' genaue Validatorstores und echte Divisionsaufrufe');
  check(same(m.readBytes(T-16,0x98),wantT)&&same(m.readBytes(G-16,0x38),wantG)&&same(m.readBytes(H-16,36),wantHead)&&same(m.readBytes(STACK,0x300),wantStack),name+' ganze T/G/Head/Stackbytes bis Logger');
  check(c.pc===LOGGER&&c.r[0]===0xd3096708&&c.r[1]===0&&c.r[2]===0xd1024e7c&&c.r[3]===p.L&&c.r[14]===0xd308df1c,name+' echte Loggerargumente');
  check(c.r[13]===SP-48&&minSP===SP-60&&!c.trace.some(e=>e.PC===LOGGER||e.PC===ASSERT),name+' Logger/Diagnose unbetreten, aktiver Validatorframe');
  check(same(m.readBytes(SOURCE,6),copyBytes)&&same(m.readBytes(W,56),config)&&m.misalignedCount===0,name+' RO-Eingaben erhalten und Alignment');
  check(!c.trace.some(e=>e.PC===0xd1004d0c||e.PC===0x51e0),name+' kein RF-Apply betreten');
  steps+=prefix.steps+c.steps;
  cases.push({name,selection_mode:s.mode,pair_index:pairIndex,board_byte:board,revision:0xb0,runtime_policy_byte:policy,prefix_steps:prefix.steps,early_builder_steps:earlySteps,copy_steps:copySteps,
   complete_builder_steps_to_validator:completeBuilderSteps,continuous_steps_to_logger:c.steps,actual_copy_source:SOURCE,actual_copy_destination:T+0x72,actual_copy_bytes:Array.from(copyBytes),copy_stores:actualCopyStores,
   complete_T_hex:completeT.subarray(16,0x88).toString('hex'),complete_T_sha256:sha256(completeT.subarray(16,0x88)),real_division_calls:calls,external_validator_stores:external,
   stop:c.pc,published:true,CPU_contexts_in_builder_validator_chain:1,host_mutations_after_builder_start:0,complete_original_function_return:false,RF_apply_executed:false});
 }
 check(cases.length===32,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===im.source_sha256,'Originalstream erhalten');
 const names=['src/analysis/check_builder_validator_3_333.mjs','src/analysis/a32_builder_store_3_333.mjs','src/analysis/radio_validator_cpu_3_330.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.333',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,source_sha256:Object.fromEntries(names.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),ranges:RANGES,anchors:anchors.map(([address,word])=>({address,word})),cases,assertions,ARM_steps:steps,hardware_access:false,network_access:false,
  limits:['W/Board/30CCC/AllokationsergebnisT/Paariteration/G/Head/Stack sind eigene gueltige RAM-Vorgaben.','Prefix und Allokationsnachstart getrennt; ab8438 bis Logger nur ein CPU-Kontext ohne eingesetzte Helferrueckkehr.','Logger/Diagnose/Restfunktion bleiben unbetreten; keine vollstaendige Originalfunktion oder Radioanwendung.','Rohzahlen und Kopierbytes beweisen keine RF-Wirkung, Sendeunterdrueckung,5900/10MHz,Livebesitz,DMA oder Sampletakt.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkBuilderValidator(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false}));
}
