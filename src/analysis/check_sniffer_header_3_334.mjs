/* Urspruengliche Headerrekonstruktion mit echten Descriptor-Helferruecklaeufen.
 * Eigene RAM-Zustaende; keine Cisco-Livekopie, RF- oder FCS-Provenienz.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=x=>(x+CB)>>>0;
const A=0x66000000,P=0x60000000,M=0x61000000,LEN=0x62000000,POOL=0x63000000;
const STACK=0x64000000,SP=STACK+0x3f00,BASE=0x65000000,D=BASE+0x100,HEADER=D+0x62,BODY=D+0x80;
const DESC=0x057e0530,RET=0x70000000;
export const SNIFFER_HEADER_RANGES={header:[0x8e622c,0x8e64d4,'7e1c5abe1090916a4b5dcb1c991bec4203ea286584d7504a1c0ef7cab2490c15'],
 predicate:[0x1a0cf50,0x1a0cfb4,'d075ba5391f2a33c4a7bd7be74f5fcd1ee6b9e76a4063717998e667072ed7aaa'],
 descriptor:[0x994388,0x9943bc,'c0c0048cd892d5d1b519c04f40ceb48f96365efd5461021c84d0aad5a75379bf'],
 acquire:[0x996420,0x996474,'8bccd582330a92741c57716dce8c66ecd73da04b9c9edf9b035b522d25c36d03'],
 release:[0x9963fc,0x996420,'dc354e8a750609eb96caab983ea43fd09a18c42f8eb9d6d85d735b70a5a95dff'],
 wrappers:[0x9cf8f8,0x9cf938,'4258cb0f7d312857e9e60ac7ec06df959b1453cde10b26de93bb62de73742460'],
 zero_leaves:[0x9b5cc4,0x9b5cd4,'b4493eeb0d3a3a9456d16e03b68b05f4a7833e201b838393d5622c189d2be106'],
 trailer_metadata:[0x91d470,0x91d508,'466cd177d2692a1ade6271f7e0034c0587c984f9bef942a395a2811602a7d7c1']};
const RANGES=SNIFFER_HEADER_RANGES;
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferHeader(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,totalSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 function code(m,keys=Object.keys(RANGES)){for(const k of keys){const[a,z]=RANGES[k];m.map(k,va(a),z-a,'rx',raw.subarray(a,z));}}
 function word(m,name,address,v){const b=Buffer.alloc(4);b.writeUInt32BE(v>>>0);m.map(name,address,4,'r',b);}
 function descriptor(m,top,flag,context=A){word(m,'own-descriptor-field',DESC+7,top*0x1000000+0x123456);word(m,'own-opaque-handle',DESC+0x6f0,0x72000000);if(context)word(m,'own-context-override',context+0xa9cfc,flag);}
 function cpu(m,entry){const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=va(entry);c.r[1]=SP;c.lr=RET;c.cr=0x5a5aa5a5;return c;}
 function run(m,c){const visited=[];m.active=true;try{while(c.pc!==RET){if(c.steps>2000)throw Error('Originalbudget');visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}totalSteps+=c.steps;return visited;}
 const predicateCases=[];
 for(const top of[0,15,16,17,18,255])for(const context of[0,A])for(const flag of[0,1]){
  const m=new Trace();code(m,['predicate','descriptor','acquire','release','wrappers','zero_leaves']);descriptor(m,top,flag,context);m.map('own-stack',STACK,0x4000,'rw');
  const c=cpu(m,0x1a0cf50);c.r[3]=context;const saved=Array.from(c.r),visited=run(m,c),want=context&&(flag||top===16||top===17)?1:0;
  check(c.r[3]===want&&c.r[1]===SP&&c.lr===RET,'Vollstaendiger Descriptorpredicate-Ruecklauf');
  check(c.r.slice(14).every((v,i)=>v===saved[i+14])&&(c.cr&0x00fff000)===(0x5a5aa5a5&0x00fff000),'Predicate erhaelt nichtfluechtige Register/CR2..4');
  check(visited.includes(0x99439c)&&visited.includes(0x9b5cc4)&&visited.includes(0x9b5ccc),'Originaldescriptorread und echte Nullblatt-Ruecklaeufe');
  check(m.events.some(e=>e.op==='r'&&e.a===DESC+7&&e.n===4),'Tatsaechlicher ungerader Descriptor-Wortread');
  predicateCases.push({descriptor_top_byte:top,context,override:flag,result:want,steps:c.steps,misaligned_model_accesses:m.misalignedCount});
 }
 const headerCases=[];
 const profiles=[{name:'predicate-false',top:15,flag:0},{name:'descriptor-true',top:16,flag:0},{name:'override-true',top:15,flag:1}];
 function headerCase(fc,ds,profile,metaFlag,qosByte,bodyLength,invalid=null){
  const name=[fc,ds,profile.name,metaFlag,qosByte,bodyLength,invalid].join('/'),m=new Trace();code(m);descriptor(m,profile.top,profile.flag);
  const backing=Buffer.alloc(0x420,0x93);for(let i=0;i<0x400;i++)backing[16+i]=(i*13+7)&255;
  backing[16+HEADER-BASE]=fc;backing[16+HEADER-BASE+1]=ds;
  const packet=Buffer.alloc(0x340,0xa5);packet.writeUInt32BE(invalid==='base-above-body'?BODY+4:BASE,16+0x20);packet.writeUInt32BE(BODY,16+0x24);
  packet.writeUInt32BE(BODY,16+0x34);packet.writeUInt32BE(M,16+0x40);packet.writeUInt16BE(bodyLength,16+0x48);packet.writeUInt32BE(POOL,16+0xb0);
  const meta=Buffer.alloc(0xa0,0x7a);meta[16+0x27]=qosByte;meta.writeUInt32BE(metaFlag,16+0x2c);meta.writeUInt32BE(HEADER,16+0x40);
  const outLength=Buffer.from([0x99,0x77,0x99]);
  m.map('own-backing-with-guards',BASE-16,backing.length,'rw',backing);m.map('own-P-with-guards',P-16,packet.length,'rw',packet);
  m.map('own-metadata-with-guards',M-16,meta.length,'rw',meta);m.map('own-length-byte-with-guards',LEN-1,3,'rw',outLength);
  m.map('own-stack',STACK,0x4000,'rw',Buffer.alloc(0x4000,0x6d));word(m,'own-pool-capacity',POOL+0x80,invalid==='short-capacity'?BODY-BASE+bodyLength-1:0x400);
  const h=Buffer.alloc(2);m.map('own-headroom-number',0x0404fd50,2,'r',h);
  const c=cpu(m,0x8e622c);c.r[3]=A;c.r[4]=P;c.r[5]=HEADER;c.r[6]=LEN;const saved=Array.from(c.r),visited=run(m,c);
  const data=(fc&12)===8,control=(fc&12)===4,predicate=profile.flag||profile.top===16||profile.top===17;
  const baseLength=data?(ds===3?30:24):control?(fc===0xb4?16:10):24;
  const extra=data&&predicate&&!(metaFlag&0x20000)?2:0,headerLength=baseLength+extra;
  const wantPacket=Buffer.from(packet),wantMeta=Buffer.from(meta),wantBacking=Buffer.from(backing),wantLength=Buffer.from(outLength);
  let pointer;
  if(control){pointer=HEADER;wantPacket.writeUInt32BE(pointer,16+0x24);wantPacket.writeUInt16BE(baseLength,16+0x48);wantLength[1]=0;}
  else{
   wantPacket.writeUInt16BE(bodyLength+headerLength,16+0x48);wantLength[1]=headerLength;
   if(invalid)pointer=0;
   else{
    pointer=BODY-headerLength;backing.copy(wantBacking,16+pointer-BASE,16+HEADER-BASE,16+HEADER-BASE+headerLength);
    if(extra){wantBacking[16+BODY-BASE-2]=qosByte;wantBacking[16+BODY-BASE-1]=0;}
    wantPacket.writeUInt32BE(pointer,16+0x24);wantMeta.writeUInt32BE(pointer,16+0x40);
   }
  }
  check(c.r[3]===pointer&&c.r[1]===SP&&c.lr===RET,name+' echter Funktionsruecklauf');
  check(c.r.slice(14).every((v,i)=>v===saved[i+14])&&(c.cr&0x00fff000)===(0x5a5aa5a5&0x00fff000),name+' nichtfluechtige Register/CR2..4');
  check(same(m.readBytes(P-16,packet.length),wantPacket)&&same(m.readBytes(M-16,meta.length),wantMeta),name+' ganze P/Metadatabytes samt Guards');
  check(same(m.readBytes(BASE-16,backing.length),wantBacking)&&same(m.readBytes(LEN-1,3),wantLength),name+' ganze Backingbytes und Laengenbyteguards');
  const bodyBefore=backing.subarray(16+BODY-BASE,16+BODY-BASE+bodyLength),bodyAfter=m.readBytes(BODY,Math.max(bodyLength,1));
  check(same(bodyAfter.subarray(0,bodyLength),bodyBefore),name+' vorhandene Bodybytes erhalten');
  const nonStack=m.events.filter(e=>e.op==='w'&&(e.a<STACK||e.a>=STACK+0x4000));
  check(nonStack.every(e=>(e.a===P+0x24&&e.n===4)||(e.a===P+0x48&&e.n===2)||(e.a===M+0x40&&e.n===4)||(e.a===LEN&&e.n===1)||(!control&&!invalid&&e.a>=pointer&&e.a+e.n<=BODY)),name+' ausschliesslich Paketview/Laengenbyte/konstruierte Headerspanne beschrieben');
  const copies=nonStack.filter(e=>e.FILE===0x8e63ec||e.FILE===0x8e649c),wantCopies=[];
  if(!control&&!invalid)for(let i=0;i<headerLength/2;i++){
   const offset=baseLength===30?2*i:headerLength-2-2*i;
   wantCopies.push({a:pointer+offset,n:2,v:backing.readUInt16BE(16+HEADER-BASE+offset),FILE:baseLength===30?0x8e63ec:0x8e649c});
  }
  check(equal(copies.map(({a,n,v,FILE})=>({a,n,v,FILE})),wantCopies),name+' unabhaengige genaue Header-Halbwortkopierfolge');
  const byteInsertions=nonStack.filter(e=>e.FILE===0x8e64bc||e.FILE===0x8e64c8).map(({a,n,v,FILE})=>({a,n,v,FILE}));
  check(equal(byteInsertions,extra&&!invalid?[{a:BODY-1,n:1,v:0,FILE:0x8e64bc},{a:BODY-2,n:1,v:qosByte,FILE:0x8e64c8}]:[]),name+' genau zwei bedingte Softwarebytes');
  check(m.events.filter(e=>e.op==='r'&&e.a===DESC+7).length===(control?0:data?(invalid?1:2):1),name+' echte Anzahl vollstaendiger Descriptorhelper');
  check(!visited.includes(0x8ef1e4)&&!visited.includes(0x9ea5dc),name+' Sniffercallback bleibt unausgefuehrt');
  if(invalid)check(!nonStack.some(e=>e.a>=BASE&&e.a<BASE+0x400)&&c.r[3]===0,name+' Bereichsabweisung vor Headerkopie mit erhaltenen Vorwirkungen');
  headerCases.push({name,fc,DS_bits:ds,descriptor_top_byte:profile.top,runtime_override:profile.flag,metadata_2C:metaFlag,
   metadata_27:qosByte,initial_body_length:bodyLength,base_header_length:baseLength,additional_software_bytes:extra,returned:pointer,
   final_P24:wantPacket.readUInt32BE(16+0x24),final_P34:wantPacket.readUInt32BE(16+0x34),final_P48:wantPacket.readUInt16BE(16+0x48),
   final_metadata_header_pointer:wantMeta.readUInt32BE(16+0x40),reported_header_length_byte:wantLength[1],
   invalid_synthetic_state:invalid,steps:c.steps,misaligned_model_accesses:m.misalignedCount,
   descriptor_reads:m.events.filter(e=>e.op==='r'&&e.a===DESC+7),nonstack_stores:nonStack,
   reconstructed_span_hex:pointer&&!control?wantBacking.subarray(16+pointer-BASE,16+BODY-BASE+bodyLength).toString('hex'):null,
   RF_or_FCS_contract_proven:false});
 }
 for(const fc of[8,0x88])for(const ds of[0,1,2,3])for(const p of profiles)for(const flag of[0,0x20000])for(const q of[0,5])for(const len of[0,63])headerCase(fc,ds,p,flag,q,len);
 for(const fc of[0,0x80,0xb4,0xc4,0xd4])headerCase(fc,0,profiles[0],0,5,63);
 for(const bad of['base-above-body','short-capacity'])headerCase(8,0,profiles[0],0,5,63,bad);
 // Herkunft der vier spaeter angehaengten Metadatabytes: enger separater Callee.
 const trailerCases=[];
 for(const rawFlags of[0,0x1000,0x2000,0x3000,0x40a1])for(const sentinel of[0xa5,0x6d]){
  const m=new Trace();code(m,['trailer_metadata']);const INPUT=0x67000000,src=Buffer.alloc(0x30);for(let i=0;i<src.length;i++)src[i]=(i*17+3)&255;src.writeUInt16BE(rawFlags,0x1f);
  const dst=Buffer.alloc(0x60,sentinel),want=Buffer.from(dst);want.writeUInt32BE(src.readUInt32LE(0x18),16);
  const complete=!!(rawFlags&0x3000);if(complete){want[16+0x22]=src[0xe];want[16+0x23]=src[0xf];want[16+0x24]=src[0x10];want[16+0x25]=src[0x11];}
  else{want[16+0x22]=src[0x1f];want[16+0x23]=src[0x20];}
  m.map('own-header-parameter-copy',INPUT,src.length,'r',src);m.map('own-metadata-with-guards',M-16,dst.length,'rw',dst);
  const c=cpu(m,0x91d470);c.r[3]=INPUT;c.r[4]=M;run(m,c);
  check(same(m.readBytes(M-16,dst.length),want)&&same(m.readBytes(INPUT,src.length),src),'Ganzer Metadatatarget und Quelle');
  const offsets=m.events.filter(e=>e.op==='w'&&e.a>=M+0x22&&e.a<=M+0x25).map(e=>e.a-M);
  check(equal(offsets,complete?[0x22,0x23,0x25,0x24]:[0x23,0x22]),'Genauer Trailer-Metadatenstoreumfang');
  trailerCases.push({parameter_flags_BE16:rawFlags,initial_sentinel:sentinel,all_four_bytes_written:complete,
   resulting_metadata_22_hex:want.subarray(16+0x22,16+0x26).toString('hex'),preserved_offsets:complete?[]:[0x24,0x25],
   steps:c.steps,FCS_calculation_or_validation_executed:false});
 }
 check(predicateCases.length===24&&headerCases.length===199&&trailerCases.length===10,'Fester Fallumfang');
 check(sha256(fs.readFileSync(file))===SHA,'Original unveraendert');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_sniffer_header_3_334.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.334',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,ranges:RANGES,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),predicate_cases:predicateCases,header_cases:headerCases,trailer_metadata_cases:trailerCases,
  assertions,original_model_steps:totalSteps,hardware_access:false,network_access:false,
  limits:['Alle Runtimefelder, Backingbytes, Header-/Bodyformate, P/Pool/Metadaten und Stack sind eigene RAM-Vorgaben; keine echte Capturequelle.',
   'Headerhelfer8E622C fuehrt saemtliche benoetigten Originaldescriptorcallee-Ruecklaeufe aus. Die gebundenen Original-Nullblaetter sind keine emulierten Sperren oder Live-Besitzfreigaben.',
   'Es wird kein Software-Helferrueckgaberegister eingesetzt. Descriptor057E0530+7 und Override Context+A9CFC sind trotzdem synthetische Werte, keine gemessene2702-Konfiguration.',
   'Trailer-Metadaten91D470 werden separat mit eigener Parameterkopie ausgefuehrt; keine durchgehende Consumer-/Snifferausfuehrung oder gesicherte Herkunft aller vier Bytes.',
   'Der spaetere FC80-Store, die Vierbyteanhaengung, Sniffercallback9EA5DC und seine Freigabe sind nicht Teil dieser Ausfuehrung.',
   'Keine rawMPDU-/FCS-/QoS-/HT-/Entschluesselungs-/DMA-/Cache-/RF-Garantie aus den rekonstruierten numerischen Spannen. Ungerade Descriptorzugriffe bleiben Modellbeobachtungen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSnifferHeader(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,predicate_cases:r.predicate_cases.length,header_cases:r.header_cases.length,trailer_cases:r.trailer_metadata_cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
