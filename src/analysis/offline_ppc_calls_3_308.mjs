/* Ausschließlich eigene, hashgebundene ELF-Artefakte im unveränderten RAM-Modell.
 * Kein allgemeiner ELF-Lader, keine Dienste/Hardware, keine native Ausführung.
 */
import fs from 'node:fs';
import {sha256} from './verify_preservation_3_301.mjs';
import {Memory,PPC32} from './ppc32_integer_model.mjs';
const artifacts={
 snapshot:{bytes:73804,sha256:'a2299a567e153d41b9cf6cdbe9020585639810a157351fb0cd41b31c950d0649',
  symbols:{nf_rx_snapshot_parse:0x40000000,nf_rx_snapshot_copy_prefix:0x4000035c}},
 'gn-shb':{bytes:82900,sha256:'e71eb10f6e5027a17a5a0d0ab0efccc4b14d26d08a1007f2ce3169213cd04ec4',
  symbols:{nf_its_g5_classify:0x40000000,nf_gn_shb_decode:0x40000380,nf_its_g5_shb_decode:0x40000604}}
};
export function loadOwnELF(file,suite,legacyReport) {
 const pin=artifacts[suite];if(!pin)throw Error('Unbekannte eigene ELF-Suite');
 const b=fs.readFileSync(file),hash=sha256(b);
 if(b.length!==pin.bytes||hash!==pin.sha256)throw Error('ELF weicht von eigenem 3.302-Artefakt ab');
 const prior=JSON.parse(fs.readFileSync(legacyReport)).results.find(r=>r.suite===suite);
 if(!prior||prior.ELF_sha256!==hash)throw Error('Historische ELF-Bindung fehlt');
 if(b.toString('hex',0,6)!=='7f454c460102'||b.readUInt16BE(18)!==20)throw Error('ELF32-BE/PowerPC erforderlich');
 const at=b.readUInt32BE(32),stride=b.readUInt16BE(46),count=b.readUInt16BE(48),sections=[];
 for(let i=0;i<count;i++) {
  const p=at+i*stride;sections.push({type:b.readUInt32BE(p+4),flags:b.readUInt32BE(p+8),base:b.readUInt32BE(p+12),
   offset:b.readUInt32BE(p+16),size:b.readUInt32BE(p+20),link:b.readUInt32BE(p+24),stride:b.readUInt32BE(p+36)});
 }
 const symbols=new Map();
 for(const s of sections.filter(s=>s.type===2)) {
  const str=sections[s.link],names=b.subarray(str.offset,str.offset+str.size);
  for(let p=s.offset;p<s.offset+s.size;p+=s.stride) {
   const start=b.readUInt32BE(p),end=names.indexOf(0,start);
   symbols.set(names.toString('utf8',start,end),b.readUInt32BE(p+4));
  }
 }
 for(const[name,address]of Object.entries(pin.symbols))if(symbols.get(name)!==address)throw Error('ELF-Symbol abweichend');
 return {suite,bytes:b.length,sha256:hash,symbols,sections:sections.filter(s=>(s.flags&2)&&s.size).map(s=>({...s,data:s.type===8?null:b.subarray(s.offset,s.offset+s.size)}))};
}
export function ownModelMemory(elf) {
 const m=new Memory();elf.sections.forEach((s,i)=>m.map('own-ELF-'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
 m.map('synthetic-stack',0x44000000,0x10000,'rw');return m;
}
export function invokeOwn(m,address,args,budget=100000) {
 const c=new PPC32(m),SP=0x4400ff00,RET=0x0a0025b4,kept=[2,...Array.from({length:19},(_,i)=>i+13)];
 kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const values=kept.map(r=>c.r[r]);
 c.r[1]=SP;c.pc=address;c.lr=RET;c.cr=0x5a5a5a5a;args.forEach((v,i)=>c.r[3+i]=v);
 while(c.pc!==RET){if(c.steps>=budget)throw Error('Eigenes PPC-Aufrufbudget');c.step();}
 if(c.r[1]!==SP||kept.some((r,i)=>c.r[r]!==values[i])||(c.cr&0x00fff000)!==(0x5a5a5a5a&0x00fff000)||m.misalignedCount)
  throw Error('ABI-/Alignmentabweichung im eigenen C-Modellaufruf');
 return {result:c.r[3]|0,steps:c.steps,SP_restored:true,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:m.misalignedCount};
}
