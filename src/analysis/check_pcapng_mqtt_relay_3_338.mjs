/* Begrenzte Relay-Komposition. Ausschliesslich synthetische333-Bytes und127.0.0.1. */
import fs from 'node:fs';import path from 'node:path';import tls from 'node:tls';import {createHash,X509Certificate} from 'node:crypto';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import vm from 'node:vm';
import {performance} from 'node:perf_hooks';
import {relayPcapng,RELAY_MAX_QUEUE_FRAMES,RELAY_MAX_QUEUE_BYTES,RELAY_MAX_BATCH_FRAMES} from '../bridge/pcapng_mqtt_relay.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
if(process.argv.length!==3||!out)throw Error('NEUER_EVIDENCE_BELEG_ODER_- erforderlich');
const reportPath=out==='-'?null:path.resolve(out);
if(reportPath&&(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^pcapng-mqtt-relay-.+\.3\.338\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath)))throw Error('Neuer evidence/pcapng-mqtt-relay-*.3.338.json-Beleg erforderlich');
const files=['src/bridge/pcapng_mqtt_relay.mjs','src/analysis/check_pcapng_mqtt_relay_3_338.mjs','src/bridge/pcapng_stream.mjs','src/bridge/pcapng_frames.mjs','src/bridge/mqtt_frame_publish.mjs'];
const hashes=Object.fromEntries(files.map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));
const binding='evidence/export-chain-final.3.333.json',bindingHash=sha(fs.readFileSync(path.join(ROOT,binding))),chain=JSON.parse(fs.readFileSync(path.join(ROOT,binding)));
let assertions=0;const rows=[],commands=[];const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const fixtures=chain.positives.map(row=>{const b=fs.readFileSync(path.join(ROOT,row.artifact));check(sha(b)===row.actual_PCAPNG_sha256,'Unchanged actual333 C output');return{...row,buffer:b};});
const base={topic:'local338/raw',clientId:'Local338Test',fcs:'preserve',timeoutMs:3000,batchFrames:128};
const payload=(f,fcs)=>{const b=f.buffer,n=b.readUInt32LE(68);return b.subarray(72,72+n-(fcs==='strip-declared4'&&b[48]===32?4:0));};
function hashFrame(h,b){const n=Buffer.alloc(4);n.writeUInt32BE(b.length);h.update(n);h.update(b);}
function expectedHash(count,fcs){const h=createHash('sha256');for(let i=0;i<count;i++)hashFrame(h,payload(fixtures[i%7],fcs));return h.digest('hex');}
async function* chunks(b,plan=[65536]){let at=0,k=0;while(at<b.length){const n=plan[k++%plan.length];yield b.subarray(at,Math.min(b.length,at+n));at+=n;}}
async function rejected(source,options,code){let e;try{await relayPcapng(source,options);}catch(x){e=x;}check(!!e&&(code===undefined||e.code===code),'Expected '+code+', got '+e?.code);return e;}
const openssl='C:/Program Files/Git/usr/bin/openssl.exe';if(!fs.existsSync(openssl))throw Error('Lokales Git-OpenSSL fehlt');
const privateBase=path.join(ROOT,'private/work/mqtt-relay-3.338');fs.mkdirSync(privateBase,{recursive:true});const work=fs.mkdtempSync(path.join(privateBase,'run-'));
function put(n,b){fs.writeFileSync(path.join(work,n),b,{flag:'wx'});}
function ssl(args){const r=spawnSync(openssl,args,{cwd:work,env:{...process.env,RANDFILE:path.join(work,'random-seed')},encoding:'utf8',windowsHide:true,timeout:30000});commands.push({program:'local Git OpenSSL',arguments:args,exit:r.status});if(r.error||r.status!==0)throw Error('Local OpenSSL failed '+r.stderr);}
let ca,key,cert;
function decode(b){
 const packets=[];let at=0;while(b.length-at>=2){let n=0,mul=1,k=0,last;do{if(at+1+k>=b.length)return{packets,rest:b.subarray(at)};last=b[at+1+k];n+=(last&127)*mul;k++;mul*=128;if(k===4&&(last&128))throw Error('Remaining Length overflow');}while(last&128);
  if(k>1&&n<128**(k-1))throw Error('Noncanonical Remaining Length');const size=1+k+n;if(size>131072)throw Error('Local mock packet budget');if(at+size>b.length)break;packets.push({type:b[at],body:b.subarray(at+1+k,at+size)});at+=size;}
 return{packets,rest:b.subarray(at)};
}
/* No lifetime publication array: count/hash and seven constant expected MPDUs. */
async function broker(profile,action){
 const sockets=new Set(),timers=new Set(),h=createHash('sha256');const state={raw:0,secure:0,CONNECTs:0,DISCONNECTs:0,publications:0,logical_active:0,max_logical_active:0,errors:[],ACK_fragments:0};
 const error=s=>{if(state.errors.length<8)state.errors.push(s);};
 const later=(fn,n)=>{const t=setTimeout(()=>{timers.delete(t);fn();},n);timers.add(t);};
 const server=tls.createServer({key,cert,minVersion:'TLSv1.2'},s=>{
  state.secure++;let pending=Buffer.alloc(0),connected=false,ended=false;s.on('error',()=>{});
  const consume=chunk=>{pending=Buffer.concat([pending,chunk]);if(pending.length>262144){error('mock-buffer-limit');s.destroy();return;}let d;try{d=decode(pending);}catch(e){error(e.message);s.destroy();return;}pending=Buffer.from(d.rest);
   for(const p of d.packets){
    if(!connected){
     const prefix=Buffer.from([0,4,77,81,84,84,4,2,0,0]);if(p.type!==0x10||p.body.length<12||!p.body.subarray(0,10).equals(prefix)||p.body.readUInt16BE(10)!==p.body.length-12){error('CONNECT-profile');s.destroy();return;}
     check(p.body.subarray(12).toString('utf8')===base.clientId,'Fixed client-id');connected=true;state.CONNECTs++;state.logical_active++;state.max_logical_active=Math.max(state.max_logical_active,state.logical_active);const session=state.CONNECTs;
     profile.onConnect?.(state,session);const reply=Buffer.from([0x20,2,0,profile.rejectSession===session?5:0]);
     const ack=()=>{if(s.destroyed)return;if(profile.fragment){let i=0;const part=()=>{if(s.destroyed)return;s.write(reply.subarray(i,i+1));state.ACK_fragments++;if(++i<4)later(part,1);};part();}else{s.write(reply);state.ACK_fragments++;}};
     if(profile.delay)later(ack,profile.delay);else ack();
    }else if(p.type===0x30&&!ended){
     if(p.body.length<2){error('PUBLISH-short');s.destroy();return;}const n=p.body.readUInt16BE(0),topic=p.body.subarray(2,2+n).toString('utf8'),body=p.body.subarray(2+n);
     if(n>p.body.length-2||topic!==(profile.topic??base.topic)){error('PUBLISH-topic');s.destroy();return;}
     const expected=profile.expected?profile.expected(state.publications):payload(fixtures[state.publications%7],profile.fcs??'preserve');
     check(body.equals(expected),'Actual broker payload order/full opaque bytes/FCS');hashFrame(h,body);state.publications++;
    }else if(p.type===0xe0&&p.body.length===0&&!ended){ended=true;state.DISCONNECTs++;state.logical_active--;s.end();}
    else{error('unexpected-packet-'+p.type);s.destroy();return;}
   }
  };
  s.on('data',b=>{if(profile.fragmentInput)for(let i=0;i<b.length;i++)consume(b.subarray(i,i+1));else consume(b);});
 });
 server.on('connection',s=>{state.raw++;sockets.add(s);s.on('close',()=>sockets.delete(s));});server.on('tlsClientError',()=>{});
 await new Promise((res,rej)=>{server.once('error',rej);server.listen({host:'127.0.0.1',port:0},res);});
 try{const r=await action({url:'mqtts://127.0.0.1:'+server.address().port,state});check(state.errors.length===0,'Local broker has no protocol error: '+state.errors.join(','));return r;}
 finally{state.observed_sequence_sha256=h.digest('hex');for(const t of timers)clearTimeout(t);for(const s of sockets)s.destroy();await new Promise(res=>server.close(res));}
}
try{
 put('ca.cnf','[req]\ndistinguished_name=dn\nx509_extensions=ca\nprompt=no\n[dn]\nCN=Relay338 Local Test CA\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n');
 put('server.cnf','[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=127.0.0.1\n[server]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:127.0.0.1\n');
 ssl(['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','2','-config','ca.cnf','-keyout','ca.key','-out','ca.pem']);
 ssl(['req','-newkey','rsa:2048','-nodes','-config','server.cnf','-keyout','server.key','-out','server.csr']);
 ssl(['x509','-req','-in','server.csr','-CA','ca.pem','-CAkey','ca.key','-CAcreateserial','-sha256','-days','2','-extfile','server.cnf','-extensions','server','-out','server.pem']);
 ca=fs.readFileSync(path.join(work,'ca.pem'),'utf8');key=fs.readFileSync(path.join(work,'server.key'));cert=fs.readFileSync(path.join(work,'server.pem'));const x509=new X509Certificate(cert);
 check(Date.now()>=Date.parse(x509.validFrom)&&Date.now()<Date.parse(x509.validTo),'Certificate validity follows current local clock');
 const joined=Buffer.concat(fixtures.map(f=>f.buffer));
 for(const fcs of['preserve','strip-declared4'])for(const plan of[[1],[11,3,4093,2]]){
  await broker({fcs,fragment:true,fragmentInput:true},async({url,state})=>{
   const r=await relayPcapng(chunks(joined,plan),{...base,fcs,publish:true,broker:url,ca,batchFrames:3});
   check(r.source_EOF&&!r.aborted&&r.frames_write_completed===7&&state.publications===7,'Seven actual333 C files stream to local MQTT');check(r.completed_output_sequence_sha256===expectedHash(7,fcs),'Independent output sequence hash');
   check(r.session_attempts===state.CONNECTs&&state.max_logical_active===1&&!r.broker_delivery_confirmed,'One active explicit session/no delivery assurance');rows.push({case:'seven-C-fixtures',fcs,chunking:plan,result:r});
  });
 }
 const dry=await relayPcapng(chunks(joined,[5,1,77]),base);check(dry.mode==='dry-run'&&!dry.network_attempted&&dry.dry_run_frames===7&&dry.frames_write_completed===0,'Default dry-run has no network');check(!('frames'in dry)&&dry.completed_output_sequence_sha256===expectedHash(7,'preserve'),'Only bounded progress/hash, no lifetime frame array');rows.push({case:'default-dry-run',result:dry});
 // Fixed options and whole incoming chunk are secured before the first output await.
 const many=Buffer.concat(Array(67).fill(joined)),mutable=Buffer.from(many),opts={...base,publish:true,ca,batchFrames:128};let pulls=0;
 await broker({delay:15,onConnect(state,session){check(pulls===1,'Source backpressure: no new pull while output awaits');if(session===1){mutable.fill(0);opts.topic='changed';opts.clientId='Other';opts.fcs='strip-declared4';opts.broker='mqtts://127.0.0.1:1';}}},async({url,state})=>{
  opts.broker=url;const source={async *[Symbol.asyncIterator](){pulls++;yield mutable;}};const r=await relayPcapng(source,opts);
  check(r.frames_write_completed===469&&state.publications===469,'Entire caller chunk copied before asynchronous mutation');check(r.completed_output_sequence_sha256===expectedHash(469,'preserve'),'Original metadata/FCS context stays fixed across batches');check(state.max_logical_active===1,'Backpressure prevents overlapping sessions');rows.push({case:'chunk-and-option-mutation-backpressure',result:r});
 });
 // Real local TLS/MQTT path >16MiB, constant seven fixtures and one bounded source chunk.
 const repetitions=285,totalFrames=469*repetitions;let longPulls=0;
 await broker({onConnect(){check(longPulls<=repetitions,'Bounded long source pulls');}},async({url,state})=>{
  const source={async *[Symbol.asyncIterator](){for(let i=0;i<repetitions;i++){longPulls++;yield many;}}};
  const r=await relayPcapng(source,{...base,batchFrames:RELAY_MAX_BATCH_FRAMES,publish:true,broker:url,ca});
  check(r.bytes_read>16*1024*1024&&r.source_EOF&&r.frames_write_completed===totalFrames&&state.publications===totalFrames,'Actual local publication beyond eager reader16MiB limit');
  check(r.completed_output_sequence_sha256===expectedHash(totalFrames,'preserve')&&r.decoded_frame_sequence_sha256===r.completed_output_sequence_sha256,'Continuous exact frame sequence');check(r.queue_high_water_frames<=RELAY_MAX_QUEUE_FRAMES&&r.queue_high_water_bytes<=RELAY_MAX_QUEUE_BYTES&&state.max_logical_active===1,'Bounded queue and serial sessions over long run');
  rows.push({case:'continuous-over-16MiB-local-TLS',result:r,broker_publications:state.publications,logical_sessions:state.CONNECTs,source_chunks:longPulls});
 });
 // All option and native-byte import failures precede any connection.
 await broker({},async({url,state})=>{
  const net={...base,publish:true,broker:url,ca};let accessed=0;const source={async *[Symbol.asyncIterator](){accessed++;yield fixtures[0].buffer;}};
  for(const delta of[{topic:'bad/#'},{clientId:'!'},{fcs:'auto'},{batchFrames:0},{batchFrames:513},{publish:'true'},{broker:'mqtt://127.0.0.1:1'},{broker:'mqtts://user@127.0.0.1:1'},{broker:'mqtts://127.0.0.1:0'},{broker:'mqtts://127.0.0.1:1/path'},{ca:'-----BEGIN CERTIFICATE-----'},{ca:ca+'x'},{signal:{}},{timeoutMs:0},{partialTimeoutMs:9},{partialTimeoutMs:60001},{unknown:true}])await rejected(source,{...net,...delta});
  let getter=0;const accessor={...net};Object.defineProperty(accessor,'topic',{get(){getter++;return'bad';}});await rejected(source,accessor,'unknown_or_accessor_option');await rejected(source,new Proxy(net,{}),'plain_options_required');check(accessed===0&&getter===0&&state.raw===0,'All plain option/PEM/brand errors before source pull or network');
  for(const b of[new Proxy(Buffer.from(joined),{}),Buffer.from(new SharedArrayBuffer(joined.length)),Buffer.alloc(65537),new Uint8Array(joined),Object.create(Buffer.prototype)])await rejected(chunksValue(b),net,'relay_failed');
  const foreign=vm.runInNewContext('new SharedArrayBuffer(16)');await rejected(chunksValue(Buffer.from(foreign)),net,'relay_failed');
  const altered=Buffer.from(joined);Object.setPrototypeOf(altered,Uint8Array.prototype);await rejected(chunksValue(altered),net,'relay_failed');
  const detached=Buffer.from(new ArrayBuffer(32));structuredClone(detached.buffer,{transfer:[detached.buffer]});await rejected(chunksValue(detached),net,'relay_failed');
  const good=Buffer.from(joined);let hooks=0;Object.defineProperty(good,'length',{get(){hooks++;return 0;}});Object.defineProperty(good,'buffer',{get(){hooks++;return new SharedArrayBuffer(8);}});good.valueOf=()=>{hooks++;return Buffer.alloc(0);};
  const r=await relayPcapng(chunksValue(good),base);check(r.dry_run_frames===7&&hooks===0,'Native byte import ignores own getters/conversion hooks');check(state.raw===0,'No network on all invalid byte imports');rows.push({case:'preflight-and-intrinsic-byte-import',connections:state.raw});
  const empty=await relayPcapng(chunksValue(joined.subarray(0,60)),net);check(empty.source_EOF&&empty.session_attempts===0&&state.raw===0,'Valid header-only source never opens a session');
  await rejected(chunksValue(Buffer.alloc(0)),net,'relay_failed');check(state.raw===0,'Empty/invalid source has no implicit network');
  const onlyFCS=Buffer.alloc(80);fixtures[1].buffer.copy(onlyFCS,0,0,60);onlyFCS.writeUInt32LE(4,40);onlyFCS.writeUInt32LE(3,60);onlyFCS.writeUInt32LE(20,64);onlyFCS.writeUInt32LE(4,68);onlyFCS.writeUInt32LE(20,76);
  const zero=await rejected(chunksValue(onlyFCS),{...net,fcs:'strip-declared4'},'relay_failed');check(zero.cause.code==='empty_frame_after_FCS_strip'&&zero.progress.publish_batches_attempted===1&&zero.progress.session_attempts===0&&!zero.progress.network_attempted&&zero.progress.publisher_partial_progress===null&&state.raw===0,'Publisher preflight failure is not counted as an actual TLS attempt');
  const dryZero=await rejected(chunksValue(onlyFCS),{...base,fcs:'strip-declared4'},'relay_failed');check(dryZero.cause.code==='empty_frame_after_FCS_strip'&&dryZero.progress.session_attempts===0&&!dryZero.progress.network_attempted&&dryZero.progress.publisher_partial_progress===null&&state.raw===0,'Dry-run empty stripped payload has no fabricated TLS progress');rows.push({case:'zero-payload-after-explicit-FCS-strip',error:zero.cause.code,progress:zero.progress,dry_run_progress:dryZero.progress});
 });
 // Errors in a later quantum cannot revoke completed batches, and discard that quantum's queue.
 await broker({expected:()=>payload(fixtures[0],'preserve')},async({url,state})=>{
  const source={async *[Symbol.asyncIterator](){yield fixtures[0].buffer;yield Buffer.concat([fixtures[0].buffer,Buffer.from([1])]);}};
  const e=await rejected(source,{...base,publish:true,broker:url,ca},'relay_failed');check(e.progress.frames_write_completed===2&&state.publications===2&&e.progress.source_EOF&&!e.progress.whole_stream_atomicity,'EOF truncation keeps already completed prefix without rollback');check(e.cause.code==='truncated_block','Explicit EOF checks incomplete tail');rows.push({case:'late-truncated-EOF',error:e.cause.code,progress:e.progress});
 });
 await broker({expected:()=>payload(fixtures[0],'preserve')},async({url,state})=>{
  const invalid=Buffer.from(fixtures[0].buffer);invalid[invalid.length-1]^=1;
  const source={async *[Symbol.asyncIterator](){yield fixtures[0].buffer;yield Buffer.concat([fixtures[0].buffer,invalid]);}};
  const e=await rejected(source,{...base,publish:true,broker:url,ca},'relay_failed');check(e.progress.frames_write_completed===1&&e.progress.decoded_frames===2&&e.progress.dropped_unflushed_frames===1&&state.publications===1,'Malformed later block discards unflushed quantum prefix');rows.push({case:'late-malformed-block',error:e.cause.code,progress:e.progress});
 });
 await broker({rejectSession:2},async({url,state})=>{
  const e=await rejected(chunksValue(joined),{...base,batchFrames:1,publish:true,broker:url,ca},'relay_failed');check(e.progress.frames_write_completed===1&&e.progress.session_attempts===2&&state.raw===2&&state.publications===1,'No retry after rejected second batch; first write prefix retained');check(e.progress.publisher_partial_progress.QoS0_packet_writes_completed===0&&e.progress.dropped_unflushed_frames===6,'Publisher partial progress and dropped queue explicit');rows.push({case:'second-session-rejected',error:e.cause.code,progress:e.progress});
 });
 // Abort never promises to interrupt the immutable publisher's active bounded session.
 let controller;await broker({onConnect(){controller.abort();}},async({url,state})=>{
  controller=new AbortController();const r=await relayPcapng(chunksValue(joined),{...base,batchFrames:1,publish:true,broker:url,ca,signal:controller.signal});
  check(r.aborted&&!r.source_EOF&&r.frames_write_completed===1&&r.dropped_unflushed_frames===6&&state.CONNECTs===1&&state.publications===1,'Abort during active session waits for this batch, never starts next');rows.push({case:'abort-during-active-bounded-session',result:r});
 });
 controller=new AbortController();controller.abort();let earlyPulls=0;
 const early=await relayPcapng({async *[Symbol.asyncIterator](){earlyPulls++;yield joined;}},{...base,signal:controller.signal});check(early.aborted&&earlyPulls===0&&!early.network_attempted,'Already-aborted signal prevents source pull');rows.push({case:'abort-before-first-pull',result:early});
 let returned=0,resolveNext;controller=new AbortController();const blocked={ [Symbol.asyncIterator](){return{next(){return new Promise(resolve=>{resolveNext=resolve;});},return(){returned++;resolveNext?.({done:true});return Promise.resolve({done:true});}};}};
 const wait=relayPcapng(blocked,{...base,signal:controller.signal});await new Promise(r=>setTimeout(r,15));controller.abort();const cancelled=await wait;check(cancelled.aborted&&returned===1&&cancelled.source_cleanup_completed&&!cancelled.source_EOF,'Abort pending cooperative source requests bounded iterator cleanup');rows.push({case:'abort-pending-source',result:cancelled});
 // Partial deadlines propagate while next() is pending, without an abort event.
 let partialReturns=0;const stalled={ [Symbol.asyncIterator](){let n=0;return{next(){if(n++===0)return Promise.resolve({value:fixtures[0].buffer.subarray(0,1),done:false});return new Promise(()=>{});},return(){partialReturns++;return{done:true};}};}};
 const partialStart=performance.now(),partial=await rejected(stalled,{...base,partialTimeoutMs:25},'relay_failed');check(partial.cause.code==='partial_timeout'&&partialReturns===1&&!partial.progress.aborted&&partial.progress.decoder_state==='fatal'&&performance.now()-partialStart<1000,'Pending next receives original337 partial_timeout without Abort');rows.push({case:'partial-deadline-pending-source',error:partial.cause.code,progress:partial.progress});
 // A complete60-byte header is a valid block boundary, with no source idle timer.
 let boundaryNext,boundaryReturned=0,settled=false;controller=new AbortController();const boundary={ [Symbol.asyncIterator](){let n=0;return{next(){if(n++===0)return Promise.resolve({value:fixtures[0].buffer.subarray(0,60),done:false});return new Promise(resolve=>{boundaryNext=resolve;});},return(){boundaryReturned++;boundaryNext?.({done:true});return{done:true};}};}};
 const pendingBoundary=relayPcapng(boundary,{...base,partialTimeoutMs:15,signal:controller.signal}).then(r=>{settled=true;return r;});await new Promise(r=>setTimeout(r,50));check(!settled,'No general idle timeout at a complete block boundary');controller.abort();const boundaryResult=await pendingBoundary;check(boundaryResult.aborted&&boundaryResult.decoder_state==='finished'&&boundaryReturned===1,'Complete boundary remains idle until explicit abort');rows.push({case:'complete-boundary-no-idle-deadline',result:boundaryResult});
 // Later tiny chunks must not renew the first-byte deadline.
 let tinyPulls=0,tinyTimer;const tiny={ [Symbol.asyncIterator](){return{next(){const n=tinyPulls++;if(n===0)return Promise.resolve({value:fixtures[0].buffer.subarray(0,1),done:false});return new Promise(resolve=>{tinyTimer=setTimeout(()=>resolve({value:fixtures[0].buffer.subarray(n,n+1),done:false}),12);});},return(){clearTimeout(tinyTimer);return{done:true};}};}};
 const tinyError=await rejected(tiny,{...base,partialTimeoutMs:35},'relay_failed');check(tinyError.cause.code==='partial_timeout'&&tinyPulls<=5,'Partial deadline is not a sliding timer renewed by tiny source chunks');rows.push({case:'first-byte-deadline-not-renewed',source_pulls:tinyPulls,error:tinyError.cause.code,progress:tinyError.progress});
 // Complete a previous partial IDB and start an SPB in the same source chunk.
 let rolloverAt=0,rolloverTimer;const rollover={ [Symbol.asyncIterator](){let n=0;return{next(){if(n++===0)return Promise.resolve({value:fixtures[0].buffer.subarray(0,29),done:false});if(n===2)return new Promise(resolve=>{rolloverTimer=setTimeout(()=>{rolloverAt=performance.now();resolve({value:fixtures[0].buffer.subarray(29,61),done:false});},30);});return new Promise(()=>{});},return(){clearTimeout(rolloverTimer);return{done:true};}};}};
 const rolloverError=await rejected(rollover,{...base,partialTimeoutMs:60},'relay_failed');check(rolloverError.cause.code==='partial_timeout'&&performance.now()-rolloverAt>=55,'A newly started partial block gets its own first-byte deadline after old block completion');rows.push({case:'same-chunk-partial-block-generation',error:rolloverError.cause.code,progress:rolloverError.progress});
 await broker({delay:70,expected:()=>payload(fixtures[0],'preserve')},async({url,state})=>{
  let pulls=0;const source={async *[Symbol.asyncIterator](){pulls++;yield Buffer.concat([fixtures[0].buffer,fixtures[0].buffer.subarray(0,1)]);pulls++;yield fixtures[0].buffer;}};
  const error=await rejected(source,{...base,publish:true,broker:url,ca,partialTimeoutMs:20},'relay_failed');check(error.cause.code==='partial_timeout'&&pulls===1&&state.publications===1&&error.progress.frames_write_completed===1&&error.progress.session_attempts===1,'Deadline during active output keeps completed batch and fails before another source pull');rows.push({case:'partial-deadline-during-bounded-output',error:error.cause.code,progress:error.progress});
 });
 // Fairness also covers empty and synchronously supplied dry-run chunks.
 for(const value of[Buffer.alloc(0),fixtures[0].buffer]){
  controller=new AbortController();let fastPulls=0,fastReturned=0;const fast={ [Symbol.asyncIterator](){return{next(){fastPulls++;return Promise.resolve({value,done:false});},return(){fastReturned++;return{done:true};}};}};
  const timer=setTimeout(()=>controller.abort(),15);let r;try{r=await relayPcapng(fast,{...base,signal:controller.signal});}finally{clearTimeout(timer);}check(r.aborted&&fastPulls>0&&fastReturned===1&&!r.network_attempted,'Timer abort reaches an always-ready trusted producer without microtask starvation');rows.push({case:value.length?'fairness-ready-frame-source':'fairness-empty-chunk-source',source_pulls:fastPulls,result:r});
 }
 let cleanup=0;const failedSource={ [Symbol.asyncIterator](){let n=0;return{next(){if(n++===0)return Promise.resolve({value:joined,done:false});throw Error('synthetic-source-failure');},return(){cleanup++;return{done:true};}};}};
 const e=await rejected(failedSource,base,'relay_failed');check(e.progress.dry_run_frames===7&&!e.progress.source_EOF&&cleanup===1&&e.progress.source_cleanup_completed,'Source failure has explicit completed prefix/cleanup');rows.push({case:'source-failure',progress:e.progress});
 for(const mode of['throwing-getter','throwing-return','never-settling-return','missing-return','invalid-return-result']){
  const source={ [Symbol.asyncIterator](){const it={next(){throw Error('original-source-error');}};if(mode==='throwing-getter')Object.defineProperty(it,'return',{get(){throw Error('cleanup-getter-error');}});else if(mode!=='missing-return')it.return=()=>{if(mode==='throwing-return')throw Error('cleanup-call-error');if(mode==='invalid-return-result')return undefined;return new Promise(()=>{});};return it;}};
  const error=await rejected(source,base,'relay_failed');check(error.cause.message==='original-source-error'&&!error.progress.source_cleanup_completed,'Cleanup problem preserves original failure and bounded return wait: '+mode);rows.push({case:mode,original_error:error.cause.message,progress:error.progress});
 }
 for(const[p,h]of Object.entries(hashes))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged implementation binding '+p);check(sha(fs.readFileSync(path.join(ROOT,binding)))===bindingHash,'Unchanged actual333 fixture binding');
 const report={ok:true,work_milestone:'3.338',component:'bounded asyncIterable PCAPNG to MQTT3.1.1/TLS batch relay',created_utc:new Date().toISOString(),source_sha256:hashes,binding_sha256:{[binding]:bindingHash},actual_C_fixture_files:fixtures.map(f=>({artifact:f.artifact,sha256:f.actual_PCAPNG_sha256})),assertions,cases:rows,OpenSSL_commands:commands,certificate_validity:{from:x509.validFrom,to:x509.validTo},ephemeral_material:'project/private/work/mqtt-relay-3.338 only; no certificate/private key bytes in report',test_bind_host:'127.0.0.1',public_broker_connections:0,AP_COM_or_live_serial_access:false,old_C_builds_repeated:false,source_ingest:'trusted synthetic asyncIterable only',OpenTrafficMap_target_confirmed:false,TLS_verification_disabled:false,whole_stream_atomicity:false,broker_delivery_confirmed:false,limits:['Each bounded batch uses a separate explicit TLS session; QoS0 writes are not a delivery acknowledgement.','Abort stops between source pulls/batches; an active immutable336 publish must finish or hit its deadline.','frames_write_completed/sequence hash count fully completed batches; failed-batch write prefixes occur only in publisher_partial_progress. Dropped queued frames are not guaranteed never written.','Previously completed batches cannot be rolled back after source/stream/session failure.','Source iterator code must cooperate; no arbitrary-code cancellation or sandbox guarantee.','The unchanged337 partial-block deadline includes time spent waiting for batch output.','No UART/TCP input adapter or hardware/RF success is established.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,cases:rows.length,long_stream_bytes:many.length*repetitions,long_stream_frames:totalFrames,public_connections:0}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:hashes,OpenSSL_commands:commands},null,2)+'\n',{flag:'wx'});throw e;}
async function* chunksValue(value){yield value;}
