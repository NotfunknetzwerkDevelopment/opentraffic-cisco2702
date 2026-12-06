/* Eigener RAM-only-Nachlauf hinter dem unbetretenen Refill.
 * Originaldispatch8006, Headerkopie und Paketview; keine Live-Capture/Lease.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';

const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const CB=0x01003000,DB=0x021177a0,va=a=>(a+CB)>>>0;
const H=0x66000000,P=0x60000000,OUT=0x68000000,CTX=0x69000000;
const STACK=0x62000000,SP=STACK+0x180,TABLE=0x04093d70;
const START=0x92a278,VIEW=0x929e08,CALL=0x929ea8,CALLEE=0x533cf0;
const RANGES={
 consumer:[0x929cf0,0x92a888,'b763eb9f5dadad6d37814f153347eecdfd7c7c520af291a1669adab9c923ad64'],
 table:[TABLE-DB,TABLE-DB+24,'35a015ecbb0d6e10c902934de079013bca996a1c9ee6c9dec1b477deb1189e2e']
};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

class Trace extends Memory {
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}

export function checkRxPacketView(file){
 const original=fs.readFileSync(file);if(original.length!==44866296||sha256(original)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[name,[a,z,h]]of Object.entries(RANGES))check(sha256(original.subarray(a,z))===h,'Originalhash '+name);
 const anchors=[[0x92a274,0x4bffa715],[START,0x813c7d60],[0x92a298,0x7d69002e],
  [0x92a29c,0x7d6b4a14],[0x92a2a4,0x4e800420],[0x929cfc,0x397e0080],
  [0x929d08,0x801e0040],[0x929db0,0xa09e0060],[0x929dd0,0x901a0040],
  [0x929dd4,0x91770034],[0x929dd8,0x917f0024],[0x929e00,0x7c070050],
  [0x929e04,0xb01f0048],[CALL,0x4bc09e49]];
 for(const[a,w]of anchors)check(original.readUInt32BE(a)===w,'Originalanker '+a.toString(16));
 const table=original.subarray(TABLE-DB,TABLE-DB+24);
 check((TABLE+table.readInt32BE(20)-CB)>>>0===0x929cf0,'Originaler Image8006-Tabellenslot');
 const cases=[];
 for(const marker of[0x13579bdf,0x2468ace0,0xecececec,0x0000ecec])for(const length of[0,1,8,0x7f,0x80,0x81,0x100,0x1234,0xffff])for(const alignment of[0,1]){
  const name=[marker.toString(16),length,alignment].join('/'),D=0x65001000+alignment,m=new Trace();
  const[a,z]=RANGES.consumer;m.map('original-consumer',va(a),z-a,'rx',original.subarray(a,z));
  m.map('original-relative-table',TABLE,24,'r',table);
  const source=Buffer.alloc(0xa0,0x93);for(let i=0;i<0x80;i++)source[16+i]=(i*13+7)&255;
  source.writeUInt32BE(marker,16+0x40);source.writeUInt16LE(length,16+0x60);
  // Klassifikationsbits fuehren nach der View bis zum naechsten echten BL.
  source.writeUInt16BE(0x5000,16+0x54);source[16+0x14]=0;source[16+0x18]=0;
  m.map('own-exclusive-RO-D-with-guards',D-16,source.length,'r',source);
  const initialP=Buffer.alloc(0xa0,0xa5),initialOut=Buffer.alloc(0x70,0x7a),initialStack=Buffer.alloc(0x300,0x6d),hb=Buffer.alloc(36,0x47);
  hb.writeUInt32BE(0x8006,16);m.map('own-image-word-with-guards',H+0x7d60-16,hb.length,'r',hb);
  m.map('own-P-with-guards',P-16,initialP.length,'rw',initialP);
  m.map('own-output-with-guards',OUT-16,initialOut.length,'rw',initialOut);
  m.map('own-active-consumer-stack',STACK,initialStack.length,'rw',initialStack);
  const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.pc=va(START);c.r[1]=SP;c.r[23]=P;c.r[24]=CTX;c.r[26]=OUT;c.r[28]=H;c.r[30]=D;c.r[31]=P;
  c.lr=0x70002000;c.cr=0x5a5a5a5a;
  const visited=[],run=stop=>{m.active=true;try{while(c.pc!==va(stop)){if(c.steps>=500)throw Error('Nachlaufbudget '+name);visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}};
  run(VIEW);
  const viewSteps=c.steps,viewEvents=m.events.slice(),wantP=Buffer.from(initialP),wantOut=Buffer.from(initialOut),wantStack=Buffer.from(initialStack);
  const payloadLength=(length-(marker===0xecececec?8:marker===0x0000ecec?0:128))&65535;
  wantP.writeUInt32BE(D+0x80,16+0x24);wantP.writeUInt32BE(D+0x80,16+0x34);wantP.writeUInt16BE(payloadLength,16+0x48);
  wantOut.writeUInt32BE(D+0x62,16+0x40);
  const at=o=>SP-STACK+o;
  wantStack.writeUInt32BE(128,at(0x10));wantStack.writeUInt32BE(128,at(0x14));wantStack.writeUInt32BE(marker,at(0x24));
  const byteCopies=[[7,0x18],[8,0x19],[9,0x1a],[10,0x1b],[0x13,0x1d],[0x14,0x1e],[0x15,0x1f],
   [0x16,0x20],[0x18,0x21],[0x19,0x22],[0x1a,0x23],[0x4c,0x28],[0x4d,0x29],[0x4e,0x2a],
   [0x4f,0x2b],[0x10,0x1c],[0x1b,0x2c],[0x58,0x31],[0x59,0x32]];
  for(const[from,to]of byteCopies)wantStack[at(to)]=source[16+from];
  source.copy(wantStack,at(0x2d),16+0x54,16+0x58);
  const special=marker===0xecececec||marker===0x0000ecec;
  wantStack.writeUInt16LE(special?(length+128-(marker===0xecececec?8:0))&65535:length,at(0x33));
  wantStack.writeUInt32BE(D+0x62,at(0x35));wantStack.writeUInt32BE(D+0x80,at(0x39));
  wantStack.writeUInt32BE(marker===0xecececec?0xecececec:0xecec0000,at(8));
  wantStack.writeUInt32BE(marker===0xecececec?0xecececec:0x0000ecec,at(0xc));
  check(same(m.readBytes(P-16,wantP.length),wantP),name+' ganze Pbytes und Guards');
  check(same(m.readBytes(OUT-16,wantOut.length),wantOut),name+' ganze Ausgabebytes und Guards');
  check(same(m.readBytes(STACK,wantStack.length),wantStack),name+' ganzer aktiver Stack');
  check(same(m.readBytes(D-16,source.length),source)&&same(m.readBytes(H+0x7d60-16,hb.length),hb),name+' Quelle/Image unveraendert');
  const external=viewEvents.filter(e=>e.op==='w'&&(e.a<STACK||e.a>=STACK+initialStack.length)).map(({FILE,a,n,v})=>({FILE,a,n,v}));
  const expectedStores=[{FILE:0x929dd0,a:OUT+0x40,n:4,v:D+0x62},{FILE:0x929dd4,a:P+0x34,n:4,v:D+0x80},
   {FILE:0x929dd8,a:P+0x24,n:4,v:D+0x80},{FILE:0x929e04,a:P+0x48,n:2,v:payloadLength}];
  check(equal(external,expectedStores),name+' exakte externe Viewstorefolge');
  check(visited.includes(0x92a2a4)&&visited.includes(0x929cf0)&&!visited.includes(0x92a274),name+' echter Tabellensprung ohne Refill');
  check(viewEvents.some(e=>e.op==='r'&&e.a===TABLE+20&&e.n===4),name+' tatsaechlicher Slot5-Read');
  check(viewEvents.some(e=>e.op==='r'&&e.a===D+0x40&&e.n===4&&e.v===marker)&&viewEvents.some(e=>e.op==='r'&&e.a===D+0x60&&e.n===2),name+' echte Marker-/Laengenreads');
  check(!viewEvents.some(e=>e.op==='r'&&e.a>=D+0x80&&e.a<D+0x90),name+' Payload bleibt ungelesen');
  check(c.r[1]===SP&&c.lr===0x70002000,name+' aktiver Frame ohne erfundene Rueckkehr');
  // Die kontrollierten Headerbits erreichen den naechsten echten Callee.
  run(CALL);check(original.readUInt32BE((c.pc-CB)>>>0)===0x4bc09e49,name+' erster Nachfolge-BL');
  m.active=true;c.step();m.active=false;visited.push(CALL);
  wantOut.writeUInt32BE(0x100,16+0x10);wantOut.writeUInt32BE(0,16+8);wantOut.writeUInt32BE(0x4000,16+0xc);
  wantOut.writeUInt16BE(source[16+0x10],16+0x1c);
  check(c.pc===va(CALLEE)&&c.lr===va(CALL+4),name+' echter BL und Callee unbetreten');
  const tailStores=m.events.slice(viewEvents.length).filter(e=>e.op==='w').map(({FILE,a,n,v})=>({FILE,a,n,v}));
  check(equal(tailStores,[{FILE:0x929e5c,a:OUT+0x10,n:4,v:0},{FILE:0x929e70,a:OUT+0x10,n:4,v:0x100},
   {FILE:0x929e9c,a:OUT+8,n:4,v:0},{FILE:0x929ea0,a:OUT+0xc,n:4,v:0x4000},
   {FILE:0x929ea4,a:OUT+0x1c,n:2,v:source[16+0x10]}]),name+' exakte Nachfolge-Storefolge');
  check(same(m.readBytes(OUT-16,wantOut.length),wantOut)&&same(m.readBytes(P-16,wantP.length),wantP)&&same(m.readBytes(STACK,wantStack.length),wantStack),name+' ganze Endbytes an Calleegrenze');
  check(!visited.includes(0x924988)&&!visited.includes(CALLEE),name+' unbekannte Callees nicht ausgefuehrt');
  const reads=viewEvents.filter(e=>e.op==='r'&&e.a>=D&&e.a<D+0x80),maxReadEnd=Math.max(...reads.map(e=>e.a+e.n-D));
  check(maxReadEnd===0x62&&reads.every(e=>e.a+e.n<=D+0x80),name+' exakte obere Headerlesegrenze62h');
  const negativeUnderflow=length<(marker===0xecececec?8:marker===0x0000ecec?0:128);
  cases.push({name,marker_BE32:marker,wire_length_LE16:length,D_alignment_mod4:D%4,
   view_steps:viewSteps,total_steps:c.steps,dispatch_slot:5,dispatch_target_FILE:0x929cf0,
   P24:D+0x80,P34:D+0x80,P48:payloadLength,opaque_D62_pointer:D+0x62,
   local_length_underflow:negativeUnderflow,declared_wire_length_within_logical_source:length<=0x80,
   external_view_stores:external,classification_stores:tailStores,source_header_reads:reads,view_max_source_read_end:maxReadEnd,
   final_stop_FILE:CALLEE,callee_BL_FILE:CALL,misaligned_model_accesses:m.misalignedCount,
   executed_segment_checked_full_payload_span:false,payload_bytes_copied:0});
  steps+=c.steps;
 }
 check(cases.length===72,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===SHA,'Original erhalten');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
 const sources=['src/analysis/check_rx_packet_view_3_333.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.333',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:RANGES,
  anchors:anchors.map(([FILE,word])=>({FILE,word})),cases,assertions,original_model_steps:steps,
  hardware_access:false,network_access:false,refill_executed:false,RF_reception_proven:false,
  limits:['Separater synthetischer Start92A278 hinter unbetretenem Refill924988. Register/Stack/D/H/P/Metadatenausgabe sind eigene Vorgaben.',
   'P wird fuer r23 und r31 gleich vorgegeben; echte vorherige Schutz-/Besitzpruefungen sind nicht mit diesem Lauf verbunden.',
   'D ist ausschliesslich eigenes unveraenderliches RAM. Original liest Header, bildet Zeiger und speichert Laenge; keine Payloadkopie oder Capture.',
   'Marker-Sonderfaelle und unterlaufende Laengen beschreiben Originalrechnungen bei absichtlich synthetischen Eingaben, keine gueltigen Frames oder Livefehler.',
   'Modelle unterstuetzen ungerade LWZ/STW/LHZ/STH und zaehlen sie; daraus folgt keine native Alignmentgueltigkeit.',
   'Hinter der View werden kontrollierte Flags bis zum echten BL533CF0 ausgefuehrt. Der Callee bleibt unbetreten; kein voller Consumer-/ABI-Ruecklauf, DMA-/Cache-/Lease-/RF-Beweis.']};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
 if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkRxPacketView(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false,network:false}));
}
