import {A32Memory} from './a32_subset_3_304.mjs';
import {A32WithRSB} from './a32_rsb_3_305.mjs';
import {runA32Controls} from './a32_controls_3_304.mjs';
export function runRSBControls() {
 const base=runA32Controls();let cases=0,assertions=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error('RSB-Kontrolle: '+m);};
 const vals=[0,1,0x7fffffff,0x80000000,0xffffffff];
 const signed=x=>BigInt.asIntN(32,BigInt(x));
 for(const a of vals)for(const input of vals)for(const form of ['register','shift','immediate'])for(const set of [false,true]) {
  const code=Buffer.alloc(4),w=(form==='register'?0xe0602001:form==='shift'?0xe0602181:0xe2602007)|(set?0x00100000:0);
  code.writeUInt32LE(w>>>0);const m=new A32Memory();m.map('own-rsb-code',0x1000,4,'rx',code);
  const c=new A32WithRSB(m);c.pc=0x1000;c.r[0]=a;c.r[1]=input;
  [c.N,c.Z,c.C,c.V]=[true,false,true,true];
  const b=form==='immediate'?7:form==='shift'?(input<<3)>>>0:input;
  const wide=BigInt(b)-BigInt(a),result=Number(BigInt.asUintN(32,wide)),sw=signed(b)-signed(a);c.step();
  check(c.r[2]===result&&c.r[0]===a&&c.r[1]===input&&c.steps===1&&c.pc===0x1004,'Operanden/Ergebnis/Schritt');
  check(set?c.N===(result>=0x80000000)&&c.Z===(result===0)&&c.C===(wide>=0)&&c.V===(sw< -0x80000000n||sw>0x7fffffffn):
   c.N&&!c.Z&&c.C&&c.V,'NZCV gegen unabhängiges BigInt-Orakel');cases++;
 }
 for(const [word,flags,expected] of [[0x00602001,[false,false,true,false],false],[0x00602001,[false,true,true,false],true],
  [0xe060f001,[false,false,false,false],'reject'],[0xe0602011,[false,false,false,false],'reject']]) {
  const code=Buffer.alloc(4);code.writeUInt32LE(word);const m=new A32Memory();m.map('own-negative-code',0x1000,4,'rx',code);
  const c=new A32WithRSB(m);c.pc=0x1000;c.r[0]=5;c.r[1]=9;c.r[2]=0xabcdef;[c.N,c.Z,c.C,c.V]=flags;
  let rejected=false;try{c.step();}catch{rejected=true;}
  check(expected==='reject'?rejected&&c.steps===0&&c.r[2]===0xabcdef:!rejected&&c.steps===1&&c.r[2]===(expected?4:0xabcdef),'Predikation/abgewiesene Formen');cases++;
 }
 return {base_controls:base,RSB_cases:cases,RSB_assertions:assertions,total_cases:base.cases+cases,total_assertions:base.assertions+assertions};
}
