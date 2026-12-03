/* Enger synthetischer Startupadapter: nur MFMSR und PVRlesen zusaetzlich zur
 * unveraenderten eigenen Integerengine. Kein TLB/IRQ/Cache/Hardwaremodell. */
import {PPC32} from './ppc32_integer_model.mjs';
export class PPCBootDiag349 extends PPC32 {
 constructor(memory,{msr=0x02001200,pvr=0x80212151}={}) {
  super(memory);this.msr=msr>>>0;this.pvr=pvr>>>0;this.MSR_reads=0;this.PVR_reads=0;
 }
 step(){
  const pc=this.pc,w=this.memory.fetch(pc),op=w>>>26,xo=(w>>>1)&1023;
  const spr=((w>>>16)&31)|(((w>>>11)&31)<<5);
  const msr=op===31&&xo===83&&(w&0x001fffff)===0xa6;
  const pvr=op===31&&xo===339&&spr===287&&(w&1)===0;
  if(!msr&&!pvr)return super.step();
  this.memory.currentPC=pc;this.counts[(op<<10)|xo]++;
  this.tracePC[this.traceCursor]=pc;this.traceWords[this.traceCursor]=w;
  this.traceCursor=(this.traceCursor+1)%12;this.traceCount=Math.min(12,this.traceCount+1);
  this.r[(w>>>21)&31]=msr?this.msr:this.pvr;
  if(msr)this.MSR_reads++;else this.PVR_reads++;
  this.pc=(pc+4)>>>0;this.minimumSP=Math.min(this.minimumSP,this.r[1]);this.steps++;
 }
}
