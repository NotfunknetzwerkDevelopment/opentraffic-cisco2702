/* Eigene enge A32-UBFX-Ergaenzung; bestehende Engines bleiben unveraendert. */
import{A32RegisterHalfword}from'./a32_register_halfword_3_317.mjs';
export class A32Ubfx extends A32RegisterHalfword{
 step(){
  const PC=this.pc,w=this.memory.fetch32(PC);
  if((w&0x0fe00070)!==0x07e00050||!this.condition(w>>>28))return super.step();
  const rd=(w>>>12)&15,rn=w&15,lsb=(w>>>7)&31,width=((w>>>16)&31)+1;
  if(rd===15||rn===15||lsb+width>32)throw Error('A32-UBFX-Form');
  const mask=width===32?0xffffffff:(2**width-1);
  this.r[rd]=((this.r[rn]>>>lsb)&mask)>>>0;this.memory.currentPC=PC;
  this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
