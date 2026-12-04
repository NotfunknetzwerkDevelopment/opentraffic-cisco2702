import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
export function guardItsPduHeader(elf) {
 const entry=elf.symbols.get('nf_its_pdu_header_decode');if(!entry)throw Error('Neues Header-Symbol fehlt');
 const INPUT=0x46000100,OUT=0x47000020;let cases=0,assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error('PDU-Guard: '+m);};
 const vectors=[Buffer.from([2,2,0x12,0x34,0x56,0x78]),Buffer.alloc(6),Buffer.alloc(6,255)];
 for(let bit=0;bit<48;bit++){const b=Buffer.alloc(6);b[bit>>>3]=1<<(bit&7);vectors.push(b);}
 function single(data,n,alignment,profile=1,nullInput=false,nullOutput=false) {
  const m=ownModelMemory(elf),p=INPUT+alignment;let reads=[];const read=m.read8.bind(m);m.read8=a=>{reads.push(a);return read(a);};
  if(n&&!nullInput&&profile===1)m.map('exact-own-input',p,n,'r',data.subarray(0,n));
  m.map('before-output',OUT-16,16,'r',Buffer.alloc(16,0x63));m.map('exact-output',OUT,24,'rw',Buffer.alloc(24,0xa5));m.map('after-output',OUT+24,16,'r',Buffer.alloc(16,0x7c));
  const r=invokeOwn(m,entry,[profile,nullInput?0:p,n,nullOutput?0:OUT]);steps+=r.steps;
  const expected=nullInput||nullOutput?-500:profile!==1?-501:n<6?-502:0;check(r.result===expected,'Status/Praezedenz');
  check(reads.length===(expected?0:6)&&(!reads.length||[...reads].sort((a,b)=>a-b).every((a,i)=>a===p+i)),'Genau sechs Headerbyte-Reads, sonst keine');
  if(expected)check(m.readBytes(OUT,24).every(v=>v===0xa5),'Alle Fehlerausgaben erhalten');
  else check(JSON.stringify(Array.from({length:6},(_,i)=>m.read32(OUT+4*i)))===JSON.stringify([1,data[0],data[1],data.readUInt32BE(2),6,n-6]),'Unabhaengige BE32-/Laengenoracle');
  check(m.readBytes(OUT-16,16).every(v=>v===0x63)&&m.readBytes(OUT+24,16).every(v=>v===0x7c),'Ausgabeguards');
  if(n&&profile===1&&!nullInput)check(Buffer.from(m.readBytes(p,n)).equals(data.subarray(0,n)),'Eingabe unveraendert');
  check(m.misalignedCount===0,'ABI/Alignment');cases++;
 }
 const long=Buffer.from(Array.from({length:32},(_,i)=>(i*37+19)&255));
 for(let a=0;a<4;a++)for(let n=0;n<=32;n++)single(long,n,a);
 for(const b of vectors)for(let a=0;a<4;a++)single(b,6,a);
 for(const profile of[0,2,0xffffffff])single(long,32,1,profile);
 single(long,6,1,0,true);single(long,6,1,1,true);single(long,6,1,1,false,true);
 const aliasCases=[];
 for(const[name,input,n,out,profile,expected]of[
  ['same',0,6,0,1,-503],['body-only',0,64,32,1,-503],['partial-out-after',63,6,64,1,-503],['partial-out-before',45,6,24,1,-503],
  ['adjacent-out-after',0,24,24,1,0],['adjacent-out-before',24,6,0,1,0],['profile-before-alias',0,6,0,0,-501],['alias-before-truncation',0,1,0,1,-503],['zero-span-no-alias',0,0,0,1,-502]]) {
  const m=ownModelMemory(elf),base=0x48000000,data=Buffer.from(Array.from({length:128},(_,i)=>(17*i+29)&255));m.map('own-alias-area',base,128,'rw',data);
  let reads=0;const read=m.read8.bind(m);m.read8=a=>{reads++;return read(a);};
  const r=invokeOwn(m,entry,[profile,base+input,n,base+out]);steps+=r.steps;check(r.result===expected,'Aliasstatus');check(reads===(expected?0:6),'Aliasfehler ohne Quellread');
  const want=Buffer.from(data);if(!expected)[1,data[input],data[input+1],data.readUInt32BE(input+2),6,n-6].forEach((v,i)=>want.writeUInt32BE(v,out+4*i));
  check(Buffer.from(m.readBytes(base,128)).equals(want),'Alle Alias-/Nachbarbytes');check(m.misalignedCount===0,'Aliasalignment');cases++;aliasCases.push({name,result:r.result,steps:r.steps});
 }
 return {cases,assertions,instruction_steps:steps,vectors:vectors.length,single_bit_vectors:48,exact_input_extents:true,read_bound_bytes:6,output_bytes:24,alias_cases:aliasCases,hardware_access:false};
}
