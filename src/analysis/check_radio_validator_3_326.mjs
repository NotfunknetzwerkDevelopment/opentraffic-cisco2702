/* Begrenzte Original-RAM-Pfade und echte numerische A32-Helferruecklaeufe.
 * Keine Hardware, keine Rueckgabepresets, keine RF-/Einheitenfreigabe.
 */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{A32Memory,A32Subset}from'./a32_subset_3_304.mjs';import{A32WithRSB}from'./a32_rsb_3_305.mjs';
import{A32DivideOps,divideOpcodeControls}from'./a32_divide_ops_3_326.mjs';import{loadOriginalARM}from'./arm_records_3_304.mjs';
import{sha256}from'./verify_preservation_3_301.mjs';import{verifyWork325}from'./verify_preservation_3_326.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),T=0x61002000,STACK=0x62000e00,SP=STACK+0x100,RET=0x66000000,ASSERT=0xd3001b14,MAX=0x555554;
const RANGES={bounds:[0xd308dbfc,0xd308dc94,'8f8d00efdfa71b2b67bb5469a409c1c5dcaae4efa95f2da31c0a4f8635cfca41'],
 step:[0xd308de00,0xd308de98,'ad7e2c3f7f6767dc7c65ad01ec26cffef1a962af1f5c3281ef4c29b6be07b8a5'],
 divider:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2'],
 fill_call:[0xd3028414,0xd302842c,'3f37619bed78513ede3e613c50957624911e737f9f33ef9d0bb5e4f3b34b58b7'],
 fill:[0xd10048fc,0xd1004998,'5a6c282150abf08af0e962e000a9c0ce85e904239c178867146c95b9b8c00c36'],
 filename:[0xd102d3b8,0xd102d3c7,'4da9b12efe4830cad0aec64704e4e88fa8a5a3e5ea519fd2a6bb0fd19fc88e5f'],
 order_label:[0xd102d3c8,0xd102d429,'272225fabccf02c34c82af06e5a03ebc8b1e424a27f8bff3198ead706aee84b9'],
 span_label:[0xd102d42c,0xd102d453,'5bd3455e92655add13f265eb41f2f89147a000fbbc8a3e9b8bc4abc22836b837'],
 step_label:[0xd102d51c,0xd102d53d,'eb9ec099916ecb5b260f0a18d782892e9edf49cd78a604178f9e1cd4626f769d'],
 remainder_label:[0xd102d540,0xd102d5ad,'5e61d139e2620b6ae4015bdd750886bce155727514e9d8558a718c49403b2d08']};
class Trace extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 read32(a){const v=super.read32(a);if(this.record)this.events.push({op:'r32',a,v,pc:this.currentPC});return v;}
 write32(a,v){super.write32(a,v);if(this.record)this.events.push({op:'w32',a,v:v>>>0,pc:this.currentPC});}
}
export function checkRadioValidator(file) {
 const before=verifyWork325(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};for(const[a,b,h]of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xd308dc08,0xe5903018],[0xd308dc0c,0xe5902010],[0xd308dc18,0xe590201c],[0xd308dc24,0xe5903014],
 [0xd308dc40,0xe30d33c8],[0xd308dc60,0xe3053554],[0xd308dc64,0xe3403055],[0xd308de00,0xe5962024],[0xd308de04,0xe5963020],
 [0xd308de44,0xe5960018],[0xd308de60,0xe596001c],[0x27060,0x11b03223],[0x270d0,0xe92d4003],[0x270d8,0xe8bd4006],[0x270dc,0xe0030092],
 [0xd3028420,0xe30438fc],[0xd3028424,0xe34d3100]]);for(const[a,w]of anchors)check(im.word(a)===w,'Originalanker');
 const opcode=divideOpcodeControls();
 function fixture(Engine,entry,fields=null,stackByte=0x6d){const m=new Trace();for(const[name,[a,b]]of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  const stack=Buffer.alloc(0x200,stackByte);m.map('own-stack-with-guards',STACK,stack.length,'rw',stack);const bytes=Buffer.alloc(0x28,0xa5);if(fields){for(const[o,v]of fields)bytes.writeUInt32LE(v,o);m.map('own-read-only-T',T,bytes.length,'r',bytes);}
  const c=new Engine(m);c.pc=entry;for(let i=0;i<15;i++)c.r[i]=(0x81000000+i*0x10203)>>>0;c.r[13]=SP;c.r[14]=RET;m.record=true;return{m,c,stack,bytes};}
 function run(c,stops,budget=3000){const start=c.steps;while(!stops.includes(c.pc)){if(c.steps-start>=budget)throw Error('A32-Budget');c.step();}const n=c.steps-start;steps+=n;return n;}
 function diagnose(c,line,label){check(c.pc===ASSERT&&c.r[0]===0xd102d3b8&&c.r[1]===line&&c.r[2]===0&&c.r[3]===label,'Echte Diagnoseargumente, Callee unbetreten');}
 const bounds=[];
 function bound(values){const[L,TL,TR,R]=values,{m,c,stack,bytes}=fixture(A32WithRSB,0xd308dbfc,[[0x10,L],[0x18,TL],[0x1c,TR],[0x14,R]]);c.r[0]=T;const saved=Uint32Array.from(c.r),n=run(c,[0xd308dc94,ASSERT]);m.record=false;
  const ordered=L<=TL&&TL<=TR&&TR<=R,span=ordered&&R-L<=MAX,want=Buffer.from(stack);[4,5,6,7,8,10,14].forEach((r,i)=>want.writeUInt32LE(saved[r],SP-28-STACK+4*i));
  check(c.r[13]===SP-48&&Buffer.from(m.readBytes(STACK,stack.length)).equals(want),'48Byte-Frame/Originalsave, keine versteckten Stores');
  check(Buffer.from(m.readBytes(T,bytes.length)).equals(bytes)&&!m.events.some(e=>e.op==='w32'&&(e.a<STACK||e.a>=STACK+stack.length)),'T bleibt RO und nur Stackstores');
  if(!ordered)diagnose(c,0x24,0xd102d3c8);else if(!span)diagnose(c,0x25,0xd102d42c);else check(c.pc===0xd308dc94,'Grenze vor G-Zweig');
  const reads=[T+0x18,T+0x10];if(L<=TL)reads.push(T+0x1c);if(L<=TL&&TL<=TR)reads.push(T+0x14);if(ordered)reads.push(T+0x14,T+0x10);
  check(JSON.stringify(m.events.filter(e=>e.op==='r32').map(e=>e.a))===JSON.stringify(reads),'Kurzschluss- und Spannenreads');check(m.misalignedCount===0,'Alignment');
  bounds.push({values,ordered,span_within_limit:span,steps:n,stop:c.pc,diagnostic_line:c.pc===ASSERT?c.r[1]:null});}
 for(const L of[0,1,0x7fffffff,0x80000000,0xffffffff])for(const TL of[0,1,0x7fffffff,0x80000000,0xffffffff])for(const TR of[0,1,0x7fffffff,0x80000000,0xffffffff])for(const R of[0,1,0x7fffffff,0x80000000,0xffffffff])bound([L,TL,TR,R]);
 for(const v of[[4890000,4900000,5900000,5910000],[2400500,2401000,2500000,2500000],[2400000,2400000,2500000,2500000],[10,10,10+MAX,10+MAX],[10,10,10+MAX+1,10+MAX+1]])bound(v);
 const divisions=[];
 function divide(entry,n,d){const{m,c,stack}=fixture(A32DivideOps,entry);c.r[0]=n;c.r[1]=d;const kept=Array.from(c.r.slice(4,13)),count=run(c,[RET]);m.record=false;
  const quotient=d?Number(BigInt(n)/BigInt(d)):n?0xffffffff:0,remainder=d?Number(BigInt(n)%BigInt(d)):0,want=Buffer.from(stack);
  if(entry===0x270c8&&d)[n,d,RET].forEach((v,i)=>want.writeUInt32LE(v,SP-12-STACK+4*i));
  check(c.r[0]===quotient,'Originalquotient gegen BigInt / getrennter Nullsonderpfad');
  if(entry===0x270c8)check(c.r[1]===remainder&&(!d||BigInt(c.r[0])*BigInt(d)+BigInt(c.r[1])===BigInt(n)&&c.r[1]<d),'Restidentitaet und enger Restbereich');
  check(c.r[13]===SP&&c.r[14]===RET&&kept.every((v,i)=>c.r[4+i]===v),'Tatsaechlicher Ruecklauf, SP und r4..12');
  check(Buffer.from(m.readBytes(STACK,stack.length)).equals(want),'Exakte Wrapperstackbytes / Blatt ohne Stack');check(m.misalignedCount===0,'Divisionsalignment');
  divisions.push({entry,n,d,quotient:c.r[0],remainder:entry===0x270c8?c.r[1]:null,steps:count,zero_special_case:d===0,real_return:true});}
 for(const n of[0,1,2,3,255,65535,0x7fffffff,0x80000000,0xffffffff,4900000,5900000,MAX])for(const d of[1,2,3,7,1000,65535,0x7fffffff,0x80000000,0xffffffff])for(const entry of[0x26fd4,0x270c8])divide(entry,n,d);
 let seed=0x326cafe;for(let i=0;i<128;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const d=seed||1;for(const entry of[0x26fd4,0x270c8])divide(entry,n,d);}
 for(const n of[0,1,0x80000000,0xffffffff])for(const entry of[0x26fd4,0x270c8])divide(entry,n,0);
 const stepCases=[];
 for(const[TL,TR]of[[0,0],[4900000,5900000],[1,2],[0xffffffff,0x80000000],[1001,1999]])for(const step of[0,1,3,1000,0xffffffff])for(const err of new Set([0,step?step-1:0,step,0xffffffff])) {
  const{m,c,stack,bytes}=fixture(A32DivideOps,0xd308de00,[[0x18,TL],[0x1c,TR],[0x20,step],[0x24,err]],0x7a);c.r[6]=T;
  const n=run(c,[ASSERT,0xd308de98]),guard=err<step,left=guard?Number(BigInt(TL)%BigInt(step)):null,right=guard&&left<=err?Number(BigInt(TR)%BigInt(step)):null,
   callCount=guard?(left<=err?2:1):0,want=Buffer.from(stack);m.record=false;
  if(callCount)[callCount===1?TL:TR,step,callCount===1?0xd308de50:0xd308de6c].forEach((v,i)=>want.writeUInt32LE(v,SP-12-STACK+4*i));
  if(!guard)diagnose(c,0x37,0xd102d51c);else if(left>err||right>err)diagnose(c,0x39,0xd102d540);else check(c.pc===0xd308de98&&c.r[1]===right,'Echter Zweitrest, Grenze vor letzter Kontrolle');
  check(c.trace.filter(t=>t.PC===0x270c8&&t.executed).length===callCount,'Echte statt injizierte Helperaufrufe');
  check(c.r[13]===SP&&Buffer.from(m.readBytes(STACK,stack.length)).equals(want),'Helper kehrt zum Caller zurueck, volle Stackbytes');
  check(Buffer.from(m.readBytes(T,bytes.length)).equals(bytes)&&!m.events.some(e=>e.op==='w32'&&(e.a<STACK||e.a>=STACK+stack.length)),'Keine T-/G-/Headstores');check(m.misalignedCount===0,'Stepalignment');
  stepCases.push({TL,TR,step,err,steps:n,stop:c.pc,left_remainder:left,right_remainder:right,helper_calls:callCount,diagnostic_line:c.pc===ASSERT?c.r[1]:null,previous_validator_phases_executed:false});
 }
 const fillCalls=[];for(const p of[T,T+1]){const{m,c,stack}=fixture(A32Subset,0xd3028414);c.r[0]=p;const callerSteps=run(c,[0xd10048fc]),args=[c.r[0],c.r[1],c.r[2]],prefixSteps=run(c,[0xd1004918,0xd1004984]),n=callerSteps+prefixSteps;m.record=false;const want=Buffer.from(stack);want.writeUInt32LE(p,SP-4-STACK);
  check(JSON.stringify(args)===JSON.stringify([p,0,0x78])&&c.r[0]===p&&c.r[1]===0&&c.r[2]===(p&3?p+0x78:0x78)&&c.r[4]===p&&c.r[14]===0xd302842c,'Echte Callargumente und phasenabhaengiges r2 im Fuellpraefix');
  check(c.r[13]===SP-4&&Buffer.from(m.readBytes(STACK,stack.length)).equals(want),'Fuellpraefix nur gesichertes r0');check(!m.events.some(e=>e.op==='w32'&&e.a>=T&&e.a<T+0x79),'T ungemappt und unberuehrt');
  fillCalls.push({injected_allocator_result:p,steps:n,caller_steps:callerSteps,helper_prefix_steps:prefixSteps,entry_arguments:args,stop:c.pc,callee:0xd10048fc,prefix_r2:c.r[2],full_fill_or_return_executed:false});}
 check(bounds.length===630&&divisions.length===480&&stepCases.length===80&&fillCalls.length===2,'Fester Hauptfallumfang');
 const after=verifyWork325(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltung stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 if(assertions!==5746||steps!==34858)throw Error('Eingefrorener Umfang 5746/34858');
 const sources=['src/analysis/check_radio_validator_3_326.mjs','src/analysis/a32_divide_ops_3_326.mjs','src/analysis/verify_preservation_3_326.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_apply_ops_3_321.mjs','src/analysis/a32_rsb_3_305.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.326',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,original_ARM_sha256:im.source_sha256,ranges:RANGES,
  anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),own_opcode_controls:opcode,bounds,divisions,step_cases:stepCases,fill_calls:fillCalls,assertions,ARM_steps:steps,preservation:after,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Rollen durch konkrete Feldreads und Diagnoseargumente gebunden; Zahlen weiterhin ohne physische Einheit oder RF-Wirkung.',
   'Boundsstart und Stepstart getrennt; G-/Ratenzweige dazwischen sowie letzte Kontrolle/Headpublikation nicht ausgefuehrt. Kein voller Validatorvertrag.',
   'D3001B14 ist eine unbetretene Diagnosekante, keine bewiesene Abweisung oder Abbruchwirkung.',
   'Division ist begrenzte Original-A32-Integerausfuehrung im eigenen RAM. Nullteiler ist gesonderte Originalkonvention, keine C-Division.',
   'Fuellcallee ist D10048FC, nicht D30438FC. Nur enger Prefix ohne Zielmapping; keine vollstaendige Fuellung oder erfundene Helferrueckkehr.',
   'Dwell-/Callback-/Radioobjekte nicht gleichgesetzt. Keine Lease-/Cache-/DMA-/Passiv-/5900MHz-/10MHz-/Taktfreigabe, keine AP-Ausfuehrung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');const r=checkRadioValidator(file);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,bounds:r.bounds.length,divisions:r.divisions.length,step_cases:r.step_cases.length,fill_calls:r.fill_calls.length,assertions:r.assertions,ARM_steps:r.ARM_steps,opcode_controls:r.own_opcode_controls,hardware:false,network:false}));
}
