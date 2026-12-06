/* Begrenzter echter 80/Index-Call bis zum ersten r9-Consumer; keine Einheiten.
 * Getrennte signed32-Grenzen, eigene Kontext-/Mirror-/Stackdaten, kein MMIO.
 */
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
import{A32Memory}from'./a32_subset_3_304.mjs';
import{A32RatioTEQ,RATIO_ANCHORS,ratioTEQControls}from'./a32_ratio_teq_3_337.mjs';
import{loadOriginalARM}from'./arm_records_3_304.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const STACK=0x62000000,SP=STACK+0x300,H=0x61000000,CONTEXT=0x60000000,RET=0x66000000;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const RANGES={caller:[0xd30221bc,0xd30227bc,'2f7909134ba4a312f200f1fa9fd9e3e1b4df2cfd8137eaac4d67c7ca9404b25f'],
 signed32:[0xd101ce3c,0xd101cf64,'266a05fc1f43604cb40133a0c97b2fdef4d5d42e3fc592aef2d43e297d297fb9'],
 zero_veneer:[0xd10202e0,0xd10202e8,'5afe1723696adf776ba288a7acf3e57e0a18ce9cdeb3455249ca3f5dec3ea706'],
 zero_return:[0x270e8,0x270ec,'379bec29dccd0a93c94826144d7ef6e42fab64ef195a3b8313a16926f66f388f']};
const CONSUMERS=[0xd3022594,0xd3022648,0xd30226cc];
class Trace extends A32Memory{
 constructor(){super();this.events=[];}
 write32(a,v){super.write32(a,v);this.events.push({a,n:4,v:v>>>0,pc:this.currentPC});}
 write16(a,v){super.write16(a,v);this.events.push({a,n:2,v:v&65535,pc:this.currentPC});}
 write8(a,v){super.write8(a,v);this.events.push({a,n:1,v:v&255,pc:this.currentPC});}
}
function condition(n,N,Z,C,V){return[Z,!Z,C,!C,N,!N,V,!V,C&&!Z,!C||Z,N===V,N!==V,!Z&&N===V,Z||N!==V,true,false][n];}
export function checkRFRatio(file){
 const im=loadOriginalARM(file),opcodes=ratioTEQControls();let assertions=0,steps=0;const cases=[];
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[n,[a,b,h]]of Object.entries(RANGES))check(sha256(im.read(a,b-a))===h,'Originalhash '+n);
 for(const[a,w]of RATIO_ANCHORS)check(im.word(a)===w,'Originalwort '+a.toString(16));
 for(const a of CONSUMERS)check(im.word(a)===0xe0090993,'Original-MUL-r9-Consumer');
 const paths=['check_rf_ratio_3_337.mjs','a32_ratio_teq_3_337.mjs','a32_radio_math_3_335.mjs','a32_builder_store_3_333.mjs',
  'radio_validator_cpu_3_330.mjs','a32_divide_ops_3_326.mjs','a32_apply_ops_3_321.mjs','a32_rsb_3_305.mjs',
  'a32_register_halfword_3_317.mjs','a32_subset_3_304.mjs','ppc32_integer_model.mjs','arm_records_3_304.mjs','verify_preservation_3_301.mjs'].map(p=>'src/analysis/'+p);
 const sourceHashes=()=>Object.fromEntries(paths.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),before=sourceHashes();
 const frozen=['src/analysis/check_rf_bandwidth_consumers_3_336.mjs','evidence/rf-bandwidth-consumers-final.3.336.json','docs/RF-BANDWIDTH-3.336.md'];
 const frozenHashes=Object.fromEntries(frozen.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
 function make(kind,n,d,variant,flags){
  const m=new Trace();for(const[name,[a,b]]of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  const initialStack=Buffer.from(Array.from({length:0x520},(_,i)=>(i*29+0x63)&255)),initialH=Buffer.alloc(0x920,0xa5);
  m.map('own-stack-and-guards',STACK-16,initialStack.length,'rw',initialStack);m.map('own-mirror-and-guards',H-16,initialH.length,'rw',initialH);
  let context=null,global=null,g=null;
  if(kind!=='signed32'){
   context=Buffer.alloc(0x5f20,0);context[0x5ef0]=d;context.writeUInt32LE(flags>>>0,0x5ee8);context.writeUInt32LE(5900000,0x1c);m.map('own-context',CONTEXT,context.length,'r',context);
   global=Buffer.alloc(4);global.writeUInt32LE(H);m.map('own-opaque-root-pointer',0xd354e500,4,'r',global);
   if(variant!==null){g=Buffer.alloc(0x40,0);g[0x28]=variant;m.map('own-G',0xd35a2568,g.length,'r',g);}
  }
  const c=new A32RatioTEQ(m);for(let r=0;r<15;r++)c.r[r]=0x11000000+r*0x1111;c.r[13]=SP;c.r[14]=RET;
  c.pc=kind==='signed32'?0xd101ce3c:0xd30221bc;c.r[0]=kind==='signed32'?n>>>0:CONTEXT;if(kind==='signed32')c.r[1]=d>>>0;
  return{m,c,initialStack,initialH,context,global,g};
 }
 function run(kind,n,d,variant=null,flags=0){
  const name=[kind,n,d,variant,flags].join('/'),{m,c,initialStack,initialH,context,global,g}=make(kind,n,d,variant,flags);
  const wantStack=Buffer.from(initialStack),wantH=Buffer.from(initialH),saved=[...c.r],expectedStores=[],calls=[],returns=[];
  let error=null,consumer=null,minSP=SP;
  // Eigener Storedecoder mit Vorinstruktionsregistern; keine Kopie der
  // beobachteten Storewerte. Keine unabhaengige Voll-CPU-Zwischenoracle.
  function stores(PC,w,r,F){
   if(!condition(w>>>28,...F))return;
   const put=(a,v)=>{a>>>=0;const target=a>=STACK-16&&a+4<=STACK-16+wantStack.length?wantStack:a>=H-16&&a+4<=H-16+wantH.length?wantH:null;
    check(!!target,name+' erwarteter Store nur eigener RAM');target.writeUInt32LE(v>>>0,a-(target===wantStack?STACK-16:H-16));expectedStores.push({a,n:4,v:v>>>0,pc:PC});};
   if((w&0x0e000000)===0x08000000&&!(w&0x00100000)){
    const regs=Array.from({length:16},(_,i)=>i).filter(i=>w&(1<<i)),base=r[w>>>16&15],up=!!(w&0x00800000),pre=!!(w&0x01000000);let a=(base+(up?(pre?4:0):-4*regs.length+(pre?0:4)))>>>0;
    for(const reg of regs){check(reg!==15,name+' kein PC-Store');put(a,r[reg]);a=(a+4)>>>0;}
   }else if((w&0x0e000000)===0x04000000&&!(w&0x00100000)){
    check(!(w&0x02000000)&&!(w&0x00400000),name+' nur gebundene immediate Wortstores');const base=r[w>>>16&15],offset=(w&0x00800000?1:-1)*(w&4095);put(w&0x01000000?(base+offset)>>>0:base,r[w>>>12&15]);
   }
  }
  try{while(c.pc!==RET&&!(kind==='prefix'&&c.pc===0xd30221f4)){
   if(c.steps>=500)throw Error('Originalbudget '+name);const PC=c.pc,w=im.word(PC),r=[...c.r],F=[c.N,c.Z,c.C,c.V];
   if(PC===0xd101ce3c)calls.push({pc:PC,n:r[0]|0,d:r[1]|0,SP:r[13],LR:r[14]});
   if(PC===0xd30221f0)returns.push({pc:PC,value:r[0]|0,SP:r[13],LR:r[14]});
   if(CONSUMERS.includes(PC))consumer={PC,word:w,input_ratio:r[9],scale:r[3]};
   stores(PC,w,r,F);c.step();minSP=Math.min(minSP,c.r[13]);
   if(consumer){consumer.result=c.r[9];break;}
  }}catch(e){error=e.message;}
  steps+=c.steps;
  const quotient=d?Number(BigInt.asIntN(32,BigInt(n)/BigInt(d))):n>0?2147483647:n<0?-2147483648:0;
  check(c.steps<500&&calls.length===1,name+' genau ein echter Divisionseinstieg');
  check(calls[0].n===n&&calls[0].d===d,name+' wirkliche signed32-Argumente');
  if(kind==='signed32'){
   check(!error&&c.pc===RET&&(c.r[0]|0)===quotient,name+' echter signed32-Ruecklauf gegen BigInt/Nullsonderregel');
   check(c.r[13]===SP&&c.r[14]===RET&&c.r.slice(4,12).every((v,i)=>v===saved[i+4]),name+' signed32-ABI');
   check(m.events.length===0,name+' stackfreier Quotienten-/Nullpfad');
  }else{
   check(returns.length===1&&returns[0].value===quotient&&returns[0].SP===calls[0].SP&&returns[0].LR===0xd30221f0,name+' echter Helferruecklauf im Caller');
   if(kind==='prefix')check(!error&&c.pc===0xd30221f4&&(c.r[9]|0)===quotient&&c.r[13]===SP-56,name+' echtes r9 nach80/Index');
   else if(variant===3)check(error==='Unmapped/forbidden r4 at 0xd34cce88'&&c.pc===0xd3022210&&(c.r[9]|0)===quotient&&!consumer,name+' unbekanntes weiteres RAMwort als Grenze');
   else if(flags&0x800){
    const expectedPC=variant===4?0xd3022648:0xd30226cc;
    check(!error&&consumer?.PC===expectedPC&&c.pc===expectedPC+4,name+' Stopp unmittelbar nach erstem r9-Consumer');
    check(consumer.input_ratio===(quotient>>>0)&&consumer.scale===110&&consumer.result===Number(BigInt.asUintN(32,BigInt(quotient>>>0)*110n)),name+' unabhängiges erstes MUL-Ergebnis');
   }else{
    check(!error&&c.pc===RET&&!consumer&&c.r[13]===SP&&c.r.slice(4,12).every((v,i)=>v===saved[i+4]),name+' echter Return ohne r9-Consumer');
    const value=variant===0?0x88007f0a:variant===4?0xc00014e0:d===1?0xc00014ff:0xc00014f4;
    check(equal(m.events.filter(e=>e.a>=H&&e.a<H+0x900),[{a:H+0x81c,n:4,v:value,pc:0xd30226e4}]),name+' konstante Mirrorwahl ohne Ratioverwendung');
   }
   check(same(m.readBytes(CONTEXT,context.length),context)&&same(m.readBytes(0xd354e500,4),global),name+' eigene RO-Eingaben unveraendert');
   if(g)check(same(m.readBytes(0xd35a2568,g.length),g),name+' G unveraendert');
  }
  check(equal(m.events,expectedStores),name+' genaue Storeadresse/Breite/Wert/Reihenfolge/PC');
  check(same(m.readBytes(STACK-16,wantStack.length),wantStack)&&same(m.readBytes(H-16,wantH.length),wantH),name+' ganze Stack-/Mirrorbytes und Guards');
  check(m.misalignedCount===0,name+' Alignment');
  check(m.events.every(e=>e.a>=STACK&&e.a+e.n<=STACK+0x500||e.a>=H&&e.a+e.n<=H+0x900),name+' keine abgeschlossenen Devicewrites');
  cases.push({kind,numerator:n,denominator:d,context_index_byte:kind==='signed32'?null:d,variant,flags,steps:c.steps,stop:c.pc,error,
   expected_quotient:quotient,actual_division_entry:calls[0],actual_return_to_caller:returns[0]??null,
   first_r9_consumer:consumer,minimum_SP:minSP,full_return:c.pc===RET,completed_RAM_stores:m.events,
   whole_stack_sha256:sha256(wantStack),whole_mirror_sha256:sha256(wantH)});
 }
 for(const index of[0,1,2,4,8,255])run('prefix',80,index);
 for(const index of[1,2,4,8]){
  for(const variant of[1,2,4])run('downstream',80,index,variant,0x820);
  for(const variant of[0,1,2,4])run('downstream',80,index,variant,0);
  run('downstream',80,index,3,0x820);
 }
 for(const n of[0,80,-80,2147483647,-2147483648])for(const d of[0,1,-1,2,-2,4,-4,8,-8,-2147483648])run('signed32',n,d);
 check(cases.length===88,'Fallumfang');check(equal(before,sourceHashes()),'Modellquellen stabil');
 check(frozen.every(p=>sha256(fs.readFileSync(path.join(ROOT,p)))===frozenHashes[p]),'336-Dateien unveraendert');
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Original unveraendert');
 return{ok:true,work_milestone:'3.337',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,source_sha256:before,frozen_336_sha256:frozenHashes,
  ranges:RANGES,anchors:RATIO_ANCHORS,opcode_controls:opcodes,cases,assertions,ARM_steps:steps,
  hardware_access:false,network_access:false,MMIO_mapped:false,MMIO_operations_completed:0,injected_helper_returns:false,CPU_restarts_inside_case:0,
  physical_frequency_unit_proven:false,physical_sample_clock_proven:false,all_TX_suppressed_proven:false,
  limits:['80/Index and first ratio*110 consumer are original software arithmetic, with no physical units assigned.',
   'Contextindex is an unsigned byte. Negative divisors are separate signed32-helper cases, not negative byte inputs.',
   'Context/G/root/mirror/stack are own prerequisites; original live pointer identity and register effect are unproven.',
   'Storeoracle uses a separate address/list decoder with preinstruction CPU registers; it is not independent validation of every CPU intermediate.',
   'Downstream stops immediately after first MUL-r9 consumer, before its subsequent scaling or output store.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');const target=out==='-'?null:path.resolve(out);
 if(target&&(!target.startsWith(ROOT+path.sep)||fs.existsSync(target)))throw Error('Neuer Beleg ausschliesslich im Projekt');const r=checkRFRatio(file);
 if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,ARM_steps:r.ARM_steps,opcode_controls:r.opcode_controls,hardware:false}));
}
