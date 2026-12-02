/* Originaler Headroomhelfer: bedingte Aliasrueckgabe, keine Capture-Lease.
 * Originalpayload ist nicht gemappt; unbetretener Allokator bleibt Grenze.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=x=>(x+CB)>>>0;
const P=0x60000000,BASE=0x65000000,STACK=0x62000000,SP=STACK+0xf00,RET=0x70000000;
const ENTRY=0x2fe69c,ALLOC=0x301314;
const RANGES={headroom:[ENTRY,0x2fe78c,'d93234cdf131b2fbb6fe71c471bd857bad46c65a519bef56d8c1f893b10bb811'],
 ng_header_prefix:[0x9e9054,0x9e9090,'fb094a8bde160f12c8ca8cdcad8d21f9cd44ce0d069986138ec908a330919ae1'],
 capture_flags:[0x9e926c,0x9e92b4,'5b7883f9e070e9a4bb700e87ca7da1ed57b7d0743ac816eae18024c30f856a49'],
 decrypt_branch:[0x9e9360,0x9e936c,'20a97dbee8a40217559fdb2a747328bb633456db8df12c8d27b45b8e544c3e82']};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferHeadroom(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,totalSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 const anchors=[[0x2fe6c8,0x817f0024],[0x2fe6cc,0x801f0020],[0x2fe6d4,0x7f802800],[0x2fe6d8,0x40bc008c],
  [0x2fe6f8,0x48002c1d],[0x2fe768,0x7fe3fb78],[0x2fe788,0x4e800020],
  [0x9e905c,0x3d2000ff],[0x9e9060,0x6129abcd],[0x9e9064,0x381b0037],[0x9e906c,0x3bfcffc9],
  [0x9e9070,0x38000002],[0x9e9078,0x913cffc9],[0x9e9080,0x981f0004],[0x9e9084,0x38000006],[0x9e9088,0x913f0005],[0x9e908c,0x901f0009]];
 for(const[a,w]of anchors)check(raw.readUInt32BE(a)===w,'Originalanker '+a.toString(16));
 const cases=[];
 function test({requested,available,length,reference=1,reserve=24,nullPacket=false,numericControl=false}){
  const name=[requested,available,length,reference,reserve,nullPacket,numericControl].join('/'),m=new Trace();
  const[a,z]=RANGES.headroom;m.map('original-headroom-code',va(a),z-a,'rx',raw.subarray(a,z));
  const initialStack=Buffer.alloc(0x1000,0x6d);m.map('own-stack',STACK,initialStack.length,'rw',initialStack);
  const packet=Buffer.alloc(0x220,0xa5),data=(BASE+available)>>>0;
  packet.writeUInt16BE(reference,16+0x1c);packet.writeUInt32BE(BASE,16+0x20);packet.writeUInt32BE(data,16+0x24);
  packet.writeUInt32BE((data+reserve)>>>0,16+0x34);packet.writeUInt16BE(length,16+0x48);
  if(!nullPacket)m.map('own-packet-with-guards',P-16,packet.length,'rw',packet);
  const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=va(ENTRY);
  c.r[1]=SP;c.r[3]=nullPacket?0:P;c.r[4]=length;c.r[5]=requested;c.lr=RET;c.cr=0x5a5aa5a5;
  const saved=Array.from(c.r),wantStack=Buffer.from(initialStack),put=(a,v)=>wantStack.writeUInt32BE(v>>>0,a-STACK);
  put(SP-0x20,SP);put(SP+4,RET);for(const[r,offset]of[[31,-4],[30,-8],[27,-0x14],[28,-0x10],[29,-0xc]])put(SP+offset,saved[r]);
  const signedAvailable=Number(BigInt.asIntN(32,BigInt(available))),samePacket=!nullPacket&&signedAvailable>=requested;
  const needsAllocation=!nullPacket&&!samePacket,visited=[];m.active=true;
  try{while(c.pc!==RET&&c.pc!==va(ALLOC)){if(c.steps>120)throw Error('Originalbudget '+name);visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}
  totalSteps+=c.steps;
  check(same(m.readBytes(STACK,initialStack.length),wantStack),name+' ganzer Stack samt unberuehrten Nachbarn');
  if(!nullPacket)check(same(m.readBytes(P-16,packet.length),packet),name+' ganze Paketbytes und Guards unveraendert');
  check(m.events.filter(e=>e.op==='w').every(e=>e.a>=STACK&&e.a+e.n<=STACK+initialStack.length),name+' ausschliesslich Stackstores');
  const reads=m.events.filter(e=>e.op==='r'&&e.a>=P&&e.a<P+0x210);
  check(equal(reads.map(e=>e.a),nullPacket?[]:needsAllocation?[P+0x24,P+0x20,P+0x34]:[P+0x24,P+0x20]),name+' genaue Paketreads, keine Ref-/Bodyreads');
  if(needsAllocation){
   const aligned=Number(BigInt.asUintN(32,BigInt(reserve)+BigInt(requested)+3n))&0xfffffffc;
   const allocation=(length-0x84+(aligned>>>0))>>>0;
   check(c.pc===va(ALLOC)&&c.lr===va(0x2fe6fc)&&c.r[1]===SP-0x20&&c.r[3]===allocation,name+' echter Allokator-BL mit aktivem Frame und Zahlenargument');
   check(!visited.includes(ALLOC),name+' Allokator erste Instruktion unbetreten');
  }else{
   check(c.pc===RET&&c.r[3]===(nullPacket?0:P)&&c.r[1]===SP&&c.lr===RET,name+' echter Ruecklauf ohne neue Paketadresse');
   check(c.r.slice(14).every((v,i)=>v===saved[i+14])&&(c.cr&0x00fff000)===(0x5a5aa5a5&0x00fff000),name+' nichtfluechtige Register/CR2..4 erhalten');
   check(!visited.includes(0x2fe6f8)&&!visited.includes(0x30560c),name+' weder Allokations- noch Kopiercallee betreten');
  }
  check(m.misalignedCount===0,name+' ausgerichtete eigene Metadaten/Stackzugriffe');
  cases.push({name,requested_headroom:requested,available_unsigned32:available,available_signed32:signedAvailable,
   requested_length:length,initial_reference:reference,P34_minus_P24:reserve,null_input:nullPacket,numeric_control:numericControl,
   same_P_returned:samePacket,allocation_entry_reached:needsAllocation,stop_FILE:c.pc===RET?null:ALLOC,
   returned_P:c.pc===RET?c.r[3]:null,allocator_first_instruction_executed:false,packet_body_mapped:false,
   exclusive_copy_proven:false,steps:c.steps,packet_reads:reads});
 }
 for(const requested of[0x16c,0x18f])for(const delta of[-1,0,1])for(const length of[64,1500])for(const reference of[1,2])for(const reserve of[24,32])test({requested,available:requested+delta,length,reference,reserve});
 for(const requested of[0x16c,0x18f])for(const length of[64,1500])test({requested,available:0,length,nullPacket:true});
 for(const requested of[0x16c,0x18f])for(const available of[0x7fffffff,0x80000000,0xffffffff])test({requested,available,length:1500,numericControl:true});
 check(cases.length===58,'Fester Headroom-Fallumfang');
 const flagCases=[];
 for(const first of[4,8,0x88])for(const second of[0,0x40])for(const meta8 of[0,1,2,3])for(const metaC of[0,4]){
  const m=new Trace(),M=0x66000000,FRAME=0x67000000,OUT=0x68000000;
  for(const key of['capture_flags','decrypt_branch']){const[a,z]=RANGES[key];m.map(key,va(a),z-a,'rx',raw.subarray(a,z));}
  const metadata=Buffer.alloc(16);metadata.writeUInt32BE(meta8,8);metadata.writeUInt32BE(metaC,12);
  m.map('own-metadata',M,metadata.length,'r',metadata);m.map('own-two-FCbytes',FRAME,2,'r',Buffer.from([first,second]));
  const before=Buffer.alloc(55+32,0x7a);m.map('own-capture-header-with-guards',OUT-16,before.length,'rw',before);
  const c=new PPC32Isel(m);c.pc=va(0x9e926c);c.r[28]=FRAME;c.r[30]=M;c.r[31]=OUT;m.active=true;
  try{while(c.pc!==va(0x9e92b4)){if(c.steps>40)throw Error('Flagbudget');c.step();}}finally{m.active=false;}
  totalSteps+=c.steps;
  const flags=((first&4)>>>2)|(meta8&2),status=((second&0x40)>>>4)|(meta8===1?8:0)|(metaC&4?0x40:0),want=Buffer.from(before);
  want[16+45]=flags;want[16+46]=status;
  check(same(m.readBytes(OUT-16,want.length),want),'Ganze Captureheaderbytes mit genauen Flag-/Statuswerten');
  check(equal(m.events.filter(e=>e.op==='w').map(({a,n,v})=>({a,n,v})),[{a:OUT+45,n:1,v:flags},{a:OUT+46,n:1,v:status}]),'Nur zwei genaue Capture-Byte-Stores');
  check(same(m.readBytes(M,metadata.length),metadata)&&same(m.readBytes(FRAME,2),Buffer.from([first,second])),'Eigene Metadaten und FCquelle bleiben unveraendert');
  check(m.events.filter(e=>e.op==='r'&&e.a>=FRAME&&e.a<FRAME+2).length===2,'Genau zwei originale FCbyte-Reads, kein Paketbody');
  flagCases.push({first_FC_byte:first,second_FC_byte:second,metadata_8:meta8,metadata_C:metaC,flags,status,steps:c.steps,
   body_mapped:false,FCS_calculated_or_validated:false,whole_header_or_frame_validity_proven:false});
 }
 check(flagCases.length===48,'Fester Captureflag-Fallumfang');check(sha256(fs.readFileSync(file))===SHA,'Original erhalten');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_sniffer_headroom_3_335.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.335',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:RANGES,
  anchors:anchors.map(([FILE,word])=>({FILE,word})),cases,capture_flag_cases:flagCases,assertions,original_model_steps:totalSteps,
  static_NG_header_prefix:{magic:0x00ffabcd,version:2,header_bytes:55,type:6,executed_in_this_model:false},
  hardware_access:false,network_access:false,limits:['Eigene P-/Stack-/Metadatenzahlen; Body und echte DMAquelle ungemappt.',
   '2FE69C garantiert nicht allgemein ein neues Paket: Bei ausreichendem signiert verglichenem Headroom wird dasselbe P tatsaechlich zurueckgegeben.',
   'Unzureichender Headroom endet nach echtem BL vor erster Allokatorinstruktion301314. Keine Allokations-/Kopier-/Freigaberueckkehr erfunden.',
   'Referenz1/2 werden unveraendert vorgegeben und in diesem Teilpfad nicht gelesen; daraus entsteht keine Besitz- oder Konkurrenzgarantie.',
   'NG-Praefix nur statisch gebunden. Der separate Flagblock schreibt lediglich Capturemetadaten, ohne FCS-Berechnung. Formatkonvention, Raw-MPDU-/FCS-Provenienz und realer Sniffermodus sind getrennte Fragen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSnifferHeadroom(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,headroom_cases:r.cases.length,flag_cases:r.capture_flag_cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
