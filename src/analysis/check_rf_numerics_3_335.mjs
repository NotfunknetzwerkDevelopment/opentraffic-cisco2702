/* Urspruenglicher Rohcaller mit drei wirklichen signed64-Ruecklaeufen.
 * Ausschliesslich eigener RAM; I/O bleibt ungemappt. Keine Einheitenannahme.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32RadioMath} from './a32_radio_math_3_335.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';
import {sha256} from './verify_preservation_3_301.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const STATE=0x60001010,STACK=0x62000000,SP=STACK+0x1800;
const hex=x=>'0x'+(x>>>0).toString(16).padStart(8,'0');
const signed64=(lo,hi)=>BigInt.asIntN(64,(BigInt(hi)<<32n)|BigInt(lo));
const RANGES={
 caller:[0x1f140,0x1f318,'6ff8a2f327cef3b70c87d25102fff241cfe350df7f6a9c99631192b00b748119'],
 write_routes:[0x1db80,0x1e400,'c9ef1f1c0f40abc0c1640b18291b09c86ffd447881bfdf9866d381278576de05'],
 signed64:[0xd101e188,0xd101ec00,'8c20e4d66dadfa38c9d56eb430e6bee203a5548cf1aa7c5741ecbfe5f02ba3e8'],
 veneers:[0xd1020278,0xd10202e8,'0dd53bda46e8502e8d6e0b8dd90c3524b77b3f904e2388ee8c23f49062c9705f'],
 divide32:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2'],
 coefficients:[0x2ca28,0x2ca30,'0ed6f6e1e2f827fe986309dbfb680909e2e11e87d39459498b9b566b9a808853'],
 io_base_table:[0x2ca00,0x2ca20,'e447bb6c9230dfe6f4728dd700f978ac4c3d6fc5c3cf3fbea351bb964b56f11e'],
 route_flag_writer:[0x20c0c,0x20e58,'d51b347eb025b30eec3250fec121c550ae2e857f99fd3e816d0aebea23e5c5a6']
};
const ANCHORS=[[0x1f144,0xe59030bc],[0x1f14c,0x16ffc073],[0x1f1e8,0xe19370b2],
 [0x1f22c,0xe12fff36],[0x1f238,0xe12fff36],[0x1f2a0,0xe12fff3c],
 [0x1f304,0xe3000a29],[0x1f314,0xe12fff33],[0x1dff0,0xe5933024],
 [0x1e168,0xe5933010],[0x1e16c,0xe7831107],[0x1dbe0,0xe12fff33],
 [0x1f1b4,0xe5932000],[0x20c30,0xe5834000],[0x20e48,0xe5832000]];
const SOURCES=['check_rf_numerics_3_335.mjs','a32_radio_math_3_335.mjs',
 'a32_builder_store_3_333.mjs','radio_validator_cpu_3_330.mjs',
 'a32_divide_ops_3_326.mjs','a32_apply_ops_3_321.mjs','a32_rsb_3_305.mjs',
 'a32_register_halfword_3_317.mjs','a32_subset_3_304.mjs','ppc32_integer_model.mjs',
 'arm_records_3_304.mjs','verify_preservation_3_301.mjs'].map(x=>'src/analysis/'+x);
const sourceHashes=()=>Object.fromEntries(SOURCES.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
class Trace extends A32Memory {
 constructor(){super();this.events=[];this.record=false;}
 note(op,a,n,v){if(this.record)this.events.push({op,a,n,v:v>>>0,pc:this.currentPC});}
 read8(a){const v=super.read8(a);this.note('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.note('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.note('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.note('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.note('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.note('w',a,4,v);}
}
// Unabhaengige skalare Referenz: Ganzzahlquantisierung und signed64-Teilung.
// Diese Werte werden ausschliesslich verglichen und nie in CPU/RAM eingesetzt.
function reference(raw,band) {
 const u=BigInt(raw&65535),d=band===1?800n:400n,n=u*(band===1?32n:64n);
 const q1=n/d,q2=q1/3n,integer=(q2+8n)/16n;
 const scaledN=(n-integer*48n*d)<<21n,scaledQ=scaledN/(3n*d);
 const fraction=(scaledQ+(scaledQ<0n?-8n:8n))/16n;
 return {pairs:[[n,d],[q1,3n],[scaledN,3n*d]],integer,
  fractional_low:Number(BigInt.asUintN(32,fraction+(fraction===0n?0n:1n))),
  fractional_high:Number(BigInt.asUintN(32,fraction>>32n))};
}
export function checkRFNumerics(file) {
 const im=loadOriginalARM(file),sourcesBefore=sourceHashes();let assertions=0,steps=0;
 const check=(ok,message)=>{assertions++;if(!ok)throw Error(message);};
 for(const [name,[a,b,h]]of Object.entries(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich '+name);
 for(const [address,word]of ANCHORS)check(im.word(address)===word,'Originalanker '+hex(address));
 for(let i=0;i<4;i++)check(im.read(0x2ca28+2*i,2).readUInt16LE()===400,'Originalkoeffizient');
 check(im.word(0x2ca10)===0xa0010000,'Original-I/O-Basis');
 const cases=[];
 function execute(raw,band,index,route,clockValid=true) {
  const label=[raw,band,index,route??'unmapped',clockValid?'cached':'uncached'].join('/'),m=new Trace();
  for(const [name,[a,b]]of Object.entries(RANGES))if(name!=='route_flag_writer')
   m.map('original-'+name,a,b-a,['coefficients','io_base_table'].includes(name)?'r':'rx',im.read(a,b-a));
  const state=Buffer.alloc(0x120,0xa5);state.writeUInt32LE(raw>>>0,16+0xbc);state.writeUInt32LE(band,16+0xc0);state.writeUInt32LE(0,16+0xf4);
  m.map('own-State-with-guards',STATE-16,state.length,'r',state);
  const clock=Buffer.from([clockValid?1:0,index]);m.map('own-clock-cache',0x2f08c,2,'r',clock);
  if(route!==null){const b=Buffer.alloc(4);b.writeUInt32LE(route);m.map('own-route-flag',0x2f070,4,'r',b);}
  const stack=Buffer.from(Array.from({length:0x2020},(_,i)=>(i*29+0x63)&255));m.map('own-stack-with-guards',STACK-16,stack.length,'rw',stack);
  const c=new A32RadioMath(m);c.pc=0x1f140;for(let r=0;r<15;r++)c.r[r]=0x11000000+r*0x1111;
  c.r[0]=STATE;c.r[13]=SP;c.r[14]=0x66000000;
  const calls=[],returns=[],initial=[...c.r];let pending=null,firstWrite=null,error=null,minSP=SP;
  m.record=true;
  try {while(c.steps<4000) {
   if(c.pc===0xd101e188){check(!pending,label+' keine verschachtelte signed64-Annahme');pending={step:c.steps,lr:c.r[14],sp:c.r[13],r:[...c.r]};calls.push(pending);}
   if(pending&&c.pc===pending.lr){returns.push({pc:c.pc,step:c.steps,sp:c.r[13],r:[...c.r]});pending=null;}
   if(c.pc===0x1dfd4)firstWrite={step:c.steps,lr:c.r[14],sp:c.r[13],r:[...c.r]};
   c.step();minSP=Math.min(minSP,c.r[13]);
  }}catch(e){error=e.message;}
  m.record=false;steps+=c.steps;
  check(c.steps<4000&&!!error,label+' begrenzte echte Abbruchkante');
  const wants=reference(raw,band);
  check(calls.length===(clockValid?3:0)&&returns.length===calls.length&&!pending,label+' alle echten Helferruecklaeufe');
  calls.forEach((call,i)=>{
   const ret=returns[i],[n,d]=wants.pairs[i],actualN=signed64(call.r[0],call.r[1]),actualD=signed64(call.r[2],call.r[3]);
   check(actualN===n&&actualD===d,label+' numerische Callargumente '+i);
   check(signed64(ret.r[0],ret.r[1])===n/d,label+' unabhaengiger signed64-Quotient '+i);
   check(signed64(ret.r[2],ret.r[3])===n%d,label+' unabhaengiger signed64-Rest '+i);
   check(ret.sp===call.sp&&ret.pc===call.lr,label+' echter SP/LR-Ruecklauf '+i);
   check([4,5,6,7,8,9,10,11].every(r=>ret.r[r]===call.r[r]),label+' Callee-Saved-Register '+i);
  });
  if(clockValid){
   check(firstWrite?.r[0]===0xa29&&firstWrite.r[1]===Number(wants.integer)&&firstWrite.lr===0x1f318,label+' erster wirklicher Schreibhelpercall');
   check(firstWrite.r[6]===Number(wants.integer)&&firstWrite.r[4]===wants.fractional_low&&firstWrite.r[5]===wants.fractional_high,label+' quantisierte Zwischenwerte');
   check(firstWrite.sp===SP-24,label+' aktiver Callerframe vor Schreibhelper');
   if(route===null)check(c.pc===0x1dff0&&error==='Unmapped/forbidden r4 at 0x0002f070',label+' unbekanntes RAM-Routeflag');
   else if(route===1){
    check(c.pc===0x1e16c&&error==='Unmapped/forbidden w4 at 0xa00100a4',label+' erster gesperrter MMIO-Store');
    check(c.r[3]===0xa0010000&&c.r[7]===0x29&&c.r[1]===Number(wants.integer),label+' urspruengliche MMIO-Operanden');
   }else check(c.pc===0x1dbe0&&c.r[3]===0x26ba5&&error==='Thumb/ungerades Sprungziel nicht unterstuetzt',label+' echtes unbetretenes Thumbziel');
  }else check(c.pc===0x1f1b4&&error==='Unmapped/forbidden r4 at 0x80002000'&&!firstWrite,label+' ungueltiger Cache stoppt vor Hardwareclockread');
  const writes=m.events.filter(e=>e.op==='w');
  check(writes.every(e=>e.n===4&&e.a>=STACK&&e.a+4<=STACK+0x2000),label+' nur eigene Stackstores');
  check(Buffer.from(m.readBytes(STATE-16,state.length)).equals(state)&&Buffer.from(m.readBytes(0x2f08c,2)).equals(clock),label+' State und Clockvorgaben unveraendert');
  check(m.events.filter(e=>e.op==='r'&&e.a>=STATE&&e.a<STATE+0x100).every(e=>e.a===STATE+0xbc||e.a===STATE+0xc0),label+' kein B8/F4-Lookupread');
  check(Buffer.from(m.readBytes(STACK-16,16)).equals(stack.subarray(0,16))&&Buffer.from(m.readBytes(STACK+0x2000,16)).equals(stack.subarray(-16)),label+' Stackguards');
  check([8,9,10,11].every(r=>c.r[r]===initial[r]),label+' ausserhalb des Callers erhaltene Register');
  check(!c.trace.some(e=>e.PC===c.pc&&e.executed),label+' Grenzinstruktion nicht abgeschlossen');
  check(m.misalignedCount===0,label+' ausgerichtete Zugriffe');
  cases.push({raw_input:raw,low16:raw&65535,band_input:band,clock_index:index,clock_valid:clockValid,
   own_route_flag:route,steps:c.steps,stop_PC:c.pc,stop_word:im.word(c.pc),stopped_error:error,minimum_SP:minSP,
   integer_intermediate:clockValid?Number(wants.integer):null,
   fractional_intermediate:clockValid?[wants.fractional_low,wants.fractional_high]:null,
   actual_write_helper_arguments:firstWrite?firstWrite.r.slice(0,2):null,
   actual_calls:calls.map((x,i)=>({entry:0xd101e188,LR:x.lr,step:x.step,SP:x.sp,
    numerator:signed64(x.r[0],x.r[1]).toString(),denominator:signed64(x.r[2],x.r[3]).toString(),
    return_step:returns[i].step,quotient:signed64(returns[i].r[0],returns[i].r[1]).toString(),remainder:signed64(returns[i].r[2],returns[i].r[3]).toString()})),
   blocked_IO:route===1&&clockValid?{operation:'store32',address:0xa00100a4,value:c.r[1],completed:false}:!clockValid?{operation:'read32',address:0x80002000,completed:false}:null,
   stack_stores:writes.length});
 }
 for(const raw of[1,50,49000,59000,59050,65535,65536,65537,124536,0xffffffff])for(const band of[0,1])for(const index of[0,1])for(const route of[null,1])execute(raw,band,index,route);
 for(const band of[0,1]){execute(59000,band,0,0);execute(59000,band,0,null,false);}
 check(cases.length===84,'Fallumfang');
 check(JSON.stringify(sourcesBefore)===JSON.stringify(sourceHashes()),'Modellquellen stabil waehrend Lauf');
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Originalstream unveraendert');
 return {ok:true,work_milestone:'3.335',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,
  source_sha256:sourcesBefore,ranges:Object.fromEntries(Object.entries(RANGES).map(([n,[a,b,h]])=>[n,{start:a,end_exclusive:b,sha256:h}])),
  anchors:ANCHORS.map(([address,word])=>({address,word})),cases,assertions,ARM_steps:steps,
  synthetic_inputs:['State including nonzero BC, C0 and zero F4','clockcache valid/index','optional route flag','stack and initial registers'],
  injected_helper_returns:false,host_CPU_restarts_inside_case:0,hardware_access:false,network_access:false,
  MMIO_mapped:false,MMIO_operations_completed:0,complete_function_return:false,
  frequency_unit_proven:false,physical_LO_proven:false,channel_10MHz_proven:false,all_TX_suppressed_proven:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');
 const target=out==='-'?null:path.resolve(out);
 if(target&&(!target.startsWith(ROOT+path.sep)||fs.existsSync(target)))throw Error('Neuer Beleg ausschliesslich im Projekt');
 const result=checkRFNumerics(file);if(target)fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:result.ok,cases:result.cases.length,assertions:result.assertions,ARM_steps:result.ARM_steps,hardware:false,MMIO_operations_completed:0}));
}
