/* Nur Zusammenschaltung vorhandener Semantik fuer den gebundenen RSB-Anker.
 * Keine neue ISA, keine IRQ-/Cache-/DMA-/Hardwaresemantik.
 */
import {A32DivideOps} from './a32_divide_ops_3_326.mjs';
import {A32WithRSB} from './a32_rsb_3_305.mjs';
export class RadioValidatorCPU extends A32DivideOps {
 step() {
  if(this.memory.fetch32(this.pc)===0xe0632002)return A32WithRSB.prototype.step.call(this);
  return super.step();
 }
}
