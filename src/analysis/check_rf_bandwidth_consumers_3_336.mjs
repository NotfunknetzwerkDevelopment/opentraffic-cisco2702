/* Gebundene Consumer der Softwarecodes C4/C8 und ein BW-Loggerpraefix.
 * Keine neue ISA, Einheitenannahme, Takt-/Hardware- oder RF-Wirkung.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';import {A32RadioMath} from './a32_radio_math_3_335.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const STATE=0x60000010,STACK=0x62000000,SP=STACK+0x300,RET=0x66000000;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const RANGES={
 direct:[0x1f8ac,0x1fa74,'01ea710c9b69a57e37351c7fd16dc5abbd06b1016319652ee55ce42757bee80b'],
 selector:[0x21c88,0x21d60,'40dd9c0c7bec935740a91dc6a52221a10ea791c4314503db541fa9c1c5a94113'],
 installer:[0x21e9c,0x21ed0,'5d42a68ecfef4a39047c72246dc5db3d21986790f290b498ce69e869563c05c1'],
 fragment:[0x1f4f0,0x1f510,'cf1628671dfd8cdc80156e12f871886072272cc984696a11385834d83635a49d'],
 writer:[0x1e2d8,0x1e318,'239910c449f64d79339cf137d6b8e4b383bfc87230a4936caa0675282f3f4d90'],
 tables:[0x2a990,0x2ad40,'2e9de1238c0666350591a74ca986c0902378515ce35db37416369f94e1779977'],
 logger:[0xd3027234,0xd3027264,'7d946466800d7e24727eef4542c24a96fab174c3e37d6c7790f84f54344256b0'],
 templates:[0xd309c144,0xd309c204,'6c454721efa4f13b1180f227a5381a4f3196e1a6f0889727b7092700de671d11'],
 geometry:[0x1ea88,0x1efdc,'cf7ac75e2e9b08d0b108ded45b1b575a424db37c28f11a59dba9b0f136df098e'],
 actual_C4_C8_call:[0x20028,0x20100,'1293541da735dfbb2a7ead407c81a13c4f95c484cdaa04b15a7ffb5c569d7ce2']
};
class Trace extends A32Memory{constructor(){super();this.events=[];}write32(a,v){super.write32(a,v);this.events.push({a,n:4,v:v>>>0,pc:this.currentPC});}}
// Erwartete Software-Auswahl; keine Interpretation der Bytewerte als MHz.
function directReference(band,mode,id,revision){
 if(band===0&&mode!==1)return{index:0xfb,value:id>9?0x7b:0x79};
 if(band===0&&id<=11)return{index:0xfb,value:0xf3};
 if(band===1){
  if(mode===4){if(id<=64)return{index:0xfb,value:6};if(id<=138)return{index:0xfb,value:22};if(id<=171)return{index:0xfb,value:31};}
  else if(mode===1){if(id<=64)return{index:0xfb,value:131};if(id<=142)return{index:0xfb,value:140};if(id<=175)return{index:0xfb,value:144};}
  else return{index:0xfb,value:id<=16?190:id<=64?194:id<=144?198:id<=181?200:190};
 }
 if(revision!==1)return null;
 return{index:0x25e,value:mode===0?(id===153?176:0):mode===1?(id<=148?0:id<=153?144:0):0};
}
export function checkRFBandwidthConsumers(file){
 const im=loadOriginalARM(file);let assertions=0,steps=0;const results={direct:[],tables:[],logger:[]};
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[n,[a,b,h]]of Object.entries(RANGES))check(sha256(im.read(a,b-a))===h,'Originalhash '+n);
 const sourcePaths=['check_rf_bandwidth_consumers_3_336.mjs','a32_radio_math_3_335.mjs','a32_builder_store_3_333.mjs',
  'radio_validator_cpu_3_330.mjs','a32_divide_ops_3_326.mjs','a32_apply_ops_3_321.mjs','a32_rsb_3_305.mjs',
  'a32_register_halfword_3_317.mjs','a32_subset_3_304.mjs','ppc32_integer_model.mjs','arm_records_3_304.mjs','verify_preservation_3_301.mjs'].map(p=>'src/analysis/'+p);
 const hashes=()=>Object.fromEntries(sourcePaths.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),beforeHashes=hashes();
 function code(m,n){const[a,b]=RANGES[n];m.map(n,a,b-a,'rx',im.read(a,b-a));}
 function cpu(m,pc){const c=new A32RadioMath(m);for(let i=0;i<15;i++)c.r[i]=0x11000000+i*0x1111;c.pc=pc;c.r[13]=SP;c.r[14]=RET;return c;}
 function stack(m){const b=Buffer.from(Array.from({length:0x520},(_,i)=>(i*29+0x63)&255));m.map('own-stack-and-guards',STACK-16,b.length,'rw',b);return b;}
 function execute(c,stop){while(!stop(c)){if(c.steps>250)throw Error('Originalbudget');c.step();}}
 function aligned(m,label){check(m.misalignedCount===0,label+' Alignment');}
 for(const band of[0,1])for(const mode of[0,1,2,3,4])for(const id of[9,11,12,36,64,65,138,139,142,143,148,149,153,154,171,172,175,176,181,182])for(const revision of[0,1]){
  const label=[band,mode,id,revision].join('/'),m=new Trace();code(m,'direct');const initialStack=stack(m);
  const state=Buffer.alloc(0x120,0xa5);state.writeUInt32LE(band,16+0xc0);state.writeUInt32LE(mode,16+0xc4);state.writeUInt32LE(id,16+0xf4);state.writeUInt16LE(revision,16+6);m.map('own-readonly-state',STATE-16,state.length,'r',state);
  const c=cpu(m,0x1f8c0);c.r[0]=STATE;const saved=[...c.r],calls=[];let error=null;
  try{execute(c,x=>{if(x.pc===0x1f8ac)calls.push({index:x.r[0],value:x.r[1],LR:x.r[14]});return x.pc===RET;});}catch(e){error=e.message;}
  steps+=c.steps;const ref=directReference(band,mode,id,revision),wantStack=Buffer.from(initialStack);
  [saved[3],saved[4],saved[5],RET].forEach((v,i)=>wantStack.writeUInt32LE(v,16+SP-STACK-16+4*i));
  if(ref){const target=(0xa0004000+4*ref.index)>>>0;check(c.pc===0x1f8b8&&error==='Unmapped/forbidden w4 at 0x'+target.toString(16),label+' erster gesperrter Originalstore');
   check(c.r[3]===target&&c.r[1]===ref.value&&calls.length===1&&calls[0].index===ref.index&&calls[0].value===ref.value,label+' echte Registerindex-/Datenoperanden');
   check(c.r[13]===SP-16,label+' aktiver echter Callerframe');
  }else check(!error&&c.pc===RET&&calls.length===0&&c.r[13]===SP&&c.r[4]===saved[4]&&c.r[5]===saved[5],label+' wirklicher Ruecklauf ohne Registerstore');
  check(eq(m.events,[3,4,5,14].map((r,i)=>({a:SP-16+4*i,n:4,v:saved[r],pc:0x1f8c0}))),label+' ausschliesslich vier Stackstores');
  check(same(m.readBytes(STACK-16,initialStack.length),wantStack)&&same(m.readBytes(STATE-16,state.length),state),label+' ganze Stack-/Statebytes und Guards');
  check(c.r.slice(6,12).every((v,i)=>v===saved[i+6]),label+' uebrige Callee-Saved-Register');aligned(m,label);
  results.direct.push({band,software_C4:mode,identifier_F4:id,revision,steps:c.steps,stop:c.pc,error,actual_calls:calls,
   blocked_store:ref?{address:c.r[3],value:c.r[1],completed:false}:null,full_return:!ref});
 }
 const pointers=[[0x2ace0,0x2ac38,0x2ac34,0x2ac30,0],[0x2ab88,0x2aae0,0x2a99c,0x2a998,0x2a9a0]];
 for(const band of[0,1])for(const mode of[0,1,2,3,4]){
  const label='callback/'+band+'/'+mode,m=new Trace();for(const n of['installer','selector','fragment','writer'])code(m,n);const[a,b]=RANGES.tables;m.map('original-RO-tables',a,b-a,'r',im.read(a,b-a));const initialStack=stack(m);
  const state=Buffer.alloc(0x220,0xa5);state.writeUInt32LE(band,16+0xc0);state.writeUInt32LE(mode,16+0xc4);m.map('own-state',STATE-16,state.length,'rw',state);
  const setup=cpu(m,0x21e9c);setup.r[0]=STATE;execute(setup,c=>c.pc===RET);steps+=setup.steps;
  const wantState=Buffer.from(state);for(const[o,v]of[[0xdc,0x21d60],[0xec,0x21d68],[0xe4,0x21b80],[0xe8,0x21c88]])wantState.writeUInt32LE(v,16+o);
  check(setup.steps===13&&same(m.readBytes(STATE-16,state.length),wantState),label+' originaler Callbackinstaller mit echtem Ruecklauf');
  const beforeEvents=m.events.length,c=cpu(m,0x1f4f0);c.r[4]=STATE;let actualPointer=null;
  execute(c,x=>{if(x.pc===0x1e2d8)actualPointer=x.r[0];return x.pc===0x1f510||x.pc===0x1dfd4;});steps+=c.steps;
  const pointer=pointers[band][mode],empty=pointer&&im.read(pointer,4).readUInt32LE()===0x00ff00ff,wantStack=Buffer.from(initialStack);
  if(pointer){wantStack.writeUInt32LE(STATE,16+SP-STACK-8);wantStack.writeUInt32LE(0x1f510,16+SP-STACK-4);}
  check(actualPointer===(pointer||null),label+' echter gewaehlter Tabellenpointer');
  if(empty)check(c.pc===0x1f510&&c.r[13]===SP&&c.r[0]===255&&c.r[1]===255,label+' echter Terminatorruecklauf');
  else if(pointer)check(c.pc===0x1dfd4&&c.r[0]===17&&c.r[1]===3&&c.r[14]===0x1e2fc&&c.r[13]===SP-8,label+' erster echter Schreibhelpercall');
  else check(c.pc===0x1f510&&c.r[13]===SP,label+' Nullpointer ueberspringt Tabellenwriter');
  const expected=pointer?[{a:SP-8,n:4,v:STATE,pc:0x1e2d8},{a:SP-4,n:4,v:0x1f510,pc:0x1e2d8}]:[];
  check(eq(m.events.slice(beforeEvents),expected)&&same(m.readBytes(STACK-16,initialStack.length),wantStack),label+' ganze Stackstorefolge und Guards');
  check(same(m.readBytes(STATE-16,state.length),wantState),label+' keine weitere Statemutation');aligned(m,label);
  results.tables.push({band,software_C4:mode,installer_steps:setup.steps,fragment_steps:c.steps,selector_E8:0x21c88,selected_table:pointer,table_empty:!!empty,stop:c.pc,
   actual_helper_arguments:c.pc===0x1dfd4?[c.r[0],c.r[1]]:null,separate_CPU_contexts:2,
   omitted_original_prefix:'1F4C0..1F4F0 including common table call; State and interior-entry registers are own prerequisites'});
 }
 let formatLength=0;while(im.read(0xd1026170+formatLength,1)[0])formatLength++;
 const formatBytes=im.read(0xd1026170,formatLength+1);check(sha256(formatBytes)==='3141441b070948cc7200708550188a118b9d58d21afe05ab54575f4937ad67ce','Original-BW-Formatlabel');
 for(const mode of[0,1,2,3]){
  const m=new Trace();code(m,'logger');const initialStack=stack(m),state=Buffer.alloc(0x40,0xa5);state.writeUInt32LE(5900000,4);state.writeUInt16LE(0xa35c,0x32);state[0x35]=mode;m.map('own-S',0xd35557f0,state.length,'r',state);m.map('original-format',0xd1026170,formatBytes.length,'r',formatBytes);
  const c=cpu(m,0xd3027234);execute(c,x=>x.pc===0xd100fd44);steps+=c.steps;const wantStack=Buffer.from(initialStack);wantStack.writeUInt32LE(0xa35c,16+SP-STACK);
  check(c.r[0]===SP+0xc0&&c.r[1]===0xd1026170&&c.r[2]===5900000&&c.r[3]===mode&&c.r[14]===0xd3027264,'BW-Formatcall mit wirklichen Argumentpositionen');
  check(eq(m.events,[{a:SP,n:4,v:0xa35c,pc:0xd3027248}])&&same(m.readBytes(STACK-16,initialStack.length),wantStack),'Formatcaller ganze Stackbytes');aligned(m,'BW-Formatcall');
  results.logger.push({software_S35:mode,steps:c.steps,formatter_entry:c.pc,formatter_executed:false,format_address:c.r[1],actual_CF_argument:c.r[2],actual_BW_argument:c.r[3],actual_Flag_stackword:m.read32(SP)});
 }
 const templates=[];for(let i=0;i<4;i++){const address=0xd309c144+i*0x30;check(im.read(address,1)[0]===1<<i&&im.word(address+12)===i,'Original-Q-Paar');templates.push({address,first_byte:im.read(address,1)[0],word_plus_C:im.word(address+12)});}
 check(eq(hashes(),beforeHashes)&&sha256(fs.readFileSync(file))===im.source_sha256,'Modellquellen/Original unveraendert');
 return{ok:true,work_milestone:'3.336',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,source_sha256:beforeHashes,
  ranges:RANGES,results,templates,assertions,ARM_steps:steps,cases:results.direct.length+results.tables.length+results.logger.length,
  hardware_access:false,network_access:false,MMIO_mapped:false,MMIO_operations_completed:0,injected_helper_returns:false,
  physical_bandwidth_proven:false,physical_sample_clock_proven:false,all_TX_suppressed_proven:false,
  limits:['Q first byte1/2/4/8 is bound only as original metadata; division/decimation consumer and unit remain unproven.',
   'Table emptiness is only an additional-table observation; common setup and other clock/decimation consumers remain open.',
   'Callback registration and interior caller fragment are separate CPU entries in retained own RAM; common prefix not executed.',
   'Logger prefix binds a software BW label to S+35; formatter and physical RF effects are not executed.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');const target=out==='-'?null:path.resolve(out);
 if(target&&(!target.startsWith(ROOT+path.sep)||fs.existsSync(target)))throw Error('Neuer Beleg ausschliesslich im Projekt');
 const r=checkRFBandwidthConsumers(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false}));
}
