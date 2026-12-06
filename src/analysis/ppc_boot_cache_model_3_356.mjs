/* Only synthetic extra SPR1010/1011 samples over the frozen349 model.
 * No cache, privilege-trap, TLB, DMA, device or physical CPU semantics. */
import {PPCBootDiag349} from './ppc_boot_diag_model_3_349.mjs';
export class PPCCacheStatus356 extends PPCBootDiag349 {
 constructor(memory,{synthetic_l1csr0=0,synthetic_l1csr1=0,...context}={}){
  super(memory,context);this.synthetic_l1csr0=synthetic_l1csr0>>>0;this.synthetic_l1csr1=synthetic_l1csr1>>>0;this.cache_reads=[];
 }
 step(){
  const pc=this.pc,w=this.memory.fetch(pc),op=w>>>26,xo=(w>>>1)&1023,spr=((w>>>16)&31)|(((w>>>11)&31)<<5);
  if(op!==31||xo!==339||(w&1)||![1010,1011].includes(spr))return super.step();
  this.memory.currentPC=pc;this.counts[(op<<10)|xo]++;
  this.tracePC[this.traceCursor]=pc;this.traceWords[this.traceCursor]=w;
  this.traceCursor=(this.traceCursor+1)%12;this.traceCount=Math.min(12,this.traceCount+1);
  const value=spr===1010?this.synthetic_l1csr0:this.synthetic_l1csr1;
  this.r[(w>>>21)&31]=value;this.cache_reads.push({PC:pc,SPR:spr,value});
  this.pc=(pc+4)>>>0;this.minimumSP=Math.min(this.minimumSP,this.r[1]);this.steps++;
 }
}
