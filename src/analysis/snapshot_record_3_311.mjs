/* Eigenes OTSH-Dateiformat, keine Cisco-/pcap-/Capture-ABI und keine Hardware. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
export const HEADER_BYTES=48,MAX_SNAPSHOT_BYTES=65536,MAX_RECORD_BYTES=HEADER_BYTES+MAX_SNAPSHOT_BYTES,MAX_MODEL_STEPS=10000000;
export const ELF_SHA256='ea0b2005119c7f271ab39af716373fe29e0d30678e86c35bd968c6cbb5b6803a',ELF_BYTES=83060;
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const VERIFIED_ELFS=new WeakMap();
export class ReplayError extends Error {
 constructor(stage,code,status=null){super(code);this.name='ReplayError';this.stage=stage;this.code=code;this.c_status=status;}
}
export function localPath(file) {
 if(typeof file!=='string'||!file||file.includes('\0')||/^[\\/]{2}/.test(file)||
  (file.includes(':')&&(!/^[a-z]:[\\/]/i.test(file)||file.slice(2).includes(':'))))throw new ReplayError('io','local_regular_path_required');
 const resolved=path.resolve(file);
 if([file,resolved].some(value=>value.split(/[\\/]/).some(p=>/^(?:CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[0-9¹²³]+|LPT[0-9¹²³]+)(?:\.|:|$)/i.test(p.replace(/[ .]+$/,'')))))
  throw new ReplayError('io','device_path_rejected');
 return resolved;
}
export function repositoryFilePath(file) {
 const input=localPath(file),relative=path.relative(ROOT,input);
 if(!relative||relative.startsWith('..')||path.isAbsolute(relative))throw new ReplayError('io','input_in_repository_required');
 let cursor=ROOT;
 try {
  for(const segment of relative.split(path.sep).slice(0,-1)) {
   cursor=path.join(cursor,segment);const info=fs.lstatSync(cursor);
   if(info.isSymbolicLink())throw new ReplayError('io','symlink_rejected');
   if(!info.isDirectory())throw new ReplayError('io','path_parent_required');
  }
  const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(path.dirname(input)));
  if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw new ReplayError('io','input_in_repository_required');
  return input;
 }catch(e){if(e instanceof ReplayError)throw e;throw new ReplayError('io','path_parent_required');}
}
export function readBoundedLocal(file,limit) {
 const input=localPath(file);let fd;
 try {
  if(!Number.isSafeInteger(limit)||limit<0||limit>ELF_BYTES)throw new ReplayError('io','read_limit');
  repositoryFilePath(input);const first=fs.lstatSync(input);if(first.isSymbolicLink())throw new ReplayError('io','symlink_rejected');
  if(!first.isFile())throw new ReplayError('io','regular_file_required');
  const resolved=localPath(fs.realpathSync(input));
  const physical=path.relative(fs.realpathSync(ROOT),resolved);if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw new ReplayError('io','input_in_repository_required');
  if(first.size>limit)throw new ReplayError('io','file_limit_exceeded');
  fd=fs.openSync(resolved,'r');const initial=fs.fstatSync(fd);
  if(!initial.isFile()||initial.size>limit)throw new ReplayError('io','file_limit_exceeded');
  const b=Buffer.alloc(initial.size);let at=0;
  while(at<b.length){const n=fs.readSync(fd,b,at,b.length-at,null);if(!n)throw new ReplayError('io','file_changed_during_read');at+=n;}
  const extra=Buffer.alloc(1),last=fs.fstatSync(fd);
  if(fs.readSync(fd,extra,0,1,null)!==0||last.size!==initial.size||last.mtimeMs!==initial.mtimeMs)
   throw new ReplayError('io','file_changed_during_read');
  return b;
 } catch(e) {if(e instanceof ReplayError)throw e;throw new ReplayError('io','file_read_failed');}
 finally {if(fd!==undefined)fs.closeSync(fd);}
}
export function parseRecord(input) {
 if(!Buffer.isBuffer(input))throw new ReplayError('record','buffer_required');
 if(input.length<HEADER_BYTES)throw new ReplayError('record','short_header');
 if(input.length>MAX_RECORD_BYTES)throw new ReplayError('record','record_limit_exceeded');
 if(typeof SharedArrayBuffer!=='undefined'&&input.buffer instanceof SharedArrayBuffer)throw new ReplayError('record','shared_input_rejected');
 const b=Buffer.from(input);
 if(b.readUInt32BE(0)!==0x4f545348)throw new ReplayError('record','magic');
 if(b.readUInt16LE(4)!==1)throw new ReplayError('record','version');
 if(b.readUInt16LE(6)!==HEADER_BYTES)throw new ReplayError('record','header_bytes');
 if(b.readUInt32LE(8)!==0x8006)throw new ReplayError('record','profile');
 if(b.readUInt32LE(12)!==1)throw new ReplayError('record','payload_kind');
 const format=b.readUInt32LE(16);if(![1,2].includes(format))throw new ReplayError('record','input_format');
 const n=b.readUInt32LE(32);if(!n||n>MAX_SNAPSHOT_BYTES)throw new ReplayError('record','snapshot_limit');
 if(n!==b.length-HEADER_BYTES)throw new ReplayError('record','exact_length');
 const source=b.readUInt32LE(36);if(![1,2].includes(source))throw new ReplayError('record','source_kind');
 if(b.readUInt32LE(40)||b.readUInt32LE(44))throw new ReplayError('record','reserved');
 return {record_sha256:sha256(b),format,cpu_base:b.readUInt32LE(20),source_kind_declared:source===1?'synthetic':'unverified',
  before:Buffer.from(b.subarray(24,28)),after:Buffer.from(b.subarray(28,32)),snapshot:Buffer.from(b.subarray(HEADER_BYTES))};
}
export function loadReplayELF(file) {
 const b=readBoundedLocal(file,ELF_BYTES);
 if(b.length!==ELF_BYTES||sha256(b)!==ELF_SHA256)throw new ReplayError('artifact','ELF_hash');
 // Nur dieses eigene bekannte ELF wird aus dem bereits begrenzten Buffer gelesen.
 if(b.toString('hex',0,6)!=='7f454c460102'||b.readUInt16BE(18)!==20)throw new ReplayError('artifact','ELF_arch');
 const at=b.readUInt32BE(32),stride=b.readUInt16BE(46),count=b.readUInt16BE(48),sections=[],symbols=new Map();
 for(let i=0;i<count;i++){const p=at+i*stride;sections.push({type:b.readUInt32BE(p+4),flags:b.readUInt32BE(p+8),base:b.readUInt32BE(p+12),
  offset:b.readUInt32BE(p+16),size:b.readUInt32BE(p+20),link:b.readUInt32BE(p+24),stride:b.readUInt32BE(p+36)});}
 for(const s of sections.filter(s=>s.type===2)){const str=sections[s.link],names=b.subarray(str.offset,str.offset+str.size);
  for(let p=s.offset;p<s.offset+s.size;p+=s.stride){const start=b.readUInt32BE(p),end=names.indexOf(0,start);symbols.set(names.toString('utf8',start,end),b.readUInt32BE(p+4));}}
 if(symbols.get('nf_snapshot_shb_decode')!==0x40000f30)throw new ReplayError('artifact','ELF_symbol');
 const handle=Object.freeze({sha256:ELF_SHA256,bytes:ELF_BYTES});
 VERIFIED_ELFS.set(handle,{symbols,sections:sections.filter(s=>(s.flags&2)&&s.size).map(s=>({...s,data:s.type===8?null:b.subarray(s.offset,s.offset+s.size)}))});
 return handle;
}
export function replayRecord(input,elf,options={}) {
 const record=parseRecord(input),budget=options.stepBudget??MAX_MODEL_STEPS;
 const verified=VERIFIED_ELFS.get(elf);if(!verified)throw new ReplayError('artifact','unverified_ELF');
 if(!Number.isInteger(budget)||budget<1||budget>MAX_MODEL_STEPS)throw new ReplayError('model','budget_limit');
 const m=ownModelMemory(verified),DATA=0x46000001,S=0x47000000,REQ=0x48000000,T0=0x49000000,T1=T0+16,SCRATCH=0x4a000000,OUT=0x4b000000;
 m.map('immutable-record-snapshot',DATA,record.snapshot.length,'r',record.snapshot);
 const s=Buffer.alloc(12);[DATA,record.snapshot.length,record.cpu_base].forEach((v,i)=>s.writeUInt32BE(v,4*i));m.map('immutable-snapshot-structure',S,12,'r',s);
 m.map('immutable-before',T0,4,'r',record.before);m.map('immutable-after',T1,4,'r',record.after);
 const request=Buffer.alloc(32);[0x8006,1,record.format,T0,T1,S,SCRATCH,record.snapshot.length].forEach((v,i)=>request.writeUInt32BE(v,4*i));
 m.map('immutable-request',REQ,32,'r',request);m.map('own-scratch',SCRATCH,record.snapshot.length,'rw',Buffer.alloc(record.snapshot.length,0xa5));
 m.map('fresh-result',OUT,128,'rw',Buffer.alloc(128,0xa5));
 let invoked;try{invoked=invokeOwn(m,verified.symbols.get('nf_snapshot_shb_decode'),[REQ,OUT],budget);}
 catch(e){throw new ReplayError('model',e.message==='Eigenes PPC-Aufrufbudget'?'step_budget_exceeded':'execution_failed');}
 if(invoked.result!==0)throw new ReplayError('decode','C_rejected',invoked.result);
 const w=Array.from({length:32},(_,i)=>m.read32(OUT+4*i)),payload=w[5],app=w[31],n=w[30];
 if(payload>record.snapshot.length||app>payload||n>payload-app||w[10]>payload||w[29]>payload-w[10]||w[10]+w[29]!==app||
  w[4]>record.snapshot.length||payload>record.snapshot.length-w[4]||![1,2].includes(w[21])||
  w[7]!==record.format||w[14]!==Number(record.format===1))throw new ReplayError('model','result_bounds');
 const appBytes=Buffer.from(m.readBytes(SCRATCH+app,n));
 return {ok:true,record_format:'OTSH',record_version:1,decoder_milestone:'3.310',tool_milestone:'3.311',
  record_sha256:record.record_sha256,decoder_ELF_sha256:ELF_SHA256,source_kind_declared:record.source_kind_declared,source_kind_verified:false,
  MPDU_format_declared:record.format===1?'with_fcs':'without_fcs',software_fcs_verified:w[14]===1,
  snapshot:{bytes:record.snapshot.length,cpu_base:record.cpu_base,buffer_offset:w[2],wire_length:w[3],payload_offset:w[4],payload_length:payload},
  link:{frame_control:w[8],mac_header_bytes:w[9],network_offset:w[10],network_bytes:w[11],ether_type:w[12],qos_tid:w[13]===16?null:w[13]},
  gn:{version:w[15],lifetime_ms_decoded:w[16],transport:w[21]===1?'btp-a':'btp-b',destination_port:w[26],
   source_port:w[21]===1?w[27]:null,destination_port_info:w[21]===2?w[28]:null},
  application:{bytes:n,offset_mpdu:app,offset_snapshot:w[4]+app,sha256:sha256(appBytes)},
  model_instruction_steps:invoked.steps,model_step_limit:budget,hardware_provenance_verified:false,live_ownership_verified:false};
}
