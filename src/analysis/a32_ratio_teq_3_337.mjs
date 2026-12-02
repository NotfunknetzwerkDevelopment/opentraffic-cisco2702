/* Gebundene TEQ-/CMN-/ASR-Woerter; drei RSB-Woerter werden nur an die bereits
 * bestehende RSB-Semantik delegiert. Keine alte Engineaenderung/Hardware.
 */
import {A32RadioMath} from './a32_radio_math_3_335.mjs';
import {A32WithRSB} from './a32_rsb_3_305.mjs';
import {A32Memory} from './a32_subset_3_304.mjs';
export const RATIO_ANCHORS=Object.freeze([
 [0xd101cef4,0xe13c0000],[0xd101ce48,0x42611000],
 [0xd101ce58,0x42603000],[0xd101ceec,0x42600000],
 [0xd101cef8,0x42600000],[0xd101cf4c,0x42600000],[0xd30222e4,0xe1a0b3c3],
 [0xd3022300,0xe1a0b3c3],[0xd3022404,0xe1a043c4],[0xd3022418,0xe1a043c3],
 [0xd101cf04,0x01a00fcc],
 [0xd3022360,0xe3700001],[0xd3022378,0xe3700001],
 [0xd302241c,0xe3740080],[0xd3022428,0xe3740040]
].map(Object.freeze));
const rsb=new Set([0x42611000,0x42603000,0x42600000]);
const asr=new Set([0xe1a0b3c3,0xe1a043c4,0xe1a043c3,0x01a00fcc]);
const cmn=new Set([0xe3700001,0xe3740080,0xe3740040]);
export class A32RatioTEQ extends A32RadioMath{
 operand(w){
  if(asr.has(w)&&this.memory.fetch32(this.pc)===w){const v=this.r[w&15],n=(w>>>7)&31;return{value:(v>>n)>>>0,carry:!!((v>>>(n-1))&1)};}
  return super.operand(w);
 }
 step(){
  const PC=this.pc,w=this.memory.fetch32(PC);
  if(rsb.has(w))return A32WithRSB.prototype.step.call(this);
  if(cmn.has(w)){
   const a=this.r[(w>>>16)&15],b=this.operand(w).value,wide=a+b,result=wide>>>0;
   this.memory.currentPC=PC;this.nz(result);this.C=wide>0xffffffff;this.V=!!(~(a^b)&(a^result)&0x80000000);
   this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;return;
  }
  if(w!==0xe13c0000||!this.condition(w>>>28))return super.step();
  const operand=this.operand(w),result=(this.r[12]^operand.value)>>>0;
  this.memory.currentPC=PC;this.nz(result);this.C=operand.carry;
  this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function ratioTEQControls(){
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('RatioTEQ '+m);};
 const values=[0,1,0x7fffffff,0x80000000,0xffffffff,0x89abcdef];
 function fixture(w,flags){const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(w);m.map('own-opcode',0x1000,4,'rx',b);const c=new A32RatioTEQ(m);c.pc=0x1000;c.steps=7;for(let r=0;r<16;r++)c.r[r]=0x11000000+r*0x1111;[c.N,c.Z,c.C,c.V]=[8,4,2,1].map(x=>!!(flags&x));return c;}
 for(const a of values)for(const b of values)for(let flags=0;flags<16;flags++){
  const c=fixture(0xe13c0000,flags);c.r[12]=a;c.r[0]=b;const saved=[...c.r],bytes=Buffer.from(c.memory.readBytes(0x1000,4));c.step();const want=Number(BigInt(a)^BigInt(b));
  check(JSON.stringify([...c.r])===JSON.stringify(saved),'keine GPR-Mutation');
  check(c.N===!!(want&0x80000000)&&c.Z===(want===0)&&c.C===!!(flags&2)&&c.V===!!(flags&1),'NZ aus unabhaengigem XOR, CV erhalten');
  check(c.pc===0x1004&&c.steps===8&&JSON.stringify(c.trace)==='[{"PC":4096,"word":3778805760,"executed":true}]','PC/Schritt/exakter Trace');
  check(Buffer.from(c.memory.readBytes(0x1000,4)).equals(bytes),'keine RAMmutation');cases++;
 }
 for(const w of[0xe13c0001,0xe13b0000,0xe13c0020]){
  const c=fixture(w,0),saved=[...c.r];let error;try{c.step();}catch(e){error=e.message;}
  check(!!error&&JSON.stringify([...c.r])===JSON.stringify(saved)&&c.pc===0x1000&&c.steps===7&&c.trace.length===0,'benachbartes ungebundenes TEQ-Wort verweigert');cases++;
 }
 for(const w of asr)for(const v of values)for(let flags=0;flags<16;flags++){
  const c=fixture(w,flags),n=(w>>>7)&31;c.r[w&15]=v;const saved=[...c.r],want=saved.slice(),executed=(w>>>28)===14||!!(flags&4);if(executed)want[(w>>>12)&15]=Number(BigInt.asUintN(32,BigInt.asIntN(32,BigInt(v))>>BigInt(n)));
  check(c.operand(w).carry===!!((BigInt(v)>>BigInt(n-1))&1n),'ASR ausgehendes Bit');c.step();
  check(JSON.stringify([...c.r])===JSON.stringify(want),'exaktes ASR-Ziel und alle uebrigen GPRs');
  check(JSON.stringify([c.N,c.Z,c.C,c.V])===JSON.stringify([8,4,2,1].map(x=>!!(flags&x))),'ASR ohne S erhaelt NZCV');
  check(c.pc===0x1004&&c.steps===8&&c.trace.length===1&&c.trace[0].word===w&&c.trace[0].executed===executed,'ASR PC/Schritt/Originalwort');cases++;
 }
 for(const w of[0xe1a0b3c2,0xe1a0b443]){
  const c=fixture(w,0),saved=[...c.r];let error;try{c.step();}catch(e){error=e.message;}
  check(!!error&&JSON.stringify([...c.r])===JSON.stringify(saved)&&c.pc===0x1000&&c.steps===7,'benachbarte ASR-Woerter bleiben verweigert');cases++;
 }
 for(const w of cmn)for(const a of values)for(let flags=0;flags<16;flags++){
  const c=fixture(w,flags);c.r[(w>>>16)&15]=a;const saved=[...c.r],b=BigInt(w&255),wide=BigInt(a)+b,result=Number(BigInt.asUintN(32,wide)),signed=BigInt.asIntN(32,BigInt(a))+b;
  c.step();check(JSON.stringify([...c.r])===JSON.stringify(saved),'CMN keine GPRmutation');
  check(c.N===!!(result&0x80000000)&&c.Z===(result===0)&&c.C===(wide>0xffffffffn)&&c.V===(signed!==BigInt.asIntN(32,BigInt(result))),'CMN unabhaengige breite AddWithCarry-Flags');
  check(c.pc===0x1004&&c.steps===8&&c.trace.length===1&&c.trace[0].word===w,'CMN PC/Schritt/Originalwort');cases++;
 }
 for(const w of[0xe3700002,0xe3740081]){
  const c=fixture(w,0),saved=[...c.r];let error;try{c.step();}catch(e){error=e.message;}
  check(!!error&&JSON.stringify([...c.r])===JSON.stringify(saved)&&c.pc===0x1000&&c.steps===7,'benachbarte CMN-Woerter bleiben verweigert');cases++;
 }
 for(const flags of[0,4]){
  const c=fixture(0x013c0000,flags),saved=[...c.r];let error;try{c.step();}catch(e){error=e.message;}
  check(flags===0?!error&&c.pc===0x1004&&c.steps===8&&!c.trace[0].executed:!!error&&c.pc===0x1000&&c.steps===7,'falsche Predikation skippt, andere wahre Form bleibt ungebunden');
  check(JSON.stringify([...c.r])===JSON.stringify(saved),'Skip/Formfehler ohne GPRmutation');cases++;
 }
 return{cases,assertions,synthetic_own_instructions:true,new_TEQ_words:1,new_CMN_words:cmn.size,additional_ASR_words:asr.size,reused_RSB_words:rsb.size};
}
