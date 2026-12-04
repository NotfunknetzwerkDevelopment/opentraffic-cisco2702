/* Generischer MQTT3.1.1/QoS0-Hostexport. Kein OpenTrafficMap-Protokollprofil. */
import fs from 'node:fs';import path from 'node:path';import tls from 'node:tls';import {isIP} from 'node:net';import {isProxy} from 'node:util/types';import {fileURLToPath} from 'node:url';
import {createHash,X509Certificate} from 'node:crypto';import {parsePcapngFrames,MAX_PCAPNG_BYTES} from './pcapng_frames.mjs';
export const MAX_BATCH_FRAMES=4096,MAX_PACKET_BYTES=131072,MAX_BATCH_BYTES=8388608;
const sha=b=>createHash('sha256').update(b).digest('hex');
export class MqttFrameError extends Error{constructor(code,stage='preflight',progress={}){super(code);this.name='MqttFrameError';this.code=code;this.stage=stage;this.progress=progress;}}
function fail(code){throw new MqttFrameError(code);}
function text(s,name){
 if(typeof s!=='string'||!s.length)fail(name+'_required');
 for(const ch of s){const n=ch.codePointAt(0);if(n===0||(n>=0xd800&&n<=0xdfff)||n<32||(n>=127&&n<=159)||(n>=0xfdd0&&n<=0xfdef)||(n&0xffff)>=0xfffe)fail(name+'_UTF8');}
 const b=Buffer.from(s,'utf8');if(b.length>65535)fail(name+'_length');return b;
}
function lengthBytes(n){const a=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;a.push(b);}while(n);return Buffer.from(a);}
function stringBytes(b){const n=Buffer.alloc(2);n.writeUInt16BE(b.length);return Buffer.concat([n,b]);}
function packet(type,body){const p=Buffer.concat([Buffer.from([type]),lengthBytes(body.length),body]);if(p.length>MAX_PACKET_BYTES)fail('packet_budget');return p;}
function optionsSnapshot(options){
 if(!options||typeof options!=='object'||isProxy(options))fail('plain_options_required');
 const proto=Object.getPrototypeOf(options);if(proto!==Object.prototype&&proto!==null)fail('plain_options_required');
 const d=Object.getOwnPropertyDescriptors(options),o={};
 for(const key of Reflect.ownKeys(d)){
  if(typeof key!=='string'||!['topic','clientId','fcs','publish','broker','ca','timeoutMs'].includes(key)||!('value' in d[key]))fail('unknown_or_accessor_option');
  o[key]=d[key].value;
 }
 return o;
}
function certificates(value){
 if(typeof value!=='string'||Buffer.byteLength(value)>65536)fail('CA_certificate');
 const pattern=/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g,blocks=[];
 let end=0,match;
 while((match=pattern.exec(value))!==null){
  if(!/^[ \t\r\n]*$/.test(value.slice(end,match.index)))fail('CA_certificate');
  if(!/^[A-Za-z0-9+/= \t\r\n]+$/.test(match[1]))fail('CA_certificate');
  const base64=match[1].replace(/[ \t\r\n]/g,'');
  if(!base64||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))fail('CA_certificate');
  const der=Buffer.from(base64,'base64');if(der.toString('base64')!==base64)fail('CA_certificate');
  try{if(!new X509Certificate(der).raw.equals(der))fail('CA_certificate');}catch{fail('CA_certificate');}
  blocks.push('-----BEGIN CERTIFICATE-----\n'+base64.match(/.{1,64}/g).join('\n')+'\n-----END CERTIFICATE-----\n');
  end=pattern.lastIndex;
 }
 if(!blocks.length||!/^[ \t\r\n]*$/.test(value.slice(end)))fail('CA_certificate');
 return blocks.join('');
}
/* Der bestehende Reader sichert alle Eingabebytes intrinsisch, BEVOR Optionen
 * geprueft werden. Vor TLS werden alle Metadaten und alle Pakete vorbereitet.
 * Kein Socket wird ohne publish===true UND explizite mqtts://-URI geoeffnet.
 * QoS0 bestaetigt keine Brokerzustellung. Keine Retries/Subscriptions/Will/
 * Credentials/Remotecommands, keine implizite Legacy-Tailnormalisierung.
 */
export async function mqttFramePublish(input,options){
 const frames=parsePcapngFrames(input),o=optionsSnapshot(options);
 if(!frames.length)fail('empty_batch');if(frames.length>MAX_BATCH_FRAMES)fail('frame_budget');
 const topic=text(o.topic,'topic');if(o.topic.includes('+')||o.topic.includes('#'))fail('topic_wildcard');
 const client=text(o.clientId,'client_id');
 // Bewusst das von jedem MQTT3.1.1-Server zu akzeptierende portable Profil.
 if(!/^[A-Za-z0-9]{1,23}$/.test(o.clientId))fail('client_id_portable_profile');
 if(!['preserve','strip-declared4'].includes(o.fcs))fail('explicit_FCS_handling_required');
 if(o.publish!==undefined&&typeof o.publish!=='boolean')fail('publish_boolean');
 const publish=o.publish===true,timeout=o.timeoutMs??5000;
 if(!Number.isInteger(timeout)||timeout<50||timeout>10000)fail('timeout_limit');
 let broker=null,host=null,port=null,ca;
 if(publish){
  if(typeof o.broker!=='string'||!o.broker.startsWith('mqtts://'))fail('explicit_mqtts_broker_required');
  if(/[\u0000-\u0020\u007f]/.test(o.broker)||o.broker.slice(8).split(/[/?#]/,1)[0].includes('@'))fail('broker_URI');
  let u;try{u=new URL(o.broker);}catch{fail('broker_URI');}
  if(u.protocol!=='mqtts:'||!u.hostname||u.username||u.password||u.search||u.hash||(u.pathname&&u.pathname!=='/'))fail('broker_URI');
  host=u.hostname.replace(/^\[|\]$/g,'');port=u.port?Number(u.port):8883;
  if(!isIP(host)&&!/^[A-Za-z0-9.-]+$/.test(host))fail('broker_URI');
  if(!Number.isInteger(port)||port<1||port>65535)fail('broker_port');broker='mqtts://'+u.host;
  if(o.ca!==undefined)ca=certificates(o.ca);
 }else if(o.broker!==undefined||o.ca!==undefined)fail('broker_requires_explicit_publish');
 // PEM/base64/complete DER were checked above. Context creation alone can
 // silently ignore malformed trust input and is NOT the validation boundary.
 let secureContext;if(publish){try{secureContext=tls.createSecureContext({ca,minVersion:'TLSv1.2'});}catch{fail('CA_certificate');}}
 const connect=packet(0x10,Buffer.concat([Buffer.from([0,4,77,81,84,84,4,2,0,0]),stringBytes(client)]));
 const prepared=[],metadata=[];let batchBytes=connect.length+2;
 for(const f of frames){
  const strip=o.fcs==='strip-declared4'&&f.fcs_bits_declared===32;
  const payload=strip?f.mpdu.subarray(0,f.mpdu.length-4):f.mpdu;
  if(!payload.length)fail('empty_frame_after_FCS_strip');
  const p=packet(0x30,Buffer.concat([stringBytes(topic),payload]));batchBytes+=p.length;if(batchBytes>MAX_BATCH_BYTES)fail('batch_budget');
  prepared.push(p);metadata.push({source_frame_bytes:f.mpdu.length,payload_bytes:payload.length,payload_sha256:sha(payload),source_fcs_bits_declared:f.fcs_bits_declared,FCS_action:strip?'stripped-declared4':'preserved'});
 }
 const summary={mode:publish?'publish':'dry-run',topic:o.topic,client_id:o.clientId,client_id_profile:'MQTT3.1.1 portable ASCII alnum1..23',FCS_handling:o.fcs,
  frames:metadata,frame_count:metadata.length,MQTT_version:'3.1.1',QoS:0,retain:false,packet_batch_bytes:batchBytes,network_attempted:publish,
  broker_delivery_confirmed:false,legacy_tail_transformation:false,GN_filter:false,RF_reception_proven:false};
 if(!publish)return summary;
 return new Promise((resolve,reject)=>{
  let socket,settled=false,state='TLS',connack=Buffer.alloc(0),connackResolve,writeCompleted=0,disconnectWritten=false,backpressure=0,ending=false;
  const waiters=new Set(),ack=new Promise(r=>{connackResolve=r;});
  const progress=()=>({connack_accepted:state!=='TLS'&&state!=='CONNACK',QoS0_packet_writes_completed:writeCompleted,disconnect_write_completed:disconnectWritten,broker_delivery_confirmed:false});
  const stop=(code)=>{if(settled)return;settled=true;clearTimeout(timer);const e=new MqttFrameError(code,state,progress());for(const rejectWrite of waiters)rejectWrite(e);waiters.clear();connackResolve();socket?.destroy();reject(e);};
  const timer=setTimeout(()=>stop('deadline_exceeded'),timeout);
  function write(p){return new Promise((res,rej)=>{
   let callback=false,drained=false,known=false,finished=false;
   const cleanup=()=>{socket.removeListener('drain',onDrain);waiters.delete(abort);};
   const finish=()=>{if(!finished&&known&&callback&&drained){finished=true;cleanup();res();}};
   const abort=e=>{if(!finished){finished=true;cleanup();rej(e);}};const onDrain=()=>{drained=true;finish();};
   waiters.add(abort);socket.once('drain',onDrain);
   try{const ok=socket.write(p,e=>{if(e){abort(e);return;}callback=true;finish();});known=true;if(ok)drained=true;else backpressure++;finish();}catch(e){abort(e);}
  });}
  try{socket=tls.connect({host,port,servername:isIP(host)?undefined:host,secureContext,rejectUnauthorized:true,minVersion:'TLSv1.2',autoSelectFamily:false,highWaterMark:1024});}
  catch{stop('TLS_setup_failed');return;}
  socket.once('error',()=>stop('TLS_or_socket_error'));
  socket.on('data',b=>{
   if(settled)return;if(state!=='CONNACK'){stop('unexpected_server_packet');return;}
   if(connack.length+b.length>4){stop('CONNACK_length');return;}connack=Buffer.concat([connack,b]);
   if(connack.length>=1&&connack[0]!==0x20){stop('CONNACK_header');return;}
   if(connack.length>=2&&connack[1]!==2){stop('CONNACK_length');return;}
   if(connack.length===4){
    if(connack[2]!==0||connack[3]>5){stop('CONNACK_flags_or_code');return;}
    if(connack[3]!==0){stop('CONNACK_rejected_'+connack[3]);return;}
    state='PUBLISH';connackResolve();
   }
  });
  socket.on('end',()=>{if(!settled&&!ending)stop('premature_server_end');});
  socket.once('close',hadError=>{
   if(settled)return;if(!ending||hadError){stop('premature_socket_close');return;}
   settled=true;clearTimeout(timer);resolve({...summary,broker,connack_accepted:true,QoS0_packet_writes_completed:writeCompleted,
    disconnect_write_completed:disconnectWritten,TLS_connection_closed:true,write_backpressure_events:backpressure,broker_delivery_confirmed:false});
  });
  socket.once('secureConnect',()=>{
   if(settled)return;if(!socket.authorized){stop('TLS_certificate_unverified');return;}socket.disableRenegotiation();state='CONNACK';
   (async()=>{
    try{await write(connect);await ack;if(settled)return;
     for(const p of prepared){if(settled)return;await write(p);writeCompleted++;}
     if(settled)return;state='DISCONNECT';await write(Buffer.from([0xe0,0]));disconnectWritten=true;ending=true;state='CLOSING';socket.end();
    }catch{stop('write_failed');}
   })();
  });
 });
}

function readLocal(file,limit){
 if(typeof file!=='string'||!file||file.includes('\0')||/^[\\/]{2}/.test(file)||(file.includes(':')&&(!/^[a-z]:[\\/]/i.test(file)||file.slice(2).includes(':'))))fail('local_file_required');
 const p=path.resolve(file);if([file,p].some(v=>v.split(/[\\/]/).some(s=>/^(?:CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[0-9¹²³]+|LPT[0-9¹²³]+)(?:\.|:|$)/i.test(s.replace(/[ .]+$/,'')))))fail('device_path');
 let fd;try{const info=fs.lstatSync(p);if(!info.isFile()||info.isSymbolicLink()||info.size>limit)fail('regular_bounded_file_required');fd=fs.openSync(p,'r');const first=fs.fstatSync(fd);if(!first.isFile()||first.size>limit)fail('regular_bounded_file_required');
  const b=Buffer.alloc(first.size);let at=0;while(at<b.length){const n=fs.readSync(fd,b,at,b.length-at,null);if(!n)fail('file_changed');at+=n;}const last=fs.fstatSync(fd);
  if(fs.readSync(fd,Buffer.alloc(1),0,1,null)||first.size!==last.size||first.mtimeMs!==last.mtimeMs||first.ctimeMs!==last.ctimeMs)fail('file_changed');return b;
 }catch(e){if(e instanceof MqttFrameError)throw e;fail('file_read_failed');}finally{if(fd!==undefined)fs.closeSync(fd);}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 (async()=>{try{const args=process.argv.slice(2),o={},fields={'--topic':'topic','--client-id':'clientId','--fcs':'fcs','--broker':'broker','--timeout-ms':'timeoutMs'};let input,caFile;
   for(let i=0;i<args.length;i++){const k=args[i];if(k==='--publish'){if(o.publish!==undefined)fail('duplicate_option');o.publish=true;continue;}const v=args[++i];if(v===undefined)fail('option_value');
    if(k==='--input'){if(input!==undefined)fail('duplicate_option');input=v;}else if(k==='--ca'){if(caFile!==undefined)fail('duplicate_option');caFile=v;}else if(fields[k]){if(o[fields[k]]!==undefined)fail('duplicate_option');o[fields[k]]=v;}else fail('unknown_option');}
   if(o.timeoutMs!==undefined){if(!/^\d+$/.test(o.timeoutMs))fail('timeout_limit');o.timeoutMs=Number(o.timeoutMs);}
   const bytes=readLocal(input,MAX_PCAPNG_BYTES);if(caFile!==undefined)o.ca=readLocal(caFile,65536).toString('utf8');console.log(JSON.stringify({ok:true,...await mqttFramePublish(bytes,o)}));
  }catch(e){console.error(JSON.stringify({ok:false,error:e instanceof MqttFrameError?e.code:e.code??'input_failed',stage:e.stage??'preflight',progress:e.progress??null}));process.exitCode=1;}})();
}
