/* Eigene ISEL-Ergaenzung der unveraenderten fokussierten Engine2.69.
 * 32Bit-GPR/CR-Modell, keine vollstaendige CPU-Emulation.
 * EREF_RM Rev0, Instruction Set / Integer Select, PDF-Seite435:
 * https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/mpc5xxx/3777/1/EREFRM.pdf
 */
import {PPC32} from './ppc32_integer_model.mjs';
export class PPC32Isel extends PPC32 {
  step() {
    const pc=this.pc,w=this.memory.fetch(pc);
    if(w>>>26!==31 || (w&0x3e)!==0x1e) return super.step();
    if(w&1) throw Error('Reserved ISEL final bit');
    const rd=(w>>>21)&31,ra=(w>>>16)&31,rb=(w>>>11)&31,bc=(w>>>6)&31;
    this.memory.currentPC=pc;
    this.counts[(31<<10)|((w>>>1)&1023)]++;
    this.tracePC[this.traceCursor]=pc;this.traceWords[this.traceCursor]=w;
    this.traceCursor=(this.traceCursor+1)%12;this.traceCount=Math.min(12,this.traceCount+1);
    const selected=this.bit(bc) ? (ra ? this.r[ra] : 0) : this.r[rb];
    this.r[rd]=selected;
    this.pc=(pc+4)>>>0;this.minimumSP=Math.min(this.minimumSP,this.r[1]);this.steps++;
  }
}
