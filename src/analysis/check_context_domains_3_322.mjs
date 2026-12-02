/* Zwei getrennte Original-RAM-Verträge; kein gesamter Worker/Allocator.
 * node check_context_domains_3_322.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';import {A32SignedByte,signedByteControls} from './a32_signed_byte_3_322.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {verifyWork321} from './verify_preservation_3_322.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),H=0xd35a29c0,C0=H+0x28,CEND=0xd35e9d88,CSTRIDE=0x5ef8,
 A0=0xd3556098,AEND=0xd35a1c98,ASTRIDE=0x978,K=0xd34f1aac,L4=0xd3555a24,L3=0xd3555a2c,SP=0x65000f00;
const RANGES={
 A_origin:[0xd302eb24,0xd302eb3c,'1561d6443296f4f2b3649d67ef4b5b1552b20a9f9c840043d986e583fe86b0fe'],
 A_stride:[0xd302ee30,0xd302ee40,'02c7db5318108676b7a711f09a0864cfdbebde85d36e386c93fe9e41731e11f8'],
 pool_entry:[0xd30129b8,0xd30129d4,'60c8c7a3311ff5ca4bb63c0bc33e8eb956701622c55f669fbaf41c98fc59f182'],
 pool_linker:[0xd3012850,0xd301287c,'d13d478e5506e71588160ce0ce3bc7aa712ce24e521a2084acc97503b3bd8b1d'],
 pop:[0xd3011734,0xd3011754,'c0efcc3229bf30f4447452b865870b2cf35c7ecc439bc911f933b2b6d5f030b1'],
 push6:[0xd3011d7c,0xd3011d90,'287f985ebcfdaafc851c53b6f5c1e6772232c27f6563f92153e44d2954deb9b9'],
 push4:[0xd30122b8,0xd30122cc,'e8e8c2fca2767093019256a44fd607c7400f0d2d3dfad804c96d480c99bd3cd5'],
 clamp:[0xd302eb3c,0xd302eb80,'611c5ddd607dad566369f37d9240792d7e99d2274019547d36d4938034bcb973'],
 list_leaf:[0xd302c44c,0xd302c4ac,'e9c6e289b209430384057162003efa57a07ec79059125329de31baf0c9e4e00c'],
 list_literal:[0xd302f87c,0xd302f880,'cc79d2811c46e25f84a2400523a06e046068b95f94ff4c747e9462ee97e29a40']
};
class ReadMemory extends A32Memory {
 constructor(){super();this.byteReads=[];this.record=false;}
 read8(a){const v=super.read8(a);if(this.record)this.byteReads.push({address:a,PC:this.currentPC});return v;}
}
export function checkContexts(file) {
 const before=verifyWork321(ROOT),im=loadOriginalARM(file),controls=signedByteControls();let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};for(const [a,b,h] of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd3011740,0xe5832024],[0xd3011748,0xe584300c],[0xd3011750,0xe5843000],
  [0xd3012878,0xe5803024],[0xd30129cc,0xd35e3e90],[0xd30129d0,CEND],
  [0xd302eb48,0xe1d422d9],[0xd302eb4c,0xe1d630d7],[0xd302eb60,0xe5c43028],[0xd302eb78,0xebfff633],
  [0xd302c4a0,0xe5c0102b],[0xd302c4a8,0xe12fff1e],[0xd302f87c,L4],
  [0xd302eb24,0xe28b4d1a],[0xd302eb28,0xe2844008],[0xd302eb38,0xe24e7e21],
  [0xd302ee30,0xe2844e97],[0xd302ee34,0xe2844008],[0xd302ee38,0xe1540007],[0xd302ee3c,0x1affff3e]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 function memory(){const m=new ReadMemory();for(const [name,[a,b]] of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));return m;}
 const cpu=m=>{const c=new A32SignedByte(m);c.r[13]=SP;c.r[14]=0x66000000;return c;};
 function run(c,stops,budget=180){const start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget');c.step();}const n=c.steps-start;steps+=n;return n;}
 // Nur Link-/Statusbereiche der C-Nodes, keine kompletten Contextobjekte.
 const pm=memory(),nodes=Array.from({length:12},(_,i)=>C0+i*CSTRIDE),expected=new Map(nodes.map(a=>[a,Buffer.alloc(16,0xa5)]));
 pm.map('synthetic-C-head',H+0x24,4,'rw',Buffer.alloc(4,0xa5));for(const a of nodes)pm.map('synthetic-C-link-status',a,16,'rw',expected.get(a));
 const init=cpu(pm);init.pc=0xd30129b8;init.r[4]=H;init.r[6]=0;const initSteps=run(init,[0xd301287c]);let head=nodes.at(-1);
 nodes.forEach((a,i)=>expected.get(a).writeUInt32LE(i?nodes[i-1]:0,0));
 function verifyPool(label){check(pm.read32(H+0x24)===head,'Poolhead '+label);check(nodes.every(a=>Buffer.from(pm.readBytes(a,16)).equals(expected.get(a))),'Exakte Poolbytes '+label);}
 verifyPool('init');check(init.r[13]===SP&&initSteps===91,'Reiner Linker ohne äußeren Funktionsabschluss');
 const popped=[],poolOps=[];
 for(let i=0;i<12;i++) {
  const node=head,next=expected.get(node).readUInt32LE(0),c=cpu(pm);c.pc=0xd3011734;c.r[4]=node;const n=run(c,[0xd3011754]);
  head=next;expected.get(node).writeUInt32LE(1,12);expected.get(node).writeUInt32LE(0,0);verifyPool('pop');popped.push(node);poolOps.push({kind:'pop-prefix',node,head,steps:n});
 }
 check(head===0,'Zwölf gültige Entnahmen leeren Head');
 for(const [i,node] of popped.toReversed().entries()) {
  const use6=i%2===0,c=cpu(pm);c.pc=use6?0xd3011d7c:0xd30122b8;c.r[use6?6:4]=node;
  const n=run(c,[use6?0xd3011d90:0xd30122cc]);expected.get(node).writeUInt32LE(head,0);head=node;verifyPool('push');
  poolOps.push({kind:use6?'push-r6-prefix':'push-r4-prefix',node,head,steps:n});
 }
 check(head===nodes.at(-1)&&nodes.every((a,i)=>pm.read32(a)===(i?nodes[i-1]:0)),'Linktopologie wiederhergestellt');
 check(nodes.every(a=>pm.read32(a+12)===1),'Popstatus bleibt nach Push gesetzt');
 check(C0+12*CSTRIDE===CEND&&A0+128*ASTRIDE===AEND&&AEND<C0,'Nominale disjunkte Ursprungsdomänen');
 const signed8=x=>x>=128?x-256:x,positions=['single','head','middle','tail','same-owner'],clamps=[];
 function clamp(av,kv,skip,position,populated,index) {
  const A=A0+index*ASTRIDE,m=memory(),B=0x60010000,D=0x60010100,N=0x60010200,
   lists=new Map([[L3,position==='same-owner'?[]:position==='single'?[A]:position==='head'?[A,B]:position==='middle'?[B,A,D]:[B,A]],
    [L4,position==='same-owner'?[A]:populated?[N]:[]]]),buffers=new Map([[A,Buffer.alloc(ASTRIDE+16,0x5c)],[B,Buffer.alloc(64,0xa7)],[D,Buffer.alloc(64,0xa7)],[N,Buffer.alloc(64,0xa7)]]),headers=Buffer.alloc(16,0x6b),state=skip?5:position==='same-owner'?4:3;
  const offset=(node,o)=>node===A?o+8:o;
  function setWord(node,o,v){buffers.get(node).writeUInt32LE(v,offset(node,o));}
  function serialize(){for(const [list,arr] of lists){const ho=list-L4;headers.writeUInt32LE(arr.at(-1)??0,ho);headers.writeUInt32LE(arr[0]??0,ho+4);arr.forEach((node,i)=>{setWord(node,8,list);setWord(node,12,arr[i-1]??0);setWord(node,16,arr[i+1]??0);});}}
  serialize();buffers.get(A).writeUInt32LE(0xa1b2c3d,8+0x1c);buffers.get(A)[8+0x29]=av;buffers.get(A)[8+0x2b]=state;
  for(const [node,b] of buffers)m.map('synthetic-A-or-neighbour',node===A?A-8:node,b.length,'rw',b);m.map('synthetic-disjoint-list-headers',L4,16,'rw',headers);
  m.map('synthetic-K-byte7',K+7,1,'r',Buffer.from([kv]));m.map('synthetic-stack',0x65000000,0x1000,'rw',Buffer.alloc(0x1000,0x7c));
  const c=cpu(m);c.pc=0xd302eb3c;c.r[4]=A;c.r[6]=K;m.record=true;const n=run(c,[0xd302ee30,0xd302eb80,0xd302ee08]);m.record=false;
  const minimum=Math.min(signed8(av),signed8(kv)),negative=!skip&&minimum<0,wanted=skip?0xd302ee30:negative?0xd302ee08:0xd302eb80;
  check(c.pc===wanted,'Clamp-/Skip-/Calleerücklaufgrenze');
  if(!skip)buffers.get(A)[8+0x28]=minimum&255;
  if(negative){if(position!=='same-owner'){lists.set(L3,lists.get(L3).filter(a=>a!==A));lists.get(L4).unshift(A);serialize();}buffers.get(A)[8+0x2b]=4;}
  check([...buffers].every(([node,b])=>Buffer.from(m.readBytes(node===A?A-8:node,b.length)).equals(b)),'Exakte A-/Nachbarbytes samt Guards/A1C');
  check(Buffer.from(m.readBytes(L4,16)).equals(headers),'Abstrakte Listenoracle');
  check(c.r[13]===SP&&c.r[4]===A,'Echter Listleaf erhält SP/R4');
  const leaf=c.trace.some(t=>t.PC===0xd302c44c);check(leaf===negative,'Nur negativer Pfad betritt Leaf');
  if(negative){check(c.r[14]===0xd302eb7c&&m.read32(SP-4)===A&&c.trace.some(t=>t.PC===0xd302eb7c),'Echter BL/BX-Rücklauf und Callerbranch');
   check(c.trace.some(t=>t.PC===0xd302c4a0&&t.executed),'Statusstore auch bei bereits gleicher Liste ausgeführt');}
  const wantStack=Buffer.alloc(0x1000,0x7c);if(negative)wantStack.writeUInt32LE(A,SP-0x65000000-4);
  check(Buffer.from(m.readBytes(0x65000000,0x1000)).equals(wantStack),'Exakte Stackbytes und unveränderte Nachbarn');
  check(skip?!m.byteReads.some(e=>e.address===K+7||e.address===A+0x29):m.byteReads.some(e=>e.address===K+7)&&m.byteReads.some(e=>e.address===A+0x29),'State5 vor beiden signierten Reads');
  check(m.read8(K+7)===kv&&m.misalignedCount===0,'Quelle/Alignment');
  clamps.push({A,array_index:index,A29:av,K7:kv,initial_state:state,list_position:position,target_had_other_node:position!=='same-owner'&&populated,
   signed_minimum:skip?null:minimum,negative_leaf_returned:negative,stop:c.pc,steps:n,valid_disjoint_lists_injected:true,outer_worker_or_apply_executed:false});
 }
 const values=[0,1,127,128,255];for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(const skip of [false,true])clamp(values[i],values[j],skip,positions[(i+j)%5],!!((i^j)&1),[0,1,63,127][(i+2*j)%4]);
 check(clamps.length===50&&poolOps.length===24,'Fester Fallumfang');const after=verifyWork321(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 if(assertions!==520||steps!==1018)throw Error('Fester Gesamtumfang 3.322 abweichend');
 const sources=['src/analysis/check_context_domains_3_322.mjs','src/analysis/a32_signed_byte_3_322.mjs','src/analysis/verify_preservation_3_322.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.322',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,original_ARM_sha256:im.source_sha256,record_summary:im.summary,ranges:RANGES,
  anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),C_pool:{H,first:C0,end_exclusive:CEND,stride:CSTRIDE,nodes:12,init_steps:initSteps,head,operations:poolOps,link_topology_restored:true,all_pop_status_words_remain_one:true,full_initial_state_restored:false},
  A_domain:{first:A0,end_exclusive:AEND,stride:ASTRIDE,nominal_nodes:128,origin_and_stride_newly_statically_bound:true,geometry_instructions_executed:false,parent_X_and_copy_LR_from_separate_3_320_contract:true},clamp_cases:clamps,own_opcode_controls:controls,assertions,ARM_steps:steps,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Poolstart29B8 mit r4=H/r6=0 und ClampstartEB3C mit r4=A/r6=K sind getrennte synthetische Kontexte; frühere Initialisierung und Worker-Helfer bleiben unbetreten.',
   'Linker initialisiert nur Links/Head, Pop/Push sind Präfixe. Vollständige Contextinitialisierung, Allokation/Freigabe und Livezeiger bleiben offen.',
   'Gültige getrennte Listen/Owner/Nachbarn sind ausdrücklich vorgegeben. State4/Listenrücklauf ist kein Paketbesitz oder A==C-/K→Apply-Beweis.',
   'Nichtnegativer Clamp endet vor K2-Read/Switch, State5 vor K7/A29; kein ASR-, PC-Tabellensprung oder späterer A22/A968-Pfad ausgeführt.',
   'Nominale disjunkte Ursprungsbereiche beweisen keine universelle Live-Aliasfreiheit. Keine Hardware-/RF-/DMA-/MHz-/Passiv-/Taktfreigabe.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');const r=checkContexts(file);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,pool_nodes:r.C_pool.nodes,pool_operations:r.C_pool.operations.length,clamps:r.clamp_cases.length,assertions:r.assertions,ARM_steps:r.ARM_steps,controls:r.own_opcode_controls,hardware:false}));
}
