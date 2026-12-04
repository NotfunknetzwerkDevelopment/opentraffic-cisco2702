/* Eigene begrenzte A32-Ergänzung: MVN, SXTH und immediate LDRSH.
 * Alte Engine unverändert. Nur eigener RAM, keine PSR-/IRQ-/MMIO-Semantik.
 */
import {A32Subset,A32Memory} from './a32_subset_3_304.mjs';
export class A32ApplyOps extends A32Subset {
 step() {
  const w=this.memory.fetch32(this.pc),sx=(w&0x0fff03f0)===0x06bf0070,
   sh=(w&0x0e1000f0)===0x001000f0,mvn=(w&0x0de00000)===0x01e00000;
  if(!(sx||sh||mvn)||!this.condition(w>>>28))return super.step();
  const PC=this.pc,rd=(w>>>12)&15,rn=(w>>>16)&15,rm=w&15;let v;
  if(rd===15)throw Error('A32-Apply-Form');this.memory.currentPC=PC;
  if(sx){if(rm===15)throw Error('A32-Apply-Form');const n=((w>>>10)&3)*8,x=this.r[rm],rot=n?((x>>>n)|(x<<(32-n)))>>>0:x;v=((rot<<16)>>16)>>>0;}
  else if(sh){if(!(w&0x00400000)||!(w&0x01000000)||(w&0x00200000)||rn===15)throw Error('A32-Apply-Form');
   const off=((w>>>4)&0xf0)|(w&15),at=(this.r[rn]+(w&0x00800000?off:-off))>>>0;v=((this.memory.read16(at)<<16)>>16)>>>0;}
  else {if(rn!==0||(!(w&0x02000000)&&(rm===15||(w&0x70))))throw Error('A32-Apply-Form');
   const op=this.operand(w);v=(~op.value)>>>0;if(w&0x00100000){this.nz(v);this.C=op.carry;}}
  this.r[rd]=v;this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function applyControls() {
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('Apply-Opcodekontrolle: '+m);};
 function fixture(word){const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(word>>>0);m.map('own-instruction',0x1000,4,'rx',b);const c=new A32ApplyOps(m);c.pc=0x1000;c.N=true;c.C=true;c.V=true;return {m,c};}
 const signed16=v=>Number(BigInt.asUintN(32,BigInt.asIntN(16,BigInt(v))));
 for(const value of [0,1,0x7fff,0x8000,0xffff,0x89abcdef])for(let rot=0;rot<4;rot++) {
  const {c}=fixture((0xe6bf1072|(rot<<10))>>>0);c.r[2]=value;const n=rot*8,r=n?((value>>>n)|(value<<(32-n)))>>>0:value;
  c.step();check(c.r[1]===signed16(r),'SXTH gegen BigInt');check(c.N&&!c.Z&&c.C&&c.V&&c.pc===0x1004,'SXTH-Flags/PC');cases++;
 }
 for(const value of [0,0x7f,0x7fff,0x8000,0xffff])for(const up of [false,true])for(const off of [0,2]) {
  const {m,c}=fixture((0xe15100f0|(up?0x800000:0)|off)>>>0),b=Buffer.alloc(0x100,0xa5),at=0x80+(up?off:-off);b.writeUInt16LE(value,at);
  m.map('own-data',0x2000,b.length,'r',b);c.r[1]=0x2080;c.step();check(c.r[0]===signed16(value),'LDRSH signierte Bytes');check(c.r[1]===0x2080&&c.N&&!c.Z&&c.C&&c.V&&c.pc===0x1004,'LDRSH ohne Writeback/Flagwechsel');cases++;
 }
 const mask=0xffffffffn;
 for(const [imm,rot] of [[0,0],[255,0],[128,4],[1,1]])for(const set of [false,true]) {
  const {c}=fixture((0xe3e01000|(rot<<8)|imm|(set?0x100000:0))>>>0),n=BigInt(rot*2),raw=BigInt(imm),v=rot?((raw>>n)|((raw<<(32n-n))&mask))&mask:raw,want=Number(mask^v);c.step();
  check(c.r[1]===want,'MVN immediate gegen BigInt');check(c.N===(set?!!(want&0x80000000):true)&&c.Z===(set?want===0:false)&&c.C===(set&&rot?!!(v&0x80000000n):true)&&c.V&&c.pc===0x1004,'MVN immediate NZCV');cases++;
 }
 for(const value of [0,0x80000001,0x89abcdef])for(const shift of [0,1,31])for(const set of [false,true]) {
  const {c}=fixture((0xe1e01002|(shift<<7)|(set?0x100000:0))>>>0);c.r[2]=value;const v=BigInt.asUintN(32,BigInt(value)<<BigInt(shift)),want=Number(mask^v),carry=shift?!!((BigInt(value)>>BigInt(32-shift))&1n):true;c.step();
  check(c.r[1]===want,'MVN LSL gegen BigInt');check(c.N===(set?!!(want&0x80000000):true)&&c.Z===(set?want===0:false)&&c.C===(set?carry:true)&&c.V&&c.pc===0x1004,'MVN Register NZCV');cases++;
 }
 for(const word of [0xe6bff073,0xe6bf107f,0xe0d100f4,0xe1f100f4,0xe1d1f0f4,0xe19100f2,0xe3e0f000,0xe3e11000,0xe1e0100f])for(const predFalse of [false,true]) {
  const {c}=fixture(predFalse?word&0x0fffffff:word);let caught=false;try{c.step();}catch(e){if(e.message!=='A32-Apply-Form')throw e;caught=true;}
  check(predFalse?!caught&&c.pc===0x1004&&c.steps===1&&c.trace[0].executed===false:caught&&c.pc===0x1000&&c.steps===0,'Exakte Formabweisung/Predikation');cases++;
 }
 if(cases!==88||assertions!==158)throw Error('Apply-Opcodekontrollumfang');return {cases,assertions,own_instruction_controls:true};
}
