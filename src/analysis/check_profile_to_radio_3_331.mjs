/* B0-Builder und echter Validatorcall im selben eigenen RAM.
 * Unbekannte Helfer bleiben unbetreten; kein Hardware-/Netzwerkzugriff.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
import {RadioValidatorCPU} from './radio_validator_cpu_3_330.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork330} from './verify_preservation_3_331.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const T=0x63001010,W=0xd34efef0,G=0xd35a2568,H=0xd35a29c0;
const STACK=0x62000000,SP=STACK+0x180,LOGGER=0xd30821c8,ASSERT=0xd3001b14;
const RANGES={
 prefix:[0xd30283c8,0xd3028400,'aca65b0bdf43079aff214c39323fd1428b80b3f7d462b9123bbc80683a3ce0f2'],
 builder:[0xd3028438,0xd3028694,'23346c1890a0c3b2b76d6f170d50a68278ad7d5f961edc252adad5089abffd71'],
 gap_and_call:[0xd3028694,0xd302871c,'89643d1b25c4ab59696f5cb34a7463db99b9ad6d4e44070d5d9949b9bfc7e97d'],
 pairs:[0xd102f65c,0xd102f67c,'13704813c59ba7ba77138e0df2f3be2de037659c6e12b1f6b690bd950197d219'],
 validator:[0xd308dbfc,0xd308df1c,'2ddc5827840ad16503abdc9d5136e5e6ecfd509a1ba95bb76c1de59a3942f393'],
 divide:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2']
};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 event(op,a,n,v){if(this.record)this.events.push({op,a,n,v:v>>>0,pc:this.currentPC});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkProfileToRadio(file) {
 const before=verifyWork330(ROOT),im=loadOriginalARM(file);
 let assertions=0,steps=0;
 const check=(ok,message)=>{assertions++;if(!ok)throw Error(message);};
 for(const[name,[a,b,h]]of Object.entries(RANGES))check(sha256(im.read(a,b-a))===h,'Originalhash '+name);
 const anchors=[[0xd3028438,0xe3a03d05],[0xd302843c,0xe1c430bc],[0xd3028444,0xe5c4300e],
  [0xd3028448,0xe5c4300f],[0xd3028544,0xea00004e],[0xd3028688,0xe1c436b0],
  [0xd3028690,0xe1c426b2],[0xd3028708,0xe12fff33],[0xd302870c,0xe1a00004],
  [0xd3028710,0xe30d3bfc],[0xd3028714,0xe34d3308],[0xd3028718,0xe12fff33]];
 for(const[a,w]of anchors)check(im.word(a)===w,'Originalanker');
 function run(c,stop,budget=300){while(c.pc!==stop){if(c.steps>=budget)throw Error('Originalbudget');c.step();}steps+=c.steps;}
 function guarded(n,fill,guard=0x93){const b=Buffer.alloc(n+32,guard);b.fill(fill,16,16+n);return b;}
 function data(m,name,a,b,perm='rw'){m.map(name,a,b.length,perm,b);}
 function code(m,name,a,b){m.map(name,a,b-a,'rx',im.read(a,b-a));}
 const cases=[];
 const selections=[{mode:1,pointer:0xd102f664,count:1},{mode:2,pointer:0xd102f65c,count:1},
  {mode:3,pointer:0xd102f66c,count:2}];
 for(const selection of selections)for(let pairIndex=0;pairIndex<selection.count;pairIndex++)for(const board of[0,1]) {
  for(const control of['complete','before-gain','zero-rate','invalid-step']) {
   const name=[selection.mode,pairIndex,board,control].join('/'),m=new Trace();
   for(const key of['prefix','builder','pairs','validator','divide'])code(m,key,...RANGES[key].slice(0,2));
   // Kein Execute-Mapping fuer 8694..870C oder unbekannte Callees.
   code(m,'actual-validator-call',0xd302870c,0xd302871c);
   const config=Buffer.alloc(56,0x6d);config.writeUInt32LE(selection.pointer,0x10);config.writeUInt32LE(selection.count,0x14);config.writeUInt32LE(0xb0,0x1c);
   data(m,'own-W',W,config,'r');data(m,'own-board-byte',0xd35a2590,Buffer.from([board]),'r');
   const initialT=guarded(0x78,0xa5),initialG=Buffer.alloc(0x38,0x69),initialHead=Buffer.alloc(36,0x47),initialStack=Buffer.alloc(0x300,0x6d);
   initialG.writeUInt32LE(0xa5a5a5a5,0x18);initialG.writeUInt32LE(0x5a5a5a5a,0x1c);initialG.writeUInt32LE(0,0x20);initialG.writeUInt32LE(0x12345678,0x24);
   initialHead.writeUInt32LE(0x71000040,16);
   data(m,'own-T-with-guards',T-16,initialT);data(m,'own-G-with-guards',G-16,initialG);
   data(m,'own-head-with-guards',H-16,initialHead);data(m,'own-stack-with-guards',STACK,initialStack);
   const prefix=new A32Subset(m);prefix.pc=0xd30283c8;m.record=true;run(prefix,0xd3028400);m.record=false;
   check(prefix.r[6]===selection.pointer&&prefix.r[7]===selection.count-1&&prefix.r[5]===0xd309cbe0&&prefix.r[8]===2399999&&prefix.r[9]===2500000&&prefix.r[10]===0xd309c144,name+' echte Prefixregister');
   check(m.events.filter(e=>e.op==='r').some(e=>e.a===W+0x10)&&m.events.some(e=>e.op==='r'&&e.a===W+0x14),name+' Prefix liest eigene W-Vorgabe');
   const pair=selection.pointer+pairIndex*8,L=im.word(pair),R=im.word(pair+4),low=L===2400000;
   const expected=Buffer.from(initialT),put=(o,v)=>expected.writeUInt32LE(v,16+o);
   expected.writeUInt16LE(320,16+0xc);expected[16+0xe]=1;expected[16+0xf]=1;
   const p={L:low?(board?2400000:2400500):L-10000,TL:low&&!board?2401000:L,TR:R,R:low?2500000:R+10000,step:1000,err:0,S:320,E:1,F:1,min:-23131,max:-23131};
   for(const[k,o]of Object.entries({L:0x10,R:0x14,TL:0x18,TR:0x1c,step:0x20,err:0x24}))put(o,p[k]);
   put(0x28,2000);expected[16+0x2c]=2;
   for(const[o,v]of [[0x30,0xd309c144],[0x34,0xd309c174],[0x3c,0xd309c1a4],[0x4c,0xd309c1d4],
    [0x50,0xd309c204],[0x54,26],[0x58,0xd309c2d4],[0x5c,3]])put(o,v);
   const gain=control!=='before-gain';if(gain){expected.writeInt16LE(0,16+0x60);expected.writeInt16LE(10240,16+0x62);p.min=0;p.max=10240;}
   // Getrennter Eintritt hinter Allokation; nur Ergebnis T und Paariteration injiziert.
   const builder=new A32Subset(m);builder.r.set(prefix.r);builder.pc=0xd3028438;builder.r[4]=T;builder.r[6]=pair;
   m.events=[];m.record=true;run(builder,gain?0xd3028694:0xd3028684);m.record=false;
   const built=Buffer.from(m.readBytes(T-16,initialT.length)),builderEvents=m.events.slice();
   check(same(built,expected),name+' ganze Builderbytes und Nachbarn '+JSON.stringify(Array.from(built, (v,i)=>v===expected[i]?null:{offset:i-16,actual:v,expected:expected[i]}).filter(Boolean)));
   check(same(m.readBytes(G-16,initialG.length),initialG)&&same(m.readBytes(H-16,initialHead.length),initialHead)&&same(m.readBytes(STACK,initialStack.length),initialStack),name+' Builder erhaelt G/Head/Stack');
   check(builderEvents.filter(e=>e.op==='r'&&e.a>=pair&&e.a<pair+8).length===2&&builderEvents.some(e=>e.op==='r'&&e.a===W+0x1c&&e.v===0xb0),name+' Originalpaar und Revision gelesen');
   check(builder.trace.every(e=>!e.executed||!((e.word&0x0f000000)===0x0b000000||(e.word&0x0ffffff0)===0x012fff30)),name+' kein Buildercallee');
   check(builder.trace.some(e=>e.PC===0xd3028544)&&builder.trace.some(e=>e.PC===0xd3028684)===gain,name+' echter B0-Sprung bis Gain');
   const wantBuilderStores=[{a:T+0xc,n:2,v:320},{a:T+0xe,n:1,v:1},{a:T+0xf,n:1,v:1}];
   const fieldStores=builderEvents.filter(e=>e.op==='w');
   check(equal(fieldStores.slice(0,3).map(({a,n,v})=>({a,n,v})),wantBuilderStores)&&fieldStores.every(e=>e.a>=T&&e.a+e.n<=T+0x78),name+' echte Ratenstores und begrenzter Footprint');
   const injections=[];
   if(control==='zero-rate'){m.write8(T+0xe,0);expected[16+0xe]=0;p.E=0;injections.push({offset:0xe,width:1,value:0});}
   if(control==='invalid-step'){m.write32(T+0x24,1000);put(0x24,1000);p.err=1000;injections.push({offset:0x24,width:4,value:1000});}
   const input=Buffer.from(m.readBytes(T-16,initialT.length));
   check(same(input,expected),name+' Validatorinput gleich Builder plus deklarierter Kontrolle');
   const c=new RadioValidatorCPU(m);for(let i=0;i<15;i++)c.r[i]=(0x81000000+i*0x10203)>>>0;
   c.pc=0xd302870c;c.r[4]=T;c.r[13]=SP;c.r[14]=0x66000000;
   m.events=[];m.record=true;
   for(let i=0;i<4;i++)c.step();
   check(c.pc===0xd308dbfc&&c.r[0]===T&&c.r[14]===0xd302871c,name+' echte vier Callerinstruktionen bis Validator');
   const saved=Array.from(c.r),calls=[];let minimumSP=SP;
   while(c.pc!==LOGGER&&c.pc!==ASSERT){if(c.steps>=4000)throw Error('Validatorbudget '+name);
    if(c.pc===0x26fd4||c.pc===0x270c8)calls.push({entry:c.pc,n:c.r[0],d:c.r[1],lr:c.r[14]});
    c.step();minimumSP=Math.min(minimumSP,c.r[13]);}
   m.record=false;steps+=c.steps;
   const line=control==='before-gain'?0x3b:control==='zero-rate'?0x2b:control==='invalid-step'?0x37:null;
   const wantG=Buffer.from(initialG),stores=[],store=(o,v)=>{wantG.writeUInt32LE(v,16+o);stores.push({a:G+o,n:4,v});};
   store(8,4);store(12,control==='zero-rate'?0:320);
   const wantCalls=[];
   if(control!=='zero-rate'){
    store(8,1);store(12,80);store(20,2147483647);store(16,26843545);
    wantCalls.push({entry:0x26fd4,n:0x7fffffff,d:1,lr:0xd308dd90},{entry:0x26fd4,n:0x7fffffff,d:80,lr:0xd308dda0});
    if(control!=='invalid-step')for(const[n,lr]of [[p.TL,0xd308de50],[p.TR,0xd308de6c]])wantCalls.push({entry:0x270c8,n,d:1000,lr},{entry:0x26fd4,n,d:1000,lr:0x270d8});
   }
   const wantT=Buffer.from(input),wantHead=Buffer.from(initialHead),wantStack=Buffer.from(initialStack);
   if(line===null){wantT.writeUInt32LE(0x71000040,16);wantHead.writeUInt32LE(T,16);stores.push({a:T,n:4,v:0x71000040},{a:H,n:4,v:T});}
   [4,5,6,7,8,10,14].forEach((r,i)=>wantStack.writeUInt32LE(saved[r],SP-28-STACK+4*i));
   const wrappers=wantCalls.filter(x=>x.entry===0x270c8);if(wrappers.length){const last=wrappers.at(-1);[last.n,last.d,last.lr].forEach((v,i)=>wantStack.writeUInt32LE(v,SP-60-STACK+4*i));}
   if(line===null)[p.TL,p.TR,p.R].forEach((v,i)=>wantStack.writeUInt32LE(v,SP-48-STACK+4*i));
   const writes=m.events.filter(e=>e.op==='w'),external=writes.filter(e=>e.a<STACK||e.a>=STACK+0x300).map(({a,n,v})=>({a,n,v}));
   check(equal(external,stores),name+' exakte Validatorstorefolge');check(equal(calls,wantCalls),name+' echte Helperoperanden und Rueckkehradressen');
   check(same(m.readBytes(T-16,input.length),wantT)&&same(m.readBytes(H-16,wantHead.length),wantHead),name+' ganze T/Headbytes nach Validator');
   check(same(m.readBytes(G-16,wantG.length),wantG)&&same(m.readBytes(STACK,wantStack.length),wantStack),name+' ganze G/Stackbytes');
   check(c.r[13]===SP-48&&minimumSP===(wrappers.length?SP-60:SP-48),name+' aktiver Frame und tiefster SP');
   const expectedReads=[[0xc,2,320],[0xe,1,p.E],[0xf,1,1],[0x10,4,p.L],[0x14,4,p.R],[0x18,4,p.TL],[0x1c,4,p.TR]];
   if(control!=='zero-rate')expectedReads.push([0x20,4,p.step],[0x24,4,p.err]);
   if(control==='complete'||control==='before-gain')expectedReads.push([0x60,2,p.min&65535],[0x62,2,p.max&65535]);
   for(const[o,n,v]of expectedReads)check(m.events.some(e=>e.op==='r'&&e.a===T+o&&e.n===n&&e.v===v),name+' tatsaechlicher Builderfeldread '+o.toString(16));
   if(line!==null)check(c.pc===ASSERT&&c.r[0]===0xd102d3b8&&c.r[1]===line&&c.r[2]===0&&c.r[3]===({0x2b:0xd102d454,0x37:0xd102d51c,0x3b:0xd102d5b0})[line],name+' echte Diagnoseargumente');
   else check(c.pc===LOGGER&&c.r[0]===0xd3096708&&c.r[1]===0&&c.r[2]===0xd1024e7c&&c.r[3]===p.L&&c.r[14]===0xd308df1c,name+' echte Loggerargumente');
   check(!c.trace.some(e=>e.PC===LOGGER||e.PC===ASSERT||e.PC===0xd3028708||e.PC===0xd10046bc)&&m.misalignedCount===0,name+' unbekannte Callees unbetreten und Alignment');
   check(same(m.readBytes(W,config.length),config),name+' W bleibt unveraendert');
   cases.push({name,selection_mode:selection.mode,pair_index:pairIndex,board_byte:board,revision:0xb0,control,raw_pair:[L,R],
    prefix_steps:prefix.steps,builder_entry:0xd3028438,builder_stop:builder.pc,builder_steps:builder.steps,
    continuous_builder_context:true,builder_T_hex:built.subarray(16,16+0x78).toString('hex'),builder_T_sha256:sha256(built.subarray(16,16+0x78)),
    builder_stores:fieldStores,explicit_T_injections:injections,validator_T_sha256:sha256(input.subarray(16,16+0x78)),
    validator_entry_after_unexecuted_helper:0xd302870c,validator_steps_including_caller:c.steps,validator_T_reads:m.events.filter(e=>e.op==='r'&&e.a>=T&&e.a<T+0x78),
    real_helper_calls:calls,external_validator_stores:external,minimum_SP:minimumSP,stop:c.pc,diagnostic_line:line,published:line===null,
    same_memory_object:true,entire_T_rebuilt_by_host:false,builder_T_mutated_by_host:injections.length>0,physical_units_proven:false});
  }
 }
 check(cases.length===32&&cases.filter(x=>x.published).length===8,'Fester Fallumfang');
 const after=verifyWork330(ROOT);check(equal(before,after),'Erhaltung stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Originalstream erhalten');
 const sources=['src/analysis/check_profile_to_radio_3_331.mjs','src/analysis/verify_preservation_3_331.mjs','src/analysis/radio_validator_cpu_3_330.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.331',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),ranges:RANGES,anchors:anchors.map(([address,word])=>({address,word})),
  cases,assertions,ARM_steps:steps,preservation:after,hardware_access:false,network_access:false,RF_reception_proven:false,
  limits:['W-Pointer/Count/Revision und Boardbyte sind eigene Vorgaben; keine ausgefuehrte Auswahl-/Kopier-/Allokationskette.',
   'Builder startet hinter unbekannten Helfern mit echtem Prefixregisterkontext; r4=T und Paariteration werden explizit gesetzt.',
   'B0 laeuft durchgehend bis8694; before-gain ist eine bewusst vor8684 abgeschnittene Negativkontrolle.',
   '8694..870C samt Helfer D10046BC wird nicht ausgefuehrt; frischer CPU-Kontext startet870C im selben RAM. Dessen hypothetischer Erhalt des T ist keine Originalgarantie.',
   'Logger und Diagnosecallee unbetreten; kein voller Ruecklauf, Livebesitz, DMA, wirksame RF-Konfiguration, MHz oder Sampletakt.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');
 if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 try{const r=checkProfileToRadio(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,published:r.cases.filter(x=>x.published).length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false,network:false}));}
 catch(e){if(out!=='-')fs.writeFileSync(out,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sha256(fs.readFileSync(fileURLToPath(import.meta.url)))},null,2)+'\n',{flag:'wx'});throw e;}
}
