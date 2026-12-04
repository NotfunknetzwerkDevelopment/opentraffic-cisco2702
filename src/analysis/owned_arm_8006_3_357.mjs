/* Eigene explizit deklarierte ARM-ELF-Datei -> restricted357-8006 + Daten-C.
 * Reine Byteverarbeitung, KEIN Loader/ARMstart/IO/Signatur-/RF-Nachweis.
 * ELF32LE/ARM/EXEC/EABI5; entry0; file-backed nichtueberlappende LOADs,
 * paddr==vaddr, kein BSS/Reloc/Dynamic/TLS/WX/Thumbentry/Stackallocation.
 * GNU_STACK(RW) bleibt ignorierte ELFmetadata, keine geladene Nullspanne.
 * Vollstaendige Sektionstabelle und Symbolaudit sind Pflicht in diesem Profil.
 * Datenchunk nur252(default) oder508; alle Bytes bleiben exakt erhalten.
 * Sonderrest12 wird ohne Padding umgeteilt, niemals als verbotener Body16.
 * ownInput:true ist eine Aufrufererklaerung, KEINE Herkunftsauthentisierung.
 * Standardintrinsics unveraendert; realUint8Array/Buffer, keineSAB/Proxy/Getter.
 */
import {types} from 'node:util';
import {createHash} from 'node:crypto';
export const MAX_OWN_ELF_BYTES=4*1024*1024;
const proto=Object.getPrototypeOf(Uint8Array.prototype);
const lengthOf=Object.getOwnPropertyDescriptor(proto,'byteLength').get;
const backing=Object.getOwnPropertyDescriptor(proto,'buffer').get;
const set=Uint8Array.prototype.set;
const sha=b=>createHash('sha256').update(b).digest('hex');
export class OwnedArm8006Error extends Error{constructor(code){super(code);this.name='OwnedArm8006Error';this.code=code;}}
const fail=code=>{throw new OwnedArm8006Error(code)};
function options(o){
 if(!o||typeof o!=='object'||types.isProxy(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail('options');
 const d=Object.getOwnPropertyDescriptors(o),keys=Reflect.ownKeys(d);
 if(keys.some(k=>typeof k!=='string'||!['ownInput','dataBytesPerRecord'].includes(k)||!Object.hasOwn(d[k],'value')))fail('options');
 if(d.ownInput?.value!==true)fail('explicit_own_input_required');
 const n=d.dataBytesPerRecord?.value??252;if(n!==252&&n!==508)fail('chunk_profile');return n;
}
function snapshot(input){
 if(!types.isUint8Array(input))fail('real_uint8_required');
 if(types.isSharedArrayBuffer(backing.call(input)))fail('shared_input');
 const n=lengthOf.call(input);if(n>MAX_OWN_ELF_BYTES)fail('elf_budget');
 const b=new Uint8Array(n);try{set.call(b,input)}catch{fail('detached_input')}return b;
}
/* CRC32 nonreflected poly04C11DB7, init0/xorout0; bounded helper. */
export function crcOwned8006(bytes){const b=snapshot(bytes);return crc(b,0,b.length)}
function crc(b,at,n){let c=0;for(let i=0;i<n;i++){c^=b[at+i]<<24;for(let j=0;j<8;j++)c=((c<<1)^((c&0x80000000)?0x04c11db7:0))>>>0}return c>>>0}
function readElf(b){
 const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
 const span=(at,n)=>Number.isSafeInteger(at)&&Number.isSafeInteger(n)&&at>=0&&n>=0&&at<=b.length&&n<=b.length-at;
 const need=(at,n)=>{if(!span(at,n))fail('elf_file_span')};
 need(0,52);const u16=at=>view.getUint16(at,true),u32=at=>view.getUint32(at,true);
 if(b[0]!==127||b[1]!==69||b[2]!==76||b[3]!==70||b[4]!==1||b[5]!==1||b[6]!==1)fail('elf32le_required');
 if(b[7]||b[8]||b.subarray(9,16).some(x=>x))fail('elf_ident_profile');
 if(u16(16)!==2||u16(18)!==40||u32(20)!==1||u16(40)!==52)fail('arm_exec_required');
 if(u32(24)!==0)fail('entry_zero_required');
 if(![0x05000000,0x05000200].includes(u32(36)))fail('eabi5_soft_profile');
 const phoff=u32(28),phsize=u16(42),phnum=u16(44),shoff=u32(32),shsize=u16(46),shnum=u16(48),shnames=u16(50);
 if(phnum<1||phnum>64||phsize!==32||phoff<52)fail('program_header_profile');need(phoff,32*phnum);
 if(shnum<1||shnum>128||shsize!==40||shoff<52||shnames>=shnum)fail('section_header_profile');need(shoff,40*shnum);
 const loads=[];let stackMetadata=0,total=0;
 for(let i=0;i<phnum;i++){
  const p=phoff+32*i,type=u32(p),off=u32(p+4),va=u32(p+8),pa=u32(p+12),files=u32(p+16),mem=u32(p+20),flags=u32(p+24),align=u32(p+28);
  if(type===0){if(files||mem)fail('null_segment_data');continue}
  if(type===0x6474e551){if(files||off||va||pa||flags!==6||stackMetadata++)fail('gnu_stack_profile');continue}
  if(type!==1)fail('unsupported_program_type');
  if(!files||files!==mem)fail('file_backed_load_required');need(off,files);
  if(pa!==va||va>=0x40000||mem>0x40000-va)fail('load_target_span');
  if(files%4||va%4)fail('word_load_span');
  if((flags&~7)||!(flags&4)||(flags&3)===3)fail('load_permissions');
  if(align>65536||(align>1&&((align&(align-1))||off%align!==va%align)))fail('load_alignment');
  for(const r of loads){if(va<r.target+r.bytes&&r.target<va+mem)fail('load_target_overlap');if(off<r.offset+r.bytes&&r.offset<off+files)fail('load_file_overlap')}
  loads.push({offset:off,target:va,bytes:files,flags});total+=files;
 }
 if(!loads.length||loads.length>31||total>15748||!loads.some(r=>r.target===0&&(r.flags&1)))fail('load_profile');
 const sections=[];for(let i=0;i<shnum;i++){
  const p=shoff+40*i,s={type:u32(p+4),flags:u32(p+8),target:u32(p+12),offset:u32(p+16),bytes:u32(p+20),link:u32(p+24),stride:u32(p+36)};
  if(s.type!==8)need(s.offset,s.bytes);
  if([4,6,9,11].includes(s.type))fail('reloc_dynamic_symbols_forbidden');
  if(s.flags&2){
   if(s.type!==1||!s.bytes||(s.flags&~7))fail('allocated_section_profile');
   const r=loads.find(r=>s.target>=r.target&&s.bytes<=r.bytes-(s.target-r.target)&&s.offset===r.offset+s.target-r.target);
   if(!r||((s.flags&4)&&!(r.flags&1))||((s.flags&1)&&!(r.flags&2)))fail('section_load_mapping');
  }
  sections.push(s);
 }
 if(sections[0].type!==0||!sections.some(s=>(s.flags&6)===6&&s.target===0&&s.bytes))fail('entry_exec_section_required');
 let symbols=0,symbolTables=0,namedDefinitions=0;
 for(const s of sections.filter(s=>s.type===2)){
  symbolTables++;
  if(s.stride!==16||s.bytes%16||s.bytes/16>4096||s.link>=sections.length||sections[s.link].type!==3)fail('symbol_table_profile');
  const names=sections[s.link];
  for(let at=s.offset,index=0;at<s.offset+s.bytes;at+=16,index++){
   const name=u32(at),value=u32(at+4),kind=b[at+12]&15,idx=u16(at+14);if(++symbols>4096)fail('symbol_budget');
   if(!index&&b.subarray(at,at+16).some(x=>x))fail('null_symbol_profile');
   if(name>=names.bytes)fail('symbol_name_span');
   let end=name;while(end<names.bytes&&end-name<=128&&b[names.offset+end])end++;
   if(end-name>128)fail('symbol_name_budget');if(end===names.bytes)fail('symbol_name_span');
   if(!idx&&index)fail('undefined_symbol');if(idx===0xfff2)fail('common_symbol');
   if(idx>=0xff00&&idx!==0xfff1)fail('reserved_symbol_section');
   if(idx&&idx<0xff00&&idx>=sections.length)fail('symbol_section_span');
   if(idx&&idx<sections.length&&end>name)namedDefinitions++;
   if(kind===13||(kind===2&&(value&1)))fail('thumb_function_profile');
   if(b[names.offset+name]===36&&b[names.offset+name+1]===116&&(end-name===2||b[names.offset+name+2]===46))fail('thumb_mapping_profile');
  }
 }
 if(!symbolTables||!namedDefinitions)fail('defined_symbol_audit_required');
 loads.sort((a,b)=>a.target-b.target);return{loads,payloadBytes:total,entry:0,flags:u32(36),symbols,ignored_GNU_STACK:stackMetadata===1};
}
function chunksFor(loads,maximum){
 const chunks=[];
 for(const r of loads){
  const part=[];let at=0,left=r.bytes;
  while(left>maximum){part.push({offset:r.offset+at,target:r.target+at,bytes:maximum});at+=maximum;left-=maximum}
  if(left===12){
   if(part.length){const previous=part.at(-1);previous.bytes-=4;at-=4;left+=4}
   else{part.push({offset:r.offset,target:r.target,bytes:4});at=4;left=8}
  }
  if(left)part.push({offset:r.offset+at,target:r.target+at,bytes:left});
  for(const p of part)if(!p.bytes||p.bytes%4||p.bytes>maximum||p.bytes+4===16||p.target>=0x40000||p.bytes>0x40000-p.target)fail('chunk_profile_internal');
  chunks.push(...part);
 }
 if(!chunks.length||chunks.length>31)fail('record_budget');return chunks;
}
function dataUnit(b){
 const header='#ifndef NOTFUNK_OWNED_ARM_8006_357_DATA_H\n#define NOTFUNK_OWNED_ARM_8006_357_DATA_H\n#include <stdint.h>\nextern const uint8_t nf_owned_arm_8006_357[];\nextern const uint32_t nf_owned_arm_8006_357_bytes;\n#endif\n';
 let source='/* Explicitly declared OWN input bytes. Data ONLY; no main/upload/start. */\n#include "owned_arm_8006_357.h"\nconst uint8_t nf_owned_arm_8006_357[]={\n';
 for(let at=0;at<b.length;at+=24)source+=' '+Array.from(b.subarray(at,at+24)).join(',')+(at+24<b.length?',':'')+'\n';
 source+='};\nconst uint32_t nf_owned_arm_8006_357_bytes='+b.length+'u;\n';return{cSource:source,hSource:header};
}
export function packOwnedArmElf357(input,config){
 const chunkBytes=options(config),b=snapshot(input),elf=readElf(b),chunks=chunksFor(elf.loads,chunkBytes);
 const total=256+16*(chunks.length+1)+chunks.reduce((n,c)=>n+c.bytes+4,0);
 if(total>16640)fail('container_budget');
 const out=new Uint8Array(total),view=new DataView(out.buffer),records=[];let at=256;
 const le=(p,n)=>view.setUint32(p,n,true),be=(p,n)=>view.setUint32(p,n,false);
 const magic='Aironet Wireless';for(let i=0;i<magic.length;i++)out[i]=magic.charCodeAt(i);le(0x8c,0x8006);
 for(const c of chunks){
  const n=c.bytes+4;le(at,1);le(at+4,c.target);le(at+8,n);be(at+12,crc(out,at,12));
  set.call(out,b.subarray(c.offset,c.offset+c.bytes),at+16);be(at+16+c.bytes,crc(out,at+16,c.bytes));
  records.push(Object.freeze({source_offset:c.offset,target:c.target,data_bytes:c.bytes,body_bytes:n,container_offset:at}));at+=16+n;
 }
 le(at,4);le(at+4,0);le(at+8,0);be(at+12,crc(out,at,12));
 const payloadHash=createHash('sha256');for(const r of elf.loads)payloadHash.update(b.subarray(r.offset,r.offset+r.bytes));
 const metadata=Object.freeze({schema:'notfunk.owned-arm-8006.3.357',own_input_declared:true,input_sha256:sha(b),input_bytes:b.length,ELF_entry:0,ELF_flags:elf.flags,load_count:elf.loads.length,symbol_count:elf.symbols,ignored_GNU_STACK:elf.ignored_GNU_STACK,payload_bytes:elf.payloadBytes,payload_sha256:payloadHash.digest('hex'),payload_hash_convention:'Concatenated file-backed bytes in target order; gaps omitted, not a padded target-memory image.',data_bytes_per_record:chunkBytes,selected_records:records.length+1,logical_blocks:2*records.length+1,container_bytes:total,container_sha256:sha(out),records:Object.freeze(records),terminal_offset:at,source_semantics_verified:false,hardware:false,ARM_executed:false,upload_mode_0xA5_written:false,MZIP_created:false});
 return Object.freeze({container:out,...dataUnit(out),metadata});
}
