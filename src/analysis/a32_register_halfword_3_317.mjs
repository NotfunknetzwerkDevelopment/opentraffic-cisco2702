/* Eigene enge Erweiterung: A32 LDRH/STRH mit einfachem Registeroffset.
 * Nur pre-index ohne Writeback/PC. Alte Engine bleibt unverändert.
 */
import {A32Subset,A32Memory} from './a32_subset_3_304.mjs';
export class A32RegisterHalfword extends A32Subset {
 step() {
  const w=this.memory.fetch32(this.pc);
  if((w&0x0e4000f0)!==0x000000b0||!this.condition(w>>>28))return super.step();
  const rn=(w>>>16)&15,rd=(w>>>12)&15,rm=w&15;
  if(!(w&0x01000000)||(w&0x00200f00)||[rn,rd,rm].includes(15))throw Error('A32-Registerhalfword-Form');
  const PC=this.pc,address=(this.r[rn]+(w&0x00800000?this.r[rm]:-this.r[rm]))>>>0;
  this.memory.currentPC=PC;if(w&0x00100000)this.r[rd]=this.memory.read16(address);else this.memory.write16(address,this.r[rd]);
  this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function halfwordControls() {
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('Registerhalfword-Kontrolle: '+m);};
 for(const load of [false,true])for(const up of [false,true])for(const off of [0,2,0x3c4]) {
  const m=new A32Memory(),bytes=Buffer.alloc(4),w=(0xe10120b3|(load?0x100000:0)|(up?0x800000:0))>>>0;bytes.writeUInt32LE(w);
  m.map('own-instruction',0x1000,4,'rx',bytes);m.map('own-RAM',0x2000,0x1000,'rw',new Uint8Array(0x1000).fill(0xa5));
  const at=0x2800+(up?off:-off);m.write8(at,0xab);m.write8(at+1,0xcd);
  const c=new A32RegisterHalfword(m);c.pc=0x1000;c.r[1]=0x2800;c.r[2]=0x12345678;c.r[3]=off;c.C=true;c.V=true;
  c.step();const actual=m.readBytes(at,2);
  check(load?c.r[2]===0xcdab:actual[0]===0x78&&actual[1]===0x56,'LE16/Lowlane gegen einzelne Bytes');
  check(c.r[1]===0x2800&&c.r[3]===off&&c.pc===0x1004&&c.C&&c.V,'Kein Writeback/Flagerhalt');cases++;
 }
 for(const word of [0xe1a120b3,0xe08120b3,0xe18121b3,0xe181f0b3]) {
  const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(word);m.map('own-invalid',0x1000,4,'rx',b);
  const c=new A32RegisterHalfword(m);c.pc=0x1000;let threw=false;try{c.step();}catch(e){if(e.message!=='A32-Registerhalfword-Form')throw e;threw=true;}
  check(threw&&c.pc===0x1000,'Ungültige Form bleibt vor Zugriff');cases++;
 }
 for(const Z of [false,true]) {
  const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(0x018120b3);m.map('own-predicated',0x1000,4,'rx',b);
  m.map('own-data',0x2000,2,'rw',Buffer.from([0xab,0xcd]));const c=new A32RegisterHalfword(m);
  c.pc=0x1000;c.r[1]=0x2000;c.r[2]=0x12345678;c.r[3]=0;c.Z=Z;c.N=true;c.C=true;c.step();
  const v=m.readBytes(0x2000,2);check(v[0]===(Z?0x78:0xab)&&v[1]===(Z?0x56:0xcd),'Predikation');
  check(c.pc===0x1004&&c.steps===1&&c.Z===Z&&c.N&&c.C&&!c.V,'Predikation erhält Flags');cases++;
 }
 if(cases!==18||assertions!==32)throw Error('Registerhalfword-Kontrollumfang');return {cases,assertions,synthetic_own_instructions:true};
}
