/* Ergänzt ausschließlich RSB in der eigenen A32-Teilmenge; keine Hardwaresemantik. */
import {A32Subset} from './a32_subset_3_304.mjs';
export class A32WithRSB extends A32Subset {
 step() {
  const pc=this.pc,w=this.memory.fetch32(pc);
  const rsb=(w&0x0c000000)===0&&((w&0x02000000)||(w&0x90)!==0x90)&&((w>>>21)&15)===3;
  if(!rsb||!this.condition(w>>>28))return super.step();
  const rd=(w>>>12)&15;if(rd===15)throw Error('RSB auf PC nicht unterstützt');
  const a=this.reg((w>>>16)&15),b=this.operand(w).value,result=(b-a)>>>0;
  this.memory.currentPC=pc;this.r[rd]=result;
  if(w&0x00100000){this.nz(result);this.C=b>=a;this.V=!!((b^a)&(b^result)&0x80000000);}
  this.trace.push({PC:pc,word:w,executed:true});this.pc=(pc+4)>>>0;this.steps++;
 }
}
