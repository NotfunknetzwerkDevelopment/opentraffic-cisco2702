/* Nur skalare 32-Bit-Werttransfers fuer gebundene MFMSR/MTMSR-Formen.
 * Keine Privileg-, Interrupt-, Cache-, MMU-, DMA- oder Zeitsemantik.
 * SYNC/ISYNC bleiben die sequentiellen No-ops der unveraenderten Engine.
 * E500CORERM Rev1, MSR-Registermodell und Tabelle3-28, beschreibt Transfers:
 * https://www.nxp.com/docs/en/reference-manual/E500CORERM.pdf
 */
import {PPC32Isel} from './ppc32_isel_3_275.mjs';
export class PPC32ScalarMSR extends PPC32Isel {
    constructor(memory,initialMSR=0) {
        super(memory);
        if(!Number.isInteger(initialMSR)||initialMSR<0||initialMSR>0xffffffff)throw Error('Skalarer MSR ausserhalb32Bit');
        this.scalarMSR=initialMSR>>>0;
        this.msrTransfers=[];this.barrierObservations=[];
    }
    step() {
        const pc=this.pc,w=this.memory.fetch(pc),xo=(w>>>1)&1023;
        if(w>>>26!==31 || (xo!==83 && xo!==146)) {
            if(w===0x7c0004ac||w===0x4c00012c)
                this.barrierObservations.push({PC:pc,instruction:w===0x7c0004ac?'SYNC':'ISYNC',scalar_MSR:this.scalarMSR});
            return super.step();
        }
        const base=(w&~0x03e00000)>>>0,rd=(w>>>21)&31;
        if(base!==(xo===83?0x7c0000a6:0x7c000124))throw Error('Nicht unterstuetzte MSR-Instruktionsform');
        this.memory.currentPC=pc;this.counts[(31<<10)|xo]++;
        this.tracePC[this.traceCursor]=pc;this.traceWords[this.traceCursor]=w;
        this.traceCursor=(this.traceCursor+1)%12;this.traceCount=Math.min(12,this.traceCount+1);
        const before=this.scalarMSR;
        if(xo===83)this.r[rd]=before;else this.scalarMSR=this.r[rd]>>>0;
        this.msrTransfers.push({PC:pc,operation:xo===83?'MFMSR':'MTMSR',GPR:rd,before,after:this.scalarMSR});
        this.pc=(pc+4)>>>0;this.minimumSP=Math.min(this.minimumSP,this.r[1]);this.steps++;
    }
}
