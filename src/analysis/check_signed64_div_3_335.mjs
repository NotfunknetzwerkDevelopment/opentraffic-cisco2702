/* Vollstaendiger Originalaufruf D101E188: ABI erst aus Originalcode gebunden.
 * signed64 Quotient r0/r1, Rest r2/r3; eigene RAM-/Stack-/Registervorgaben.
 * Keine __aeabi-Namensannahme, eingesetzte Rueckgabe oder Hardwaresemantik.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32RadioMath,RADIO_MATH_ANCHORS} from './a32_radio_math_3_335.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const ENTRY=0xd101e188,RET=0x70000000,STACK=0x62000000,SP=STACK+0x300,SIZE=0x400;
const MIN=-(1n<<63n),MAX=(1n<<63n)-1n;
const u32=n=>Number(BigInt.asUintN(32,n)),i64=n=>BigInt.asIntN(64,n);
const pair=(lo,hi)=>i64((BigInt(hi)<<32n)|BigInt(lo));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const RANGES={
 wrapper:[ENTRY,0xd101e1cc,'f25d608ce3b43334ec91b851c0ccbe8d2b2fa6d25148d067b04085e4b407402a'],
 remainder:[0xd101e234,0xd101e278,'aea480b99cfec15209eb790372abf0397f62f965de38601dcaf86cf982cc570c'],
 signed_quotient:[0xd101e308,0xd101e7d8,'60a3373eb13f0357244eb0eadc51795242e872726347dbd2d0e6ef59e5e9ba66'],
 clz_and_veneers:[0xd1020278,0xd10202e8,'0dd53bda46e8502e8d6e0b8dd90c3524b77b3f904e2388ee8c23f49062c9705f'],
 u32_division:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2']
};
class Trace extends A32Memory {
 constructor(){super();this.events=[];}
 write32(a,v){super.write32(a,v);this.events.push({a:a>>>0,n:4,v:v>>>0,pc:this.currentPC});}
 write8(a,v){super.write8(a,v);this.events.push({a:a>>>0,n:1,v:v&255,pc:this.currentPC});}
 write16(a,v){super.write16(a,v);this.events.push({a:a>>>0,n:2,v:v&65535,pc:this.currentPC});}
}
// Unabhaengige ConditionPassed-Tabelle fuer die Speicher-/Sprungobserver.
function passed(cond,N,Z,C,V) {
 return [Z,!Z,C,!C,N,!N,V,!V,C&&!Z,!C||Z,N===V,N!==V,!Z&&N===V,Z||N!==V,true,false][cond];
}
export function checkSigned64Div(file) {
 const im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error('Signed64: '+m);};
 const buffers={};for(const[n,[a,z,h]]of Object.entries(RANGES)){buffers[n]=im.read(a,z-a);check(sha256(buffers[n])===h,'Originalhash '+n);}
 for(const rows of Object.values(RADIO_MATH_ANCHORS))for(const[a,w]of rows)check(im.word(a)===w,'Originalanker '+a.toString(16));
 const inputs=new Map(),add=(n,d)=>inputs.set(i64(n)+'/'+i64(d),[i64(n),i64(d)]);
 for(const n of[0n,1n,-1n,2n,-2n,0x7fffffffn,0x80000000n,0xffffffffn,0x100000000n,0x100000001n,
  0x123456789abcdefn,-0x123456789abcdefn,MAX,MAX-1n,MIN,MIN+1n])
  for(const d of[1n,-1n,2n,-2n,3n,-3n,800n,-800n,0x7fffn,0x8000n,0x10000n,0x7fffffffn,0x80000000n,0xffffffffn,0x100000000n,0x100000001n,MAX,MIN])add(n,d);
 for(const n of[1888000n,1888123n,-1888123n])for(const d of[800n,-800n])add(n,d);
 let random=0x123456789abcdef0n;const next=()=>{random=BigInt.asUintN(64,random*6364136223846793005n+1442695040888963407n);return i64(random);};
 for(let i=0;i<128;i++){const n=next(),d=next();add(n,d||1n);}
 for(const n of[0n,1n,-1n,0x7fffffffn,0x80000000n,0xffffffffn,0x100000000n,MAX,MIN])add(n,0n);
 const cases=[];
 for(const[n,d]of inputs.values()) {
  const name=n+'/'+d,m=new Trace();for(const[key,[a,z]]of Object.entries(RANGES))m.map(key,a,z-a,'rx',buffers[key]);
  const initial=Buffer.alloc(SIZE,0x6d);m.map('own-stack-with-neighbours',STACK,SIZE,'rw',initial);
  const c=new A32RadioMath(m);for(let r=0;r<16;r++)c.r[r]=(0x81000000+r*0x10203)>>>0;
  c.r[0]=u32(n);c.r[1]=u32(n>>32n);c.r[2]=u32(d);c.r[3]=u32(d>>32n);c.r[13]=SP;c.r[14]=RET;c.pc=ENTRY;
  [c.N,c.Z,c.C,c.V]=[true,false,!!(cases.length&1),true];const saved=Array.from(c.r),wantStack=Buffer.from(initial);
  const expectedStores=[],entries=[],veneers=[],returns=[];let minSP=SP,lowRemainderEntries=0;
  // Storeoracle benutzt den Zustand VOR der Instruktion und einen eigenen
  // Adress-/Listen-/LE-Decoder; beobachtete Storewerte werden nicht kopiert.
  function predictStores(PC,w,r,flags) {
   if(!passed(w>>>28,...flags))return;
   const put=(a,width,v)=>{a>>>=0;check(a>=STACK&&a+width<=STACK+SIZE,name+' erwarteter Store bleibt im eigenen Stack');
    expectedStores.push({a,n:width,v:v>>>0,pc:PC});if(width===4)wantStack.writeUInt32LE(v>>>0,a-STACK);else if(width===2)wantStack.writeUInt16LE(v&65535,a-STACK);else wantStack[a-STACK]=v&255;};
   if((w&0x0e000000)===0x08000000&&!(w&0x00100000)) {
    const regs=Array.from({length:16},(_,i)=>i).filter(i=>w&(1<<i)),base=r[(w>>>16)&15],up=!!(w&0x00800000),pre=!!(w&0x01000000);
    let a=(base+(up?(pre?4:0):(-4*regs.length+(pre?0:4))))>>>0;
    for(const reg of regs){check(reg!==15,name+' keine PC-Storeform');put(a,4,r[reg]);a=(a+4)>>>0;}
   }else if((w&0x0c000000)===0x04000000&&!(w&0x00100000)) {
    check(!(w&0x02000000),name+' nur gebundene immediate Einzelstores');
    const base=(w>>>16&15)===15?(PC+8)>>>0:r[w>>>16&15],off=(w&0x00800000?1:-1)*(w&4095);
    put(w&0x01000000?(base+off)>>>0:base,w&0x00400000?1:4,r[w>>>12&15]);
   }
  }
  while(c.pc!==RET) {
   if(c.steps>=20000)throw Error('Originalbudget '+name);
   const PC=c.pc,w=im.word(PC),before=Array.from(c.r),flags=[c.N,c.Z,c.C,c.V];
   if([ENTRY,0xd101e234,0xd101e308,0x270c8,0x26fd4].includes(PC))entries.push({pc:PC,SP:c.r[13],LR:c.r[14],r0_r3:Array.from(c.r.slice(0,4))});
   if(PC===0x270c8)lowRemainderEntries++;
   if(PC===0xd101e24c)check(c.r[10]===SP-8,name+' echter Restpointer aus PUSH-SP-Stackwort');
   predictStores(PC,w,before,flags);c.step();minSP=Math.min(minSP,c.r[13]);
   if(w===0xe51ff004){const target=im.word((PC+4)>>>0);check(c.pc===target&&c.r[14]===before[14],name+' echter LE-Literalveneer ohne LR-Umschreibung');veneers.push({pc:PC,target,LR:before[14]});}
   if(w===0xe12fff1e){check(c.pc===before[14],name+' echter BX-LR-Ruecklauf');returns.push({pc:PC,target:c.pc});}
   if((w&0x0f000000)===0x0b000000&&passed(w>>>28,...flags))check(c.r[14]===(PC+4)>>>0&&c.pc===(PC+8+((w<<8)>>6))>>>0,name+' echter BL-Link/Target');
  }
  steps+=c.steps;
  let wantQ,wantR;
  if(d) {wantQ=i64(n/d);wantR=i64(n%d);}
  else {
   // Original CMP high,0; CMPEQ low,0: signed32-Kaskade, KEIN allgemeines
   // signed64-Signum. Positives00000000:80000000 nimmt deshalb LT.
   const hi=BigInt.asIntN(32,BigInt(saved[1])),cmp=hi===0n?BigInt.asIntN(32,BigInt(saved[0])):hi;
   wantQ=cmp<0n?MIN:cmp>0n?MAX:0n;wantR=0n;
   check(c.steps===12&&m.events.length===0&&c.N===(cmp<0n)&&c.Z===(cmp===0n)&&c.C&&!c.V,name+' exakte Null-CMP-Kaskade ohne Stack-/Reststores');
  }
  check(pair(c.r[0],c.r[1])===wantQ&&pair(c.r[2],c.r[3])===wantR,name+' unabhaengiger BigInt-Quotient/Rest oder eigene Nulloracle');
  check(c.r[13]===SP&&c.r[14]===RET&&c.r.slice(4,12).every((v,i)=>v===saved[i+4]),name+' ABI r4..r11/SP/LR erhalten');
  check(equal(m.events,expectedStores),name+' jede Stackstoreadresse/Breite/Wert/Reihenfolge/PC');
  check(Buffer.from(m.readBytes(STACK,SIZE)).equals(wantStack),name+' ganze Stackbytes einschliesslich Guard-/Zwischenwerte');
  check(minSP===SP-(d?(lowRemainderEntries?108:96):0),name+' exakte tiefste SP-Absenkung');
  for(const[key,[a,z]]of Object.entries(RANGES))check(Buffer.from(m.readBytes(a,z-a)).equals(buffers[key]),name+' ganze RO-Code-/Literalbytes erhalten '+key);
  if(d) {
   const rem=m.events.filter(e=>e.pc===0xd101e26c);
   check(equal(rem,[{a:SP-8,n:4,v:u32(wantR),pc:0xd101e26c},{a:SP-4,n:4,v:u32(wantR>>32n),pc:0xd101e26c}]),name+' beide unabhaengig erwarteten Restwords am Originalziel');
   check(entries.filter(e=>e.pc===0xd101e234).length===1&&entries.filter(e=>e.pc===0xd101e308).length===1&&returns.some(e=>e.pc===0xd101e274&&e.target===0xd101e1bc)&&returns.some(e=>e.pc===0xd101e458&&e.target===0xd101e250),name+' volle signed-Quotient/Restcallee und Ruecklaeufe');
  }else check(!entries.some(e=>e.pc===0xd101e234||e.pc===0xd101e308)&&veneers.length===1&&veneers[0].target===0x270e8,name+' separater Original-Nullveneer');
  cases.push({numerator_decimal:String(n),denominator_decimal:String(d),quotient_decimal:String(wantQ),remainder_decimal:String(wantR),
   quotient_r0_r1:[c.r[0],c.r[1]],remainder_r2_r3:[c.r[2],c.r[3]],zero_divisor_cmp_cascade:d===0n,
   minimum_SP:minSP,stack_depth_bytes:SP-minSP,steps:c.steps,whole_stack_sha256:sha256(wantStack),
   exact_store_count:expectedStores.length,real_helper_entries:entries,real_veneers:veneers,real_BX_returns:returns,
   full_return:true,host_register_or_memory_mutations_after_entry:0,whole_RAM_regions_checked:Object.keys(RANGES).length+1});
 }
 check(cases.some(x=>x.numerator_decimal===String(MIN)&&x.denominator_decimal==='-1'&&x.quotient_decimal===String(MIN)&&x.remainder_decimal==='0'),'MIN64/-1 modulo64');
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Originalstream erhalten');
 const sources=['src/analysis/check_signed64_div_3_335.mjs','src/analysis/a32_radio_math_3_335.mjs','src/analysis/a32_builder_store_3_333.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_divide_ops_3_326.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/arm_records_3_304.mjs'];
 return{ok:true,work_milestone:'3.335',original_ARM_sha256:im.source_sha256,ranges:RANGES,anchors:RADIO_MATH_ANCHORS,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  cases,normal_cases:cases.filter(x=>!x.zero_divisor_cmp_cascade).length,zero_cases:cases.filter(x=>x.zero_divisor_cmp_cascade).length,
  assertions,ARM_steps:steps,maximum_stack_depth_bytes:Math.max(...cases.map(x=>x.stack_depth_bytes)),
  ABI:{signed64:true,quotient_low_high:['r0','r1'],remainder_low_high:['r2','r3'],rounding:'toward_zero_for_nonzero_divisor',MIN64_div_minus1:'MIN64_modulo64',zero_divisor:'exact_signed32_high_then_conditional_low_CMP_cascade'},
  hardware_access:false,network_access:false,
  limits:['Alle Register/Stackdaten und Eingaben sind eigene Vorgaben; keine RF-, Takt-, MMIO- oder physische Einheitenbehauptung.',
   'D101E188 und alle benoetigten Callees laufen aus Originalinstruktionen bis zum echten Ruecklauf; keine eingesetzten Helferresultate.',
   'Eine unabhaengige BigInt-Oracle prueft Endquotient/Rest. Die ganze Stackoracle dekodiert Storeformen separat mit vorinstruktiven CPU-Registern; keine unabhaengige Vollvalidierung saemtlicher CPU-Zwischenzustaende.',
   'Die Nullsonderregel und MIN64/-1 sind gebundene Softwarebeobachtungen, keine allgemeine Sprach-/Runtimefehlergarantie.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSigned64Div(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,normal:r.normal_cases,zero:r.zero_cases,assertions:r.assertions,ARM_steps:r.ARM_steps,maximum_stack_depth_bytes:r.maximum_stack_depth_bytes,hardware:false}));
}
