/* Hashgebundener lokaler Originalstream; kein Export/Installieren/Hardware. */
import fs from 'node:fs';
import {sha256} from './verify_preservation_3_301.mjs';
export const ORIGINAL_ARM_RECORD_SHA256='961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89';
const table=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i<<24;for(let bit=0;bit<8;bit++)c=((c<<1)^((c>>>31)?0x04c11db7:0))>>>0;table[i]=c;}
function crc(bytes){let c=0;for(const b of bytes)c=((c<<8)^table[(c>>>24)^b])>>>0;return c;}
export function loadOriginalARM(file) {
 const raw=fs.readFileSync(file);
 if(raw.length!==1176356||sha256(raw)!==ORIGINAL_ARM_RECORD_SHA256)throw Error('Unbekannter ARM-Recordstream');
 const memory=new Map();let at=256,records=0,payloads=0,payloadBytes=0,overlaps=0;
 while(at<raw.length) {
  if(raw.length-at<16)throw Error('Abgeschnittener Header');
  const address=raw.readUInt32LE(at+4),length=raw.readUInt32LE(at+8);
  if(crc(raw.subarray(at,at+12))!==raw.readUInt32BE(at+12))throw Error('Header-CRC');
  if(length>raw.length-at-16)throw Error('Abgeschnittene Payload');
  if(length) {
   if(length<4)throw Error('Positive Recordlaenge kleiner CRC');
   const data=raw.subarray(at+16,at+16+length-4);
   if(address+data.length>0x100000000||crc(data)!==raw.readUInt32BE(at+16+length-4))throw Error('Payloadadresse/CRC');
   for(let i=0;i<data.length;i++) {
    const a=address+i,old=memory.get(a);
    if(old!==undefined){if(old!==data[i])throw Error('Recordkonflikt');overlaps++;}
    else memory.set(a,data[i]);
   }
   payloadBytes+=data.length;payloads++;
  }
  at+=16+length;records++;
 }
 if(records!==4327||payloads!==4326||payloadBytes!==1089564||memory.size!==1089356||overlaps!==208)
  throw Error('Bekannter Recordumfang abweichend');
 function read(address,n) {
  if(!Number.isInteger(address)||!Number.isInteger(n)||n<0||address<0||address+n>0x100000000)throw Error('Lesebereich');
  const bytes=Buffer.alloc(n);
  for(let i=0;i<n;i++){const v=memory.get(address+i);if(v===undefined)throw Error('ARM-Sparsemap-Loch');bytes[i]=v;}
  return bytes;
 }
 return {read,word:a=>read(a,4).readUInt32LE(),source_sha256:ORIGINAL_ARM_RECORD_SHA256,
  summary:{records,payload_records:payloads,total_CRC_checks:records+payloads,payload_bytes:payloadBytes,
   unique_mapped_bytes:memory.size,identical_overlap_bytes:overlaps,exact_end:at===raw.length}};
}
