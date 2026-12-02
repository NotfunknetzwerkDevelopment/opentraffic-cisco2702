/* Nur gezielte Hostreaderpruefung mit vorhandenen echten C-Ausgabebytes. */
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {parsePcapngFrames,PcapngError,MAX_PCAPNG_BYTES,MAX_PCAPNG_FRAMES} from '../bridge/pcapng_frames.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
let assertions=0,rejections=0,positiveParses=0;
const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
function reject(input,code){let caught;try{parsePcapngFrames(input);}catch(e){caught=e;}
 check(caught instanceof PcapngError&&caught.code===code,'Expected '+code+', got '+caught?.message);rejections++;}
const reportPath='evidence/export-chain-final.3.333.json',report=JSON.parse(fs.readFileSync(path.join(ROOT,reportPath))),artifacts=[];
check(report.ok&&report.positives.length===7,'Seven successful C exportchain fixtures');
for(const[p,h]of Object.entries(report.source_sha256))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged C-chain source '+p);
for(const row of report.positives){
 const b=fs.readFileSync(path.join(ROOT,row.artifact));check(b.length===row.actual_PCAPNG_bytes&&sha256(b)===row.actual_PCAPNG_sha256,'Actual C artifact binding '+row.artifact);
 const f=parsePcapngFrames(b);positiveParses++;check(f.length===1,'One opaque C frame');
 check(f[0].mpdu.length===row.fixture_MPDU_bytes&&sha256(f[0].mpdu)===row.PCAPNG_payload_sha256&&sha256(f[0].mpdu)===row.fixture_MPDU_sha256,'Unchanged complete C payload');
 check(f[0].fcs_bits_declared===(row.fixture_with_FCS?32:0)&&f[0].section_index===0&&f[0].interface_id===0,'FCS declaration/section context');
 check(!('timestamp' in f[0])&&!('source' in f[0])&&!('RF' in f[0]),'No invented time or provenance');
 check(Object.isFrozen(f)&&Object.isFrozen(f[0]),'Stable frame list and metadata');artifacts.push({path:row.artifact,bytes:b.length,sha256:sha256(b),buffer:b,frame:f[0]});
}
const absent=artifacts.find(a=>a.frame.fcs_bits_declared===0),present=artifacts.find(a=>a.frame.fcs_bits_declared===32),base=absent.buffer;
const section=base.subarray(0,28),idb=base.subarray(28,60),spb=base.subarray(60);
function changed(at,value,kind='u8'){const b=Buffer.from(base);if(kind==='u32')b.writeUInt32LE(value,at);else if(kind==='u16')b.writeUInt16LE(value,at);else b[at]=value;return b;}
for(let n=0;n<base.length;n++)if(n!==60)reject(Buffer.from(base.subarray(0,n)),n<28?'short_section':n===28?'missing_interface':'truncated_block');

// Normativ gueltige zweite Byteordnung: alle definierten Zahlenfelder drehen.
function bigEndian(input){const b=Buffer.from(input);let at=0;while(at<b.length){const type=input.readUInt32LE(at),size=input.readUInt32LE(at+4);
 for(const offset of[at,at+4,at+size-4])b.writeUInt32BE(input.readUInt32LE(offset),offset);
 if(type===0x0a0d0d0a){b.writeUInt32BE(0x1a2b3c4d,at+8);b.writeUInt16BE(1,at+12);b.writeUInt16BE(0,at+14);}
 else if(type===1){for(const o of[8,10,16,18,24,26])b.writeUInt16BE(input.readUInt16LE(at+o),at+o);b.writeUInt32BE(input.readUInt32LE(at+12),at+12);}
 else b.writeUInt32BE(input.readUInt32LE(at+8),at+8);at+=size;}return b;}
const be=bigEndian(base),beFrames=parsePcapngFrames(be);positiveParses++;check(beFrames.length===1&&beFrames[0].mpdu.equals(absent.frame.mpdu),'Big-endian full packet');
const joined=parsePcapngFrames(Buffer.concat([base,present.buffer,be]));positiveParses++;
check(joined.length===3&&joined.map(f=>f.fcs_bits_declared).join(',')==='0,32,0'&&joined.map(f=>f.section_index).join(',')==='0,1,2','Multiple sections reset endian/FCS');
const multi=parsePcapngFrames(Buffer.concat([section,idb,spb,spb,spb]));positiveParses++;
check(multi.length===3&&multi.every(f=>f.mpdu.equals(absent.frame.mpdu)),'Multiple SPBs in one section');multi[0].mpdu[0]^=1;check(multi[1].mpdu[0]===absent.frame.mpdu[0],'Per-frame copies disjoint');
const headerOnly=parsePcapngFrames(base.subarray(0,60));positiveParses++;check(headerOnly.length===0,'Header-only stream is valid');
for(const[b,code]of[
 [changed(8,0),'byte_order_magic'],[changed(12,2,'u16'),'section_version'],[changed(14,1,'u16'),'section_version'],
 [changed(16,0,'u32'),'section_length'],[changed(4,0,'u32'),'block_length'],[changed(4,29,'u32'),'block_length'],
 [changed(4,0xfffffffc,'u32'),'truncated_block'],[changed(24,24,'u32'),'block_length_copy'],
 [Buffer.concat([idb,spb]),'section_required'],[Buffer.concat([section,spb]),'interface_required'],
 [Buffer.concat([section,section,idb]),'missing_interface'],[Buffer.concat([section,idb,idb]),'multiple_interfaces'],
 [changed(36,127,'u16'),'linktype'],[changed(38,1,'u16'),'linktype'],[changed(40,0,'u32'),'snaplen'],
 [changed(40,1,'u32'),'packet_length'],[changed(44,14,'u16'),'fcs_option'],[changed(46,2,'u16'),'fcs_option'],
 [changed(48,4),'fcs_bits'],[changed(49,1),'option_padding'],[changed(52,1,'u16'),'end_option'],
 [changed(54,1,'u16'),'end_option'],[changed(60,6,'u32'),'unsupported_block'],[changed(68,0,'u32'),'packet_length'],
 [changed(68,0xffffffff,'u32'),'packet_length'],[changed(68,absent.frame.mpdu.length-4,'u32'),'packet_block_length'],
 [Buffer.concat([base,Buffer.from([0])]),'truncated_block'],[changed(32,28,'u32'),'block_length_copy']
])reject(b,code);
const paddingCase=artifacts.find(a=>a.frame.mpdu.length%4),badPadding=Buffer.from(paddingCase.buffer);badPadding[72+paddingCase.frame.mpdu.length]=1;reject(badPadding,'packet_padding');
const badTrailer=Buffer.from(base);badTrailer.writeUInt32LE(4,badTrailer.length-4);reject(badTrailer,'block_length_copy');
const wrongEndian=Buffer.from(be);wrongEndian.writeUInt32LE(28,4);reject(wrongEndian,'truncated_block');
reject(Buffer.alloc(MAX_PCAPNG_BYTES+1),'file_limit');
const tiny=Buffer.from('0300000014000000010000004200000014000000','hex');
reject(Buffer.concat([base.subarray(0,60),...Array(MAX_PCAPNG_FRAMES+1).fill(tiny)]),'frame_limit');
const shortFCS=Buffer.concat([present.buffer.subarray(0,60),Buffer.from('030000001400000001000000aa00000014000000','hex')]);reject(shortFCS,'packet_length');
const tinyPacket=Buffer.from('030000001400000001000000aa00000014000000','hex');
reject(Buffer.concat([base.subarray(0,60),...Array(MAX_PCAPNG_FRAMES+1).fill(tinyPacket)]),'frame_limit');
reject(Buffer.alloc(MAX_PCAPNG_BYTES+1),'file_limit');

// Intrinsischer Import: eigene Hooks duerfen weder gelten noch laufen.
let hookCalls=0;const hooks=Buffer.from(base);
for(const key of['length','byteLength','buffer','valueOf','constructor','subarray','copy'])Object.defineProperty(hooks,key,{get(){hookCalls++;throw Error('hook '+key);}});
Object.defineProperty(hooks,Symbol.iterator,{get(){hookCalls++;throw Error('iterator');}});
check(parsePcapngFrames(hooks)[0].mpdu.equals(absent.frame.mpdu)&&hookCalls===0,'Hooks ignored');positiveParses++;
const invalid=Buffer.from(base);invalid[0]=0;Object.defineProperty(invalid,'valueOf',{value(){hookCalls++;return base;}});reject(invalid,'section_required');check(hookCalls===0,'No valueOf substitution');
const proxy=new Proxy(Buffer.from(base),{getPrototypeOf(){hookCalls++;throw Error('proxy prototype');}});reject(proxy,'buffer_required');check(hookCalls===0,'No Proxy trap');
const fake=Object.create(Buffer.prototype);reject(fake,'buffer_required');
const custom=Buffer.from(base);Object.setPrototypeOf(custom,new Proxy({}, {getPrototypeOf(){hookCalls++;throw Error('prototype chain');}}));reject(custom,'buffer_required');check(hookCalls===0,'No foreign prototype traversal');
reject(new Uint8Array(base),'buffer_required');
const shared=Buffer.from(new SharedArrayBuffer(base.length));Uint8Array.prototype.set.call(shared,base);Object.defineProperty(shared,'buffer',{value:new ArrayBuffer(base.length)});reject(shared,'shared_input');
const other=vm.runInNewContext('new SharedArrayBuffer('+base.length+')'),foreign=Buffer.from(other);reject(foreign,'shared_input');
const backing=new ArrayBuffer(base.length+5,{maxByteLength:base.length+20}),resizable=Buffer.from(backing,2,base.length);Uint8Array.prototype.set.call(resizable,base);
const captured=parsePcapngFrames(resizable);positiveParses++;backing.resize(0);check(captured[0].mpdu.equals(absent.frame.mpdu),'Returned bytes survive resized input');
const detached=new ArrayBuffer(base.length),detachedInput=Buffer.from(detached);structuredClone(detached,{transfer:[detached]});reject(detachedInput,'detached_input');
const guarded=Buffer.alloc(base.length+16,0x5c);base.copy(guarded,8);check(parsePcapngFrames(guarded.subarray(8,8+base.length))[0].mpdu.equals(absent.frame.mpdu),'Offset view exact import');positiveParses++;
const mutable=Buffer.from(base),copy=parsePcapngFrames(mutable);positiveParses++;mutable.fill(0);check(copy[0].mpdu.equals(absent.frame.mpdu),'Private snapshot survives caller mutation');

const cli=path.join(ROOT,'src/bridge/pcapng_frames.mjs');
const goodCLI=spawnSync(process.execPath,[cli,'--input',path.join(ROOT,absent.path)],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:30000});
check(goodCLI.status===0&&!goodCLI.stderr,'CLI success');const summary=JSON.parse(goodCLI.stdout);check(summary.frame_count===1&&summary.frames[0].sha256===sha256(absent.frame.mpdu)&&summary.frames[0].fcs_bits_declared===0&&!summary.timestamps_present&&!summary.network_access,'CLI opaque summary');
for(const file of['COM15','\\\\server\\share\\x.pcapng','file:///tmp/example.pcapng',path.join(ROOT,'missing-pcapng-file')]){
 const r=spawnSync(process.execPath,[cli,'--input',file],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:30000});check(r.status===1&&!r.stdout&&JSON.parse(r.stderr).ok===false,'CLI rejects device/nonlocal/missing file');}
console.log(JSON.stringify({ok:true,work_milestone:'3.333',component:'strict local PCAPNG opaque frame reader',assertions,rejections,positive_parses:positiveParses,
 actual_C_artifacts:artifacts.map(({path,bytes,sha256})=>({path,bytes,sha256})),export_chain_report_sha256:sha256(fs.readFileSync(path.join(ROOT,reportPath))),
 source_sha256:Object.fromEntries(['src/bridge/pcapng_frames.mjs','src/analysis/check_pcapng_frames_3_333.mjs'].map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
 CLI_cases:5,new_files_written_by_tests:false,old_C_selftests_reexecuted:false,hardware_access:false,network_access:false,RF_reception_proven:false}));
