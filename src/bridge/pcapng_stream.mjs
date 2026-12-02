/* Inkrementelles enges333-Profil, kein UART/TCP-Treiber. */
import {isUint8Array,isSharedArrayBuffer,isPromise} from 'node:util/types';
import {performance} from 'node:perf_hooks';
import {parsePcapngFrames} from './pcapng_frames.mjs';
export const MAX_STREAM_CHUNK_BYTES=65536,MAX_STREAM_BLOCK_BYTES=131072;
const slots=Object.getPrototypeOf(Uint8Array.prototype);
const lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'length').get);
const backingOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'buffer').get);
const setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const observePromise=Function.prototype.call.bind(Promise.prototype.then);
export class PcapngStreamError extends Error{
 constructor(code,cause){super(code,cause===undefined?undefined:{cause});this.name='PcapngStreamError';this.code=code;}
}
function importChunk(input){
 if(!isUint8Array(input)||Object.getPrototypeOf(input)!==Buffer.prototype)throw new PcapngStreamError('buffer_required');
 const n=lengthOf(input);if(n>MAX_STREAM_CHUNK_BYTES)throw new PcapngStreamError('chunk_limit');
 if(isSharedArrayBuffer(backingOf(input)))throw new PcapngStreamError('shared_input');
 const b=Buffer.alloc(n);try{setBytes(b,input);}catch(e){throw new PcapngStreamError('detached_input',e);}return b;
}
/* Synchronous callback, return value ignored except native Promises rejected.
 * No lifetime frame array: each validated frame is delivered once as its own
 * bytes, using the unchanged333 header+SPB parser. Later errors cannot revoke
 * earlier callbacks, including an external effect before a callback throws.
 * Reentrant push/finish is fatal even when the callback catches that error.
 * A returned native Promise is outside the synchronous callback contract.
 * Fatal state is set BEFORE best-effort rejection observation. Uncooperative
 * Promise species/constructor hooks can prevent that observer from attaching;
 * their asynchronous effects/unhandled rejections are NOT sandboxed/suppressed.
 * Fatal drops pending bytes and is sticky; finish is explicit EOF and sticky.
 * A deadline bounds a partial block from its FIRST byte, not its last chunk.
 * Deadline timer is unref'ed; status is readable inside callbacks. No sockets.
 */
export class PcapngStream{
 #callback;#timeout;#state='open';#error=null;#busy=false;#timer=null;#deadline=null;
 #block=Buffer.alloc(MAX_STREAM_BLOCK_BYTES);#used=0;#target=0;#header=null;#little=null;#section=-1;
 #bytesAccepted=0;#bytesConsumed=0;#callbacksStarted=0;#callbacksCompleted=0;#validSections=0;
 constructor(onFrame,partialTimeoutMs=10000){
  if(typeof onFrame!=='function')throw new PcapngStreamError('callback_required');
  if(!Number.isInteger(partialTimeoutMs)||partialTimeoutMs<10||partialTimeoutMs>60000)throw new PcapngStreamError('partial_timeout_limit');
  this.#callback=onFrame;this.#timeout=partialTimeoutMs;
 }
 #clearDeadline(){if(this.#timer)clearTimeout(this.#timer);this.#timer=null;this.#deadline=null;}
 #fatal(code,cause){
  if(this.#state==='fatal')return this.#error;
  this.#error=new PcapngStreamError(code,cause);this.#state='fatal';this.#clearDeadline();this.#block=null;this.#header=null;this.#used=this.#target=0;return this.#error;
 }
 #enter(){
  if(this.#state==='fatal')throw this.#error;
  if(this.#state==='finished')throw new PcapngStreamError('stream_finished');
  if(this.#busy)throw this.#fatal('reentrant_call');
  if(this.#deadline!==null&&performance.now()>=this.#deadline)throw this.#fatal('partial_timeout');
  this.#busy=true;
 }
 #startDeadline(){
  if(this.#deadline!==null)return;this.#deadline=performance.now()+this.#timeout;
  this.#timer=setTimeout(()=>{if(this.#state==='open'&&this.#used)this.#fatal('partial_timeout');},this.#timeout);this.#timer.unref();
 }
 #add(field,n){if(!Number.isSafeInteger(field+n))throw this.#fatal('counter_limit');return field+n;}
 #u32(o){return this.#little?this.#block.readUInt32LE(o):this.#block.readUInt32BE(o);}
 #blockLength(){
  const section=this.#block.readUInt32BE(0)===0x0a0d0d0a;
  if(section){const bom=this.#block.readUInt32LE(8);if(bom===0x1a2b3c4d)this.#little=true;else if(bom===0x4d3c2b1a)this.#little=false;else throw this.#fatal('byte_order_magic');}
  else if(this.#little===null)throw this.#fatal('section_required');
  const n=this.#u32(4),type=this.#u32(0);
  if(n<12||n%4)throw this.#fatal('block_length');if(n>MAX_STREAM_BLOCK_BYTES)throw this.#fatal('block_limit');
  if(section&&n!==28)throw this.#fatal('section_profile');
  if(!section&&type===1&&n!==32)throw this.#fatal('interface_profile');
  if(!section&&type===3&&n<20)throw this.#fatal('packet_length');
  if(!section&&type!==1&&type!==3)throw this.#fatal('unsupported_block');
  this.#target=n;
 }
 #complete(){
  const n=this.#target,type=this.#u32(0),isSection=type===0x0a0d0d0a;
  const b=Buffer.alloc(n);setBytes(b,this.#block.subarray(0,n));
  this.#used=this.#target=0;this.#clearDeadline();
  if(isSection){
   if(this.#header?.length===28)throw this.#fatal('missing_interface');
   this.#section=this.#add(this.#section,1);this.#header=b;return;
  }
  if(type===1){
   if(!this.#header)throw this.#fatal('section_required');
   if(this.#header.length!==28)throw this.#fatal('multiple_interfaces');
   const header=Buffer.concat([this.#header,b]);parsePcapngFrames(header);
   this.#header=header;this.#validSections=this.#add(this.#validSections,1);return;
  }
  if(this.#header?.length!==60)throw this.#fatal('interface_required');
  const frames=parsePcapngFrames(Buffer.concat([this.#header,b]));
  if(frames.length!==1)throw this.#fatal('packet_profile');
  const frame=Object.freeze({...frames[0],section_index:this.#section});
  this.#callbacksStarted=this.#add(this.#callbacksStarted,1);
  let result;try{result=this.#callback(frame);}catch(e){if(this.#state==='fatal')throw this.#error;throw this.#fatal('callback_failed',e);}
  if(isPromise(result)){
   const error=this.#fatal('async_callback');
   try{observePromise(result,undefined,()=>{});}catch{/* Foreign/uncooperative species is outside the callback contract. */}
   throw error;
  }
  this.#callbacksCompleted=this.#add(this.#callbacksCompleted,1);
  if(this.#state==='fatal')throw this.#error;
 }
 push(input){
  this.#enter();try{
   const chunk=importChunk(input);this.#bytesAccepted=this.#add(this.#bytesAccepted,chunk.length);let at=0;
   while(at<chunk.length){
    if(!this.#used)this.#startDeadline();
    const target=this.#target||12,n=Math.min(target-this.#used,chunk.length-at);
    setBytes(this.#block,chunk.subarray(at,at+n),this.#used);this.#used+=n;at+=n;this.#bytesConsumed=this.#add(this.#bytesConsumed,n);
    if(!this.#target&&this.#used===12)this.#blockLength();
    if(this.#target&&this.#used===this.#target)this.#complete();
   }
   return this.status();
  }catch(e){if(this.#state==='fatal')throw this.#error;throw this.#fatal(e.code??'stream_failed',e);}finally{this.#busy=false;}
 }
 finish(){
  this.#enter();try{
   if(this.#used)throw this.#fatal('truncated_block');
   if(this.#header?.length!==60)throw this.#fatal(this.#header?'missing_interface':'short_section');
   this.#state='finished';this.#clearDeadline();this.#block=null;this.#header=null;return this.status();
  }finally{this.#busy=false;}
 }
 status(){return Object.freeze({state:this.#state,fatal_code:this.#error?.code??null,buffered_bytes:this.#used,
  retained_header_bytes:this.#header?.length??0,block_capacity_bytes:this.#block?.length??0,bytes_accepted:this.#bytesAccepted,bytes_consumed:this.#bytesConsumed,
  callbacks_started:this.#callbacksStarted,callbacks_completed:this.#callbacksCompleted,sections_validated:this.#validSections,
  partial_deadline_active:this.#deadline!==null,maximum_chunk_bytes:MAX_STREAM_CHUNK_BYTES,maximum_block_bytes:MAX_STREAM_BLOCK_BYTES});}
}
