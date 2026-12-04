/* Enge Byte-/Register-/Flag-/Fehlerkontrollen fuer exaktE4830008. */
import{A32Memory}from'./a32_subset_3_304.mjs';import{A32RegisterHalfword}from'./a32_register_halfword_3_317.mjs';import{A32RingStore}from'./a32_ring_store_3_339.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),snapshot=c=>({r:Array.from(c.r),pc:c.pc,steps:c.steps,N:c.N,Z:c.Z,C:c.C,V:c.V,trace:structuredClone(c.trace)});
export function ringStoreControls(){
 let cases=0,assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error('Ringstore-Kontrolle: '+s);};
 function fixture(w=0xe4830008,Class=A32RingStore,fetch='rx'){
  const m=new A32Memory(),b=Buffer.alloc(4);b.writeUInt32LE(w);if(fetch)m.map('own-instruction',0x1000,4,fetch,b);
  const c=new Class(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=0x1000;c.r[3]=0x3008;c.C=true;c.V=true;return{m,c};
 }
 for(const address of[0,0x3000,0x3004,0xfffffffc])for(const value of[0,1,0x80020000,0xffffffff])for(let flags=0;flags<16;flags++){
  const{m,c}=fixture(),guard=address>=8&&address+12<=0x100000000,base=guard?address-8:address,n=guard?20:4,b=Buffer.alloc(n,0xa5),want=Buffer.from(b);
  for(let i=0;i<4;i++)want[address-base+i]=Number((BigInt(value)>>BigInt(8*i))&255n);m.map('own-data',base,n,'rw',b);c.r[0]=value;c.r[3]=address;[c.N,c.Z,c.C,c.V]=[8,4,2,1].map(x=>!!(flags&x));
  const before=snapshot(c);c.step();const registers=before.r.slice();registers[3]=(address+8)>>>0;
  check(Buffer.from(m.readBytes(base,n)).equals(want),'ganze LE-Storebytes und Guards gegen BigInt');
  check(same(Array.from(c.r),registers)&&c.pc===0x1004&&c.steps===1,'Register, Writeback und PC');
  check([c.N,c.Z,c.C,c.V].every((v,i)=>v===!!(flags&[8,4,2,1][i]))&&same(c.trace,[{PC:0x1000,word:0xe4830008,executed:true}]),'alle NZCV-Belegungen/Trace');cases++;
 }
 for(const kind of['missing-store','read-only-store','unaligned-store','missing-fetch','read-only-fetch']){
  const{m,c}=fixture(0xe4830008,A32RingStore,kind==='missing-fetch'?'':kind==='read-only-fetch'?'r':'rx');
  if(kind!=='missing-store')m.map('own-data',0x3000,0x20,kind==='read-only-store'?'r':'rw',Buffer.alloc(0x20,0xa5));
  c.r[3]=kind==='unaligned-store'?0x3001:0x3008;const before=snapshot(c);let error;try{c.step();}catch(e){error=e;}
  check(!!error&&same(snapshot(c),before),'Store-/Fetchabweisung ohne CPU-Mutation');
  check(kind==='missing-store'||Buffer.from(m.readBytes(0x3000,0x20)).equals(Buffer.alloc(0x20,0xa5)),'keine RAM-Mutation bei Abweisung');cases++;
 }
 const other=[0xe4831008,0xe4820008,0xe4830004,0xe4c30008,0xe4930008,0xe4a30008,0xe5830008,0x04830008,0xe3a0102a];
 for(const w of other){const a=fixture(w),b=fixture(w,A32RegisterHalfword);for(const f of[a,b])f.m.map('own-data',0x3000,0x40,'rw',Buffer.alloc(0x40,0xa5));let ea,eb;try{a.c.step();}catch(e){ea=e.message;}try{b.c.step();}catch(e){eb=e.message;}
  check(ea===eb&&same(snapshot(a.c),snapshot(b.c))&&Buffer.from(a.m.readBytes(0x3000,0x40)).equals(Buffer.from(b.m.readBytes(0x3000,0x40))),'alle anderen getesteten Formen unveraendert delegiert');cases++;
 }
 return{cases,assertions,exact_original_word:0xe4830008,bigint_byte_oracle:true,all_NZCV_combinations:true,failed_store_PC_observer_metadata_may_change:true};
}
