/* Enge eigene Ergaenzung fuer Original-A32-Division: LSR und MUL ohne S.
 * Keine Timing-, IRQ-, MMU-, Cache-, DMA- oder Hardwaresemantik.
 */
import {A32ApplyOps} from './a32_apply_ops_3_321.mjs';import {A32Memory} from './a32_subset_3_304.mjs';
export class A32DivideOps extends A32ApplyOps {
 operand(w) {
  if((w&0x02000000)||(w&0x60)!==0x20)return super.operand(w);
  if((w&0x0c000000)===0x04000000&&(w&0x10))throw Error('A32-Div-LSR-Address-Form');
  const rm=w&15;if(rm===15)throw Error('A32-Div-LSR-Form');let n;
  if(w&0x10){const rs=(w>>>8)&15;if((w&0x80)||rs===15)throw Error('A32-Div-LSR-Form');n=this.r[rs]&255;}
  else n=((w>>>7)&31)||32;
  const v=this.r[rm];return {value:n>=32?0:n?v>>>n:v,carry:n===0?this.C:n>32?false:!!((v>>>(n-1))&1)};
 }
 step() {
  const w=this.memory.fetch32(this.pc);if((w&0x0fe000f0)!==0x00000090||!this.condition(w>>>28))return super.step();
  const rd=(w>>>16)&15,rs=(w>>>8)&15,rm=w&15;
  if((w&0x0010f000)||rd===15||rs===15||rm===15)throw Error('A32-Div-MUL-Form');
  const PC=this.pc;this.memory.currentPC=PC;this.r[rd]=Math.imul(this.r[rm],this.r[rs])>>>0;
  this.trace.push({PC,word:w,executed:true});this.pc=(PC+4)>>>0;this.steps++;
 }
}
export function divideOpcodeControls() {
 let cases=0,assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('Div-Opcodekontrolle: '+m);};
 function cpu(w){const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(w>>>0);m.map('own-opcode',0x1000,4,'rx',b);const c=new A32DivideOps(m);c.pc=0x1000;c.N=true;c.V=true;return c;}
 for(const register of[false,true])for(const amount of(register?[0,1,4,31,32,33,255,256,257,0xffffffff]:[0,1,4,31]))for(const v of[0,1,0x80000000,0xffffffff,0x89abcdef])for(const carry of[false,true])for(const flags of[false,true]) {
  const w=(0xe1a03021|(flags?0x100000:0)|(register?0x210:amount<<7))>>>0,c=cpu(w);c.r[1]=v;c.r[2]=amount;c.C=carry;
  const n=register?amount&255:amount||32,want=n>=32?0:Number(BigInt(v)>>BigInt(n)),wantC=n===0?carry:n>32?false:!!((BigInt(v)>>BigInt(n-1))&1n);
  c.step();check(c.r[3]===want,'LSR gegen BigInt, Low8-Registershift');check(c.N===(flags?!!(want&0x80000000):true)&&c.Z===(flags?want===0:false)&&c.C===(flags?wantC:carry)&&c.V,'NZC und erhaltenes V/Nicht-S');
  check(c.pc===0x1004&&c.steps===1&&c.trace[0].executed,'PC/Schritt');cases++;
 }
 for(const a of[0,1,0x7fffffff,0x80000000,0xffffffff,0x89abcdef])for(const b of[0,1,0x7fffffff,0x80000000,0xffffffff,0x89abcdef])for(const carry of[false,true]) {
  const c=cpu(0xe0030092);c.r[2]=a;c.r[0]=b;c.C=carry;c.step();check(c.r[3]===Number(BigInt.asUintN(32,BigInt(a)*BigInt(b))),'MUL low32 gegen BigInt');
  check(c.N&&!c.Z&&c.C===carry&&c.V&&c.pc===0x1004&&c.steps===1,'MUL ohne Flagwirkung');cases++;
 }
 for(const w of[0xe1b0302f,0xe1b03f31,0xe1b0323f,0xe0130092,0xe0031092,0xe00f0092,0xe0030f92,0xe003009f])for(const skip of[false,true]) {
  const expected=(w&0x0fe000f0)===0x90?'A32-Div-MUL-Form':'A32-Div-LSR-Form';
  const c=cpu(skip?w&0x0fffffff:w);let error=null;try{c.step();}catch(e){if(e.message!==expected)throw e;error=e.message;}
  check(skip?!error&&c.pc===0x1004&&c.steps===1&&!c.trace[0].executed:!!error&&c.pc===0x1000&&c.steps===0,'Formabweisung und falsche Predikation');cases++;
 }
 for(const w of[0xe7910332,0xe7810332])for(const skip of[false,true]) {
  const c=cpu(skip?w&0x0fffffff:w),m=c.memory,b=Buffer.alloc(4);b.writeUInt32LE(0x12345678);m.map('own-address-guard',0x2000,4,'rw',b);c.r[0]=0xabcdef01;c.r[1]=0x1ffc;c.r[2]=8;c.r[3]=1;c.C=true;let error=null;
  try{c.step();}catch(e){if(e.message!=='A32-Div-LSR-Address-Form')throw e;error=e.message;}
  check(skip?!error&&c.pc===0x1004&&c.steps===1&&!c.trace[0].executed:!!error&&c.pc===0x1000&&c.steps===0,'Fester Adressierungsbit4-Guard');
  check(m.read32(0x2000)===0x12345678&&c.r[0]===0xabcdef01&&c.N&&!c.Z&&c.C&&c.V,'Abweisung/Skip ohne Daten- oder Flagwirkung');cases++;
 }
 for(const w of[0xe79100a2,0xe78100a2]) {
  const c=cpu(w),m=c.memory,b=Buffer.alloc(4);b.writeUInt32LE(0x12345678);m.map('own-valid-shifted-address',0x2000,4,'rw',b);c.r[0]=0xabcdef01;c.r[1]=0x1ffc;c.r[2]=8;c.C=true;c.step();
  check(c.r[0]===((w&0x100000)?0x12345678:0xabcdef01)&&m.read32(0x2000)===((w&0x100000)?0x12345678:0xabcdef01),'Gueltiger unmittelbarer LSR-Offset');
  check(c.N&&!c.Z&&c.C&&c.V&&c.pc===0x1004&&c.steps===1,'Gueltige Adressierung ohne Flagwirkung');cases++;
 }
 if(cases!==374||assertions!==1012)throw Error('Opcodekontrollumfang');return {cases,assertions,own_instruction_controls:true};
}
