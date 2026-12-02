/* Eigene enge A32-IA-Erweiterung für vollständig gemappten Modell-RAM.
 * Keine Bus-/Abort-/IRQ-/Cache-/DMA-Semantik. Alte Engine bleibt unverändert.
 */
import {A32Subset,A32Memory} from './a32_subset_3_304.mjs';
export class A32BlockIA extends A32Subset {
 step() {
  const w=this.memory.fetch32(this.pc),rn=(w>>>16)&15;
  if((w&0x0e000000)!==0x08000000||!this.condition(w>>>28)||rn===13)return super.step();
  const list=w&65535,wb=!!(w&0x00200000),load=!!(w&0x00100000);
  if((w&0x01c00000)!==0x00800000||rn===15||!list||(list&0xe000)||(wb&&(list&(1<<rn))))throw Error('A32-IA-Blockform');
  const PC=this.pc,base=this.r[rn],regs=Array.from({length:13},(_,i)=>i).filter(i=>list&(1<<i));this.memory.currentPC=PC;
  for(let i=0;i<regs.length;i++){const at=(base+4*i)>>>0;if(load)this.r[regs[i]]=this.memory.read32(at);else this.memory.write32(at,this.r[regs[i]]);}
  if(wb)this.r[rn]=(base+regs.length*4)>>>0;this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function blockControls() {
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('IA-Kontrolle: '+m);};
 for(const load of [false,true])for(const wb of [false,true])for(const list of [1,3,15,0x109]) {
  const m=new A32Memory(),b=Buffer.alloc(4),w=(0xe88e0000|(load?0x100000:0)|(wb?0x200000:0)|list)>>>0;b.writeUInt32LE(w);
  m.map('own-instruction',0x1000,4,'rx',b);const initial=Buffer.from(Array.from({length:64},(_,i)=>(29*i+7)&255));m.map('own-RAM',0x2000,64,'rw',initial);
  const c=new A32BlockIA(m);c.pc=0x1000;for(let i=0;i<16;i++)c.r[i]=(0x87654321+i*0x1020304)>>>0;c.r[14]=0x2000;c.N=true;c.C=true;c.V=true;
  const wantRegs=Uint32Array.from(c.r),wantBytes=Buffer.from(initial),regs=Array.from({length:13},(_,i)=>i).filter(i=>list&(1<<i));
  regs.forEach((r,i)=>{if(load)wantRegs[r]=initial.readUInt32LE(i*4);else wantBytes.writeUInt32LE(c.r[r],i*4);});if(wb)wantRegs[14]=0x2000+regs.length*4;
  c.step();check([...c.r].every((v,i)=>v===wantRegs[i]),'Registerreihenfolge/Writeback');check(Buffer.from(m.readBytes(0x2000,64)).equals(wantBytes),'Exakte asymmetrische LE-Bytes/Nachbarn');
  check(c.pc===0x1004&&c.steps===1&&c.N&&!c.Z&&c.C&&c.V,'Flags/PC');cases++;
 }
 for(const word of [0xe8be0000,0xe8be8001,0xe8be2001,0xe8b3000f,0xe8bf000f,0xe8fe000f,0xe9be000f,0xe83e000f]) {
  for(const predicatedFalse of [false,true]) {
   const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(predicatedFalse?(word&0x0fffffff):word);m.map('own-form-control',0x1000,4,'rx',b);
   const c=new A32BlockIA(m);c.pc=0x1000;let caught=false;try{c.step();}catch(e){if(e.message!=='A32-IA-Blockform')throw e;caught=true;}
   check(predicatedFalse?!caught&&c.pc===0x1004&&c.steps===1&&c.trace[0].executed===false:caught&&c.pc===0x1000&&c.steps===0,'Exakte Formabweisung/Predikation ohne Datenzugriff');cases++;
  }
 }
 if(cases!==32||assertions!==64)throw Error('IA-Kontrollumfang');return {cases,assertions,own_instruction_controls:true};
}
