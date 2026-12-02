/* Begrenzte Originalfragmente, ausschließlich expliziter synthetischer RAM.
 * Kein durchgängiger Firmwarelauf: Nachaufruf- und Completionzustände sind neu vorgegeben.
 * node check_arm_completion_3_305.mjs ORIGINAL_RECORDS NEUER_BELEG (oder -)
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork304} from './verify_preservation_3_305.mjs';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32WithRSB} from './a32_rsb_3_305.mjs';
import {runRSBControls} from './a32_rsb_controls_3_305.mjs';
const [input,output]=process.argv.slice(2);
if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_RECORDS NEUER_BELEG erforderlich');
if(output!=='-'&&fs.existsSync(output))throw Error('Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const preservation=verifyWork304(root),image=loadOriginalARM(input),controls=runRSBControls();
let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
const specifications={
 mode:[0x192a4,0x19370,'cffb088e3df71ae7e8025145d79d12579d9a9ac7aa0020d0de2106c3ba6948fd'],
 request:[0xcb1c,0xcdd0,'13cae50d8d3bea387dd1f677c9eda7cc096dd4fafe39e18866536cc408f20ae6'],
 completion_tail:[0xd0d0,0xd144,'5c4cb415c88e9bea172860c8a8e76fa9a1330e6e9c1306240f0db33b4c817112'],
 done_callback:[0x1921c,0x19240,'08f01affa1bf0d23192b9c0a606efd3f16c61b5c59a3511e2955afdf71904557'],
 cursor:[0x19120,0x19150,'6d08f07c8f0d885ec04b989f229354f5a041209003f743a10479d48ad3be6bbc'],
 B_callback:[0x1a0ac,0x1a114,'f7ccf3a1c73db883bcc9176c07e7f76ca61dd71f5d19f5759bed1aa8182697a5'],
 helper:[0x1fac,0x2028,'c93a6b0b6382aeba8655505169f048f929fd23b2ca3b5f1b9372bd92cb64a8fd'],
 submit:[0x18bb8,0x18c28,'d7b0d4266dda06fa9d8d3c3077acf7400f0cf3887261ea2da5aa2ff3be5122ce'],
 B_dispatcher:[0x1a1b0,0x1a26c,'0cb6a6ec10c7231be0e1ed6df6aeecf916e2b9611c73718c1e87a6f1253f5814'],
 special_alternate:[0x19fbc,0x1a024,'c59340b01a0e49f8e11947049df051749a69fbdab097aa5a884a617215499bb9'],
 null_template:[0x27988,0x279a4,'3addfb141cd7c9c4c6543a82191a3707ac29c7a041217782e61d4d91c691aee8'],
 callsite:[0x3d6c,0x3d8c,'d456f5758555489a2f20dd63a5ca98a0deeb3e2e25ee1a627380280bd835aa86'],
 request_dispatcher_q4:[0xd478,0xd4a8,'f27c26f336e1296159815666e176da30518615d40ddc5fe18c9128c4dc683e5f'],
 request_dispatcher_q6:[0xd4f8,0xd508,'55b9c5f93a367fe465247318191e1565da4d61684be9295753fddd13bca44a01']
};
const ranges={};
for(const [name,[begin,end,pin]] of Object.entries(specifications)) {
 const digest=sha256(image.read(begin,end-begin));if(pin)check(digest===pin,'Bereichshash '+name);
 ranges[name]={begin,end_exclusive:end,sha256:digest};
}
const anchors=new Map([
 [0x192ec,0xe3520000],[0x192f0,0x0a00000c],[0x19308,0xe5813040],
 [0xcc58,0xe5cc300f],[0xcc5c,0xe58c7010],[0xcd60,0xf57ff04f],
 [0xd0a0,0xe1a05b83],[0xd0a4,0xe1a05ba5],[0xd0a8,0xe7e234d3],
 [0xd0dc,0xe5d3200f],[0xd0e8,0xe5930010],[0xd13c,0xe5903024],[0xd140,0xe12fff33],
 [0x18bb8,0xf57ff04f],[0x1a1cc,0xe58218a4],[0x1a1e0,0xe593400c],
 [0x1a1ec,0xe5932010],[0x1a1f8,0xe5930014],[0x1a1fc,0xe12fff32],
 [0x2014,0xe3a02701],[0x2018,0xe3a03102],[0x201c,0xe5832c2c],[0x1fd8,0xe5823000],
 [0x1a0cc,0xe5824000],[0x1a0ec,0x3a000005],[0x1a10c,0xebfffcc1],
 [0x1a004,0xe5813040]
]);
for(const [address,word] of anchors)check(image.word(address)===word,'Originalanker '+address.toString(16));
check(image.read(0x27988,0x1c).every(b=>b===0),'Nulltemplate');
const OBJ=0x30000000,A=0x31000000,B=0x31000040,FRAME=0x40000000,STACK=0x42000000,SP=STACK+0xf00;
const STATE=0x2e9cc,Q=0x30a6c,REQUESTS=0x44000000,STATUS=0x45000000,DONE=0x2200357c,RING=0x46000000,RET=0x47000000;
function fixture(mode=1,length=144,limit=0x6c0,marker=0) {
 const m=new A32Memory();
 for(const [name,r] of Object.entries(ranges))if(name!=='null_template')m.map(name,r.begin,r.end_exclusive-r.begin,'rx',image.read(r.begin,r.end_exclusive-r.begin));
 for(const [name,address,n] of [['Obj',OBJ,0x80],['A',A,0x20],['B',B,0x20],['Frame',FRAME,0x200],
  ['Stack',STACK,0x1000],['State',STATE,0x100],['Queues',0x308ec,0x300],['Requests',REQUESTS,0x3800],
  ['Status',STATUS,4],['ObjectRing',RING,0x40],['GlobalCursor',0x33e10,4],['RingStart',0x3388c,4],['RingEnd',0x3389c,4],
  ['HelperGate',0x2d0e4,4],['HelperTarget',0x30348,4],['HelperValue',0x3028c,4],['SeparateHelperTarget',0x48000000,4]])m.map('synthetic-'+name,address,n,'rw');
 const mb=Buffer.alloc(4);mb.writeUInt32LE(mode);m.map('synthetic-read-only-mode',0xc0000560,4,'r',mb);
 m.map('synthetic-unmodified-Done-ring',DONE,1024,'r',Buffer.alloc(1024,0x5a));
 m.write32(OBJ+4,A);m.write32(OBJ+8,B);m.write32(OBJ+0x24,0x5a5a5a5a);m.write32(OBJ+0x2c,0x22010000);m.write32(OBJ+0x30,FRAME);
 m.write16(FRAME+0x60,length);const initial=Buffer.alloc(4);initial.writeUInt32BE(marker);m.write32(FRAME+0x40,initial.readUInt32LE());
 m.write16(STATE+0x2e,limit);m.write32(STATE+0x64,DONE);m.write32(STATE+0x68,DONE+1020);m.write32(STATE+0x6c,DONE);
 m.write16(B,4);m.write32(B+4,OBJ+0x2c);m.write32(B+0x10,0x1a0ac);m.write32(B+0x14,OBJ);
 m.write32(Q,REQUESTS);m.write32(0x3388c,RING);m.write32(0x3389c,RING+0x40);m.write32(0x33e10,RING);
 return {m};
}
function cpu(f,pc) {const c=new A32WithRSB(f.m);c.pc=pc;c.r[13]=SP;c.r[14]=RET;return c;}
function run(c,stops,budget=300) {
 const start=c.steps;
 while(!stops.includes(c.pc)) {
  if(c.steps-start>=budget)throw Error('Modellbudget');
  try{c.step();}catch(e){throw Error(e.message+' bei ARM '+c.pc.toString(16));}
 }
 const n=c.steps-start;steps+=n;
 check(!c.trace.some(t=>stops.includes(t.PC)),'Stopziel nicht ausgeführt');return n;
}
const modeCases=[];
for(const mode of [0,1,2,0xffffffff])for(const marker of [0,0x0000ecec,0xecececec])
 for(const [length,limit] of [[0,0],[1,1],[3,2],[143,143],[144,143],[144,1728],[1728,1728],[1729,1728],[65533,65535],[65535,65535]]) {
  const f=fixture(mode,length,limit,marker),c=cpu(f,0x192a4);c.r[0]=OBJ;
  const n=run(c,[0x18bb8,0xcb1c]),frameLength=length>limit?500:length,rounded=Math.ceil(frameLength/4)*4;
  const expectedA=rounded>limit?500:rounded;
  const actualMarker=Buffer.from(f.m.readBytes(FRAME+0x40,4)).readUInt32BE();
  check(c.pc===(mode?0xcb1c:0x18bb8),'Null-/Nichtnullgate');
  check(actualMarker===(mode?0x0000ecec:marker),'Marker überschrieben oder erhalten');
  check(f.m.read16(FRAME+0x60)===frameLength,'Frame-Längenbegrenzung');
  check(mode?f.m.read32(OBJ+0x24)===0x1921c:f.m.read32(OBJ+0x24)===0x5a5a5a5a,'Callback vor erster Calleegrenze');
  if(!mode)check(f.m.read16(A)===expectedA&&f.m.read32(A+4)===FRAME&&f.m.read32(A+8)===0x22010000,'A-Länge und Zeiger');
  modeCases.push({mode,initial_marker_PPC_BE:marker,length,limit,frame_length:frameLength,A_length:mode?null:expectedA,
   final_marker_PPC_BE:actualMarker,stop:c.pc,steps:n});
 }
const prefixCases=[];
for(const opt of [0,1])for(const supplied of [0,7]) {
 const f=fixture(),c=cpu(f,0xcb1c);c.r[0]=OBJ;c.r[1]=1;c.r[2]=supplied;c.r[3]=opt;
 const n=run(c,[0x185a8,0xcb94]);
 check(c.r[4]===(opt?6:4)&&c.r[7]===OBJ,'Queuewahl und Obj');
 if(!supplied)check(c.pc===0x185a8&&c.r[0]===FRAME+0x6c&&c.r[1]===FRAME+0x66,'Unbekannter Helfer');
 else check(c.pc===0xcb94&&c.r[5]===0x308ec+96*(opt?6:4),'Queuekontext vor Statusread');
 prefixCases.push({optional_argument:opt,synthetic_supplied_value:supplied,stop:c.pc,steps:n});
}
const requestCases=[],completionCases=[];
for(const source of [0x22010000,0x22010003,0xfffffff0])for(const originalLength of [0,144,65535])
 for(const prefixLength of [0,0x40,0xffff])for(const pending of [0,1]) {
  const f=fixture(1,originalLength),entry=REQUESTS;
  // Expliziter neuer Kontext hinter unbekannten Helfern und Statusreads.
  f.m.write32(OBJ+0x2c,source);f.m.write16(OBJ+0x36,prefixLength);
  for(let i=0;i<0x1c;i++)f.m.write8(entry+i,image.read(0x27988+i,1)[0]);
  f.m.write32(SP+8,source);f.m.write32(SP+0xc,1);f.m.write32(SP+4,pending);
  f.m.write32(Q+4,REQUESTS+0x37e4);f.m.write32(Q+0x4c,REQUESTS);f.m.write32(Q+0x50,REQUESTS+0x37e4);
  const c=cpu(f,0xcc30);c.r[5]=Q;c.r[6]=FRAME;c.r[7]=OBJ;c.r[8]=0;c.r[9]=7;c.r[10]=2;c.r[12]=entry;
  const n=run(c,[0xb3ac,0xcdc0]);
  check(f.m.read32(entry+4)===FRAME+0x60&&f.m.read32(entry+8)===(source+0x60)>>>0,'Requestquelle/-ziel');
  check(f.m.read8(entry+0xf)===3&&f.m.read32(entry+0x10)===OBJ&&f.m.read16(entry+2)===0x6302,'Requesttyp/Argument/Kontrolle');
  check(f.m.read16(FRAME+0x60)===((originalLength-prefixLength)&65535),'Längenabzug modulo 16 Bit');
  check(c.pc===(pending?0xcdc0:0xb3ac),'Pending oder direkte Helpergrenze');
  if(pending)check(f.m.read32(Q+0x58)===entry+0x1c&&f.m.read32(Q+0x54)===1,'Pendingcursor/-zähler');
  check([...f.m.readBytes(DONE,1024)].every(v=>v===0x5a),'Done nicht beschrieben');
  requestCases.push({source,original_length:originalLength,prefix_length:prefixLength,pending:!!pending,stop:c.pc,steps:n,
   post_helper_context_synthetic:true,request_bytes:Array.from(f.m.readBytes(entry,0x1c))});
 }
// Completion ist NICHT aus Requestvorbereitung abgeleitet: jeder Fall neue RAM-/Statusvorgaben.
for(const index of [0,1,255,511])for(const kind of ['ok','wrong_type','error'])for(const doneIndex of [0,255]) {
 const f=fixture(1,104),entry=REQUESTS+0x1c*index;f.m.write16(OBJ+0x36,40);f.m.write32(OBJ+0x24,0x1921c);
 f.m.write8(entry+0xf,kind==='wrong_type'?2:3);f.m.write32(entry+0x10,OBJ);
 const status=((kind==='error'?0xa0000000:0x80000000)|(4<<9)|index)>>>0;
 f.m.write32(STATUS,status);f.m.write32(STATE+0x6c,DONE+doneIndex*4);
 check((status&0x1ff)===index&&((status>>>9)&7)===4,'Injizierter Status passend zu vorgegebenem Index/Queue');
 const c=cpu(f,0xd0d0);c.r[4]=STATUS;c.r[5]=index;c.r[6]=Q;c.r[8]=4;c.r[10]=0xc0000000;
 const n=run(c,[0x1921c,0xd144,0xd0f8]);
 check(c.pc===(kind==='ok'?0x1921c:kind==='wrong_type'?0xd144:0xd0f8),'Typ-/Fehler-/Callbackgrenze');
 if(kind==='ok') {
  check(c.r[0]===OBJ&&f.m.read16(FRAME+0x60)===144&&c.r[14]===0xd144,'Callbackziel/Argument/Längenrücknahme');
  const more=run(c,[0x18bb8]);
  check(c.r[0]===B&&f.m.read32(B+8)===DONE+doneIndex*4,'B-Ziel aus reserviertem Done-Slot');
  check(f.m.read32(STATE+0x6c)===DONE+(doneIndex===255?0:(doneIndex+1)*4),'Done-Cursor');
  check(f.m.read32(B+4)===OBJ+0x2c&&f.m.read16(B)===4,'Vorbereitete B-Quelle/-Länge');
  check([...f.m.readBytes(DONE,1024)].every(v=>v===0x5a),'Kein Transfer in Done-Ring');
  completionCases.push({index,kind,synthetic_status:status,done_index:doneIndex,steps:n,callback_steps:more,stop:c.pc,active_request_and_status_injected:true});
 } else completionCases.push({index,kind,synthetic_status:status,done_index:doneIndex,steps:n,stop:c.pc,active_request_and_status_injected:true});
}
const helperCases=[];
for(const gate of [0,1,0xffffffff])for(const alias of [false,true]) {
 const f=fixture();f.m.write32(0x2d0e4,gate);f.m.write32(0x30348,alias?OBJ+0x2c:0x48000000);f.m.write32(0x3028c,0xdeadbeef);
 const c=cpu(f,0x1fac),n=run(c,[RET]);
 check(f.m.read32(OBJ+0x2c)===(gate&&alias?0xdeadbeef:0x22010000),'Synthetischer Alias ändert Quelle');
 check(f.m.read32(0x48000000)===(gate&&!alias?0xdeadbeef:0),'Getrenntes RAM-Ziel');
 helperCases.push({gate,target_aliases_source:alias,source_after:f.m.read32(OBJ+0x2c),steps:n,live_alias_claim:false});
}
const cacheTailCases=[];
for(const cursor of [RING,RING+0x3c,RING+0x40,OBJ+0x2c]) {
 const f=fixture();f.m.write32(0x33e10,cursor);const c=cpu(f,0x1a0c0);c.r[4]=OBJ;
 if(cursor===RING+0x40) {
  const n=run(c,[0x1a0cc]);let rejected=false;try{c.step();}catch(e){rejected=/Unmapped\/forbidden/.test(e.message);}
  check(rejected&&c.pc===0x1a0cc&&f.m.read32(0x33e10)===cursor,'Kein Originalbereichstest vor Modellschutz');
  cacheTailCases.push({cursor,steps:n,stop:c.pc,store_rejected_by_model_mapping:true,original_bounds_check:false,
   after_2010_context_synthetic:true,cleanup_executed:false});continue;
 }
 const beforeCleanup=run(c,[0x1a0d0]);check(f.m.read32(cursor)===OBJ&&f.m.read32(0x33e10)===cursor,'Obj zuerst gespeichert');
 const more=run(c,[0x19418]),next=cursor+4>=RING+0x40?RING:cursor+4;
 check(f.m.read32(0x33e10)===next&&c.r[0]===OBJ,'Cursorwrap vor Bereinigung');
 check(f.m.read32(OBJ+0x2c)===(cursor===OBJ+0x2c?OBJ:0x22010000),'Ringalias ist eigene Modellbedingung');
 cacheTailCases.push({cursor,source_alias:cursor===OBJ+0x2c,source_after:f.m.read32(OBJ+0x2c),steps:beforeCleanup+more,
  stop:c.pc,after_2010_context_synthetic:true,cleanup_executed:false});
}
const MMIOBoundaries=[];
for(const [start,stop] of [[0x2010,0x201c],[0x1a1b0,0x1a1cc]]) {
 const f=fixture(),c=cpu(f,start),n=run(c,[stop]);
 if(start===0x2010)check(c.r[2]===0x40000&&c.r[3]===0x80000000,'MMIO-Konstanten korrekt rotiert');
 MMIOBoundaries.push({start,stop,steps:n,store_executed:false});
}
const BDispatchCases=[];
for(const callback of [0,0x1a0ac]) {
 const f=fixture(),c=cpu(f,0x1a1ec);f.m.write32(B+0xc,0x5a5a5a5a);f.m.write32(B+0x10,callback);
 c.r[3]=B;c.r[4]=0x4a4a4a4a;
 const n=run(c,[0x1a0ac,0x1a200]);
 check(c.pc===(callback?0x1a0ac:0x1a200),'B-Callback bedingt');
 if(callback)check(c.r[0]===OBJ&&c.r[14]===0x1a200,'B-Argument/Link');
 BDispatchCases.push({callback,stop:c.pc,steps:n,after_MMIO_context_synthetic:true});
}
if(sha256(fs.readFileSync(input))!==ORIGINAL_ARM_RECORD_SHA256)throw Error('Original geändert');
const after=verifyWork304(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
if(modeCases.length!==120||prefixCases.length!==4||requestCases.length!==54||completionCases.length!==24||
 helperCases.length!==6||cacheTailCases.length!==4||MMIOBoundaries.length!==2||BDispatchCases.length!==2||
 controls.total_cases!==502||controls.total_assertions!==975||assertions!==1198||steps!==6660)
 throw Error('Fest gebundener Prüfumfang 3.305 abweichend');
const sources=['src/analysis/check_arm_completion_3_305.mjs','src/analysis/a32_rsb_3_305.mjs','src/analysis/a32_rsb_controls_3_305.mjs',
 'src/analysis/verify_preservation_3_305.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_controls_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
const report={ok:true,work_milestone:'3.305',created_utc:new Date().toISOString(),hardware_access:false,
 original_ARM_record_sha256:ORIGINAL_ARM_RECORD_SHA256,record_summary:image.summary,ranges,
 anchors:[...anchors].map(([ARM,word])=>({ARM,word:word.toString(16).padStart(8,'0')})),
 controls,mode_cases:modeCases,CB1C_prefix_cases:prefixCases,request_cases:requestCases,completion_cases:completionCases,
 helper_alias_cases:helperCases,cache_tail_cases:cacheTailCases,MMIO_boundaries:MMIOBoundaries,B_dispatch_cases:BDispatchCases,
 assertions,original_instruction_steps:steps,actual_transfer_executed:false,completion_status_measured:false,
 original_unknown_callees_executed:false,original_MMIO_executed:false,DSB_executed:false,hardware_ARM_execution:false,
 cache_DMA_MMIO_semantics:false,source_lifetime_proven:false,normal_format_from_mode_0_proven:false,preservation:after,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Getrennte synthetische Einstiege sind kein durchgehender Aufruflauf oder Hardwareabschluss.',
  'Completionindex und aktive Requestbytes werden ausdrücklich injiziert; deren Ankunft ist nicht bewiesen.',
  'Die Zweige belegen numerischen Datenfluss, keine fremde Funktionssignatur oder DMA-/RF-Semantik.',
  'Aliasfälle sind abstrakte Gegenbeispiele, keine gemessenen Livebelegungen.',
  'Nullmodus erhält den bisherigen Marker; Callback 1921C ist kein Normalformatnachweis.']};
if(output!=='-')fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,mode_cases:modeCases.length,request_cases:requestCases.length,completion_cases:completionCases.length,
 controls:controls.total_cases,control_assertions:controls.total_assertions,assertions,steps,hardware:false}));
