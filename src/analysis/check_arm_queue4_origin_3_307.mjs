/* Hohe Originalfragmente nur im eigenen RAM-Modell; Statusdecode nur statisch.
 * node check_arm_queue4_origin_3_307.mjs ORIGINAL_RECORDS NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork306} from './verify_preservation_3_307.mjs';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
const [input,output]=process.argv.slice(2);
if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_RECORDS NEUER_BELEG erforderlich');
if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork306(root),image=loadOriginalARM(input);
let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
const specs={
 request_allocator:[0xd1020b60,0xd1020b74,'326227cc50f7e29f40843d1eff85d5b2df4eca655099821d083152dbb02bc8c9'],
 request_fields:[0xd1020bcc,0xd1020bf4,'8c1054f24650f2fa06f5fa5fb27bba2e111f80136d44d51231e38fcc9266da9e'],
 completion_allocator:[0xd1020cc0,0xd1020cd0,'9bc374a1133edcc7d8577f3fd2ccc503967685c7b75d41b2c44c53df3011acfe'],
 completion_fields:[0xd1020d08,0xd1020d30,'3d62ff537c127437d377b3dc326f7c61a647d8639fbdb78c7fcf0c39510192ac'],
 cursor_fields:[0xd1020e40,0xd1020e5c,'94a9b7926ccc31ac3b06fbe4f851d9fd9cef70acc5cfbb83e798ff62861b865d'],
 gate_pointer:[0xd1020ea0,0xd1020eb4,'093c4b6ac9a176b59b6acb183b42562607289fe56e05093e5ed365f314c07300'],
 ack_pointer:[0xd1020eb4,0xd1020ec8,'dcde93d12dc239ee2edbe630dfa29f2d7405e0d193dedfc2cbd3e0c9b2a78f3a'],
 capacity_table:[0x2896c,0x28988,'85036242719aa237f18de0095ba36931ff262cd38717f8ed0a956eaeffb677c5'],
 status_prefix:[0xd020,0xd060,'88f4f94f6f7dce5dbf1ab87fe9aa4be91e5a0840088503c80b39d5d2b0f00a1c'],
 status_decoder:[0xd060,0xd0d0,'60bf55e384ea8a6aa3ca2137a77054e91c1ff4eba5ada6bcade9d0d54db47944'],
 request_wrap:[0xcd48,0xcd58,'b1b4296a96916e457eb7b93545ee13f9d97cc55cdfdcc2145975c28b6d55b466'],
 completion_wrap:[0xd14c,0xd160,'32991a8662ab2cd1391796c00a3a185640ceab1f1144a348be66f6d859bd6ffc']
};
for(const[name,[a,b,h]]of Object.entries(specs))check(sha256(image.read(a,b-a))===h,'Bereich '+name);
const anchors=new Map([
 [0xd1020bdc,0xe5843180],[0xd1020be8,0xe5842184],[0xd1020d18,0xe58431a8],[0xd1020d24,0xe58421ac],
 [0xd1020e48,0xe7804008],[0xd1020e50,0xe7804007],[0xd1020e58,0xe5034030],
 [0xd1020eb0,0xe503402c],[0xd1020ec4,0xe5034028],
 [0xd03c,0xe5964030],[0xd048,0xe5931600],[0xd054,0xe5821000],[0xd058,0xe5933600],[0xd05c,0xe5863040],
 [0xd060,0xe5963034],[0xd064,0xe5933000],[0xd06c,0x0a00005a],[0xd070,0xe5943000],[0xd078,0xaa000041],
 [0xd0a0,0xe1a05b83],[0xd0a4,0xe1a05ba5],[0xd0a8,0xe7e234d3],[0xd0b0,0x0a000006],
 [0xcd48,0xe28c401c],[0xcd54,0x85954000],[0xd14c,0xe4843004],[0xd15c,0x85964028]
]);
for(const[a,w]of anchors)check(image.word(a)===w,'Originalanker '+a.toString(16));
const capacities=Array.from({length:7},(_,i)=>image.word(0x2896c+4*i));
check(JSON.stringify(capacities)===JSON.stringify([55,95,400,400,256,100,20]),'Originalkapazitäten');
const BASE=0x308ec,Q=BASE+4*0x60,STACK=0x42000000,SP=STACK+0xf00;
function fixture() {
 const m=new A32Memory();for(const[name,[a,b]]of Object.entries(specs))if(name!=='capacity_table')m.map(name,a,b-a,'rx',image.read(a,b-a));
 m.map('synthetic-queue-contexts',BASE,0x300,'rw',Buffer.alloc(0x300,0xa5));
 m.map('synthetic-stack',STACK,0x1000,'rw');return {m};
}
function cpu(f,pc){const c=new A32Subset(f.m);c.pc=pc;c.r[13]=SP;return c;}
function run(c,stops,budget=100){const before=c.steps;while(!stops.includes(c.pc)){
 if(c.steps-before>=budget)throw Error('Modellbudget');c.step();}
 const n=c.steps-before;steps+=n;check(!c.trace.some(t=>stops.includes(t.PC)),'Stoppziel nicht ausgeführt');return n;}
const allocatorCases=[];
for(const [start,amount]of [[0xd1020b60,0x9268],[0xd1020cc0,0x14c8]]) {
 const f=fixture(),c=cpu(f,start);c.r[7]=0x32f4;const n=run(c,[0x32f4]);
 check(c.r[0]===amount&&c.r[1]===16,'Allocatorargumente');
 allocatorCases.push({start,requested_bytes:c.r[0],argument_1:c.r[1],stop:c.pc,steps:n,allocator_executed:false});
}
const constructors=[],prefixCases=[],requestWrapCases=[],completionWrapCases=[];
for(const R of [0x50000000,0x51000000])for(const L of [0x52000000,0x53000000]) {
 const f=fixture();let n=0;
 for(const [start,end,value]of [[0xd1020bcc,0xd1020bf4,R],[0xd1020d08,0xd1020d30,L]]) {
  const c=cpu(f,start);c.r[0]=value;c.r[4]=BASE;n+=run(c,[end]);
 }
 let c=cpu(f,0xd1020e54);c.r[3]=Q+0x60;n+=run(c,[0xd1020e5c]);
 c=cpu(f,0xd1020ea0);c.r[2]=4;c.r[3]=Q+0x60;n+=run(c,[0xd1020ec8]);
 const requestBegin=f.m.read32(Q),requestLast=f.m.read32(Q+4),statusBegin=f.m.read32(Q+0x28),statusLast=f.m.read32(Q+0x2c);
 check(requestBegin===R+0x67e8&&requestLast===R+0x83cc,'Queue4-Requestgrenzen');
 check(statusBegin===L+0xed8&&statusLast===L+0x12d4,'Queue4-Statusgrenzen');
 check((requestLast-requestBegin)/0x1c+1===256&&(statusLast-statusBegin)/4+1===256,'Inklusive Enden ergeben 256 Slots');
 check(f.m.read32(Q+0x30)===statusBegin,'Anfangscursor');
 check(f.m.read32(Q+0x34)===0x9000a1d0&&f.m.read32(Q+0x38)===0x9000a1b0,'Numerische Gate-/Ackzeiger');
 check(requestLast+0x1c===R+0x83e8&&statusLast+4===L+0x12d8,'Exklusive Enden');
 constructors.push({synthetic_request_allocation:R,synthetic_completion_allocation:L,request_begin:requestBegin,
  request_last_inclusive:requestLast,request_end_exclusive:requestLast+0x1c,request_slots:256,request_stride:0x1c,
  status_begin:statusBegin,status_last_inclusive:statusLast,status_end_exclusive:statusLast+4,status_slots:256,status_stride:4,
  cursor:f.m.read32(Q+0x30),gate_pointer:f.m.read32(Q+0x34),ack_pointer:f.m.read32(Q+0x38),steps:n,
  post_allocator_contexts_synthetic:true,original_MMIO_stores_executed:false});
 c=cpu(f,0xd020);c.r[0]=4;const p=run(c,[0xd048]);
 check(c.r[6]===Q&&c.r[4]===statusBegin&&c.r[3]+0x600===0x8000a600,'Statuspräfix vor erstem Registerread');
 prefixCases.push({R,L,loaded_cursor:c.r[4],stopped_read_address:c.r[3]+0x600,stop:c.pc,steps:p,MMIO_read_executed:false});
 for(const cursor of [requestBegin,requestLast-0x1c,requestLast,requestLast+0x1c]) {
  c=cpu(f,0xcd48);c.r[5]=Q;c.r[12]=cursor;const s=run(c,[0xcd58]);
  const next=cursor+0x1c>requestLast?requestBegin:cursor+0x1c;
  check(c.r[4]===next,'Unsigned-HI-Requestwrap');
  requestWrapCases.push({cursor,input_within_original_span:cursor<=requestLast,next:c.r[4],steps:s});
 }
 for(const nextCandidate of [statusBegin+4,statusLast,statusLast+4,statusLast+8]) {
  // Neuer synthetischer Zustand hinter dem NICHT ausgeführten Postindexstore D14C.
  c=cpu(f,0xd154);c.r[6]=Q;c.r[4]=nextCandidate;const s=run(c,[0xd160]);
  check(c.r[4]===(nextCandidate>statusLast?statusBegin:nextCandidate),'Unsigned-HI-Statuswrap');
  completionWrapCases.push({next_candidate:nextCandidate,next:c.r[4],steps:s,postindex_store_executed:false,entry_context_synthetic:true});
 }
}
const lsl=image.word(0xd0a0),lsr=image.word(0xd0a4),ubfx=image.word(0xd0a8);
check((lsl>>>7&31)===23&&(lsl>>>5&3)===0&&(lsr>>>7&31)===23&&(lsr>>>5&3)===1,'Statische LSL/LSR-Indexextraktion');
const indexBits=32-23,queueShift=ubfx>>>7&31,queueWidth=(ubfx>>>16&31)+1;
check(indexBits===9&&queueShift===9&&queueWidth===3,'Statische Decoderbitfelder');
const staticStatusRows=[];
for(const gate of [0,1])for(const signBit of [0,1])for(const index of [0,1,255,256,511])for(const queue of [3,4,6]) {
 const word=((signBit?0x80000000:0)|(queue<<queueShift)|index)>>>0;
 const decodedIndex=word%2**indexBits,decodedQueue=Math.floor(word/2**queueShift)%2**queueWidth;
 const stop=!gate?0xd1dc:!signBit?0xd184:decodedQueue!==4?0xd0b4:0xd0d0;
 const within=decodedIndex<capacities[4];
 staticStatusRows.push({synthetic_gate:gate,synthetic_status_word:word,index:decodedIndex,queue:decodedQueue,
  static_predicted_branch_boundary:stop,index_within_queue4_span:within,
  request_offset:decodedIndex*0x1c,status_decoder_executed:false});
}
// Grenzen aus Originalfeldern gegen numerische spätere Entry-Auswahl vergleichen, ohne zu dereferenzieren.
const staticIndexRows=[0,1,255,256,511].map(index=>({index,offset:index*0x1c,
 full_entry_within_request_span:index*0x1c+0x1c<=256*0x1c,live_index_validity_proven:false}));
check(staticIndexRows.filter(r=>r.full_entry_within_request_span).length===3,'Numerische Indexvertrauensgrenze');
if(sha256(fs.readFileSync(input))!==ORIGINAL_ARM_RECORD_SHA256)throw Error('Original geändert');
const after=verifyWork306(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
if(allocatorCases.length!==2||constructors.length!==4||prefixCases.length!==4||requestWrapCases.length!==16||
 completionWrapCases.length!==16||staticStatusRows.length!==60||assertions!==159||steps!==288)
 throw Error('Fest gebundener Prüfumfang 3.307 abweichend');
const sources=['src/analysis/check_arm_queue4_origin_3_307.mjs','src/analysis/verify_preservation_3_307.mjs',
 'src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
const report={ok:true,work_milestone:'3.307',created_utc:new Date().toISOString(),hardware_access:false,
 original_ARM_record_sha256:ORIGINAL_ARM_RECORD_SHA256,record_summary:image.summary,
 ranges:Object.fromEntries(Object.entries(specs).map(([name,[a,b,h]])=>[name,{begin:a,end_exclusive:b,sha256:h}])),
 anchors:[...anchors].map(([ARM,word])=>({ARM,word:word.toString(16).padStart(8,'0')})),queue:4,queue_context:Q,
 original_capacity_table:capacities,allocator_prefix_cases:allocatorCases,constructor_fragment_cases:constructors,
 status_prefix_cases:prefixCases,request_wrap_cases:requestWrapCases,completion_wrap_cases:completionWrapCases,
 static_decoder:{index_bits:indexBits,queue_shift:queueShift,queue_width:queueWidth,executed:false},
 static_status_rows:staticStatusRows,static_index_rows:staticIndexRows,assertions,original_model_steps:steps,
 synthetic_context_initial_sentinel:0xa5,allocator_executed:false,MMIO_reads_or_stores_executed:false,
 status_postindex_store_executed:false,status_decoder_executed:false,
 original_live_status_observed:false,high_memory_readiness_proven:false,DMA_completion_proven:false,original_bug_proven:false,
 historical_511_cases_are_numeric_controls:true,original_bytes_exported:false,preservation:after,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Hohe Originalfragmente laufen nur im eigenen RAM-Modell mit getrennt synthetischen Allocatorrückgaben und Registerkontexten.',
  'Cursor-/Gatezeiger sind numerische Originalwerte; Registerfunktion und echte Statusherkunft bleiben offen.',
  'D060..D0D0 ist ausschließlich statisch interpretiert, nicht ausgeführt. Die Statuszeilen sind keine gemessenen oder emulierten Completions.',
  '9-Bit-Index versus 256 Slots ist eine Vertrauensgrenze zum Produzenten, kein Nachweis ungültiger Livewerte oder eines Originalfehlers.',
  'Kein MMIO, DMA, IRQ, Cache, MMU oder physischer Takt modelliert; eigener Lader und Hardware bleiben unverändert.']};
if(output!=='-')fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,constructors:constructors.length,allocator_prefixes:allocatorCases.length,status_prefixes:prefixCases.length,
 request_wraps:requestWrapCases.length,completion_wraps:completionWrapCases.length,static_status_rows:staticStatusRows.length,
 assertions,steps,hardware:false}));
