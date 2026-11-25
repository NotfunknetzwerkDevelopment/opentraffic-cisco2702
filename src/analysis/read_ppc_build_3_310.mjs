/* Nur eigene explizit hashgebundene Build-ELFs, niemals native Ausführung. */
import fs from 'node:fs';
import {sha256} from './verify_preservation_3_301.mjs';
export function readPPCBuild(file,expectedSHA) {
 const b=fs.readFileSync(file);if(!expectedSHA||sha256(b)!==expectedSHA)throw Error('PPC-Buildhash abweichend');
 if(b.toString('hex',0,6)!=='7f454c460102'||b.readUInt16BE(18)!==20)throw Error('ELF32-BE/PowerPC erforderlich');
 const at=b.readUInt32BE(32),stride=b.readUInt16BE(46),count=b.readUInt16BE(48),sections=[];
 for(let i=0;i<count;i++) {
  const p=at+i*stride;sections.push({type:b.readUInt32BE(p+4),flags:b.readUInt32BE(p+8),base:b.readUInt32BE(p+12),
   offset:b.readUInt32BE(p+16),size:b.readUInt32BE(p+20),link:b.readUInt32BE(p+24),stride:b.readUInt32BE(p+36)});
 }
 const symbols=new Map(),undefinedSymbols=[];
 for(const s of sections.filter(s=>s.type===2)) {
  const str=sections[s.link],names=b.subarray(str.offset,str.offset+str.size);
  for(let p=s.offset;p<s.offset+s.size;p+=s.stride) {
   const start=b.readUInt32BE(p),end=names.indexOf(0,start),name=names.toString('utf8',start,end);
   if(name&&!b.readUInt16BE(p+14))undefinedSymbols.push(name);
   symbols.set(name,b.readUInt32BE(p+4));
  }
 }
 if(undefinedSymbols.length)throw Error('Ungebundene ELF-Symbole: '+undefinedSymbols.join(','));
 return {sha256:expectedSHA,bytes:b.length,entry:b.readUInt32BE(24),symbols,undefinedSymbols,
  sections:sections.filter(s=>(s.flags&2)&&s.size).map(s=>({...s,data:s.type===8?null:b.subarray(s.offset,s.offset+s.size)}))};
}
