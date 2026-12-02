/* Bounded asyncIterable ->337 blocks ->333 canonical sections ->336 publisher.
 * No serial/TCP ingest, no default public destination, no retries. */
import {isProxy,isUint8Array,isSharedArrayBuffer} from 'node:util/types';import {createHash,X509Certificate} from 'node:crypto';import {isIP} from 'node:net';import tls from 'node:tls';
import {performance} from 'node:perf_hooks';
import {PcapngStream,MAX_STREAM_CHUNK_BYTES} from './pcapng_stream.mjs';import {parsePcapngFrames} from './pcapng_frames.mjs';import {mqttFramePublish,MqttFrameError} from './mqtt_frame_publish.mjs';
export const RELAY_QUANTUM_BYTES=32768,RELAY_MAX_QUEUE_FRAMES=2048,RELAY_MAX_QUEUE_BYTES=262144,RELAY_MAX_BATCH_FRAMES=512;
const slots=Object.getPrototypeOf(Uint8Array.prototype),lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'length').get),backingOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'buffer').get),setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const abortedOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(AbortSignal.prototype,'aborted').get),addEvent=Function.prototype.call.bind(EventTarget.prototype.addEventListener),removeEvent=Function.prototype.call.bind(EventTarget.prototype.removeEventListener);
const ABORT=Symbol('relay abort'),EMPTY=Buffer.alloc(0),turn=()=>new Promise(resolve=>setImmediate(resolve));
export class PcapngRelayError extends Error{constructor(code,progress,cause){super(code,cause===undefined?undefined:{cause});this.name='PcapngRelayError';this.code=code;this.progress=progress;}}
function bad(code){throw new PcapngRelayError(code,null);}
function privateChunk(input){
 if(!isUint8Array(input)||Object.getPrototypeOf(input)!==Buffer.prototype)bad('buffer_required');const n=lengthOf(input);if(n>MAX_STREAM_CHUNK_BYTES)bad('chunk_limit');if(isSharedArrayBuffer(backingOf(input)))bad('shared_input');
 const b=Buffer.alloc(n);try{setBytes(b,input);}catch(e){bad('detached_input');}return b;
}
/* Fixed336 destination/trust profile is checked again before source access.
 * The unchanged publisher repeats it before each actual TLS connection. */
function trust(value){
 if(typeof value!=='string'||Buffer.byteLength(value)>65536)bad('CA_certificate');
 const re=/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g;let m,end=0,count=0;
 while((m=re.exec(value))){if(!/^[ \t\r\n]*$/.test(value.slice(end,m.index))||!/^[A-Za-z0-9+/= \t\r\n]+$/.test(m[1]))bad('CA_certificate');const s=m[1].replace(/[ \t\r\n]/g,'');
  if(!s||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))bad('CA_certificate');const der=Buffer.from(s,'base64');if(der.toString('base64')!==s)bad('CA_certificate');try{if(!new X509Certificate(der).raw.equals(der))bad('CA_certificate');}catch{bad('CA_certificate');}count++;end=re.lastIndex;}
 if(!count||!/^[ \t\r\n]*$/.test(value.slice(end)))bad('CA_certificate');
}
function snapshotOptions(options){
 if(!options||typeof options!=='object'||isProxy(options))bad('plain_options_required');const proto=Object.getPrototypeOf(options);if(proto!==Object.prototype&&proto!==null)bad('plain_options_required');
 const o={},d=Object.getOwnPropertyDescriptors(options);for(const k of Reflect.ownKeys(d)){if(typeof k!=='string'||!['topic','clientId','fcs','publish','broker','ca','timeoutMs','batchFrames','partialTimeoutMs','signal'].includes(k)||!('value' in d[k]))bad('unknown_or_accessor_option');o[k]=d[k].value;}
 const batch=o.batchFrames??128;if(!Number.isInteger(batch)||batch<1||batch>RELAY_MAX_BATCH_FRAMES)bad('batch_frame_limit');
 const partialTimeout=o.partialTimeoutMs??10000;if(!Number.isInteger(partialTimeout)||partialTimeout<10||partialTimeout>60000)bad('partial_timeout_limit');
 if(o.publish!==undefined&&typeof o.publish!=='boolean')bad('publish_boolean');
 if(o.publish===true){if(typeof o.broker!=='string'||!o.broker.startsWith('mqtts://'))bad('explicit_mqtts_broker_required');
  if(/[\u0000-\u0020\u007f]/.test(o.broker)||o.broker.slice(8).split(/[/?#]/,1)[0].includes('@'))bad('broker_URI');let u;try{u=new URL(o.broker);}catch{bad('broker_URI');}
  if(u.protocol!=='mqtts:'||!u.hostname||u.username||u.password||u.search||u.hash||(u.pathname&&u.pathname!=='/'))bad('broker_URI');const host=u.hostname.replace(/^\[|\]$/g,''),port=u.port?Number(u.port):8883;if(!isIP(host)&&!/^[A-Za-z0-9.-]+$/.test(host))bad('broker_URI');if(!Number.isInteger(port)||port<1||port>65535)bad('broker_port');if(o.ca!==undefined)trust(o.ca);try{tls.createSecureContext({ca:o.ca,minVersion:'TLSv1.2'});}catch{bad('CA_certificate');}
 }else if(o.broker!==undefined||o.ca!==undefined)bad('broker_requires_explicit_publish');
 if(o.signal!==undefined)try{abortedOf(o.signal);}catch{bad('AbortSignal_required');}
 const publisher={};for(const k of['topic','clientId','fcs','publish','broker','ca','timeoutMs'])if(o[k]!==undefined)publisher[k]=o[k];
 return{publisher,batch,partialTimeout,signal:o.signal};
}
function canonical(frames){
 const parts=[];for(const f of frames){const b=Buffer.alloc(60+16+Math.ceil(f.mpdu.length/4)*4);Buffer.from('0a0d0d0a1c0000004d3c2b1a01000000ffffffffffffffff1c000000010000002000000069000000000000000d000100000000000000000020000000','hex').copy(b);
  b.writeUInt32LE(f.mpdu.length,40);b[48]=f.fcs_bits_declared;b.writeUInt32LE(3,60);b.writeUInt32LE(b.length-60,64);b.writeUInt32LE(f.mpdu.length,68);f.mpdu.copy(b,72);b.writeUInt32LE(b.length-60,b.length-4);parts.push(b);}
 const batch=Buffer.concat(parts),parsed=parsePcapngFrames(batch);if(parsed.length!==frames.length||parsed.some((f,i)=>f.fcs_bits_declared!==frames[i].fcs_bits_declared||!f.mpdu.equals(frames[i].mpdu)))bad('reframing_mismatch');return batch;
}
function update(hash,bytes){const n=Buffer.alloc(4);n.writeUInt32BE(bytes.length);hash.update(n);hash.update(bytes);}
/* Trusted asyncIterable source. Chunk/metadata bytes are privately secured
 * before awaiting any output. At most one bounded336 session is active.
 * Abort is honored between batches/source pulls, not inside an already running
 * unchanged336 publisher: it must finish or hit its bounded deadline first.
 * iterator.return() is requested, with a bounded1s cleanup wait. An upstream
 * producer must cooperate; arbitrary user code is not cancelled/sandboxed.
 * Late stream/source errors discard unflushed frames; previous writes cannot
 * be revoked. No whole-stream atomicity or QoS0 delivery assurance.
 * frames_write_completed counts fully completed batches only. A failed batch
 * may already have written a prefix: see publisher_partial_progress. Dropping
 * its queued frames does NOT assert that those bytes were never written.
 * 337 retains the first-byte partial-block deadline. Feed boundaries stop at
 * each validated block so the338 source-wait monitor never renews an old
 * partial block or confuses a newly started block with the preceding one.
 * The monitor starts just after the first <=12-byte header feed, slightly
 * after337's own deadline start; expiry rethrows337's stored original error.
 * No partial block means no source idle deadline. Timers are not realtime.
 */
export async function relayPcapng(source,options){
 const o=snapshotOptions(options),dry={};for(const k of['topic','clientId','fcs','timeoutMs'])if(o.publisher[k]!==undefined)dry[k]=o.publisher[k];
 // Reuse336 protocol metadata checks without opening a connection.
 await mqttFramePublish(canonical([{mpdu:Buffer.from([0]),fcs_bits_declared:0}]),dry);
 if(!source||typeof source[Symbol.asyncIterator]!=='function')bad('asyncIterable_required');
 let queue=[],queuedBytes=0,decoder,iterator,sourceEOF=false,cancelled=false,cleanupComplete=true,inFlight=null;
 const edge=Buffer.alloc(12);let blockUsed=0,blockLength=0,little=null,partialDeadline=null;
 const decodedHash=createHash('sha256'),outputHash=createHash('sha256');
 const p={mode:o.publisher.publish===true?'publish':'dry-run',chunks_read:0,bytes_read:0,quanta_decoded:0,decoded_frames:0,completed_batches:0,frames_write_completed:0,dry_run_frames:0,publish_batches_attempted:0,session_attempts:0,queue_high_water_frames:0,queue_high_water_bytes:0,broker_delivery_confirmed:false};
 const isAborted=()=>o.signal!==undefined&&abortedOf(o.signal);
 const progress=()=>({...p,source_EOF:sourceEOF,aborted:cancelled||isAborted(),unflushed_frames:queue.length,unflushed_payload_bytes:queuedBytes,in_flight_batch_frames:inFlight?.length??0});
 const bump=(name,n=1)=>{if(!Number.isSafeInteger(p[name]+n))bad('counter_limit');p[name]+=n;};
 const checkDecoder=()=>{if(decoder&&(decoder.status().state==='fatal'||(partialDeadline!==null&&performance.now()>=partialDeadline)))decoder.push(EMPTY);};
 const abort=()=>{if(isAborted())throw ABORT;};
 /* This only locates feed boundaries.337 alone validates block semantics. */
 function feed(bytes){let at=0;while(at<bytes.length){checkDecoder();const first=blockUsed===0,n=Math.min((blockLength||12)-blockUsed,bytes.length-at),part=bytes.subarray(at,at+n);
   decoder.push(part);if(first)partialDeadline=performance.now()+o.partialTimeout;if(!blockLength)setBytes(edge,part,blockUsed);blockUsed+=n;at+=n;
   if(!blockLength&&blockUsed===12){if(edge.readUInt32BE(0)===0x0a0d0d0a)little=edge.readUInt32LE(8)===0x1a2b3c4d;blockLength=little?edge.readUInt32LE(4):edge.readUInt32BE(4);}
   if(blockLength&&blockUsed===blockLength){blockUsed=0;blockLength=0;partialDeadline=null;}
   const status=decoder.status();if(status.buffered_bytes!==blockUsed||status.partial_deadline_active!==(blockUsed>0))bad('block_tracking_mismatch');
  }}
 async function next(){checkDecoder();abort();let timer,onAbort;
  const waiting=[Promise.resolve().then(()=>iterator.next())];
  if(o.signal!==undefined)waiting.push(new Promise(resolve=>{onAbort=()=>resolve(ABORT);addEvent(o.signal,'abort',onAbort,{once:true});}));
  if(partialDeadline!==null)waiting.push(new Promise((resolve,reject)=>{const expire=()=>{const left=partialDeadline-performance.now();if(left>0){timer=setTimeout(expire,Math.ceil(left));return;}try{checkDecoder();reject(new PcapngRelayError('deadline_state_mismatch',null));}catch(e){reject(e);}};timer=setTimeout(expire,Math.max(1,Math.ceil(partialDeadline-performance.now())));}));
  try{const value=await Promise.race(waiting);checkDecoder();if(value===ABORT)throw ABORT;abort();return value;}finally{clearTimeout(timer);if(onAbort)removeEvent(o.signal,'abort',onAbort);}
 }
 async function flush(){
  while(queue.length){checkDecoder();abort();const frames=queue.slice(0,o.batch),batch=canonical(frames);inFlight=frames;if(o.publisher.publish===true){bump('publish_batches_attempted');if(!Number.isSafeInteger(p.session_attempts+1))bad('counter_limit');}
   const countName=o.publisher.publish===true?'frames_write_completed':'dry_run_frames';if(!Number.isSafeInteger(p.completed_batches+1)||!Number.isSafeInteger(p[countName]+frames.length))bad('counter_limit');
   let result;try{result=await mqttFramePublish(batch,o.publisher);}catch(e){if(o.publisher.publish===true&&e instanceof MqttFrameError&&e.stage!=='preflight')bump('session_attempts');throw e;}if(result.network_attempted)bump('session_attempts');inFlight=null;bump('completed_batches');bump(countName,frames.length);
   for(const f of frames){const bytes=o.publisher.fcs==='strip-declared4'&&f.fcs_bits_declared===32?f.mpdu.subarray(0,-4):f.mpdu;update(outputHash,bytes);queuedBytes-=f.mpdu.length;}
   queue.splice(0,frames.length);await turn();checkDecoder();abort();
  }
 }
 let failure=null;
 try{
  abort();iterator=source[Symbol.asyncIterator]();if(!iterator||typeof iterator.next!=='function')bad('asyncIterator_required');
  decoder=new PcapngStream(frame=>{if(queue.length>=RELAY_MAX_QUEUE_FRAMES||queuedBytes+frame.mpdu.length>RELAY_MAX_QUEUE_BYTES)bad('queue_limit');queue.push(frame);queuedBytes+=frame.mpdu.length;bump('decoded_frames');update(decodedHash,frame.mpdu);p.queue_high_water_frames=Math.max(p.queue_high_water_frames,queue.length);p.queue_high_water_bytes=Math.max(p.queue_high_water_bytes,queuedBytes);},o.partialTimeout);
  while(true){const step=await next();if(!step||typeof step!=='object')bad('iterator_result');if(step.done){sourceEOF=true;decoder.finish();await flush();break;}
   const bytes=privateChunk(step.value);bump('chunks_read');bump('bytes_read',bytes.length);
   for(let at=0;at<bytes.length;at+=RELAY_QUANTUM_BYTES){checkDecoder();abort();feed(bytes.subarray(at,at+RELAY_QUANTUM_BYTES));bump('quanta_decoded');await flush();}await turn();checkDecoder();abort();
  }
 }catch(e){if(e===ABORT)cancelled=true;else failure=new PcapngRelayError('relay_failed',progress(),e);}
 finally{
  if(decoder?.status().state==='open')try{decoder.finish();}catch{/* Resource cleanup only, not a declaration of source EOF. */}
  if(iterator&&!sourceEOF){
   let timer;cleanupComplete=false;try{const close=iterator.return;if(typeof close==='function')cleanupComplete=await Promise.race([Promise.resolve().then(()=>Reflect.apply(close,iterator,[])).then(v=>v!==null&&typeof v==='object',()=>false),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),1000);})]);}catch{cleanupComplete=false;}finally{clearTimeout(timer);}
  }
 }
 const tail=queue.length;queue=[];queuedBytes=0;
 const result={...progress(),unflushed_frames:0,unflushed_payload_bytes:0,dropped_unflushed_frames:tail,source_cleanup_completed:cleanupComplete,
  decoder_state:decoder?.status().state??null,decoded_frame_sequence_sha256:decodedHash.digest('hex'),completed_output_sequence_sha256:outputHash.digest('hex'),
  queue_frame_limit:RELAY_MAX_QUEUE_FRAMES,queue_payload_limit:RELAY_MAX_QUEUE_BYTES,batch_frame_limit:o.batch,whole_stream_atomicity:false,network_attempted:p.session_attempts>0};
 if(failure){failure.progress={...failure.progress,...result,publisher_partial_progress:failure.cause instanceof MqttFrameError&&failure.cause.stage!=='preflight'?failure.cause.progress:null};throw failure;}return result;
}
