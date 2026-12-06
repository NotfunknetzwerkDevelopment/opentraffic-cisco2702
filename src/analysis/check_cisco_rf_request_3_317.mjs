/* Gebundener Originalcode, nur getrennte synthetische Modell-RAMs.
 * Kein Sender, kein Originalcommand ausgeführt, kein RF-/MMIO-Zugriff.
 * node check_cisco_rf_request_3_317.mjs ORIGINAL_PPC ORIGINAL_ARM NEUER_BELEG
 * '-' schreibt keine Datei. Vorhandene Belege werden nicht überschrieben.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory,PPC32} from './ppc32_integer_model.mjs';import {A32Memory} from './a32_subset_3_304.mjs';
import {A32RegisterHalfword,halfwordControls} from './a32_register_halfword_3_317.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork316} from './verify_preservation_3_317.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),CB=0x01003000;
const PPC_SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const ARM_RANGES={
 dispatch:[0x29e8,0x2a04,'d9bc694e3d15bfbee01a276b49daa3ee1b77dfd9cae8a22426996634c544b533'],
 handler:[0x5ce8,0x5e44,'fc33ede238b025ccecb5053d70bef99abe9c55a621d2c686af6f7d5610c2a5cb'],
 classifier:[0x595c,0x598c,'fcd0afb87023cc5b5fe14c3a2ce2ffa6af5457523c3f8b696fb9cedf88b4e5d7'],
 wait_guard:[0x11478,0x114ac,'b0ab00ca68f1cdec73948bd1ff3725329a04ee8df415d993122bf8b870678915'],
 table:[0x270ec,0x27138,'f5b3365717b63655b7b446587126d5cc82bb7f99e46ba8a2a35bb2b3ad93d402']
};
const PPC_RANGES={
 pack:[0x931494,0x931508,'6343317e2a6c57977b885d310ac0d9d284473b4e4abaf4604843601a3bf111e1'],
 header:[0x91f630,0x91f67c,'9d2954ddbd6b9a25dc9e0c0550bd2e42dd501a408fe483d08d17b3a60cc59776'],
 swap:[0x90a1a4,0x90a1b4,'fd295324cfb60794af767f60b47a2f96dd93876f5b4a0ac3125df51c7849b574']
};
export function checkCiscoRF(ppcFile,armFile) {
 const before=verifyWork316(ROOT),ppc=fs.readFileSync(ppcFile),arm=loadOriginalARM(armFile);
 let assertions=0,ppcSteps=0,armSteps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 check(sha256(ppc)===PPC_SHA,'Unbekanntes PPC-Original');
 for(const [a,b,h] of Object.values(PPC_RANGES))check(sha256(ppc.subarray(a,b))===h,'PPC-Bereich');
 for(const [a,b,h] of Object.values(ARM_RANGES))check(sha256(arm.read(a,b-a))===h,'ARM-Bereich');
 const anchors=[];
 function anchor(kind,a,w){check((kind==='PPC'?ppc.readUInt32BE(a):arm.word(a))===w,'Anker '+kind+' '+a.toString(16));anchors.push({kind,address:a,word:w.toString(16).padStart(8,'0')});}
 for(const [a,w] of [[0x931494,0x3880000a],[0x931498,0x38a00010],[0x93149c,0x38c00004],[0x9314a4,0x4bfee0c9],
  [0x91f578,0x7c9a2378],[0x91f580,0x7cdc3378],[0x91f58c,0x7cbe2b78],[0x91f5a8,0x837f1054],
  [0x91f634,0x9b5b0000],[0x91f678,0xb17b0002],[0x931500,0x4bfef671]])anchor('PPC',a,w);
 for(const [a,w] of [[0x29f0,0xe5d52000],[0x29f4,0xe0833102],[0x29f8,0xe5933008],[0x2a00,0xe12fff33],
  [0x2711c,0x5ce8],[0x5cf0,0xe1d040b4],[0x5cf4,0xe5d07006],[0x5cf8,0xe1d050b8],[0x5cfc,0xe5d0600a],
  [0x5d00,0xe5d0800e],[0x5d60,0xe1c346b0],[0x5d64,0xe5c37066],[0x5d68,0xe1c356b8],
  [0x11490,0xe3a03103],[0x11494,0xe59321d4],[0x5de4,0xe12fff3c],[0x5e38,0xe12fff33]])anchor('ARM',a,w);
 function run(c,stops,budget){let start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget bei '+c.pc.toString(16));c.step();}return c.steps-start;}
 const H=0x61000000,B=0x62000000,E=0x63000000,PS=0x64001000;
 function host(raw) {
  if(!Number.isInteger(raw.channel)||raw.channel<0||raw.channel>65535||!Number.isInteger(raw.selector)||raw.selector<0||raw.selector>65535)throw Error('Packfixture verlangt explizite 16-Bit-Kanal-/Selektorwerte');
  const m=new Memory();for(const [name,[a,b]] of Object.entries(PPC_RANGES))m.map(name,CB+a,b-a,'rx',ppc.subarray(a,b));
  m.map('synthetic-H',H,0x1100,'rw');m.map('synthetic-event',E,32,'rw',new Uint8Array(32).fill(0xa5));m.write32(H+0x1044,E);
  m.map('synthetic-request',B,16,'rw',new Uint8Array(16).fill(0xa5));
  // Header explizit injiziert; der unbekannte Wrapper91F56C wird nicht ausgeführt.
  m.write8(B,10);m.write8(B+2,4);m.write8(B+3,0);
  const c=new PPC32(m);c.pc=CB+0x9314a8;c.r[1]=PS;c.r[24]=raw.e;c.r[25]=raw.selector;c.r[27]=raw.channel;c.r[28]=raw.flags;c.r[29]=raw.a;c.r[30]=H;c.r[31]=B;
  const steps=run(c,[CB+0x920b70],100);ppcSteps+=steps;
  const out=Buffer.from(m.readBytes(B,16)),want=Buffer.alloc(16,0xa5);want[0]=10;want.writeUInt16LE(4,2);
  want.writeUInt16LE(raw.channel&65535,4);want.writeUInt16LE(raw.selector&65535,6);want.writeUInt16LE(raw.flags&65535,8);want[10]=raw.a&255;want[14]=raw.e&255;
  check(out.equals(want),'Exakte Hostbytes einschließlich unbeschriebener Bytes');
  const event=raw.a===0?0:raw.flags&0x100?0xa5a5a5a5:1;
  check(m.read32(E+0x18)===event,'Host-Softwarevorwirkung');check(c.r[3]===H&&c.r[1]===PS,'Hostargument/SP');
  check(m.misalignedCount===0,'PPC-Alignment');
  return {out,summary:{synthetic_registers:raw,header_injected:true,steps,stop_FILE:0x920b70,event_word:event,wire_or_hardware_submission:false}};
 }
 // Tatsächlicher Call zur Wrappergrenze, keine Rückkehr daraus erfunden.
 {
  const m=new Memory();m.map('host-call',CB+0x931494,20,'rx',ppc.subarray(0x931494,0x9314a8));
  const c=new PPC32(m);c.pc=CB+0x931494;c.r[30]=H;ppcSteps+=run(c,[CB+0x91f56c],10);
  check(c.r[3]===H&&c.r[4]===10&&c.r[5]===16&&c.r[6]===4,'Command/Request/Reply-Argumente');
 }
 const S=0x30370,REQ=0x65000000,STACK=0x66000000;
 function armFixture(request,old,exception,waitEqual=true) {
  const m=new A32Memory();for(const [name,[a,b]] of Object.entries(ARM_RANGES))m.map(name,a,b-a,name==='table'?'r':'rx',arm.read(a,b-a));
  m.map('synthetic-state',S,0x1000,'rw',new Uint8Array(0x1000).fill(0xa5));
  m.map('synthetic-old-region-word',0x30362,2,'r',Buffer.from([exception&255,exception>>>8]));
  m.map('synthetic-request-copy',REQ,16,'r',request);m.map('synthetic-stack',STACK,0x1000,'rw',new Uint8Array(0x1000).fill(0x5a));
  m.write8(S+0x66,old);m.write32(0x30cd4,0x11223344);m.write32(0x30cd8,waitEqual?0x11223344:0x11223345);
  const c=new A32RegisterHalfword(m);c.pc=0x29e8;c.r[5]=REQ;c.r[13]=STACK+0xf00;
  const steps=run(c,[0x5ce8],10);armSteps+=steps;
  check(c.r[0]===REQ&&c.r[14]===0x2a04,'Echter Dispatch Index10/Request/LR');
  return {m,c,dispatch_steps:steps,before:Buffer.from(m.readBytes(S,0x1000))};
 }
 const classifier=(channel,sel)=>channel>=1&&channel<=14?(sel===3?1:2):1;
 function selected(channel,old,exception,requested){return classifier(channel,old)===1&&exception!==0x23&&channel<=26?(channel<=10?4:channel<=19?3:0):requested;}
 function consume(packed,old,exception,waitEqual=true) {
  const request=packed.out,f=armFixture(request,old,exception,waitEqual),{m,c}=f;
  const channel=request.readUInt16LE(4),flags=request.readUInt16LE(8),sel=selected(channel,old,exception,request[6]);
  const steps=run(c,[0x2a04,0x11494,0xd302d748,0x11a04],220);armSteps+=steps;
  const expectedStop=!waitEqual?0x11494:flags&0x80?0xd302d748:request[10]?0x11a04:0x2a04;
  check(c.pc===expectedStop,'Original-Haltegrenze');
  const want=Buffer.from(f.before);if(waitEqual){want.writeUInt16LE(channel,0x60);want[0x66]=sel;want.writeUInt16LE(flags,0x68);want.writeUInt16LE(0,0x6a);want.writeUInt16LE(0,0x6e);want[0x6c]=0;
   if(flags&0x80){want.writeUInt16LE(channel,0x3c2);want[0x3c1]=sel;want.writeUInt16LE(flags,0x3c4);}
   else {want.writeUInt32LE(request[14]?1:0,0x940);want.writeUInt16LE(classifier(channel,sel),0x64);if(request[10])want.writeUInt32LE(1,0x8d4);}
  }
  check(Buffer.from(m.readBytes(S,0x1000)).equals(want),'Exakter ARM-State einschließlich Vorwirkungen');
  check(Buffer.from(m.readBytes(REQ,16)).equals(request),'Unveränderliche Requestkopie');
  const saved=STACK+0xf00-24;check(m.read32(saved+20)===0x2a04,'Echter Dispatcher-Rücksprung auf Stack');
  if(expectedStop===0x2a04)check(c.r[13]===STACK+0xf00&&c.r[0]===classifier(channel,sel),'Voller Handler-Rücklauf mit neuem Klassifizierer');
  else check(c.r[13]===STACK+0xf00-40,'Aktiver Handlerframe an Grenze');
  if(expectedStop===0x11494)check(c.r[3]===0xc0000000,'Errechnete MMIO-Leseadresse C00001D4 bleibt ungemappt');
  if(expectedStop===0xd302d748)check(c.r[0]===channel&&c.r[1]===sel,'Argumente des unbetretenen hohen Callees');
  if(expectedStop===0x11a04)check(c.r[0]===0,'Argument des unbetretenen Steuerhelfers');
  check(m.misalignedCount===0,'ARM-Alignment');
  return {host:packed.summary,old_selector:old,synthetic_exception_word:exception,synthetic_wait_equal:waitEqual,
   chosen_selector:sel,initial_classifier:classifier(channel,old),final_classifier:waitEqual&&!(flags&0x80)?classifier(channel,sel):null,
   dispatch_steps:f.dispatch_steps,handler_steps:steps,stop:c.pc,full_handler_return:c.pc===0x2a04,unknown_callee_or_MMIO_executed:false};
 }
 const complete=[],boundaries=[];
 for(const channel of [0,1,10,11,14,15,19,20,26,27,180,65535])for(const old of [0,3])for(const exception of [0,0x23])for(const selector of [0,1,3,255])
  complete.push(consume(host({channel,selector,flags:0,a:0,e:(channel&1)?255:0}),old,exception));
 for(const raw of [
  {channel:11,selector:1,flags:0x80,a:0,e:0},
  {channel:180,selector:255,flags:0x180,a:1,e:1},
  {channel:14,selector:1,flags:0,a:1,e:255},
  {channel:1,selector:3,flags:0x100,a:255,e:1},
  {channel:11,selector:0xab03,flags:0x12340100,a:0x100,e:0x100}
 ])boundaries.push(consume(host(raw),3,0));
 for(const channel of [1,11,180])boundaries.push(consume(host({channel,selector:1,flags:0,a:0,e:0}),3,0,false));
 const absent=[];for(const a of [0x30362,0x303d0,0x303d6,0x30cd4,0x30cd8]){let rejected=false;try{arm.read(a,1);}catch(e){if(e.message!=='ARM-Sparsemap-Loch')throw e;rejected=true;}check(rejected,'Laufzeitwert nicht aus Datei erfunden');absent.push(a);}
 check(complete.length===192&&boundaries.length===8,'Fester Fallumfang');
 check(sha256(fs.readFileSync(ppcFile))===PPC_SHA,'PPC-Original erhalten');
 check(sha256(fs.readFileSync(armFile))===arm.source_sha256,'ARM-Original erhalten');
 const after=verifyWork316(ROOT);check(JSON.stringify(after)===JSON.stringify(before),'Erhaltungsstand während Prüfung');
 const controls=halfwordControls();
 if(assertions!==2254||ppcSteps!==6988||armSteps!==14985)throw Error('Fester Gesamtumfang 3.317 abweichend');
 const sources=['src/analysis/check_cisco_rf_request_3_317.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/verify_preservation_3_317.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.317',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,
  original_PPC_sha256:PPC_SHA,original_ARM_sha256:arm.source_sha256,ARM_record_summary:arm.summary,
  PPC_ranges:PPC_RANGES,ARM_ranges:ARM_RANGES,anchors,command_id:10,request_bytes:16,reply_bytes:4,
  header_reply_length_injected_LE16:4,header_wrapper_executed:false,host_pack_entry_synthetic:true,transport_copy_executed:false,
  complete_cases:complete,boundary_cases:boundaries,absent_runtime_addresses:absent,assertions,halfword_extension_controls:controls,PPC_steps:ppcSteps,ARM_steps:armSteps,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Nur ursprüngliche Instruktionen in eigenen getrennten RAM-Modellen. Host-Packstart und Header werden explizit vorgegeben; keine Rückkehr aus Wrapper/Lock/Transport erfunden.',
   'ARM erhält eine ausdrücklich unveränderliche synthetische Kopie. Dispatcher→Handler→595C→11478-Gleichheit→Rücksprung laufen zusammenhängend, ohne Helferrückkehr zu injizieren.',
   'Ungleiche Waitwörter stoppen vor MMIO-Read C00001D4; weitere Grenzen vor D302D748 und11A04 samt bereits erfolgten Softwarestores.',
   'Die Felder sind Rohwerte; Command10 ist keine10MHz-Bedeutung. Keine v7-ABI-Gleichheit, wirksame Frequenz/Breite, passiver RX oder Takt bewiesen.',
   'Kein Sender/Hardwarecommand, keine IRQ-/Cache-/DMA-/MMU-Emulation oder Livezustandsmessung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[p,a,out]=process.argv.slice(2);if(process.argv.length!==5||!p||!a||!out)throw Error('ORIGINAL_PPC ORIGINAL_ARM NEUER_BELEG erforderlich');
 if(out!=='-'&&fs.existsSync(out))throw Error('Vorhandenen Beleg erhalten');const r=checkCiscoRF(p,a);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,complete:r.complete_cases.length,boundaries:r.boundary_cases.length,assertions:r.assertions,PPC_steps:r.PPC_steps,ARM_steps:r.ARM_steps,hardware:false}));
}
