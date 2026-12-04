/* Nur OriginalwortE4830008: STR r0,[r3],#8. Kein allgemeiner Postindexdecoder. */
import{A32RegisterHalfword}from'./a32_register_halfword_3_317.mjs';
export class A32RingStore extends A32RegisterHalfword{
 step(){
  const PC=this.pc,w=this.memory.fetch32(PC);if(w!==0xe4830008)return super.step();
  const address=this.r[3],value=this.r[0];this.memory.currentPC=PC;
  this.memory.write32(address,value);this.r[3]=(address+8)>>>0;
  this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
