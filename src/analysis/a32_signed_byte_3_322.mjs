/* Eigene enge Ergänzung: immediate LDRSB, pre-index ohne Writeback/PC. */
import {A32Subset,A32Memory} from './a32_subset_3_304.mjs';
export class A32SignedByte extends A32Subset {
 step() {
  const w=this.memory.fetch32(this.pc);if((w&0x0e1000f0)!==0x001000d0||!this.condition(w>>>28))return super.step();
  const rn=(w>>>16)&15,rd=(w>>>12)&15;
  if(!(w&0x00400000)||!(w&0x01000000)||(w&0x00200000)||rn===15||rd===15)throw Error('A32-LDRSB-Form');
  const PC=this.pc,off=((w>>>4)&0xf0)|(w&15),at=(this.r[rn]+(w&0x00800000?off:-off))>>>0;this.memory.currentPC=PC;
  this.r[rd]=((this.memory.read8(at)<<24)>>24)>>>0;this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function signedByteControls() {
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('LDRSB-Kontrolle: '+m);};
 function fixture(w){const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(w>>>0);m.map('own-code',0x1000,4,'rx',b);const c=new A32SignedByte(m);c.pc=0x1000;c.N=true;c.C=true;c.V=true;return {m,c};}
 for(const value of [0,1,127,128,255])for(const up of [false,true])for(const off of [0,7,0x29]) {
  const {m,c}=fixture((0xe15100d0|(up?0x800000:0)|((off&0xf0)<<4)|(off&15))>>>0),b=Buffer.alloc(0x100,0xa5);b[0x80+(up?off:-off)]=value;m.map('own-data',0x2000,b.length,'r',b);c.r[1]=0x2080;c.step();
  check(c.r[0]===Number(BigInt.asUintN(32,BigInt.asIntN(8,BigInt(value)))),'Signierter Einzelbytewert');
  check(c.r[1]===0x2080&&c.N&&!c.Z&&c.C&&c.V&&c.pc===0x1004,'Basis/Flags/PC');cases++;
 }
 for(const word of [0xe0d100d7,0xe1f100d7,0xe1d1f0d7,0xe1df00d7,0xe19100d2])for(const falsePred of [false,true]) {
  const {c}=fixture(falsePred?word&0x0fffffff:word);let caught=false;try{c.step();}catch(e){if(e.message!=='A32-LDRSB-Form')throw e;caught=true;}
  check(falsePred?!caught&&c.pc===0x1004&&c.steps===1&&c.trace[0].executed===false:caught&&c.pc===0x1000&&c.steps===0,'Exakte Formabweisung/Predikation');cases++;
 }
 if(cases!==40||assertions!==70)throw Error('LDRSB-Kontrollumfang');return {cases,assertions,own_instruction_controls:true};
}
