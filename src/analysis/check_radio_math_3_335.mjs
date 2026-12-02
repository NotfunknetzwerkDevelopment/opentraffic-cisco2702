/* Eigene Opcodekontrollen gegen getrennte BigInt-/Byteoracles.
 * ARMv7-A/R ARM (DDI0406), AddWithCarry/Shift_C und A32-Operationen:
 * https://documentation-service.arm.com/static/5f8daeb7f86e16515cdb8c4e
 * STM mit Base als niedrigstem Listenregister, UMULL/MLA und LDR PC:
 * https://documentation-service.arm.com/static/6245c734b059dc5ff9a8bdab
 * Keine vollstaendige CPUvalidierung oder atomare Mehrfachstore-Zusage.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32RadioMath,RADIO_MATH_ANCHORS} from './a32_radio_math_3_335.mjs';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const PC=0x1000,MASK=0xffffffffn,U32=0x100000000n;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),u32=n=>Number(BigInt.asUintN(32,n));
const signed=n=>BigInt.asIntN(32,BigInt(n));
class Trace extends A32Memory {
 constructor(){super();this.writes=[];}
 write32(a,v){super.write32(a,v);this.writes.push({a:a>>>0,n:4,v:v>>>0,pc:this.currentPC});}
}
export function checkRadioMath(file) {
 const im=loadOriginalARM(file);let cases=0,assertions=0;
 const groups={arithmetic:0,shifts:0,products:0,multiple_stores:0,partial_store_faults:0,literal_PC:0,denied_forms:0,delegation:0};
 const check=(v,m)=>{assertions++;if(!v)throw Error('RadioMath: '+m);};
 for(const rows of Object.values(RADIO_MATH_ANCHORS))for(const[a,w]of rows)check(im.word(a)===w,'Originalwort '+a.toString(16));
 function fixture(word,flags=0,pc=PC,permission='rx') {
  const m=new Trace(),b=Buffer.alloc(4);b.writeUInt32LE(word);m.map('own-code',pc,4,permission,b);
  const c=new A32RadioMath(m);for(let r=0;r<16;r++)c.r[r]=(0x81000000+0x10203*r)>>>0;
  c.pc=pc;c.steps=3;c.trace.push({PC:0x800,word:0xe1a00000,executed:true});
  [c.N,c.Z,c.C,c.V]=[8,4,2,1].map(n=>!!(flags&n));return{c,m};
 }
 const state=c=>({r:Array.from(c.r),flags:[c.N,c.Z,c.C,c.V],pc:c.pc,steps:c.steps,trace:c.trace.map(x=>({...x}))});
 const ram=m=>m.regions.map(r=>({base:r.base,bytes:Array.from(r.bytes)}));
 function complete(c,before,w,registers,flags,next=(before.pc+4)>>>0,executed=true) {
  check(equal(Array.from(c.r),registers),'genaue GPRs, Registeraliase und Erhaltung');
  check(equal([c.N,c.Z,c.C,c.V],flags),'genaue NZCV-Wirkung');
  check(c.pc===next&&c.steps===before.steps+1&&equal(c.trace,[...before.trace,{PC:before.pc,word:w,executed}]),'PC/Schritt/exakter Trace');
 }
 // Eigenstaendige Formulierung: ARM AddWithCarry auf beliebig breiten Zahlen.
 function add(x,y,carry) {
  const wide=BigInt(x)+BigInt(y)+BigInt(carry),result=u32(wide),s=signed(x)+signed(y)+BigInt(carry);
  return{result,flags:[!!(result&0x80000000),result===0,wide>MASK,s!==signed(result)]};
 }
 function operand(w,before) {
  if(w&0x02000000){const n=BigInt(((w>>>8)&15)*2),v=BigInt(w&255),r=u32(n?(v>>n)|(v<<(32n-n)):v);return{value:r,carry:n?!!(r&0x80000000):before.flags[2]};}
  const v=before.r[w&15],kind=(w>>>5)&3,n=w&16?before.r[(w>>>8)&15]&255:((w>>>7)&31)||(kind?32:0);
  if(!n)return{value:v,carry:before.flags[2]};
  if(kind===0){const wide=BigInt(v)<<BigInt(n);return{value:u32(wide),carry:!!((wide>>32n)&1n)};}
  if(kind===2)return{value:u32(signed(v)>>BigInt(n)),carry:n>=32?!!(v&0x80000000):!!((BigInt(v)>>BigInt(n-1))&1n)};
  throw Error('Ungebundene Shiftoracle');
 }
 function alu(w,before) {
  const registers=before.r.slice(),flags=before.flags.slice(),op=(w>>>21)&15;
  const pred=w>>>28===14||w>>>28===1&&!before.flags[1];if(!pred)return{registers,flags,pred};
  const a=before.r[(w>>>16)&15],b=operand(w,before),carry=before.flags[2]?1:0;
  let result,nextFlags;
  if(op===3||op===7){const r=add(b.value,u32(~BigInt(a)),op===3?1:carry);result=r.result;nextFlags=r.flags;}
  else if(op===5){const r=add(a,b.value,carry);result=r.result;nextFlags=r.flags;}
  else if(op===6||op===10){const r=add(a,u32(~BigInt(b.value)),op===10?1:carry);result=r.result;nextFlags=r.flags;}
  else{result=op===13?b.value:(a|b.value)>>>0;nextFlags=[!!(result&0x80000000),result===0,b.carry,before.flags[3]];}
  if(op!==10)registers[(w>>>12)&15]=result;
  if(w&0x100000)flags.splice(0,4,...nextFlags);
  return{registers,flags,pred};
 }
 const values=[0,1,0x7fffffff,0x80000000,0xffffffff,0x89abcdef];
 for(const[,w]of RADIO_MATH_ANCHORS.arithmetic)for(const a of values)for(const b of values)for(let flags=0;flags<16;flags++) {
  const {c,m}=fixture(w,flags);c.r[(w>>>16)&15]=a;if(!(w&0x02000000))c.r[w&15]=b;
  const before=state(c),memory=ram(m),want=alu(w,before);c.step();complete(c,before,w,want.registers,want.flags,undefined,want.pred);
  check(equal(ram(m),memory),'Arithmetik ohne RAMstore');groups.arithmetic++;cases++;
 }
 const shifts=[...RADIO_MATH_ANCHORS.register_lsl,...RADIO_MATH_ANCHORS.asr];
 for(const[,w]of shifts)for(const value of values)for(const amount of(w&16?[0,1,4,31,32,33,255,256,257,0xffffffff]:[0]))for(let flags=0;flags<16;flags++) {
  const {c,m}=fixture(w,flags);c.r[w&15]=value;if(w&16)c.r[(w>>>8)&15]=amount;
  const before=state(c),memory=ram(m),want=alu(w,before),shift=operand(w,before);
  check(equal(c.operand(w),shift),'Shift_C gegen breite Bitfolge/Low8-Zahl');
  c.step();complete(c,before,w,want.registers,want.flags,undefined,want.pred);check(equal(ram(m),memory),'Shift ohne RAMstore');groups.shifts++;cases++;
 }
 for(const kind of['umull','mla'])for(const[,w]of RADIO_MATH_ANCHORS[kind])for(const a of values)for(const b of values)for(const acc of(kind==='mla'?values:[0]))for(let flags=0;flags<16;flags++) {
  const {c,m}=fixture(w,flags);c.r[w&15]=a;c.r[(w>>>8)&15]=b;if(kind==='mla')c.r[(w>>>12)&15]=acc;
  const before=state(c),want=before.r.slice(),memory=ram(m),product=BigInt(before.r[w&15])*BigInt(before.r[(w>>>8)&15]);
  if(kind==='umull'){want[(w>>>12)&15]=u32(product);want[(w>>>16)&15]=u32(product>>32n);}
  else want[(w>>>16)&15]=u32(product+BigInt(before.r[(w>>>12)&15]));
  c.step();complete(c,before,w,want,before.flags);check(equal(ram(m),memory),'Produkt ohne RAMstore');groups.products++;cases++;
 }
 for(const w of[0xe92d6000,0xe88a0030,0xe88d1008])for(const address of[0x2000,0xfffffffc])for(const value of[0,0x12345678,0xffffffff])for(let flags=0;flags<16;flags++) {
  const {c,m}=fixture(w,flags),base=(w>>>16)&15,regs=w===0xe92d6000?[13,14]:w===0xe88a0030?[4,5]:[3,12];
  c.r[base]=w===0xe92d6000?(address+8)>>>0:address;c.r[regs[1]]=value;
  const before=state(c),want=before.r.slice(),expected=[];
  for(let i=0;i<2;i++){const a=(address+4*i)>>>0,b=Buffer.alloc(4);b.writeUInt32LE(before.r[regs[i]]);m.map('own-target-'+i,a,4,'rw',Buffer.alloc(4,0xa5));expected.push({a,n:4,v:before.r[regs[i]],pc:PC,bytes:Array.from(b)});}
  if(w===0xe92d6000)want[13]=address;
  c.step();complete(c,before,w,want,before.flags);
  check(equal(m.writes,expected.map(({bytes,...r})=>r)),'STM/PUSH-Reihenfolge mit initialem niedrigstem Baseregister');
  check(expected.every(e=>equal(Array.from(m.readBytes(e.a,4)),e.bytes)),'32-Bit-Stores exakt little endian');groups.multiple_stores++;cases++;
 }
 for(const w of[0xe92d6000,0xe88a0030,0xe88d1008])for(const denied of[0,1]) {
  const {c,m}=fixture(w),base=(w>>>16)&15,regs=w===0xe92d6000?[13,14]:w===0xe88a0030?[4,5]:[3,12],address=0x2000;
  c.r[base]=w===0xe92d6000?address+8:address;const before=state(c);
  const first=m.map('first',address,4,denied===0?'r':'rw',Buffer.alloc(4,0xa5)),second=m.map('second',address+4,4,denied===1?'r':'rw',Buffer.alloc(4,0xa5));let error=null;
  try{c.step();}catch(e){error=e.message;}
  check(error==='Unmapped/forbidden w4 at 0x0000200'+(denied?'4':'0'),'exakter verweigerter Teilstore');
  check(equal(state(c),before),'kein PC/Trace/Writeback nach Storefehler');
  const prefix=Buffer.alloc(4,0xa5);if(denied)prefix.writeUInt32LE(before.r[regs[0]]);
  check(equal(Array.from(first.bytes),Array.from(prefix))&&second.bytes.every(x=>x===0xa5)&&m.writes.length===denied,'frueher Store bleibt bei spaeterem Fehler erhalten');groups.partial_store_faults++;cases++;
 }
 for(const pc of[PC,0xfffffffc])for(const target of[0,0x2000,0xfffffffc])for(let flags=0;flags<16;flags++) {
  const w=0xe51ff004,{c,m}=fixture(w,flags,pc),literal=Buffer.alloc(4);literal.writeUInt32LE(target);m.map('own-literal',(pc+4)>>>0,4,'r',literal);
  const before=state(c),memory=ram(m);c.step();complete(c,before,w,before.r,before.flags,target);check(equal(ram(m),memory),'PC-Literalread ohne Stores');groups.literal_PC++;cases++;
 }
 for(const target of[1,2,3,0x2001]) {
  const w=0xe51ff004,{c,m}=fixture(w),b=Buffer.alloc(4);b.writeUInt32LE(target);m.map('own-unsupported-target',PC+4,4,'r',b);const before=state(c),memory=ram(m);let error;
  try{c.step();}catch(e){error=e.message;}
  check(error==='Thumb/ungerades Sprungziel nicht unterstuetzt'&&equal(state(c),before)&&equal(ram(m),memory),'Thumb/ungerades PC-Ziel ohne CPU/RAMabschluss');groups.denied_forms++;cases++;
 }
 for(const w of[0xe92d6001,0xe88a0070,0xe88d1009,0xe51ff008,0xe0954098,0xe0a15002,0xe2602020,0xe2e11001,0xe1a04414,0xe1a01fc2]) {
  const {c,m}=fixture(w),before=state(c),memory=ram(m);let error;try{c.step();}catch(e){error=e.message;}
  check(!!error&&equal(state(c),before)&&equal(ram(m),memory),'benachbartes ungebundenes Wort weiter verweigert '+w.toString(16));groups.denied_forms++;cases++;
 }
 for(const permission of['r','rw','w','']) {
  const {c,m}=fixture(0xe92d6000,0,PC,permission),before=state(c),memory=ram(m);let error;try{c.step();}catch(e){error=e.message;}
  check(error==='Unmapped/forbidden x4 at 0x00001000'&&equal(state(c),before)&&equal(ram(m),memory),'fehlende Executepermission');groups.denied_forms++;cases++;
 }
 {
  const {c,m}=fixture(0xe19370b2);c.r[3]=0x2000;c.r[2]=2;m.map('own-original-LDRH-input',0x2002,2,'r',Buffer.from([0x34,0x12]));
  const before=state(c),want=before.r.slice(),memory=ram(m);want[7]=0x1234;c.step();complete(c,before,0xe19370b2,want,before.flags);check(equal(ram(m),memory),'existierendes Register-LDRH delegiert');groups.delegation++;cases++;
 }
 {
  const {c,m}=fixture(0xe4cc4001);c.r[12]=0x2000;c.r[4]=0x12345678;m.map('own-prior-STRB',0x2000,2,'rw',Buffer.from([0xa5,0x6d]));
  const before=state(c),want=before.r.slice();want[12]++;c.step();complete(c,before,0xe4cc4001,want,before.flags);check(equal(Array.from(m.readBytes(0x2000,2)),[0x78,0x6d]),'alte Builderstore-Ergaenzung erhalten');groups.delegation++;cases++;
 }
 check(cases===Object.values(groups).reduce((a,b)=>a+b,0),'Gruppensumme');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/a32_radio_math_3_335.mjs','src/analysis/check_radio_math_3_335.mjs','src/analysis/a32_builder_store_3_333.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/arm_records_3_304.mjs'];
 return{ok:true,work_milestone:'3.335',original_ARM_sha256:im.source_sha256,cases,assertions,groups,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),anchors:RADIO_MATH_ANCHORS,
  primary_references:['https://documentation-service.arm.com/static/5f8daeb7f86e16515cdb8c4e','https://documentation-service.arm.com/static/6245c734b059dc5ff9a8bdab'],
  multiple_stores_fault_atomic:false,hardware_access:false,network_access:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkRadioMath(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases,assertions:r.assertions,groups:r.groups,hardware:false}));
}
