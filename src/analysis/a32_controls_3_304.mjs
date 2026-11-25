import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
export function runA32Controls() {
 let cases=0,assertions=0;
 const check=(v,msg)=>{assertions++;if(!v)throw Error('A32-Kontrolle: '+msg);};
 function fixture(words,base=0x1000) {
  const m=new A32Memory(),code=Buffer.alloc(words.length*4);
  words.forEach((w,i)=>code.writeUInt32LE(w>>>0,i*4));m.map('own-code',base,code.length,'rx',code);
  m.map('own-data',0x2000,0x100,'rw');m.map('own-stack',0x3000,0x100,'rw');
  const cpu=new A32Subset(m);cpu.pc=base;cpu.r[13]=0x3080;return {m,cpu};
 }
 const masks=[0xf0f0,0x0f0f,0xcccc,0x3333,0xff00,0x00ff,0xaaaa,0x5555,0x0c0c,0xf3f3,0xaa55,0x55aa,0x0a05,0xf5fa,0xffff];
 for(let cond=0;cond<15;cond++)for(let flags=0;flags<16;flags++) {
  const {cpu}=fixture([((cond<<28)|0x03a00001)>>>0]);cpu.r[0]=0x1234;
  [cpu.N,cpu.Z,cpu.C,cpu.V]=[8,4,2,1].map(bit=>!!(flags&bit));cpu.step();
  check(cpu.r[0]===((masks[cond]&(1<<flags))?1:0x1234),'Bedingungstabelle');
  check(cpu.pc===0x1004&&cpu.steps===1&&[cpu.N,cpu.Z,cpu.C,cpu.V].every((v,i)=>v===!!(flags&[8,4,2,1][i])),'Predikation/Flags');cases++;
 }
 const values=[0,1,0x7fffffff,0x80000000,0xffffffff];
 const signed=x=>x>0x7fffffff?BigInt(x)-0x100000000n:BigInt(x);
 for(const a of values)for(const b of values)for(const op of ['add','sub','cmp']) {
  const {cpu}=fixture([op==='add'?0xe0902001:op==='sub'?0xe0502001:0xe1500001]);cpu.r[0]=a;cpu.r[1]=b;
  const wide=op==='add'?BigInt(a)+BigInt(b):BigInt(a)-BigInt(b),result=Number(BigInt.asUintN(32,wide));
  const signedWide=op==='add'?signed(a)+signed(b):signed(a)-signed(b);cpu.step();
  check((op==='cmp'?cpu.r[0]===a:cpu.r[2]===result),'Arithmetisches Ergebnis');
  check(cpu.N===(result>=0x80000000)&&cpu.Z===(result===0)&&cpu.C===(op==='add'?wide>0xffffffffn:a>=b)&&
    cpu.V===(signedWide< -0x80000000n||signedWide>0x7fffffffn),'NZCV gegen BigInt-Oracle');cases++;
 }
 {
  const {cpu}=fixture([0xe3050678,0xe3410234]);cpu.r[0]=0xffffffff;cpu.step();check(cpu.r[0]===0x5678,'MOVW nullt obere Haelfte');
  cpu.step();check(cpu.r[0]===0x12345678,'MOVT erhaelt untere Haelfte');cases++;
 }
 for(const [word,target,link] of [[0xeb000002,0x1010,0x1004],[0xeafffffc,0xff8,null],
     [0xe12fff33,0x2040,0x1004],[0xe12fff1e,0x2040,null]]) {
  const {cpu}=fixture([word]);cpu.r[3]=0x2040;cpu.r[14]=0x2040;cpu.step();
  check(cpu.pc===target&&(link===null||cpu.r[14]===link),'Sprung PC+8/Link PC+4');cases++;
 }
 {
  const {cpu}=fixture([0xe1a0000f]);cpu.step();check(cpu.r[0]===0x1008,'PC-Operand');cases++;
  const high=0xd1022298,m=new A32Memory(),code=Buffer.alloc(4),literal=Buffer.alloc(4);
  code.writeUInt32LE(0xe59f10e4);literal.writeUInt32LE(0xd10360b0);
  m.map('high-literal-load',high,4,'rx',code);m.map('literal',0xd1022384,4,'r',literal);
  const c=new A32Subset(m);c.pc=high;c.step();check(c.r[1]===0xd10360b0,'Hohes Literal mit PC+8');cases++;
 }
 for(const half of [false,true])for(const rotate of [0,8,16,24]) {
  const word=((half?0xe6ff1070:0xe6ef1070)|((rotate/8)<<10))>>>0,{cpu}=fixture([word]);cpu.r[0]=0x89abcdef;
  cpu.C=true;cpu.V=true;cpu.step();
  const v=rotate?((0x89abcdef>>>rotate)|(0x89abcdef<<(32-rotate)))>>>0:0x89abcdef;
  check(cpu.r[1]===(v&(half?65535:255))&&cpu.C&&cpu.V,'UXTB/H-Rotation und Flagerhalt');cases++;
 }
 {
  const {m,cpu}=fixture([0xe92d4010,0xe8bd8010]);cpu.r[4]=0x12345678;cpu.r[14]=0x2040;cpu.step();
  check(cpu.r[13]===0x3078&&m.read32(0x3078)===0x12345678&&m.read32(0x307c)===0x2040,'PUSH-Reihenfolge');
  cpu.r[4]=0;cpu.r[14]=0x2080;cpu.step();
  check(cpu.r[13]===0x3080&&cpu.r[4]===0x12345678&&cpu.pc===0x2040&&cpu.r[14]===0x2080,'POP nach PC');cases++;
 }
 {
  const {m,cpu}=fixture([0xe5a01004,0xe5b02004]);cpu.r[0]=0x2000;cpu.r[1]=0x12345678;cpu.step();
  check(cpu.r[0]===0x2004&&m.read32(0x2004)===0x12345678,'STR mit Writeback');
  cpu.r[0]=0x2000;cpu.step();check(cpu.r[0]===0x2004&&cpu.r[2]===0x12345678,'LDR mit Writeback');
  check([...m.readBytes(0x2004,4)].join(',')==='120,86,52,18','Little-Endian-Speicher');cases++;
 }
 {
  const {m,cpu}=fixture([0xe7801102,0xe7903102]);cpu.r[0]=0x2000;cpu.r[1]=0x89abcdef;cpu.r[2]=3;
  cpu.step();check(m.read32(0x200c)===0x89abcdef,'STR mit Registerindex LSL2');
  cpu.step();check(cpu.r[3]===0x89abcdef,'LDR mit Registerindex LSL2');cases++;
 }
 {
  const {m,cpu}=fixture([0xe5401001,0xe5502001,0xe14010b4,0xe15030b4]);
  m.writeBytes(0x2000,new Uint8Array(16).fill(0xa5));cpu.r[0]=0x2008;cpu.r[1]=0x1234fedc;
  cpu.step();check(m.read8(0x2007)===0xdc&&m.read8(0x2006)===0xa5&&m.read8(0x2008)===0xa5,'STRB negativer Offset/Nachbarn');
  cpu.step();check(cpu.r[2]===0xdc,'LDRB Zeroextension');
  cpu.step();check(m.read16(0x2004)===0xfedc&&m.read8(0x2003)===0xa5&&m.read8(0x2006)===0xa5,'STRH LE/Nachbarn');
  cpu.step();check(cpu.r[3]===0xfedc&&cpu.r[0]===0x2008,'LDRH Zeroextension/kein Writeback');cases++;
 }
 for(const [word,setup] of [
  [0xf3a00001,()=>{}],[0xf57ff04f,()=>{}],[0xe0a02001,()=>{}],[0xe3a0f000,()=>{}],
  [0xe4801004,()=>{}],[0xe5b00004,()=>{}],[0xe5a00004,()=>{}],[0xe5e00004,()=>{}],
  [0xe790100f,()=>{}],[0xe7901122,()=>{}],[0xe8bd2000,()=>{}],[0xe1a00021,()=>{}],
  [0xe5901000,c=>{c.r[0]=0x2001;}],[0xe12fff13,c=>{c.r[3]=0x2001;}]
 ]) {
  const {cpu}=fixture([word]);cpu.r[0]=0x2000;setup(cpu);let rejected=false;
  try{cpu.step();}catch{rejected=true;}check(rejected&&cpu.steps===0,'Nicht unterstuetzte Form/Alignment');cases++;
 }
 return {cases,assertions,BigInt_arithmetic_oracle:true,condition_truth_table_rows:240,
  PC_plus_8_and_link_plus_4_checked:true,hardware_semantics:false};
}
