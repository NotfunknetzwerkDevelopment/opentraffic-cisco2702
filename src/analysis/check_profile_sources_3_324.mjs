/* Originale Rohprofilquellen: getrennte, begrenzte RAM-Kontexte.
 * Keine Hardware, kein Netzwerk, keine erfundenen Helferrueckgaben.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';import {A32BlockIA} from './a32_block_ia_3_320.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork323} from './verify_preservation_3_324.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),P=0x61001000,S=0x62000110,W=0xd34efef0,T=0x63001010,H=0xd35a29c0;
const RANGES={select:[0xd1005124,0xd10051fc,'55359c52f3c87b4776b70d644fd2a4dd7f55eb0c5634b894bf67c6bec02e23f6'],
 literals:[0xd1005310,0xd1005318,'04ad564b61e3bc7134cebe51a83089bc5ee19775f05a71a6046a0e2b65908350'],
 pairs:[0xd102f65c,0xd102f67c,'13704813c59ba7ba77138e0df2f3be2de037659c6e12b1f6b690bd950197d219'],
 copy:[0xd30000ec,0xd300011c,'c95667e6016a68cf104d7fc48601ded4a48a6ffd9ab1f46c73c0fc0e79cd1294'],
 prefix:[0xd30283c8,0xd3028400,'aca65b0bdf43079aff214c39323fd1428b80b3f7d462b9123bbc80683a3ce0f2'],
 fields:[0xd302844c,0xd302851c,'f4c0eaf4fc2e1b39a9eb4fbc289e17bbd135daf5160d30fdcc53cd6c227a501c'],
 publish:[0xd308decc,0xd308dee0,'72e357d8f6d35efd8abcf39b8cb7eec2c1af543e42967504e319c4952d97ead8'],
 Q1:[0xd309c144,0xd309c174,'3f3bcc7aa2260f6c260020e573d23e7848184beb1d5f74c013794bb2e3c2f200'],
 Q2:[0xd309c174,0xd309c1a4,'a55f5d1cd15579f05e1265c4f143157dae81b2c7be097f1d5e25eed23e01306f'],
 Q4:[0xd309c1a4,0xd309c1d4,'07787b1aa9be342a28a8dfc1f90652e8e22c5658489f382209433ea0c0b41a3b'],
 Q8:[0xd309c1d4,0xd309c204,'4363d682acb77682ea2db1acd54c53b767c9a23f040c7682e03f76498d7486b2'],
 labels:[0xd102d3c8,0xd102d429,'272225fabccf02c34c82af06e5a03ebc8b1e424a27f8bff3198ead706aee84b9'],
 step_label:[0xd102d540,0xd102d5ad,'5e61d139e2620b6ae4015bdd750886bce155727514e9d8558a718c49403b2d08']};
class Trace extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 read32(a){const v=super.read32(a);if(this.record)this.events.push({op:'r32',a,v,pc:this.currentPC});return v;}
 read16(a){const v=super.read16(a);if(this.record)this.events.push({op:'r16',a,v,pc:this.currentPC});return v;}
 read8(a){const v=super.read8(a);if(this.record)this.events.push({op:'r8',a,v,pc:this.currentPC});return v;}
 write32(a,v){super.write32(a,v);if(this.record)this.events.push({op:'w32',a,v:v>>>0,pc:this.currentPC});}
 write8(a,v){super.write8(a,v);if(this.record)this.events.push({op:'w8',a,v:v&255,pc:this.currentPC});}
}
export function checkProfileSources(file) {
 const before=verifyWork323(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};for(const[a,b,h]of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd1005124,0xe300334c],[0xd1005128,0xe3403003],[0xd100512c,0xe5d33006],[0xd1005198,0xe58d1010],[0xd100519c,0xe58d2014],
 [0xd30000fc,0xe8be000f],[0xd3000114,0xe89e0003],[0xd30283d0,0xe5936010],[0xd30283d4,0xe5937014],
 [0xd302844c,0xe5962000],[0xd3028454,0xe5963004],[0xd30284dc,0xe35300b0],[0xd30284f4,0xe584a030],[0xd308ded8,0xe5862000],[0xd308dedc,0xe5836000]]);
 for(const[a,w]of anchors)check(im.word(a)===w,'Originalanker');
 check([2400000,2500000,4900000,5900000,2400000,2500000,4900000,5900000].every((v,i)=>im.word(0xd102f65c+4*i)===v),'Originalpaare');
 const templates=[1,2,4,8].map((index,i)=>{const address=0xd309c144+i*0x30,words=Array.from({length:12},(_,j)=>im.word(address+4*j));
  check(words[0]===0xf1f1f100+index&&words[1]===(i<2?10:12)&&words[2]===0&&words[3]===i,'Originaltemplate');return {index,address,words};});
 function memory(){const m=new Trace();for(const[name,[a,b]]of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));return m;}
 function word(m,name,a,v,perm='r'){const b=Buffer.alloc(4);b.writeUInt32LE(v);m.map(name,a,4,perm,b);}
 function run(c,stops,budget=200){const n=c.steps;while(!stops.includes(c.pc)){if(c.steps-n>=budget)throw Error('Modellbudget');c.step();}steps+=c.steps-n;return c.steps-n;}
 const scenarios=[];let copies=0,prefixes=0,builders=0,publishes=0;
 for(const mode of[0,1,2,3,4,255])for(const variant of[0,1])for(const revision of[0xb0,0xb3]) {
  const m=memory(),req=Buffer.from(Array.from({length:32},(_,i)=>(variant*71+13*i+17)&255));req.writeUInt16LE(0x8123+variant,4);req.writeUInt16LE(0xfffe+variant,6);req.writeUInt32LE(0x89abcdef-variant,8);req.writeUInt32LE(0x10203040+variant,12);
  const frame=Buffer.alloc(56+32,variant?0x93:0x6d);m.map('own-request',P,32,'rw',req);m.map('own-frame-with-guards',S-16,frame.length,'rw',frame);
  m.map('runtime-selector',0x30352,1,'r',Buffer.from([mode]));word(m,'runtime-revision',0x2f494,revision);
  const c=new A32Subset(m);c.pc=0xd1005124;c.r[4]=P;c.r[13]=S;m.record=true;const selectSteps=run(c,[0xd3000090,0xd1005308]);m.record=false;
  const valid=mode>=1&&mode<=3,pairPointer=mode===1?0xd102f664:mode===2?0xd102f65c:0xd102f66c,count=mode===3?2:1,expected=Buffer.from(frame),wantReq=Buffer.from(req);
  if(valid){const words=[req.readUInt32LE(12),0xa0000000,0xd4000000,0x04000000,pairPointer,count,req.readUInt16LE(4),revision];words.forEach((v,i)=>expected.writeUInt32LE(v,16+4*i));expected[16+0x20]=req.readUInt16LE(6)&1;expected.writeUInt32LE(req.readUInt32LE(8),16+0x24);req.copy(expected,16+0x28,16,32);}
  else wantReq[1]=4;
  check(c.pc===(valid?0xd3000090:0xd1005308),'Auswahlgrenze');check(Buffer.from(m.readBytes(P,32)).equals(wantReq),'Exakte Requestbytes');check(Buffer.from(m.readBytes(S-16,frame.length)).equals(expected),'Exakter Frame einschliesslich Padding und Guards');
  check(!m.events.some(e=>e.op.startsWith('r')&&e.a>=0xd102f65c&&e.a<0xd102f67c),'Caller liest noch keine Paare');
  check(m.events.some(e=>e.op==='r8'&&e.a===0x30352),'Tatsaechlicher Selektorread30352');
  const item={mode,variant,revision,valid,select_steps:selectSteps,select_stop:c.pc,pair_pointer:valid?pairPointer:null,pair_count:valid?count:null,builders:[]};
  if(valid) {
   check(c.r[0]===S&&c.r[14]===0xd10051fc&&c.r[13]===S,'Echter BLX mit Frameargument, Callee unbetreten');
   const dest=Buffer.alloc(56+32,0x7a);m.map('own-copy-destination-with-guards',W-16,dest.length,'rw',dest);
   const copy=new A32BlockIA(m);copy.pc=0xd30000ec;copy.r[8]=c.r[0];m.events=[];m.record=true;const copySteps=run(copy,[0xd300011c]);m.record=false;copies++;
   const copied=Buffer.from(dest);expected.copy(copied,16,16,16+56);check(Buffer.from(m.readBytes(W-16,dest.length)).equals(copied),'56echte Framebytes und Zielguards');
   check(copy.r[7]===W&&copy.r[12]===W+48&&copy.r[14]===S+48,'Copypointer+48 bei56Bytes');
   check(Buffer.from(m.readBytes(S-16,frame.length)).equals(expected),'Kopierquelle bleibt stabil');check(JSON.stringify(m.events.filter(e=>e.op==='r32').map(e=>e.a))===JSON.stringify(Array.from({length:14},(_,i)=>S+4*i))&&JSON.stringify(m.events.filter(e=>e.op==='w32').map(e=>e.a))===JSON.stringify(Array.from({length:14},(_,i)=>W+4*i)),'Exakte14LE32Reads/Stores ohne Guardzugriff');
   item.copy={synthetic_entry_after_unknown_callees:true,steps:copySteps,source:copy.r[8],bytes:56,pointer_advance:48};
   const prefix=new A32Subset(m);prefix.pc=0xd30283c8;m.events=[];m.record=true;const prefixSteps=run(prefix,[0xd3028400]);m.record=false;prefixes++;
   check(prefix.r[6]===pairPointer&&prefix.r[7]===count-1&&prefix.r[8]===2399999&&prefix.r[9]===2500000,'Prefix liest kopierten Pointer/Count und Originalgrenzen');
   check(prefix.r[5]===0xd309cbe0&&prefix.r[10]===templates[0].address,'Originale Templatebasisrechnung');
   check(m.events.some(e=>e.a===W+0x10&&e.op==='r32')&&m.events.some(e=>e.a===W+0x14&&e.op==='r32'),'Frische Reads aus echtem Kopieziel');
   item.prefix={steps:prefixSteps,stop:prefix.pc};
   for(let pairIndex=0;pairIndex<count;pairIndex++)for(const boardByte of[0,1]) {
    const b=memory();b.map('copied-config-read-only',W,56,'r',m.readBytes(W,56));b.map('own-board-policy',0xd35a2590,1,'r',Buffer.from([boardByte]));
    const initial=Buffer.alloc(0x78+32,0xa5);b.map('own-table-object-with-guards',T-16,initial.length,'rw',initial);
    const build=new A32Subset(b);build.pc=0xd302844c;build.r.set(prefix.r);build.r[4]=T;build.r[6]+=8*pairIndex;b.record=true;
    const buildSteps=run(build,[0xd302851c,0xd3028548]);b.record=false;builders++;
    const L=im.word(pairPointer+8*pairIndex),R=im.word(pairPointer+8*pairIndex+4),low=L===2400000,B0=revision===0xb0,want=Buffer.from(initial);
    const put=(o,v)=>want.writeUInt32LE(v,16+o);put(0x18,low&&!boardByte?2401000:L);put(0x1c,R);put(0x10,low?(boardByte?2400000:2400500):L-10000);put(0x14,low?2500000:R+10000);put(0x20,1000);put(0x24,0);want[16+0x2c]=B0?2:1;
    if(B0){put(0x28,2000);templates.forEach(q=>put(4*(q.index+11),q.address));}
    check(build.pc===(B0?0xd302851c:0xd3028548),'B0zweig und NichtB0grenze');check(Buffer.from(b.readBytes(T-16,initial.length)).equals(want),'Alle Bounds/Templatebytes und Guards');
    check(build.r[6]===pairPointer+8*(pairIndex+1),'Paarpointer+8');check(b.events.filter(e=>e.op==='r32'&&e.a>=pairPointer&&e.a<pairPointer+8*count).length===2,'Originalpaar tatsaechlich geladen');
    check(b.events.some(e=>e.op==='r8'&&e.a===0xd35a2590)===low,'Policyread nur im Niedrigzweig');
    check(!b.events.some(e=>e.op.startsWith('r')&&e.a>=templates[0].address&&e.a<0xd309c204),'Builder dereferenziert Q-Daten nicht');
    const oldHead=0x71000040;word(b,'own-list-head',H,oldHead,'rw');const pub=new A32Subset(b);pub.pc=0xd308decc;pub.r[6]=T;b.events=[];b.record=true;
    const pubSteps=run(pub,[0xd308dee0]);b.record=false;publishes++;want.writeUInt32LE(oldHead,16);
    check(Buffer.from(b.readBytes(T-16,initial.length)).equals(want)&&b.read32(H)===T,'Publikation nur Next und Head');
    check(JSON.stringify(b.events.filter(e=>e.op==='w32').map(e=>e.a))===JSON.stringify([T,H]),'Nextstore vor Headstore');check(b.misalignedCount===0,'Alignment');
    item.builders.push({pair_index:pairIndex,board_byte:boardByte,raw_L:L,raw_R:R,steps:buildSteps,stop:build.pc,Q_slots_constructed:B0,publish_steps:pubSteps,publish_input_explicitly_injected:true,unknown_callee_executed:false});
   }
  }
  check(m.misalignedCount===0,'Auswahl/Kopieralignment');scenarios.push(item);
 }
 const publicationControls=[];
 for(const node of[T,0])for(const oldHead of[0,T,0xffffffff]) {
  const m=memory();word(m,'own-head',H,oldHead,'rw');if(node)word(m,'own-node',node,0xa5a5a5a5,'rw');const c=new A32Subset(m);c.pc=0xd308decc;c.r[6]=node;let error=null;m.record=true;
  try{run(c,[0xd308dee0]);}catch(e){if(node||c.pc!==0xd308ded8||!e.message.startsWith('Unmapped/forbidden w4 at 0x00000000'))throw e;error=e.message;steps+=c.steps;}
  m.record=false;check(node?c.pc===0xd308dee0&&m.read32(H)===node&&m.read32(node)===oldHead:!!error&&m.read32(H)===oldHead,'Publish hat keinen lokalen Null-/Selbstlinkguard');
  publicationControls.push({node,old_head:oldHead,steps:c.steps,stop:c.pc,error,self_link:!!node&&node===oldHead,valid_lease_proved:false});
 }
 check(scenarios.length===24&&copies===12&&prefixes===12&&builders===32&&publishes===32&&publicationControls.length===6,'Fester Fallumfang');
 const after=verifyWork323(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltung stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 if(assertions!==570||steps!==3272)throw Error('Eingefrorener Umfang 570/3272');
 const sources=['src/analysis/check_profile_sources_3_324.mjs','src/analysis/verify_preservation_3_324.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_block_ia_3_320.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.324',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,original_ARM_sha256:im.source_sha256,ranges:RANGES,
  anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),templates,scenarios,publication_controls:publicationControls,copies,prefixes,builders,publishes,assertions,ARM_steps:steps,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Die Originalzahlen sind Rohwerte ohne belegte Einheit. Assertionstexte sind statisch gehasht; ihre Zuordnung zu T-Feldoffsets ist hier nicht gebunden.',
   'Auswahl endet vor D3000090; Kopie startet separat hinter unbekannten Callees. Framepadding bleibt erhalten, Quelle stabil und Ziel getrennt.',
   'Builderpraefix endet vor Allokation; Boundsstart uebernimmt Werte ausdruecklich hinter unbekannten Helfern. Zweites Paar ist eigene separate Startvorgabe, keine ausgefuehrte Schleife.',
   'B0 endet vor weiteren Slotstores; NichtB0 vor8548. Qtemplates sind Dateianfangswerte, keine Livebelegung oder MHz-Enums.',
   'Publikation beginnt separat nach unbetretenem Validator. Builder-T als r6 ist Harnessvorgabe, keine tatsaechliche Calleerueckkehr oder Atomizitaet.',
   'Keine C-/K-/Apply-/Lease-/Cache-/DMA-/Passiv-/5900MHz-/10MHz-/Taktfreigabe, keine AP-Ausfuehrung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkProfileSources(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,scenarios:r.scenarios.length,copies:r.copies,builders:r.builders,publishes:r.publishes,publication_controls:r.publication_controls.length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false,network:false}));
}
