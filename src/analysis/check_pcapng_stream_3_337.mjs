/* Inkrementeller Hostdecoder, nur Dateien/Buffer/Timer; keine Live-Sockets. */
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';import {parsePcapngFrames} from '../bridge/pcapng_frames.mjs';
import {PcapngStream,PcapngStreamError,MAX_STREAM_CHUNK_BYTES,MAX_STREAM_BLOCK_BYTES} from '../bridge/pcapng_stream.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[output]=process.argv.slice(2);
if(process.argv.length!==3||!output)throw Error('NEUER_EVIDENCE_BELEG_ODER_- erforderlich');
const reportPath=output==='-'?null:path.resolve(output);if(reportPath&&(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^pcapng-stream-.+\.3\.337\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath)))throw Error('Neuer evidence/pcapng-stream-*.3.337.json-Beleg erforderlich');
const sources=['src/bridge/pcapng_stream.mjs','src/analysis/check_pcapng_stream_3_337.mjs','src/bridge/pcapng_frames.mjs'];
const hashes=Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const binding='evidence/export-chain-final.3.333.json',bindingHash=sha256(fs.readFileSync(path.join(ROOT,binding))),chain=JSON.parse(fs.readFileSync(path.join(ROOT,binding)));
let assertions=0,expectedFailures=0;const cases=[];const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
function rejected(fn,code){let error;try{fn();}catch(e){error=e;}check(error instanceof PcapngStreamError&&error.code===code,'Expected '+code+', got '+error?.code);expectedFailures++;return error;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const files=chain.positives.map(r=>{const b=fs.readFileSync(path.join(ROOT,r.artifact));check(sha256(b)===r.actual_PCAPNG_sha256,'Actual333 C artifact');return{...r,buffer:b};});
function feed(d,b,plan){let at=0,i=0;while(at<b.length){const n=Math.min(plan[i++%plan.length],b.length-at);d.push(b.subarray(at,at+n));at+=n;}}
function bigEndian(input){const b=Buffer.from(input);let at=0;while(at<b.length){const type=input.readUInt32LE(at),size=input.readUInt32LE(at+4);for(const o of[at,at+4,at+size-4])b.writeUInt32BE(input.readUInt32LE(o),o);
 if(type===0x0a0d0d0a){b.writeUInt32BE(0x1a2b3c4d,at+8);b.writeUInt16BE(1,at+12);b.writeUInt16BE(0,at+14);}else if(type===1){for(const o of[8,10,16,18,24,26])b.writeUInt16BE(input.readUInt16LE(at+o),at+o);b.writeUInt32BE(input.readUInt32LE(at+12),at+12);}else b.writeUInt32BE(input.readUInt32LE(at+8),at+8);at+=size;}return b;}
function packetWithBytes(template,n){const padded=Math.ceil(n/4)*4,b=Buffer.alloc(60+16+padded);template.copy(b,0,0,60);b[48]=0;b.writeUInt32LE(n,40);b.writeUInt32LE(3,60);b.writeUInt32LE(16+padded,64);b.writeUInt32LE(n,68);for(let i=0;i<n;i++)b[72+i]=(i*31+7)&255;b.writeUInt32LE(16+padded,b.length-4);return b;}
try{
 for(const f of files)for(const[name,plan]of[['per-byte',[1]],['block-edges',[27,1,31,1,11,1,3,1]],['irregular',[1,2,7,5,31]],['single-chunk',[MAX_STREAM_CHUNK_BYTES]]]){
  const frames=[],d=new PcapngStream(f=>{frames.push(f);});feed(d,f.buffer,plan);check(frames.length===1&&sha256(frames[0].mpdu)===f.fixture_MPDU_sha256&&frames[0].fcs_bits_declared===(f.fixture_with_FCS?32:0),'Exact full opaque/FCS C frame '+f.name+'/'+name);
  const s=d.finish();check(s.state==='finished'&&s.block_capacity_bytes===0&&s.buffered_bytes===0&&s.callbacks_started===1&&s.callbacks_completed===1&&!s.partial_deadline_active,'Finish frees pending memory and timer');
  check(!('timestamp' in frames[0])&&!('source' in frames[0]),'No time or provenance label');cases.push({case:'actual333 C fixture',fixture:f.name,chunking:name,MPDU_sha256:sha256(frames[0].mpdu),FCS_bits:frames[0].fcs_bits_declared});
 }
 const a=files[0].buffer,be=bigEndian(files[1].buffer),combined=Buffer.concat([a,be,files[2].buffer]);
 const mixed=[],d=new PcapngStream(f=>{mixed.push(f);});feed(d,combined,[1,13,29,7]);d.finish();const baseline=parsePcapngFrames(combined);
 check(mixed.length===baseline.length&&mixed.every((f,i)=>f.section_index===i&&f.fcs_bits_declared===baseline[i].fcs_bits_declared&&f.mpdu.equals(baseline[i].mpdu)),'Multiple sections reset endian/FCS exactly like333');
 const header=a.subarray(0,60),spb=a.subarray(60),repeated=Buffer.concat([header,spb,spb,spb]);const inSection=[],sameSection=new PcapngStream(f=>{inSection.push(f);});feed(sameSection,repeated,[28,32,3]);sameSection.finish();
 check(inSection.length===3&&inSection.every(f=>f.section_index===0&&f.mpdu.equals(baseline[0].mpdu)),'Multiple SPBs in one context');
 // Every possible EOF before completion: valid header-only boundary emits none.
 for(let n=0;n<a.length;n++){
  let calls=0;const d=new PcapngStream(()=>{calls++;});d.push(a.subarray(0,n));
  if(n===60){check(d.finish().state==='finished'&&calls===0,'Header-only stream finishes empty');continue;}
  const code=n===0?'short_section':n===28?'missing_interface':'truncated_block',error=rejected(()=>d.finish(),code);
  check(calls===0&&d.status().state==='fatal'&&d.status().block_capacity_bytes===0&&d.status().retained_header_bytes===0,'Truncated block has no callbacks and releases memory');
  check(rejected(()=>d.push(a),code)===error&&rejected(()=>d.finish(),code)===error,'Fatal status is sticky, no callback retry');
 }
 // A later bad block cannot revoke the first completed callback.
 const unknown=Buffer.from('060000000c0000000c000000','hex');let accepted=0;const late=new PcapngStream(()=>{accepted++;});rejected(()=>late.push(Buffer.concat([a,unknown])),'unsupported_block');
 check(accepted===1&&late.status().callbacks_started===1,'Valid prefix already delivered before late failure');
 const junk=new PcapngStream(()=>{accepted++;});junk.push(Buffer.concat([a,Buffer.from([1])]));rejected(()=>junk.finish(),'truncated_block');check(accepted===2,'Finish error cannot roll back earlier external callback');
 for(const[at,value,code]of[[8,0,'byte_order_magic'],[12,2,'section_version'],[24,0,'block_length_copy'],[36,127,'linktype'],[40,1,'packet_length'],[48,4,'fcs_bits'],[49,1,'option_padding'],[52,1,'end_option'],[64,0xfffffffc,'block_limit'],[64,19,'block_length'],[68,0xffffffff,'packet_length']]){
  const b=Buffer.from(a);if([8,24,40,52,64,68].includes(at))b.writeUInt32LE(value,at);else b[at]=value;const d=new PcapngStream(()=>{});rejected(()=>d.push(b),code);
 }
 const withPadding=files.find(f=>f.fixture_MPDU_bytes%4),p=Buffer.from(withPadding.buffer);p[72+withPadding.fixture_MPDU_bytes]=1;rejected(()=>new PcapngStream(()=>{}).push(p),'packet_padding');
 rejected(()=>new PcapngStream(()=>{}).push(Buffer.alloc(MAX_STREAM_CHUNK_BYTES+1)),'chunk_limit');
 const largest=packetWithBytes(a,MAX_STREAM_BLOCK_BYTES-16),largestFrames=[],largestDecoder=new PcapngStream(f=>{largestFrames.push(f);});feed(largestDecoder,largest,[MAX_STREAM_CHUNK_BYTES]);largestDecoder.finish();
 check(largestFrames.length===1&&largestFrames[0].mpdu.length===MAX_STREAM_BLOCK_BYTES-16&&largestFrames[0].mpdu.equals(parsePcapngFrames(largest)[0].mpdu),'Inclusive block resource limit is supported');
 const over=Buffer.from(a.subarray(0,72));over.writeUInt32LE(MAX_STREAM_BLOCK_BYTES+4,64);rejected(()=>new PcapngStream(()=>{}).push(over),'block_limit');
 // No lifetime16MiB cap or lifetime frame array; discard callbacks immediately.
 const smallest=files.reduce((x,y)=>x.buffer.length<y.buffer.length?x:y),batch=Buffer.concat(Array(Math.floor(MAX_STREAM_CHUNK_BYTES/smallest.buffer.length)).fill(smallest.buffer));
 let continuousFrames=0;const continuous=new PcapngStream(()=>{continuousFrames++;});let total=0;
 while(total<=17*1024*1024){continuous.push(batch);total+=batch.length;const s=continuous.status();check(s.buffered_bytes===0&&s.block_capacity_bytes===MAX_STREAM_BLOCK_BYTES&&s.retained_header_bytes===60,'Persistent memory remains one block plus header');}
 const continuousState=continuous.finish();check(continuousFrames===continuousState.callbacks_completed&&total>16*1024*1024,'Incremental transfer exceeds old file budget without retaining frames');
 cases.push({case:'continuous-buffered-simulation',bytes:total,callbacks:continuousFrames,lifetime_frame_array:false});
 // Mutating the supplied chunk during callback cannot alter its pending tail.
 const mutable=Buffer.concat([a,a]);let firstHash,secondHash,count=0;const mutation=new PcapngStream(f=>{count++;if(count===1){firstHash=sha256(f.mpdu);mutable.fill(0);f.mpdu.fill(0);}else secondHash=sha256(f.mpdu);});mutation.push(mutable);mutation.finish();
 check(count===2&&firstHash===secondHash&&firstHash===files[0].fixture_MPDU_sha256,'Whole chunk copy before first callback and independent frame bytes');
 let hookCalls=0;const hooked=Buffer.from(a);for(const key of['length','byteLength','buffer','valueOf','subarray','copy','constructor'])Object.defineProperty(hooked,key,{get(){hookCalls++;throw Error(key);}});
 Object.defineProperty(hooked,Symbol.iterator,{get(){hookCalls++;throw Error('iterator');}});let imported=0;const safe=new PcapngStream(()=>{imported++;});safe.push(hooked);safe.finish();check(imported===1&&hookCalls===0,'Intrinsic import ignores own hooks');
 const badInputs=[new Proxy(Buffer.from(a),{getPrototypeOf(){hookCalls++;throw Error('proxy');}}),Object.create(Buffer.prototype),new Uint8Array(a)];
 const custom=Buffer.from(a);Object.setPrototypeOf(custom,new Proxy({}, {getPrototypeOf(){hookCalls++;throw Error('prototype-chain');}}));badInputs.push(custom);
 for(const b of badInputs)rejected(()=>new PcapngStream(()=>{}).push(b),'buffer_required');check(hookCalls===0,'No Proxy or foreign prototype traps');
 const shared=Buffer.from(new SharedArrayBuffer(a.length));Object.defineProperty(shared,'buffer',{value:new ArrayBuffer(a.length)});rejected(()=>new PcapngStream(()=>{}).push(shared),'shared_input');
 const foreign=Buffer.from(vm.runInNewContext('new SharedArrayBuffer('+a.length+')'));rejected(()=>new PcapngStream(()=>{}).push(foreign),'shared_input');
 const detached=new ArrayBuffer(a.length),view=Buffer.from(detached);structuredClone(detached,{transfer:[detached]});rejected(()=>new PcapngStream(()=>{}).push(view),'detached_input');
 // Reentrancy cannot be hidden by catching its error inside the callback.
 for(const operation of['push','finish']){let calls=0,inner;const d=new PcapngStream(()=>{calls++;try{operation==='push'?d.push(Buffer.alloc(0)):d.finish();}catch(e){inner=e;}});
  const error=rejected(()=>d.push(Buffer.concat([a,a])),'reentrant_call');check(error===inner&&calls===1&&d.status().callbacks_completed===1,'Caught reentrancy still terminates outer stream');}
 const marker=new Error('intentional callback failure');let callbackEffects=0;const thrown=new PcapngStream(()=>{callbackEffects++;throw marker;});
 const cbError=rejected(()=>thrown.push(Buffer.concat([a,a])),'callback_failed');check(cbError.cause===marker&&callbackEffects===1&&thrown.status().callbacks_started===1&&thrown.status().callbacks_completed===0,'Callback error preserves effect count and becomes fatal');
 const asyncDecoder=new PcapngStream(async()=>{throw marker;});rejected(()=>asyncDecoder.push(a),'async_callback');await sleep(0);
 // Only the TEST observes the intentional unhandled rejection. Production
 // must not install a global handler or mutate the returned Promise's species.
 const hostile=Promise.reject(marker),unexpectedUnhandled=[];let hostileUnhandled=0,constructorCalls=0,stateAtConstructor;
 const speciesDecoder=new PcapngStream(()=>hostile);
 const constructorGetter=()=>{constructorCalls++;stateAtConstructor=speciesDecoder.status().state;throw Error('intentional uncooperative Promise constructor');};
 Object.defineProperty(hostile,'constructor',{get:constructorGetter,configurable:true});
 const onUnhandled=(reason,promise)=>{if(promise===hostile&&reason===marker)hostileUnhandled++;else unexpectedUnhandled.push({reason,promise});};
 process.on('unhandledRejection',onUnhandled);
 try{
  const error=rejected(()=>speciesDecoder.push(Buffer.concat([a,a])),'async_callback');await sleep(0);
  check(stateAtConstructor==='fatal'&&constructorCalls===1,'async_callback becomes fatal before any species getter');
  const s=speciesDecoder.status();check(s.state==='fatal'&&s.fatal_code==='async_callback'&&s.callbacks_started===1&&s.callbacks_completed===0&&s.block_capacity_bytes===0,'Species observer error cannot change fatal code, retain memory or emit second callback');
  check(rejected(()=>speciesDecoder.push(a),'async_callback')===error,'Species failure is sticky');
  check(hostileUnhandled===1&&unexpectedUnhandled.length===0,'Uncooperative species prevents observer: explicit contract limit, observed only in test');
  check(Object.getOwnPropertyDescriptor(hostile,'constructor').get===constructorGetter,'Production does not mutate returned Promise or global rejection policy');
 }finally{process.removeListener('unhandledRejection',onUnhandled);}
 let inCallback;const statusDecoder=new PcapngStream(()=>{inCallback=statusDecoder.status();return 17;});statusDecoder.push(a);statusDecoder.finish();check(inCallback.state==='open'&&inCallback.callbacks_started===1,'Status reads allowed and non-Promise return ignored');
 const finished=new PcapngStream(()=>{});finished.push(header);finished.finish();rejected(()=>finished.push(a),'stream_finished');rejected(()=>finished.finish(),'stream_finished');check(finished.status().state==='finished','Finished status stays finished');
 // Deadline is measured from first byte and clears pending memory automatically.
 const expired=new PcapngStream(()=>{},20);expired.push(a.subarray(0,1));await sleep(50);check(expired.status().state==='fatal'&&expired.status().fatal_code==='partial_timeout'&&expired.status().buffered_bytes===0,'Partial deadline releases pending state without next input');rejected(()=>expired.push(a),'partial_timeout');
 const drip=new PcapngStream(()=>{},100);drip.push(a.subarray(0,1));await sleep(60);try{drip.push(a.subarray(1,2));}catch(e){check(e.code==='partial_timeout','Slow scheduler may already expire first-byte deadline');}await sleep(80);check(drip.status().fatal_code==='partial_timeout','Subsequent bytes do not renew first-byte deadline');
 rejected(()=>new PcapngStream(null),'callback_required');rejected(()=>new PcapngStream(()=>{},0),'partial_timeout_limit');
 for(const[p,h]of Object.entries(hashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);check(sha256(fs.readFileSync(path.join(ROOT,binding)))===bindingHash,'Unchanged333 binding');
 const report={ok:true,work_milestone:'3.337',component:'bounded incremental opaque PCAPNG block decoder reusing unchanged333 parser',created_utc:new Date().toISOString(),source_sha256:hashes,binding_sha256:{[binding]:bindingHash},
  assertions,expected_failures:expectedFailures,actual333_fixtures:7,fixture_chunkings:4,cases,continuous_transfer:{bytes:total,callbacks:continuousFrames,more_than_file_limit:true},
  persistent_block_bytes:MAX_STREAM_BLOCK_BYTES,maximum_chunk_bytes:MAX_STREAM_CHUNK_BYTES,partial_deadline_default_ms:10000,partial_deadline_is_not_sliding:true,
  whole_stream_atomicity_claimed:false,callback_retries:false,hardware_access:false,network_access:false,old_C_builds_or_suites_reexecuted:false,RF_reception_proven:false,
  hostile_Promise_species:{fatal_before_constructor_hook:true,callback_attempts:1,observer_best_effort:true,unhandled_rejection_observed_only_by_test:true,production_global_rejection_handler:false},
  limits:['Only deterministic Buffer fragmentation and local timers were tested, no UART/TCP socket.','A completed callback cannot be revoked after a later stream/callback error.','Input/context must use standard unchanged JS builtins; external callback retention is caller-owned memory.','Native Promise returns violate the sync callback contract; hostile species may prevent rejection observation. No asynchronous sandbox/global unhandled-rejection suppression is claimed.','Deadline scheduling is event-loop based, not a real-time hardware guarantee.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,expected_failures:expectedFailures,actual333_fixtures:7,chunkings:4,continuous_bytes:total,continuous_callbacks:continuousFrames,network:false}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:hashes},null,2)+'\n',{flag:'wx'});throw e;}
