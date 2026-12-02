/* Enger ARM-Statusrouten-/Writer100-Vertrag nach vorgelagerten MMIO-Grenzen.
 * Eigene RAM-Eingaben, keine Peripherie, Calleerueckgabe oder RF-/Leaseannahme.
 */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256}from'./arm_records_3_304.mjs';
import{A32Memory}from'./a32_subset_3_304.mjs';import{A32RegisterHalfword}from'./a32_register_halfword_3_317.mjs';
import{sha256}from'./verify_preservation_3_301.mjs';
const STATE=0x2e9cc,SELECTOR=0x30352,FRAME=0x60000000,OBJ=0x61000000,STACK=0x62000000,SP=STACK+0x100,ENTRY=0x1b6b4;
const RANGES={route:[ENTRY,0x1b748,'8a2e5e95c1ff6ec6b9805c4e1f06ccd41b469be9e3d158ca1aaade5dec98b3fb'],
 writer:[0x1c2d4,0x1c318,'e03fa54e4960c73d6e9ae63f5c00aa8f0b10cd73e8ba71c906077f4ed92d3665']};
const STOPS=[0x1b748,0x1b734,0x19080,0x19e74],same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends A32Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,PC:this.currentPC});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkRxStatusRoute(file){
 const image=loadOriginalARM(file);let assertions=0,totalSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(image.read(a,z-a))===h,'Originalbereich '+n);
 check(image.word(0x1c2d8)===0xe3833c01&&image.word(0x1b6d0)===0xe300334c&&image.word(0x1b6d4)===0xe3403003&&image.word(0x1b6d8)===0xe5d33006,'Writer100-/Selector30352-Anker');
 const cases=[];
 function test({savedStatus=0xc0,field4B4=0,fc0=8,length=128,objectFlags=0,fc1=0,selector=0,wordMatch=true,suffixMatch=true,group='matrix'}={}){
  const name=[group,savedStatus,field4B4,fc0,length,objectFlags,fc1,selector,wordMatch,suffixMatch].join('/'),m=new Trace();
  for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,a,z-a,'rx',image.read(a,z-a));
  const frame=Buffer.alloc(0x90,0x93),packet=Buffer.alloc(0x80,0xa5),state=Buffer.alloc(0x600,0x7a),stack=Buffer.alloc(0x200,0x6d),postStatus=savedStatus&65535;
  frame.writeUInt32LE(postStatus,16+0x54);frame.writeUInt16LE(length,16+0x60);frame[16+0x62]=fc0;frame[16+0x63]=fc1;
  frame.writeUInt16LE(0x99aa,16+0x66);frame.writeUInt32LE(0x12345678,16+0x68);packet.writeUInt32LE(objectFlags,16+0x48);
  state.writeUInt16LE(field4B4,0x4b4);state.writeUInt32LE(0xfffff000,0x50c);state.writeUInt32LE(wordMatch?0x12345000:0x12345001,0x500);state.writeUInt16LE(suffixMatch?0x99aa:0x99ab,0x4fe);
  stack.writeUInt32LE(savedStatus,SP-STACK+4);
  m.map('own-header-and-prefix-guard-body-unmapped',FRAME-16,frame.length,'rw',frame);m.map('own-object-with-guards',OBJ-16,packet.length,'rw',packet);
  m.map('own-state',STATE,state.length,'r',state);m.map('own-active-caller-stack',STACK,stack.length,'rw',stack);m.map('own-profile-selector-byte',SELECTOR,1,'r',Buffer.from([selector]));
  const c=new A32RegisterHalfword(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.pc=ENTRY;c.r[6]=FRAME;c.r[9]=OBJ;c.r[10]=STATE;c.r[13]=SP;c.r[14]=0x70000000;c.N=true;c.C=true;c.V=true;
  m.active=true;try{while(!STOPS.includes(c.pc)){if(c.steps>=100)throw Error('Routenbudget '+name);c.step();}}finally{m.active=false;}
  totalSteps+=c.steps;
  let punt=false,stop;
  if(!(savedStatus&0x40))punt=true;
  else if(field4B4===0x100){if(selector===3||!wordMatch||!suffixMatch)punt=true;else stop=0x1b748;}
  else if(fc0&3)punt=true;
  else if(length>127)stop=0x1b748;
  else if(length)punt=true;
  else stop=0x1b734;
  if(punt)stop=(objectFlags&6)&&(fc1&0x40)?0x19e74:0x19080;
  const want=Buffer.from(frame);if(punt)want.writeUInt32LE(postStatus|0x100,16+0x54);
  check(c.pc===stop,name+' genaue Originalroute/Stopgrenze');
  check(same(m.readBytes(FRAME-16,frame.length),want)&&same(m.readBytes(OBJ-16,packet.length),packet),name+' ganzer Header/Objekt/Guards');
  check(same(m.readBytes(STATE,state.length),state)&&same(m.readBytes(STACK,stack.length),stack)&&m.read8(SELECTOR)===selector,name+' ganze State-/Stackbytes und Selector erhalten');
  check(c.r[6]===FRAME&&c.r[9]===OBJ&&c.r[10]===STATE&&c.r[13]===SP,name+' aktive Callerpointer/SP erhalten');
  check(c.r[14]===(stop===0x19080?0x1c30c:stop===0x19e74?0x1c300:0x70000000),name+' echter BL-Link oder unveraenderter LR');
  check(!punt||c.r[0]===(stop===0x19080?0:OBJ),name+' echte Argumente an unbetretener Callergrenze');
  check(equal(m.events.filter(e=>e.op==='w'),punt?[{op:'w',a:FRAME+0x54,n:4,v:postStatus|0x100,PC:0x1c2dc}]:[]),name+' exakt ein Writer100-Wortstore oder kein Store');
  check((m.read32(FRAME+0x54)&0x80)===(savedStatus&0x80),name+' eingehendes Flag80 erhalten, nicht erzeugt');
  check(c.trace.some(t=>t.PC===0x1c2d8)===punt&&!c.trace.some(t=>STOPS.includes(t.PC)),name+' Writer ausgefuehrt nur im Punt, Stopinstruktionen unbetreten');
  const modeRead=!!(savedStatus&0x40),selectorRead=modeRead&&field4B4===0x100,normalReader=modeRead&&field4B4!==0x100;
  check(m.events.some(e=>e.op==='r'&&e.a===STATE+0x4b4)===modeRead&&m.events.some(e=>e.op==='r'&&e.a===SELECTOR)===selectorRead,name+' bedingte echte Mode-/Selectorreads');
  check(m.events.some(e=>e.op==='r'&&e.a===FRAME+0x62)===normalReader&&m.events.some(e=>e.op==='r'&&e.a===FRAME+0x60)===(normalReader&&!(fc0&3)),name+' genaue FC-/Laengenreadergrenzen');
  check(!m.events.some(e=>e.a>=FRAME+0x80&&e.a<FRAME+0x100)&&!m.regions.some(r=>r.base<=FRAME+0x80&&r.end>FRAME+0x80),name+' Body ungemappt und ungelesen');
  check(!m.events.some(e=>e.a>=0x80000000)&&c.trace.every(t=>RANGES.route[0]<=t.PC&&t.PC<RANGES.route[1]||RANGES.writer[0]<=t.PC&&t.PC<RANGES.writer[1]),name+' keine Peripherie oder fremden Callees betreten');
  cases.push({group,saved_status_word:savedStatus,synthetic_post_clear_frame54:postStatus,field_2EE80:field4B4,profile_selector_30352:selector,first_FC_byte:fc0,second_FC_byte:fc1,
   numeric_length:length,object_flags_48:objectFlags,word_match:wordMatch,suffix_match:suffixMatch,writer100_executed:punt,final_frame54:postStatus|(punt?0x100:0),
   stop_PC:stop,stopped_before_MMIO_counter:stop===0x1b734,stopped_before_original_callee:[0x19080,0x19e74].includes(stop),
   steps:c.steps,body_mapped:false,host_mutations_after_start:0,source_status_synthetic:true,source_flag80_origin_proven:false,frame_format_or_live_lease_proven:false});
 }
 for(const savedStatus of[0,0x80,0x40,0xc0,0xdead00c0])for(const field4B4 of[0,1,0x100])for(const fc0 of[8,9])for(const length of[0,1,127,128])for(const objectFlags of[0,2])for(const fc1 of[0,0x40])test({savedStatus,field4B4,fc0,length,objectFlags,fc1});
 for(const selector of[0,1,2,3])for(const[wordMatch,suffixMatch]of[[true,true],[false,true],[true,false]])for(const length of[0,128])for(const fc0 of[8,9])for(const objectFlags of[0,2])for(const fc1 of[0,0x40])test({field4B4:0x100,selector,wordMatch,suffixMatch,length,fc0,objectFlags,fc1,group:'field100-filter'});
 check(cases.length===672,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===ORIGINAL_ARM_RECORD_SHA256,'Originalstream erhalten');
 if(assertions!==8741||totalSteps!==13488)throw Error('Gebundener Statusroutenumfang abweichend');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_rx_status_route_3_337.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/ppc32_integer_model.mjs'];
 return{ok:true,work_milestone:'3.337',created_utc:new Date().toISOString(),original_ARM_sha256:ORIGINAL_ARM_RECORD_SHA256,record_validation:image.summary,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:RANGES,cases,assertions,original_steps:totalSteps,
  route_summary:Object.fromEntries(STOPS.map(p=>[p.toString(16),cases.filter(c=>c.stop_PC===p).length])),writer100_cases:cases.filter(c=>c.writer100_executed).length,
  hardware_access:false,network_access:false,limits:['Separater Teilstart1B6B4 nach unbetretenen MMIO-/Status-/Allocator-/Helpergrenzen. Callerstackstatus undFrame54=(alterStatus&FFFF) sind eigene konsistente Vorgaben, keine durchgehende Producerkette.',
   'Writer1C2D8/1C2DC erzeugt ARM-Maske100 im Header54 auf mehreren Originalrouten. Das entspricht BE16(D54,D55)&1 aufPPC, ohne hier einen DMA-Transfer oder PPC-Consumer auszufuehren.',
   'Flag80 bleibt der eigene eingehende Statuswert. Seine physische Herkunft und FCS-Semantik werden nicht bewiesen. Es ist keine RawMAC-/FCS-/MPDU-Formatfreigabe.',
   'Field2EE80 wird nur numerisch0/1/100 variiert. Selector30352 ist dasselbe Byte wie im gebundenen Profilpfad, seine alleinige Einheit-/Band-/Passivsemantik wird nicht angenommen.',
   '1B748 ist nur die naechste Klassifizierungsgrenze. Laenge0 erreicht im normalen Sonderfall1B734 vor einem MMIO-Zaehlerread; das ist keine vollstaendige Frameabweisung. ImField100-Zweig kann sie unter eigenen Filtermatches1B748 erreichen.',
   '19080 und19E74 werden durch echte BL erreicht, bleiben vor ihrer ersten Instruktion gestoppt. Kein Allokations-/Cache-/Scheduler-/Submit-/Freigaberuecklauf erfunden.',
   'Body beiFrame80 und alle Peripherie fehlen im Modell. Strikte A32-Speicherausrichtung; keine IRQ-/Cache-/DMA-/Ownership-/RF- oder TXsafe-Validierung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkRxStatusRoute(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,steps:r.original_steps,hardware:false}));
}
