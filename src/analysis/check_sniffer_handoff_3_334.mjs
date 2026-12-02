/* Originaler Sniffercaller ab174 bis zum unbetretenen registrierten Callback.
 * Eigene Header/Body/Trailerbytes; keine Herkunfts-, FCS- oder Live-Leaseaussage.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';import {SNIFFER_HEADER_RANGES} from './check_sniffer_header_3_334.mjs';
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=x=>(x+CB)>>>0;
const A=0x66000000,P=0x60000000,M=0x61000000,POOL=0x63000000,STACK=0x64000000,SP=STACK+0x3f00;
const BASE=0x65000000,D=BASE+0x100,HEADER=D+0x62,BODY=D+0x80,DESC=0x057e0530;
const ROOT_TABLE=0x67000000,SLOT=ROOT_TABLE+0x3c4,INTERFACE=0x68000000,CALLBACK=0x9ea5dc;
const RANGES={...SNIFFER_HEADER_RANGES,
 caller:[0x8ef174,0x8ef1e8,'68691c4b7b11edd05d634e1a2645aae1de266c894961b5ebfd7f9f17ffef4e38'],
 memcpy:[0x1df7d90,0x1df7eb8,'e8b0a4fd6c8b58bc65781a6ebfd59f7b485ead99ddc48faaae8a70747f078cbd'],
 getter:[0x90550c,0x90551c,'27413c7e45773c56822d5d20c92c8976bf9c86b91c20e1d161b54d2e8da3dd40'],
 registration:[0x9e6bf0,0x9e6c00,'eb3b4024a0ad3f59ad9dc82cb01ad1b08abdc254928efe04dda3850b756456c9']};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferHandoff(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 const cases=[];
 for(const fc of[8,0x88])for(const ds of[0,1,2,3])for(const predicate of[false,true])for(const metaFlag of[0,0x20000])for(const bodyLength of[0,63]){
  const name=[fc,ds,predicate,metaFlag,bodyLength].join('/'),m=new Trace();
  for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,va(a),z-a,'rx',raw.subarray(a,z));
  function word(n,a,v){const b=Buffer.alloc(4);b.writeUInt32BE(v>>>0);m.map(n,a,4,'r',b);}
  word('own-descriptor',DESC+7,(predicate?0x10:0x0f)*0x1000000+0x123456);word('own-override',A+0xa9cfc,0);word('own-opaque-handle',DESC+0x6f0,0x72000000);
  word('own-headroom-capacity',POOL+0x80,0x400);m.map('own-headroom-number',0x0404fd50,2,'r',Buffer.alloc(2));word('own-registry-root',0x04be0308,ROOT_TABLE);
  m.map('own-registry-slot',SLOT,4,'rw',Buffer.alloc(4,0xa5));
  const backing=Buffer.alloc(0x420,0x93);for(let i=0;i<0x400;i++)backing[i+16]=(i*13+7)&255;
  backing[16+HEADER-BASE]=fc;backing[16+HEADER-BASE+1]=ds;
  const packet=Buffer.alloc(0x340,0xa5);packet.writeUInt32BE(BASE,16+0x20);packet.writeUInt32BE(BODY,16+0x24);packet.writeUInt32BE(BODY,16+0x34);
  packet.writeUInt32BE(M,16+0x40);packet.writeUInt16BE(bodyLength,16+0x48);packet.writeUInt32BE(POOL,16+0xb0);
  const meta=Buffer.alloc(0xa0,0x7a);Buffer.from([0xde,0xad,0xbe,0xef]).copy(meta,16+0x22);meta[16+0x27]=5;
  meta.writeUInt32BE(metaFlag,16+0x2c);meta.writeUInt32BE(HEADER,16+0x40);
  m.map('own-backing-with-guards',BASE-16,backing.length,'rw',backing);m.map('own-P-with-guards',P-16,packet.length,'rw',packet);
  m.map('own-metadata-with-guards',M-16,meta.length,'rw',meta);m.map('own-active-caller-stack',STACK,0x4000,'rw',Buffer.alloc(0x4000,0x6d));
  function cpu(pc){const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=va(pc);c.r[1]=SP;c.cr=0x5a5aa5a5;return c;}
  function run(c,stop){const visited=[];m.active=true;try{while(c.pc!==va(stop)){if(c.steps>3000)throw Error('Originalbudget '+name);visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}steps+=c.steps;return visited;}
  // Die Registry wird durch den echten Originalregistrierungsblock belegt.
  const registrar=cpu(0x9e6bf0);run(registrar,0x9e6c00);check(m.read32(SLOT)===va(CALLBACK),name+' echte Callbackregistrierung');
  const baseLength=ds===3?30:24,extra=predicate&&!(metaFlag&0x20000)?2:0,headerLength=baseLength+extra,pointer=BODY-headerLength;
  const wantBacking=Buffer.from(backing),wantPacket=Buffer.from(packet),wantMeta=Buffer.from(meta);
  backing.copy(wantBacking,16+pointer-BASE,16+HEADER-BASE,16+HEADER-BASE+headerLength);
  if(extra){wantBacking[16+BODY-BASE-2]=5;wantBacking[16+BODY-BASE-1]=0;}
  if(predicate)wantBacking[16+HEADER-BASE]|=0x80;
  meta.copy(wantBacking,16+BODY-BASE+bodyLength,16+0x22,16+0x26);
  wantPacket.writeUInt32BE(pointer,16+0x24);wantPacket.writeUInt16BE(bodyLength+headerLength+4,16+0x48);wantMeta.writeUInt32BE(pointer,16+0x40);
  const c=cpu(0x8ef174);c.r[22]=A;c.r[24]=P;c.r[25]=HEADER;c.r[26]=M;c.r[31]=INTERFACE;
  m.events=[];const visited=run(c,CALLBACK);
  check(c.r[3]===INTERFACE&&c.r[4]===P&&c.lr===va(0x8ef1e8)&&c.r[1]===SP,name+' echte Sniffercallbackargumente/aktiver Callerframe');
  check(visited.includes(0x8ef184)&&visited.includes(0x8e62f4)&&visited.includes(0x8ef1c0)&&visited.includes(0x8ef1e4)&&!visited.includes(CALLBACK),name+' Headercall/Rueckkehr/Memcpy/BCTRL ausgefuehrt, Callback unbetreten');
  check(same(m.readBytes(P-16,packet.length),wantPacket)&&same(m.readBytes(M-16,meta.length),wantMeta),name+' ganze P/Metadatabytes und Guards');
  check(same(m.readBytes(BASE-16,backing.length),wantBacking),name+' ganze vorbereitete Paket-/Backingbytes');
  check(m.read8(SP+0xc)===headerLength&&m.read32(SLOT)===va(CALLBACK),name+' echte Headerlaengenrueckgabe und Registry erhalten');
  const trailerReads=m.events.filter(e=>e.op==='r'&&e.a>=M+0x22&&e.a+e.n<=M+0x26&&e.FILE>=0x1df7d90&&e.FILE<0x1df7eb8);
  const covered=new Set();for(const e of trailerReads)for(let i=0;i<e.n;i++)covered.add(e.a+i);
  check(covered.size===4&&[0,1,2,3].every(i=>covered.has(M+0x22+i)),name+' vier tatsaechlich gelesene Trailer-Metadatabytes');
  check(m.events.filter(e=>e.op==='r'&&e.a===DESC+7).length===3,name+' drei echte Descriptorabfragen ohne Rueckgabepreset');
  const flagStores=m.events.filter(e=>e.op==='w'&&e.FILE===0x8ef1a8);
  check(predicate?flagStores.length===1&&flagStores[0].a===HEADER&&flagStores[0].n===1:flagStores.length===0,name+' FC80-Store am erhaltenen Caller-r25, keine Pointergleichheit angenommen');
  const copiedSpan=Buffer.from(m.readBytes(pointer,bodyLength+headerLength+4));
  check(same(copiedSpan,wantBacking.subarray(16+pointer-BASE,16+BODY-BASE+bodyLength+4)),name+' vollstaendige eigene numerische Callbackspanne');
  check(!visited.includes(0x61d37c)&&!visited.includes(0x9ea658)&&!visited.includes(0x9eaa84),name+' Freigabe/Weitergabe noch nicht betreten');
  cases.push({name,first_header_byte_before:fc,DS_bits:ds,predicate,metadata_2C:metaFlag,initial_body_length:bodyLength,
   base_header_length:baseLength,additional_software_bytes:extra,final_P24:pointer,final_P48:bodyLength+headerLength+4,
   first_span_byte_at_callback:copiedSpan[0],conditional_FC80_store_address:predicate?HEADER:null,caller_header_pointer_equals_span_start:HEADER===pointer,
   trailer_hex:copiedSpan.subarray(-4).toString('hex'),span_sha256:sha256(copiedSpan),
   span_hex:copiedSpan.toString('hex'),caller_steps:c.steps,registration_steps:registrar.steps,
   misaligned_model_accesses:m.misalignedCount,callback_FILE:CALLBACK,callback_executed:false,
   continuous_CPU_from_8EF174:true,host_mutations_after_caller_start:0,own_capture_copy_performed:false,
   declared_RF_MPDU_or_FCS_proven:false});
 }
 check(cases.length===64,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===SHA,'Original erhalten');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_sniffer_handoff_3_334.mjs','src/analysis/check_sniffer_header_3_334.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.334',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:RANGES,cases,assertions,original_model_steps:steps,
  hardware_access:false,network_access:false,limits:['Eigene numerische Header/Body/Trailer/P/Metadaten/Pool/Descriptor/Registry/Stack-Vorgaben, keine echte DMAquelle und kein allgemeiner Framegueltigkeitsanspruch.',
   'Callerstart8EF174 liegt hinter unbetretenen Sniffer- und DS/Typevorbedingungen. Deren Gueltigkeit und Runtimefeldwerte werden nicht aus der Fixture abgeleitet.',
   'Originalregistrierung separat; danach ein CPU-Kontext von8EF174 durch Headerrekonstruktion und alle echten benoetigten Callees bisCallback9EA5DC, ohne Hostbyteschreibzugriff oder erfundene Rueckkehr.',
   'Vier Trailerbytes sind eigene Metadaten DEADBEEF. Ihr Originalcopy belegt keine FCS-Herkunft oder -Gueltigkeit.',
   'Der bedingte FC80-Store verwendet den erhaltenen Caller-r25. Eigene Faelle mit anderem erzeugtem Spanbeginn sind numerische Eingangskontrollen, keine gueltigen Live-Frameinvarianten.',
   'Es wird keine neue vollstaendige Capturekopie angelegt, nur die tatsaechlich vorbereitete eigene Callbackspanne gelesen. Kein Besitz-/Cache-/DMA-/RF-Vertrag; Callback/Freigabe bleiben unausgefuehrt.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSnifferHandoff(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
