/* Gezielte UBFX-Kontrollen: unabh. BigInt-Orakel, Register/PC/Flags/Formen. */
import{A32Memory}from'./a32_subset_3_304.mjs';import{A32RegisterHalfword}from'./a32_register_halfword_3_317.mjs';import{A32Ubfx}from'./a32_ubfx_3_338.mjs';
const word=(rd,rn,lsb,width,cond=14)=>((cond<<28)|0x07e00050|((width-1)<<16)|(rd<<12)|(lsb<<7)|rn)>>>0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function ubfxControls(){
 let cases=0,assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error('UBFX-Kontrolle: '+s);};
 function fixture(w,Class=A32Ubfx){const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(w);m.map('own-instruction',0x1000,4,'rx',b);m.map('own-data',0x2000,0x100,'rw',Buffer.alloc(0x100,0xa5));
  const c=new Class(m);for(let i=0;i<16;i++)c.r[i]=(0x89abcdef+i*0x10101)>>>0;c.pc=0x1000;c.r[1]=0x2000;c.r[3]=2;c.N=true;c.C=true;return{m,c};}
 const state=c=>({r:Array.from(c.r),pc:c.pc,steps:c.steps,N:c.N,Z:c.Z,C:c.C,V:c.V,trace:c.trace});
 for(let lsb=0;lsb<32;lsb++)for(let width=1;width<=32-lsb;width++)for(const value of[0,0xffffffff,0x80000001,0x89abcdef])for(const[rd,rn]of[[0,1],[1,1],[14,0]]){
  const{m,c}=fixture(word(rd,rn,lsb,width));c.r[rn]=value;const before=state(c),data=m.readBytes(0x2000,0x100),expected=Number((BigInt(value)>>BigInt(lsb))&((1n<<BigInt(width))-1n));c.step();const want=before.r.slice();want[rd]=expected;
  check(same(Array.from(c.r),want),'exakte Register und Alias gegen BigInt');check(c.pc===0x1004&&c.steps===1&&c.N&&!c.Z&&c.C&&!c.V&&same(c.trace,[{PC:0x1000,word:word(rd,rn,lsb,width),executed:true}]),'PC/Flags/Trace');
  check(Buffer.from(m.readBytes(0x2000,0x100)).equals(Buffer.from(data)),'RAM unveraendert');cases++;
 }
 for(let bits=0;bits<16;bits++)for(const[lsb,width]of[[0,32],[31,1],[8,24],[7,9]])for(const value of[0,0x89abcdef]){
  const{c}=fixture(word(2,4,lsb,width));c.r[4]=value;[c.N,c.Z,c.C,c.V]=[8,4,2,1].map(v=>!!(bits&v));c.step();
  check([c.N,c.Z,c.C,c.V].every((v,i)=>v===!!(bits&[8,4,2,1][i])),'alle NZCV-Kombinationen erhalten');cases++;
 }
 const invalid=[];for(let lsb=0;lsb<32;lsb++)for(let width=1;width<=32;width++)if(lsb+width>32)invalid.push(word(0,1,lsb,width));
 invalid.push(word(15,1,0,1),word(0,15,0,1),word(15,15,31,1));
 for(const w of invalid){const{m,c}=fixture(w),before=state(c),data=m.readBytes(0x2000,0x100);let error;try{c.step();}catch(e){error=e;}
  check(error?.message==='A32-UBFX-Form'&&same(state(c),before),'Form/PC-Abweisung vor CPU-Mutation');check(Buffer.from(m.readBytes(0x2000,0x100)).equals(Buffer.from(data)),'Formabweisung ohne RAM-Mutation');cases++;
 }
 for(const w of[word(0,1,4,16,0),word(15,15,31,32,0)]){
  const{c}=fixture(w),before=state(c);c.step();check(same(Array.from(c.r),before.r)&&c.pc===0x1004&&c.steps===1&&c.trace[0].executed===false&&c.N&&!c.Z&&c.C&&!c.V,'falsche EQ-Bedingung vor Formpruefung delegiert');cases++;
 }
 {const{c}=fixture(word(0,1,0,1,15)),before=state(c);let error;try{c.step();}catch(e){error=e;}check(error?.message==='A32 unconditional extension nicht unterstuetzt'&&same(state(c),before),'NV bleibt vor CPU-Mutation abgewiesen');cases++;}
 const delegated=[0xe3a0102a,0xe2811001,0xe1d120b2,0xe18120b3,0xe3003123,0x02811001,0xe7e01010,0xe7c01051,0xe7e01071];
 for(const w of delegated){const a=fixture(w),b=fixture(w,A32RegisterHalfword);let ea,eb;try{a.c.step();}catch(e){ea=e.message;}try{b.c.step();}catch(e){eb=e.message;}
  check(ea===eb&&same(state(a.c),state(b.c))&&Buffer.from(a.m.readBytes(0x2000,0x100)).equals(Buffer.from(b.m.readBytes(0x2000,0x100))),'andere Opcodes unveraendert delegiert');cases++;}
 return{cases,assertions,own_instruction_controls:true,independent_bigint_oracle:true,PC_and_invalid_width_forms:true,all_NZCV_combinations:true};
}
