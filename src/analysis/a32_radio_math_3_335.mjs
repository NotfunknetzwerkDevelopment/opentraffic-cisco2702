/* Enge A32-Ergaenzung fuer gebundene Originalwoerter des signed64-Helfers
 * D101E188 und des Rohcallers1F140. Keine allgemeine ISA/Hardwareemulation.
 * Thumbziele werden weiterhin verweigert. Mehrfachstores sind sequenziell:
 * ein spaeter Storefehler darf vorherige RAM-Stores erhalten.
 */
import {A32BuilderStore} from './a32_builder_store_3_333.mjs';
import {A32RegisterHalfword} from './a32_register_halfword_3_317.mjs';

const freeze=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
export const RADIO_MATH_ANCHORS=Object.freeze({
 arithmetic:freeze([[0xd101e268,0xe0c75005],[0xd101e360,0x12603020],
  [0xd101e3d4,0xe0609003],[0xd101e440,0xe2722000],[0xd101e444,0xe2e33000],
  [0xd101e4c8,0xe0648008],[0xd101e528,0xe060b001],[0xd101e59c,0xe2700000],
  [0xd101e5a0,0xe2e11000],[0xd101e5ac,0xe2637020],[0xd101e620,0xe0608001],
  [0xd101e680,0xe0688001],[0xd101e68c,0xe2640020],[0xd101e714,0xe060c001],
  [0xd101e784,0xe0677001],[0x1f210,0xe0a15001],[0x1f2c8,0xe0a33001],
  [0x1f2b0,0xe2d31000],[0x1f27c,0xe0c55fc3],[0x1f24c,0xe0660000]]),
 register_lsl:freeze([[0xd101e368,0x11a0401a],[0xd101e36c,0x11838019],
  [0xd101e370,0x11a05017],[0xd101e5b0,0xe1a04314],[0xd101e5c8,0xe18bb318],
  [0xd101e5cc,0xe1a05315],[0xd101e694,0xe183b41b],[0xd101e6ac,0xe1829419],
  [0xd101e6f0,0xe1a0a41a],[0xd101e798,0xe1520415]]),
 asr:freeze([[0x1f208,0xe1a01fc3],[0x1f268,0xe1a06246],
  [0x1f27c,0xe0c55fc3],[0x1f29c,0xe1a03fc7],[0x1f2f0,0xe1a05243]]),
 umull:freeze([[0xd101e258,0xe0854098],[0xd101e780,0xe0832a90]]),
 mla:freeze([[0xd101e25c,0xe0223299]]),
 memory:freeze([[0xd101e1b4,0xe92d6000],[0xd101e26c,0xe88a0030],
  [0xd101e720,0xe88d1008],[0xd10202c0,0xe51ff004],[0x1f1e8,0xe19370b2]])
});
const words=key=>new Set(RADIO_MATH_ANCHORS[key].map(([,word])=>word));
const arithmetic=words('arithmetic'),lsl=words('register_lsl'),asr=words('asr'),umull=words('umull'),mla=words('mla');

export class A32RadioMath extends A32BuilderStore {
 operand(word) {
  // Ausschliesslich die exakt gebundenen Instruktionen erhalten neue Shifts.
  const actual=this.memory.fetch32(this.pc);
  if(word===actual&&lsl.has(actual)) {
   const value=this.r[word&15],n=this.r[(word>>>8)&15]&255;
   return {value:n>=32?0:(value<<n)>>>0,
    carry:n===0?this.C:n>32?false:!!((value>>>(32-n))&1)};
  }
  if(word===actual&&asr.has(actual)) {
   const value=this.r[word&15],n=(word>>>7)&31;
   return {value:(value>>n)>>>0,carry:!!((value>>>(n-1))&1)};
  }
  return super.operand(word);
 }
 step() {
  const PC=this.pc,word=this.memory.fetch32(PC);
  if(!this.condition(word>>>28))return super.step();
  if(word===0xe19370b2)return A32RegisterHalfword.prototype.step.call(this);
  let handled=true,next=(PC+4)>>>0;
  this.memory.currentPC=PC;
  if(word===0xe92d6000) {
   // STMDB SP!,{SP,LR}: R13 ist das niedrigste Listenregister. Der initiale
   // SP wird gespeichert; erst danach erfolgt der Writeback. ARMv7 A32.
   const old=this.r[13],address=(old-8)>>>0;
   this.memory.write32(address,old);
   this.memory.write32((address+4)>>>0,this.r[14]);
   this.r[13]=address;
  }else if(word===0xe88a0030||word===0xe88d1008) {
   let address=this.r[(word>>>16)&15];
   for(let r=0;r<16;r++)if(word&(1<<r)) {
    this.memory.write32(address,this.r[r]);address=(address+4)>>>0;
   }
  }else if(word===0xe51ff004) {
   next=this.branch(this.memory.read32((PC+4)>>>0));
  }else if(umull.has(word)) {
   const a=this.r[word&15],b=this.r[(word>>>8)&15];
   // Getrennte 16-Bit-Produkte, damit die volle 64-Bit-Multiplikation nicht
   // durch ungenaue Number-Produkte oder dieselbe BigInt-Oracle entsteht.
   const a0=a&65535,b0=b&65535,a1=a>>>16,b1=b>>>16;
   const middle=Math.floor(a0*b0/65536)+a1*b0+a0*b1;
   const low=Math.imul(a,b)>>>0,high=(a1*b1+Math.floor(middle/65536))>>>0;
   this.r[(word>>>12)&15]=low;this.r[(word>>>16)&15]=high;
  }else if(mla.has(word)) {
   const product=Math.imul(this.r[word&15],this.r[(word>>>8)&15]);
   this.r[(word>>>16)&15]=(product+this.r[(word>>>12)&15])>>>0;
  }else if(arithmetic.has(word)) {
   const op=(word>>>21)&15,a=this.reg((word>>>16)&15),b=this.operand(word).value,carry=this.C?1:0;
   let wide,left,right;
   if(op===5){left=a;right=b;wide=a+b+carry;}
   else if(op===6){left=a;right=b;wide=a-b-(1-carry);}
   else {left=b;right=a;wide=b-a-(op===7?1-carry:0);}
   const value=wide>>>0;this.r[(word>>>12)&15]=value;
   if(word&0x100000) {
    this.nz(value);
    this.C=op===5?wide>=0x100000000:wide>=0;
    this.V=op===5?!!(~(left^right)&(left^value)&0x80000000):!!((left^right)&(left^value)&0x80000000);
   }
  }else handled=false;
  if(!handled)return super.step();
  this.trace.push({PC,word,executed:true});this.pc=next;this.steps++;
 }
}
