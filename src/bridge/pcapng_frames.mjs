/* Enger Hostreader fuer eigene SHB/IDB105/SPB-Streams. Keine Capture-API. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {isSharedArrayBuffer,isUint8Array} from 'node:util/types';

export const MAX_PCAPNG_BYTES=16*1024*1024,MAX_PCAPNG_FRAMES=65536;
const slots=Object.getPrototypeOf(Uint8Array.prototype);
const backingOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'buffer').get);
const lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'length').get);
const setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const digest=b=>createHash('sha256').update(b).digest('hex');
export class PcapngError extends Error {
 constructor(code,offset=0){super(code);this.name='PcapngError';this.code=code;this.offset=offset;}
}
function fail(code,at=0){throw new PcapngError(code,at);}
function privateBytes(input){
 if(!isUint8Array(input)||Object.getPrototypeOf(input)!==Buffer.prototype)fail('buffer_required');
 let n;try{n=lengthOf(input);}catch{fail('buffer_required');}
 if(n>MAX_PCAPNG_BYTES)fail('file_limit');
 if(isSharedArrayBuffer(backingOf(input)))fail('shared_input');
 const b=Buffer.alloc(n);try{setBytes(b,input);}catch{fail('detached_input');}return b;
}
/* Eager und atomar gegen Parsefehler: erst nach Pruefung aller Blocks kommt
 * ein iterierbares Array eigener Framekopien zurueck. Ganze Eingabebytes
 * werden vor fremden Hooks kopiert; es gibt keine Options-/Callbackargumente.
 * Standard-Builtins werden als unveraendert vorausgesetzt. Jede Section
 * beginnt neu mit genau einem IDB105/FCS0oder32/SnapLen; keine Vermischung
 * von FCS-Kontexten. Kein Trunkieren, GN-/FCS-Filter oder Zeitstempelerfinden.
 * Deklarierte MPDU-/FCS-Felder belegen weder Ciscoformat, RF noch Herkunft.
 */
export function parsePcapngFrames(input){
 const b=privateBytes(input);if(b.length<28)fail('short_section');
 let at=0,section=-1,little=null,iface=null;const frames=[];
 const u16=o=>little?b.readUInt16LE(o):b.readUInt16BE(o);
 const u32=o=>little?b.readUInt32LE(o):b.readUInt32BE(o);
 while(at<b.length){
  if(b.length-at<12)fail('truncated_block',at);
  const isSection=b.readUInt32BE(at)===0x0a0d0d0a;
  if(isSection){
   if(section>=0&&!iface)fail('missing_interface',at);
   const bom=b.readUInt32LE(at+8);
   if(bom===0x1a2b3c4d)little=true;else if(bom===0x4d3c2b1a)little=false;else fail('byte_order_magic',at);
  }else if(little===null)fail('section_required',at);
  const size=u32(at+4);
  if(size<12||size%4)fail('block_length',at);
  if(size>b.length-at)fail('truncated_block',at);
  if(u32(at+size-4)!==size)fail('block_length_copy',at);
  const type=u32(at);
  if(isSection){
   if(size!==28)fail('section_profile',at);
   if(u16(at+12)!==1||u16(at+14)!==0)fail('section_version',at);
   if(u32(at+16)!==0xffffffff||u32(at+20)!==0xffffffff)fail('section_length',at);
   section++;iface=null;
  }else if(type===1){
   if(iface)fail('multiple_interfaces',at);
   if(size!==32)fail('interface_profile',at);
   if(u16(at+8)!==105||u16(at+10)!==0)fail('linktype',at);
   const snaplen=u32(at+12);if(!snaplen)fail('snaplen',at);
   if(u16(at+16)!==13||u16(at+18)!==1)fail('fcs_option',at);
   const fcs=b[at+20];if(fcs!==0&&fcs!==32)fail('fcs_bits',at);
   if(b[at+21]||b[at+22]||b[at+23])fail('option_padding',at);
   if(u16(at+24)!==0||u16(at+26)!==0)fail('end_option',at);
   iface={snaplen,fcs_bits_declared:fcs};
  }else if(type===3){
   if(!iface)fail('interface_required',at);
   if(size<20)fail('packet_length',at);
   const n=u32(at+8),padded=Math.ceil(n/4)*4;
   if(!n||n>iface.snaplen||(iface.fcs_bits_declared===32&&n<4))fail('packet_length',at);
   if(size!==16+padded)fail('packet_block_length',at);
   for(let i=n;i<padded;i++)if(b[at+12+i])fail('packet_padding',at);
   if(frames.length>=MAX_PCAPNG_FRAMES)fail('frame_limit',at);
   const mpdu=Buffer.alloc(n);setBytes(mpdu,b.subarray(at+12,at+12+n));
   frames.push(Object.freeze({mpdu,fcs_bits_declared:iface.fcs_bits_declared,section_index:section,interface_id:0}));
  }else fail('unsupported_block',at);
  at+=size;
 }
 if(!iface)fail('missing_interface',at);
 return Object.freeze(frames);
}

/* CLI liest ausschliesslich eine begrenzte lokale regulaere Datei; Ausgabe
 * immer stdout. Keine Sockets, Broker, Geraetedateien oder Ausgabe-Pfade. */
function readLocal(file){
 if(typeof file!=='string'||!file||file.includes('\0')||/^[\\/]{2}/.test(file)||
    (file.includes(':')&&(!/^[a-z]:[\\/]/i.test(file)||file.slice(2).includes(':'))))fail('local_file_required');
 const resolved=path.resolve(file);
 if([file,resolved].some(v=>v.split(/[\\/]/).some(p=>/^(?:CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[0-9¹²³]+|LPT[0-9¹²³]+)(?:\.|:|$)/i.test(p.replace(/[ .]+$/,'')))))fail('device_path');
 let fd;try{
  const info=fs.lstatSync(resolved);if(info.isSymbolicLink()||!info.isFile())fail('regular_file_required');
  if(info.size>MAX_PCAPNG_BYTES)fail('file_limit');
  fd=fs.openSync(resolved,'r');const first=fs.fstatSync(fd);
  if(!first.isFile()||first.size>MAX_PCAPNG_BYTES)fail('regular_file_required');
  const b=Buffer.alloc(first.size);let at=0;
  while(at<b.length){const n=fs.readSync(fd,b,at,b.length-at,null);if(!n)fail('file_changed');at+=n;}
  const last=fs.fstatSync(fd),extra=Buffer.alloc(1);
  if(fs.readSync(fd,extra,0,1,null)||first.size!==last.size||first.mtimeMs!==last.mtimeMs||first.ctimeMs!==last.ctimeMs)fail('file_changed');
  return b;
 }catch(e){if(e instanceof PcapngError)throw e;fail('file_read_failed');}finally{if(fd!==undefined)fs.closeSync(fd);}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2);if(args.length!==2||args[0]!=='--input')fail('usage_--input_local_pcapng');
  const bytes=readLocal(args[1]),frames=parsePcapngFrames(bytes);
  console.log(JSON.stringify({ok:true,file_bytes:bytes.length,file_sha256:digest(bytes),frame_count:frames.length,
   frames:frames.map(f=>({bytes:f.mpdu.length,sha256:digest(f.mpdu),fcs_bits_declared:f.fcs_bits_declared,section_index:f.section_index,interface_id:f.interface_id})),
   timestamps_present:false,hardware_access:false,network_access:false,RF_reception_proven:false}));
 }catch(e){console.error(JSON.stringify({ok:false,error:e instanceof PcapngError?e.code:'parse_failed',offset:e instanceof PcapngError?e.offset:null}));process.exitCode=1;}
}
