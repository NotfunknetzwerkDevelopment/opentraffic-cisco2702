/* Produktiver bounded PCAPNG->unveraendertes352C/WASM->ownedNDJSON-Pfad.
 * Kein Serial/RFprovider/Netzwerk oder Reporterzustellnachweis. Der337Callback
 * bleibt synchron; Feed endet an jeder Blockgrenze vor asyncOutput. Maximal
 * ein Frame befindet sich im Pipelinebesitz, Sourcechunk<=65536 wird VOR jedem
 * Callback/await voll kopiert. 337 behaelt seinen131072B-Blockpuffer/Transienten.
 * Policy sieht ausschliesslich eingefrorene Index/SHA/FCS/Laengenmetadaten,
 * niemals die anC gegebene privateMPDUkopie. Keine Metadaten-Defaults.
 */
import{types}from'node:util';import{createHash}from'node:crypto';import{performance}from'node:perf_hooks';
import{PcapngStream,MAX_STREAM_CHUNK_BYTES}from'./pcapng_stream.mjs';
import{createOtv2WasmDecoder,ownDataRecord,Otv2WasmError,OTV2_MAX_MPDU_BYTES}from'./otv2_wasm_point.mjs';
const slots=Object.getPrototypeOf(Uint8Array.prototype),lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'length').get),backingOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'buffer').get),setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const abortedOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(AbortSignal.prototype,'aborted').get),addEvent=Function.prototype.call.bind(EventTarget.prototype.addEventListener),removeEvent=Function.prototype.call.bind(EventTarget.prototype.removeEventListener),nativeThen=Function.prototype.call.bind(Promise.prototype.then);
const EMPTY=Buffer.alloc(0),turn=()=>new Promise(r=>setImmediate(r)),POLICY_KEYS=['frameIndex','mpduSha256','sourceUUID','unixSeconds','accuracyMetres','knownMask'];
export class Otv2PointStreamError extends Error{constructor(code,progress,cause){super(code,cause===undefined?undefined:{cause});this.name='Otv2PointStreamError';this.code=code;this.progress=progress;}}
function invalid(code){throw new Otv2PointStreamError(code,null);}
function ownChunk(value){
 if(!types.isUint8Array(value)||Object.getPrototypeOf(value)!==Buffer.prototype)invalid('buffer_required');
 const n=lengthOf(value);if(n>MAX_STREAM_CHUNK_BYTES)invalid('chunk_limit');if(types.isSharedArrayBuffer(backingOf(value)))invalid('shared_chunk');
 const b=Buffer.alloc(n);try{setBytes(b,value);}catch{invalid('detached_chunk');}return b;
}

/* options: policyForFrame(meta) muss SYNCHRON plainPolicy oder explizitnull
 * liefern. Policy: frameIndex(0basiert),mpduSha256,sourceUUID,unixSeconds,
 * accuracyMetres,knownMask, alles explizit. null=hostPolicySkip, keinCfehler.
 * onPoint(ownedBuffer,meta) darf async sein. Buffer=exakteCJSONbytes+einLF,
 * vorAufruf vomWASM getrennt. Jeder Eingang bleibt unveraenderlich/exklusiv bis
 * zur jeweiligen privaten Kopie. ReadonlyInput/Callbackcode ist trusted, nicht
 * sandboxed; synchron blockierender Code kann keineTimerzusage erhalten.
 *
 * NativeCfehler sind perFrame-Rejections und setzen den Stream fort. Falsche
 * Policyform/-Bindung oderContainerfehler sind fatal; Oversize ist Hostrejection
 * ohneCcall, niemals ein erfundenerCreturn. Output/Abort/Timeout nach bereits
 * beendetenCallbacks koennen den bestaetigtenPrefix nicht zuruecknehmen. Ein
 * fehlgeschlagener/zeitueberschrittener Callback kann bereits aeussereWirkung
 * haben und spaeterweiterlaufen; keineDelivery-/Rollback-/Retriezusage.
 * completed_NDJSON_sha256 bezeichnet die privaten kanonischenCbytes fuer
 * abgeschlosseneCallbacks, nicht eventuell vomCaller veraenderte/Sinkbytes.
 * Callbacks erhalten this=undefined und keine interneOptionsreferenz.
 *
 * Frist337 ab erstemPartialbyte, nur wartendes next() dagegen geraced; kein
 * Idlelimit anvollerBlockgrenze. Output hat eigene10..60000msFrist. Abbruch-
 * Cleanup iterator.return ist best-effort mit1sGrenze, kein Usercodecancel.
 */
export async function pcapngToOtv2Points(source,options){
 const o=Object.freeze(ownDataRecord(options,['policyForFrame','onPoint','signal','partialTimeoutMs','outputTimeoutMs'],'stream_options'));
 if(typeof o.policyForFrame!=='function'||typeof o.onPoint!=='function')invalid('explicit_callbacks_required');
 const partialTimeout=o.partialTimeoutMs??10000,outputTimeout=o.outputTimeoutMs??10000;
 if(!Number.isInteger(partialTimeout)||partialTimeout<10||partialTimeout>60000||!Number.isInteger(outputTimeout)||outputTimeout<10||outputTimeout>60000)invalid('timeout_profile');
 if(o.signal!==undefined){try{abortedOf(o.signal);}catch{invalid('AbortSignal_required');}}
 if(!source||types.isProxy(source)||typeof source[Symbol.asyncIterator]!=='function')invalid('asyncIterable_required');
 const p={chunks_read:0,bytes_read:0,frames_decoded:0,policy_skips:0,host_rejections:0,native_calls:0,native_rejections:0,points_started:0,points_completed:0,completed_C_JSON_bytes:0,completed_NDJSON_bytes:0,queue_high_water_frames:0,queue_high_water_bytes:0};
 const codes=Object.create(null),inputHash=createHash('sha256'),outputHash=createHash('sha256');
 let native=null,decoder=null,iterator=null,nextMethod=null,pending=null,inFlight=false,EOF=false,cleanup=true,failure=null,blockUsed=0,blockLength=0,little=null,deadline=null;
 const edge=Buffer.alloc(12),isAborted=()=>o.signal!==undefined&&abortedOf(o.signal);
 const progress=()=>Object.freeze({...p,native_codes:Object.freeze({...codes}),source_EOF:EOF,in_flight_point_effect_unknown:inFlight,queued_frames:pending?1:0,aborted:isAborted()});
 const fail=(code,cause)=>{throw new Otv2PointStreamError(code,progress(),cause);};
 const bump=(key,n=1)=>{if(!Number.isSafeInteger(p[key]+n))fail('counter_limit');p[key]+=n;};
 const abort=()=>{if(isAborted())fail('aborted');};
 const checkDecoder=()=>{if(decoder&&(decoder.status().state==='fatal'||(deadline!==null&&performance.now()>=deadline)))decoder.push(EMPTY);};
 async function waitTask(task,timeoutCode,timeoutMs){
  abort();let timer,onAbort;const races=[task];
  if(timeoutMs!==null)races.push(new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Otv2PointStreamError(timeoutCode,progress())),timeoutMs);}));
  if(o.signal!==undefined)races.push(new Promise((_,reject)=>{onAbort=()=>reject(new Otv2PointStreamError('aborted',progress()));addEvent(o.signal,'abort',onAbort,{once:true});if(isAborted())onAbort();}));
  try{return await Promise.race(races);}finally{clearTimeout(timer);if(onAbort)removeEvent(o.signal,'abort',onAbort);}
 }
 async function pull(){
  checkDecoder();abort();let timer,onAbort;const races=[Promise.resolve().then(()=>Reflect.apply(nextMethod,iterator,[]))];
  if(deadline!==null)races.push(new Promise((_,reject)=>{const expire=()=>{const left=deadline-performance.now();if(left>0){timer=setTimeout(expire,Math.ceil(left));return;}try{checkDecoder();reject(new Otv2PointStreamError('deadline_state_mismatch',progress()));}catch(e){reject(e);}};timer=setTimeout(expire,Math.max(1,Math.ceil(deadline-performance.now())));}));
  if(o.signal!==undefined)races.push(new Promise((_,reject)=>{onAbort=()=>reject(new Otv2PointStreamError('aborted',progress()));addEvent(o.signal,'abort',onAbort,{once:true});if(isAborted())onAbort();}));
  try{const result=await Promise.race(races);checkDecoder();abort();return result;}finally{clearTimeout(timer);if(onAbort)removeEvent(o.signal,'abort',onAbort);}
 }
 async function flush(){
  if(!pending)return;const current=pending;pending=null;abort();
  let policy;try{policy=Reflect.apply(o.policyForFrame,undefined,[current.meta]);}catch(e){fail('policy_callback_failed',e);}
  if(types.isPromise(policy)){const error=new Otv2PointStreamError('async_policy_forbidden',progress());try{nativeThen(policy,undefined,()=>{});}catch{}throw error;}
  if(policy!==null){policy=ownDataRecord(policy,POLICY_KEYS,'policy_record');if(policy.frameIndex!==current.meta.frameIndex||policy.mpduSha256!==current.meta.mpduSha256)fail('policy_binding');}
  abort();
  if(current.oversize){bump('host_rejections');return;}
  if(policy===null){bump('policy_skips');return;}
  let result;const beforeCalls=native.status().calls;try{result=native.decode({mpdu:current.mpdu,fcs_bits_declared:current.meta.fcsBits,frameIndex:current.meta.frameIndex},policy);}catch(e){fail(e instanceof Otv2WasmError?e.code:'native_decode_failed',e);}finally{bump('native_calls',native.status().calls-beforeCalls);}
  if(result.code!==0){bump('native_rejections');const key=String(result.code);if(Object.keys(codes).length>=64&&!Object.hasOwn(codes,key))fail('native_code_limit');codes[key]=(codes[key]??0)+1;if(!Number.isSafeInteger(codes[key]))fail('counter_limit');return;}
  const Cbytes=result.written,Nbytes=Cbytes+1,line=Buffer.alloc(Nbytes);setBytes(line,result.jsonBytes);line[Cbytes]=10;
  const callbackBytes=Buffer.alloc(Nbytes);setBytes(callbackBytes,line);
  const meta=Object.freeze({...current.meta,C_JSON_bytes:Cbytes,NDJSON_bytes:Nbytes});
  abort();bump('points_started');inFlight=true;
  try{await waitTask(Promise.resolve().then(()=>{abort();return Reflect.apply(o.onPoint,undefined,[callbackBytes,meta]);}),'output_timeout',outputTimeout);}catch(e){fail(e instanceof Otv2PointStreamError?e.code:'output_callback_failed',e);}
  abort();bump('points_completed');bump('completed_C_JSON_bytes',Cbytes);bump('completed_NDJSON_bytes',Nbytes);outputHash.update(line);inFlight=false;
 }
 try{
  abort();native=await createOtv2WasmDecoder();abort();iterator=source[Symbol.asyncIterator]();if(!iterator||typeof iterator.next!=='function')fail('asyncIterator_required');nextMethod=iterator.next;
  decoder=new PcapngStream(frame=>{
   if(pending)fail('queue_contract');if(frame.fcs_bits_declared!==0&&frame.fcs_bits_declared!==32)fail('FCS_declaration');
   const n=lengthOf(frame.mpdu),index=p.frames_decoded,digest=createHash('sha256').update(frame.mpdu).digest('hex');bump('frames_decoded');
   const meta=Object.freeze({frameIndex:index,mpduSha256:digest,mpduBytes:n,fcsBits:frame.fcs_bits_declared,sectionIndex:frame.section_index,interfaceId:frame.interface_id});
   const oversize=n>OTV2_MAX_MPDU_BYTES;let mpdu=null;if(!oversize){mpdu=Buffer.alloc(n);setBytes(mpdu,frame.mpdu);}
   pending={meta,mpdu,oversize};p.queue_high_water_frames=1;p.queue_high_water_bytes=Math.max(p.queue_high_water_bytes,oversize?0:n);
  },partialTimeout);
  while(true){
   const rawStep=await pull(),step=ownDataRecord(rawStep,['done','value'],'iterator_result');if(typeof step.done!=='boolean')fail('iterator_done_boolean');
   if(step.done){EOF=true;decoder.finish();await flush();break;}
   const bytes=ownChunk(step.value);bump('chunks_read');bump('bytes_read',bytes.length);inputHash.update(bytes);
   let at=0;while(at<bytes.length){
    checkDecoder();abort();const first=blockUsed===0,n=Math.min((blockLength||12)-blockUsed,bytes.length-at,32768),part=bytes.subarray(at,at+n);
    decoder.push(part);if(first)deadline=performance.now()+partialTimeout;if(!blockLength)setBytes(edge,part,blockUsed);blockUsed+=n;at+=n;
    if(!blockLength&&blockUsed===12){if(edge.readUInt32BE(0)===0x0a0d0d0a)little=edge.readUInt32LE(8)===0x1a2b3c4d;blockLength=little?edge.readUInt32LE(4):edge.readUInt32BE(4);}
    if(blockLength&&blockUsed===blockLength){blockUsed=0;blockLength=0;deadline=null;await flush();}
    const status=decoder.status();if(status.buffered_bytes!==blockUsed||status.partial_deadline_active!==(blockUsed>0))fail('block_tracking_contract');
    await turn();checkDecoder();abort();
   }
   await turn();checkDecoder();abort();
  }
 }catch(error){failure=error instanceof Otv2PointStreamError?error:new Otv2PointStreamError('point_stream_failed',progress(),error);}
 finally{
  if(decoder?.status().state==='open')try{decoder.finish();}catch{}
  if(iterator&&!EOF){cleanup=false;let timer;try{const close=iterator.return;if(typeof close==='function')cleanup=await Promise.race([Promise.resolve().then(()=>Reflect.apply(close,iterator,[])).then(v=>v!==null&&typeof v==='object',()=>false),new Promise(r=>{timer=setTimeout(()=>r(false),1000);})]);}catch{}finally{clearTimeout(timer);}}
  native?.close();pending=null;
 }
 const result=Object.freeze({...progress(),source_cleanup_completed:cleanup,decoder_state:decoder?.status().state??null,input_sha256:inputHash.digest('hex'),completed_NDJSON_sha256:outputHash.digest('hex'),whole_stream_atomicity:false,delivery_confirmed:false,maximum_queue_frames:1,maximum_queue_payload_bytes:65535,wasm_memory_bytes:262144,pcapng_block_capacity_bytes:131072});
 if(failure){failure.progress=result;throw failure;}return result;
}
