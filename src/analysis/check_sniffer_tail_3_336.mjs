/* Originaler Trailer-Writer vor der Snifferrekonstruktion, eigener RAM-Teilstart.
 * Keine FCS-Herkunfts-, Live-Lease- oder RF-Aussage; alte Dateien unveraendert.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=x=>(x+CB)>>>0;
const P=0x60000000,M=0x61000000,BASE=0x62000000,BODY=BASE+0x100,HEADER=BASE+0x62,A=0x63000000;
const STACK=0x64000000,SP=STACK+0x180,ENTRY=0x92a548,STOP=0x92a560;
const RANGES={packed_origin:[0x929d70,0x929dd0,'a12c09c042146a09aefe2912cd31b3884bbcea4b89901a4799b2657e5aafec24'],
 selector_origin:[0x929e08,0x929e2c,'7cfc26546ab48511fc334fff2ed0b83c649c93afe1e04f27eb249ac2ea7f6ea3'],
 gate:[ENTRY,STOP,'43eecf7f419d2bc416b8b0ace6ceca349c31701e022a46c5dc94095c5aa2e751'],
 writer:[0x92a71c,0x92a780,'a376bcca0dec2a62e7c1f839481970cdf56c8deea5b17ed32cbfa035a623a22f'],
 metadata:[0x91d470,0x91d508,'466cd177d2692a1ade6271f7e0034c0587c984f9bef942a395a2811602a7d7c1'],
 memcpy:[0x1df7d90,0x1df7eb8,'e8b0a4fd6c8b58bc65781a6ebfd59f7b485ead99ddc48faaae8a70747f078cbd']};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferTail(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 check(raw.readUInt32BE(0x929d98)===0x801e0054&&raw.readUInt32BE(0x929d9c)===0x9001002d&&raw.readUInt32BE(0x929e1c)===0xa3c1002d,'Statische D54->SP2D->r30-Anker, nicht ausgefuehrter Prefix');
 const cases=[],refusalCases=[];
 function fixture({flags=0x8001,fc=8,context=0,sourceFlags=0,length=63,alignment=0,guarded=true}){
  const m=new Trace();for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,va(a),z-a,'rx',raw.subarray(a,z));
  const body=BODY+alignment,source=Buffer.alloc(0x220);for(let i=0;i<source.length;i++)source[i]=(i*37+11)&255;source[HEADER-BASE]=fc;
  m.map('own-separate-header',HEADER,1,'r',Buffer.from([fc]));
  const sourceStart=guarded?body-16:body,sourceBytes=source.subarray(sourceStart-BASE,body-BASE+Math.max(length,4)+16);
  m.map('own-exclusive-RO-body-with-optional-prefix-guard',sourceStart,sourceBytes.length,'r',sourceBytes);
  const packet=Buffer.alloc(0xa0,0xa5);packet.writeUInt32BE(body,16+0x24);packet.writeUInt16BE(length,16+0x48);
  const meta=Buffer.alloc(0x80,0x7a),stack=Buffer.alloc(0x400,0x6d);stack.writeUInt16BE(sourceFlags,SP-STACK+0x2f);stack.writeUInt32BE(HEADER,SP-STACK+0x35);
  for(const[o,v]of [[0x1e,0x12],[0x1f,0x34],[0x20,0x56],[0x21,0x78],[0x28,0x9a],[0x29,0xbc],[0x2a,0xde],[0x2b,0xf0]])stack[SP-STACK+o]=v;
  m.map('own-P-with-guards',P-16,packet.length,'rw',packet);m.map('own-metadata-with-guards',M-16,meta.length,'rw',meta);m.map('own-active-caller-stack',STACK,stack.length,'rw',stack);
  const ctx=Buffer.alloc(2);ctx.writeUInt16BE(context);m.map('own-sniffer-context-field',A+0xa9d58,2,'r',ctx);
  const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.pc=va(ENTRY);c.r[1]=SP;c.r[23]=A+0xb0000;c.r[24]=A;c.r[26]=M;c.r[30]=flags;c.r[31]=P;c.lr=0x70000000;c.cr=0x5aa55aa5;c.xer=0xa0000000;
  return{m,c,body,source,sourceStart,sourceBytes,packet,meta,stack};
 }
 function run(f){const visited=[];f.m.active=true;try{while(f.c.pc!==va(STOP)){if(f.c.steps>=400)throw Error('Trailerbudget');visited.push((f.c.pc-CB)>>>0);f.c.step();}}finally{f.m.active=false;steps+=f.c.steps;}return visited;}
 function test(o){
  const f=fixture(o),{m,c,body,packet,meta,stack}=f,initialRegisters=Array.from(c.r),visited=run(f);
  const gate=!!(o.flags&1),copied=gate&&!!(o.flags&0x8000),complete=!!(o.sourceFlags&0x3000),wantP=Buffer.from(packet),wantM=Buffer.from(meta);
  if(gate){wantM.writeUInt32BE(0xf0debc9a,16);if(complete)Buffer.from([0x12,0x34,0x56,0x78]).copy(wantM,16+0x22);else{wantM[16+0x22]=o.sourceFlags>>>8;wantM[16+0x23]=o.sourceFlags&255;}}
  const tailOffset=body-BASE+o.length-4;if(copied){f.source.copy(wantM,16+0x22,tailOffset,tailOffset+4);wantP.writeUInt16BE((o.length-4)&65535,16+0x48);}
  const name=[o.flags,o.fc,o.context,o.sourceFlags,o.length,o.alignment].join('/');
  check(same(m.readBytes(P-16,packet.length),wantP)&&same(m.readBytes(M-16,meta.length),wantM),name+' ganze P-/Metadatabytes und Guards');
  check(same(m.readBytes(STACK,stack.length),stack)&&same(m.readBytes(f.sourceStart,f.sourceBytes.length),f.sourceBytes)&&m.read8(HEADER)===o.fc,name+' ganzer Stack und ganze RO-Quellen unveraendert');
  const flagValue=((o.flags<<5)&0x700)|((o.flags<<11)&0x1000)|((gate&&(o.fc!==0x80||o.context&0x200))?0x80:0);
  check(c.r[29]===flagValue&&c.r[1]===SP&&c.r[24]===initialRegisters[24]&&c.r[26]===M&&c.r[30]===o.flags&&c.r[31]===P,name+' Callerakkumulator und erhaltene Register/SP');
  check(c.r.slice(14,29).every((v,i)=>v===initialRegisters[i+14]),name+' r14..28 erhalten '+Array.from(c.r).map((v,i)=>v!==initialRegisters[i]?i+':'+initialRegisters[i].toString(16)+'>'+v.toString(16):null).filter(Boolean).join(','));
  check(visited.includes(0x92a724)===gate&&visited.includes(0x91d470)===gate&&visited.includes(0x92a75c)===copied&&visited.includes(0x1df7d90)===copied,name+' echte bedingte Calls/Callees');
  check(c.lr===(copied?va(0x92a760):gate?va(0x92a728):0x70000000),name+' echte Linkruecklaeufe ohne CPU-Neustart');
  const bodyReads=m.events.filter(e=>e.op==='r'&&e.a>=f.sourceStart&&e.a<f.sourceStart+f.sourceBytes.length),covered=new Set();for(const e of bodyReads)for(let i=0;i<e.n;i++)covered.add(e.a+i);
  check(copied?covered.size===4&&bodyReads.reduce((n,e)=>n+e.n,0)===4&&[0,1,2,3].every(i=>covered.has(body+o.length-4+i)):covered.size===0,name+' genau vier Tailbyte-Reads oder kein Bodyread');
  check(bodyReads.every(e=>e.FILE>=0x1df7d90&&e.FILE<0x1df7eb8),name+' Bodyreads nur durch Originalmemcpy');
  const tailWrites=m.events.filter(e=>e.op==='w'&&e.FILE>=0x1df7d90&&e.FILE<0x1df7eb8),written=new Set();for(const e of tailWrites)for(let i=0;i<e.n;i++)written.add(e.a+i);
  check(copied?written.size===4&&tailWrites.reduce((n,e)=>n+e.n,0)===4&&[0,1,2,3].every(i=>written.has(M+0x22+i)):written.size===0,name+' genau vier Memcpyzielbytes oder kein Memcpystore');
  const metadataWrites=m.events.filter(e=>e.op==='w'&&e.FILE>=0x91d470&&e.FILE<0x91d508).map(({FILE,a,n,v})=>({FILE,a,n,v}));
  const expectedMetadata=complete?[[0x91d484,M+0x22,1,0x12],[0x91d48c,M+0x23,1,0x34],[0x91d494,M+0x25,1,0x78],[0x91d498,M+0x24,1,0x56],[0x91d4c4,M,4,0xf0debc9a]]:[[0x91d4d0,M+0x23,1,o.sourceFlags&255],[0x91d4d4,M+0x22,1,o.sourceFlags>>>8],[0x91d500,M,4,0xf0debc9a]];
  check(equal(metadataWrites,gate?expectedMetadata.map(([FILE,a,n,v])=>({FILE,a,n,v})):[]),name+' genaue vorgelagerte Metadatenstorefolge');
  check(equal(m.events.filter(e=>e.op==='w'&&e.a>=P-16&&e.a<P-16+packet.length).map(({FILE,a,n,v})=>({FILE,a,n,v})),copied?[{FILE:0x92a768,a:P+0x48,n:2,v:(o.length-4)&65535}]:[]),name+' genau ein bedingter P48-Halbwortstore');
  check(equal(m.events.filter(e=>e.op==='w'&&(e.a<P-16||e.a>=P-16+packet.length)&&(e.a<M-16||e.a>=M-16+meta.length)),[]),name+' keine weiteren Storeadressen');
  check(m.events.some(e=>e.op==='r'&&e.a===A+0xa9d58)===(gate&&o.fc===0x80),name+' Contextfeld nur im FC80-Zweig gelesen');
  check(!visited.includes(0x8ef174)&&c.services.size===0,name+' Nachfolge-Snifferpfad unbetreten und keine Hostcallee-Ersetzung');
  cases.push({...o,metadata_writer_entered:gate,full_tail_copy:copied,numeric_short_length_control:o.length<4,
   final_P48:(copied?o.length-4:o.length)&65535,final_metadata22_25_hex:wantM.subarray(16+0x22,16+0x26).toString('hex'),
   tail_source:copied?body+o.length-4:null,tail_source_before_body:copied&&o.length<4,caller_flag_accumulator:c.r[29],
   original_steps:c.steps,misaligned_model_accesses:m.misalignedCount,continuous_CPU:true,host_mutations_after_start:0,
   complete_MAC_or_FCS_validated:false,live_copy_lease_proven:false});
 }
 for(const flags of[0,1,0x8000,0x8001,0x802b])for(const fc of[8,0x80])for(const context of[0,0x200])for(const sourceFlags of[0,0x3000])for(const length of[4,5,63])for(const alignment of[0,1])test({flags,fc,context,sourceFlags,length,alignment});
 for(const length of[0,1,3])for(const sourceFlags of[0,0x3000])for(const alignment of[0,1])test({flags:0x8001,fc:8,context:0,sourceFlags,length,alignment});
 for(const length of[0,3]){
  const f=fixture({length,guarded:false});let error;try{run(f);}catch(e){error=e;}
  check(!!error&&/Unmapped\/forbidden r/.test(error.message),'Fehlende Praefixquelle stoppt am echten Memcpyread');
  check(f.c.pc>=va(0x1df7d90)&&f.c.pc<va(0x1df7eb8)&&f.m.read16(P+0x48)===length,'Readabweisung vor P48-Kuerzung');
  check(!f.m.events.some(e=>e.op==='w'&&e.FILE>=0x1df7d90&&e.FILE<0x1df7eb8)&&!f.m.events.some(e=>e.FILE===0x92a768),'Keine Memcpy-/Laengenstores nach fehlendem Quellread');
  refusalCases.push({length,error:error.message,stop_FILE:(f.c.pc-CB)>>>0,prior_metadata_stores_not_rolled_back:true,original_rejection_claim:false,steps:f.c.steps});
 }
 check(cases.length===252&&refusalCases.length===2,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===SHA,'Original unveraendert');
 if(assertions!==3543||steps!==12394)throw Error('Gebundener Tailpruefumfang abweichend');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_sniffer_tail_3_336.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.336',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,ranges:RANGES,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),cases,refusal_cases:refusalCases,assertions,original_model_steps:steps,
  hardware_access:false,network_access:false,limits:['Expliziter Teilstart92A548 mit eigenem r30, P, Metadaten und gepacktem aktiven Callerstack; vorgelagerte Consumer-/DMA-/Snifferbedingungen bleiben unbewiesen.',
   'r30&1 erreicht91D470; r30&8000 kopiert danach vier alte Bodyendbytes nach Metadaten22..25 und vermindert P48 um4. Bei8006 stammt r30 statisch aus BE16(D54..55), nicht aus D56..57.',
   'Keine FCS-Berechnung/Validierung oder physische Byteherkunft im Ausschnitt. Originalmemcpy liest genau die eigenen vier Tailbytes; noch keine exklusive Vollkopie des Pakets.',
   'Laengen0/1/3 sind beschaedigte numerische Modellkontrollen: ohne lokalen Laenge>=4-Guard werden Praefixbytes gelesen und16Bit gekuerzt. Kein gueltiger Livezustand oder Original-Livefehler daraus abgeleitet.',
   'Zwei ungemappte Praefixkontrollen sind Modellreadabweisungen nach vorherigen Metadatenstores, keine Originalframeabweisung und kein Rollback.',
   'Aktiver aeusserer Callerframe am Stopp92A560; Nachfolge8EF174/9EA5DC und Cache/DMA/Backing-Lebensdauer nicht ausgefuehrt. Ungerade Zugriffe nur Modellbeobachtungen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSnifferTail(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,refusal_cases:r.refusal_cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
