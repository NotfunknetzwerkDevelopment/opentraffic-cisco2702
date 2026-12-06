/* Ausschliesslich Originalwort E4CC4001: STRB r4,[r12],#1.
 * Kein allgemeiner Postindexdecoder und keine Hardwaresemantik.
 */
import {RadioValidatorCPU} from './radio_validator_cpu_3_330.mjs';

export class A32BuilderStore extends RadioValidatorCPU {
 step() {
  const PC=this.pc,word=this.memory.fetch32(PC);
  if(word!==0xe4cc4001)return super.step();
  const address=this.r[12];
  this.memory.currentPC=PC;
  // Erst ein erfolgreicher Store erlaubt Writeback und Instruktionsabschluss.
  this.memory.write8(address,this.r[4]);
  this.r[12]=(address+1)>>>0;
  this.trace.push({PC,word,executed:true});
  this.pc=(PC+4)>>>0;
  this.steps++;
 }
}
