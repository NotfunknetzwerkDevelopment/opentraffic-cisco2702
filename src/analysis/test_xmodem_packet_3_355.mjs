/* Portabler reiner Test: eigene353Bytes undSynthetik, kein Serial/Transfer. */
import fs from 'node:fs';import path from 'node:path';import{createHash}from'node:crypto';
import{crc16Xmodem,encodeXmodem128}from'./xmodem_packet_3_355.mjs';
if(process.argv.length!==2)throw new TypeError('No arguments or output files');
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const imagePath='firmware/notfunk-pipeline-diag-3.353.mzip',image=fs.readFileSync(path.join(ROOT,imagePath)),imageHash=sha(image);
if(image.length!==20480||imageHash!=='dcce8cd98821f7a98ebf4454f18d5b4d0224f625286fd85b7a006b65c2c81975')throw Error('Pinned OWN353image required');
let assertions=0,packets=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
const table=Array.from({length:256},(_,value)=>{let c=value<<8;for(let i=0;i<8;i++)c=((c<<1)^((c&0x8000)?0x1021:0))&65535;return c;});
const oracle=bytes=>{let c=0;for(const value of bytes)c=((c<<8)^table[((c>>>8)^value)&255])&65535;return c;};
function packet(bytes,seq,mode){const before=Buffer.from(bytes),p=encodeXmodem128(bytes,seq,mode);packets++;
 check(p instanceof Uint8Array&&p.length===(mode==='crc16'?133:132),'new exact packet type/size');check(p[0]===1&&p[1]===seq&&p[2]===255-seq,'SOH/sequence/complement');
 check(Buffer.from(p.subarray(3,131)).equals(before)&&Buffer.from(bytes).equals(before),'exact payload/inputunchanged');
 if(mode==='crc16')check((p[131]<<8|p[132])===oracle(before),'CRC-onlypayload, bigEndian');else check(p[131]===before.reduce((s,v)=>s+v,0)%256,'checksum8');return p;
}
check(crc16Xmodem(Buffer.from('123456789'))===0x31c3&&oracle(Buffer.from('123456789'))===0x31c3,'canonical XMODEM vector');
check(crc16Xmodem(new Uint8Array())===0,'empty helperCRC');
for(const value of[0,255])for(const seq of[1,160,255])for(const mode of['crc16','checksum8'])packet(Buffer.alloc(128,value),seq,mode);
for(const mode of['crc16','checksum8'])for(let i=0;i<160;i++)packet(image.subarray(i*128,(i+1)*128),i+1,mode);
const own=Buffer.from(Array.from({length:128},(_,i)=>i)),first=packet(own,1,'crc16'),second=packet(own,255,'crc16');
check(first[131]===second[131]&&first[132]===second[132],'sequence excluded fromCRC');const preserved=Buffer.from(first);own.fill(0xff);check(Buffer.from(first).equals(preserved),'snapshot survives inputmutation');second.fill(0);check(Buffer.from(first).equals(preserved),'calls do notalias');first[3]^=0xff;check(own[0]===255,'returnedmutation cannot change input');
const rejection=fn=>{let failed=false;try{fn();}catch{failed=true;}check(failed,'invalid argument rejected');};
for(const seq of[0,256,-1,1.5,NaN,Infinity,'1',1n,undefined])rejection(()=>encodeXmodem128(Buffer.alloc(128),seq,'crc16'));
for(const mode of[undefined,null,'crc','CRC16',0x43,0x15,{},''])rejection(()=>encodeXmodem128(Buffer.alloc(128),1,mode));
for(const n of[0,1,127,129,65536])rejection(()=>encodeXmodem128(new Uint8Array(n),1,'crc16'));
rejection(()=>crc16Xmodem(new Uint8Array(129)));
for(const value of[null,undefined,[1,2],{length:128},new DataView(new ArrayBuffer(128)),new Uint16Array(64),new Proxy(new Uint8Array(128),{}),new Uint8Array(new SharedArrayBuffer(128))]){rejection(()=>encodeXmodem128(value,1,'crc16'));rejection(()=>crc16Xmodem(value));}
const detached=new Uint8Array(128);structuredClone(detached.buffer,{transfer:[detached.buffer]});rejection(()=>encodeXmodem128(detached,1,'crc16'));rejection(()=>crc16Xmodem(detached));
let touches=0;class OwnBytes extends Uint8Array{static get[Symbol.species](){touches++;throw Error('species');}}const tricky=new OwnBytes(128);Object.defineProperty(tricky,'byteLength',{get(){touches++;throw Error('getter');}});Object.defineProperty(tricky,Symbol.iterator,{get(){touches++;throw Error('iterator');}});encodeXmodem128(tricky,1,'crc16');crc16Xmodem(tricky);check(touches===0,'input getters/Species/iterator notcalled');
const wrap=Buffer.alloc(130,0x80);packet(wrap.subarray(1,129),160,'crc16');check(wrap[0]===0x80&&wrap[129]===0x80,'subarray sourceguards');
check(sha(fs.readFileSync(path.join(ROOT,imagePath)))===imageHash,'own353image byte-identical');
console.log(JSON.stringify({ok:true,assertions,packets,own_image_blocks:160,own_image_bytes:20480,crc_check:12739}));
