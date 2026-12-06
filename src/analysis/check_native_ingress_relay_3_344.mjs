/* Neue Integration: bestaetigte eigene C-Callbackbytes -> unveraenderter
 * Hostdecoder/Relay. Nur eigene synthetische Fixtures und localhost-TLS.
 */
import fs from 'node:fs';import path from 'node:path';import tls from 'node:tls';
import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {PcapngStream} from '../bridge/pcapng_stream.mjs';
import {parsePcapngFrames} from '../bridge/pcapng_frames.mjs';
import {relayPcapng} from '../bridge/pcapng_mqtt_relay.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),[authorArg,outArg]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
if(process.argv.length!==4||!authorArg||!outArg)throw Error('AUTHOR_REPORT NEUER_EVIDENCE_BELEG');
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const out=path.resolve(outArg);if(path.dirname(out)!==path.join(ROOT,'evidence')||!/^native-ingress-relay-.+\.3\.344\.json$/.test(path.basename(out))||fs.existsSync(out))throw Error('Neuer evidence/native-ingress-relay-*.3.344.json Beleg');
const resolve=p=>{const x=fs.realpathSync(path.resolve(ROOT,p));if(!within(fs.realpathSync(ROOT),x))throw Error('Quelle ausserhalbProjekt');return x;};
const authorPath=resolve(authorArg),authorRaw=fs.readFileSync(authorPath),author=JSON.parse(authorRaw);
if(!author.ok||author.work_milestone!=='3.344'||author.production_ELF.sha256!=='f8b0a049aff28576b631ed04025a73ac03cfb851e7a1adac8e71c781514e390c')throw Error('Gepruefter eigener344Produktionsbuild erforderlich');
const sources=['src/analysis/check_native_ingress_relay_3_344.mjs','src/bridge/pcapng_stream.mjs','src/bridge/pcapng_frames.mjs','src/bridge/pcapng_mqtt_relay.mjs','src/bridge/mqtt_frame_publish.mjs'];
const hashes=Object.fromEntries(sources.map(p=>[p,sha(fs.readFileSync(resolve(p)))]));
for(const[p,h]of Object.entries(author.source_sha256))if(sha(fs.readFileSync(resolve(p)))!==h)throw Error('Author source changed '+p);
const indexRaw=fs.readFileSync(resolve(author.fixtures_index.path));if(sha(indexRaw)!==author.fixtures_index.sha256)throw Error('Callbackindex binding');
const index=JSON.parse(indexRaw);if(index.production_ELF_sha256!==author.production_ELF.sha256||index.fixtures.length!==4)throw Error('Callbackindex profile');
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const fixtures=index.fixtures.map(f=>{const bytes=fs.readFileSync(resolve(f.path));check(sha(bytes)===f.sha256&&bytes.length===f.sent_bytes,f.name+' confirmed actual C prefix');return{...f,bytes,mpdu:Buffer.from(f.mpdu_hex,'hex')};});
const complete=fixtures.filter(f=>f.complete),partial=fixtures.find(f=>!f.complete);
check(complete.length===3&&partial?.sent_bytes===79&&partial.record_bytes===160&&partial.return_code===-704,'Three complete and one real partial transfer');
check(complete.map(x=>x.name).join('|')==='good-unsecured-ITS|protected-opaque|bad-FCS','Fixed own synthetic cases');
check(complete.map(x=>x.expected_link_status).join(',')==='0,-203,-206'&&complete.map(x=>x.expected_gn_status).join(',')==='0,1,1','Analysis failures did not filter callbackbytes');
const wire=Buffer.concat(complete.map(f=>f.bytes));
for(const f of complete){const frames=parsePcapngFrames(f.bytes);check(f.return_code===0&&f.sent_bytes===f.record_bytes&&frames.length===1,f.name+' exact complete record');check(frames[0].mpdu.equals(f.mpdu)&&frames[0].fcs_bits_declared===(f.input_format===1?32:0),f.name+' full opaque MPDU and FCS');}
const chunkChecks=[];
for(const plan of [[1],[7],[64,3,128]]){let n=0,k=0;const decoder=new PcapngStream(f=>{const expected=complete[n];check(!!expected&&f.section_index===n&&f.mpdu.equals(expected.mpdu), 'Repeated sections preserve actual C bytes');check(f.fcs_bits_declared===(expected.input_format===1?32:0),'Repeated sections preserve declarations');n++;});for(let at=0;at<wire.length;){const size=plan[k++%plan.length];decoder.push(wire.subarray(at,Math.min(wire.length,at+size)));at+=size;}const status=decoder.finish();check(status.state==='finished'&&status.sections_validated===3&&n===3,'All C sections finish');chunkChecks.push({plan,chunks:k,...status});}
let partialFrames=0;const cut=new PcapngStream(()=>partialFrames++);cut.push(partial.bytes);let cutError;try{cut.finish();}catch(e){cutError=e.code;}check(cutError==='truncated_block'&&partialFrames===0,'Real C partial transfer is not a complete frame');
let repairedFrames=0,appendError;const append=new PcapngStream(()=>repairedFrames++);try{append.push(Buffer.concat([partial.bytes,complete[0].bytes]));append.finish();}catch(e){appendError=e.code;}check(!!appendError&&repairedFrames===0&&append.status().state==='fatal','A new section does not repair the truncated record');
async function* chunks(bytes,step=7){for(let at=0;at<bytes.length;at+=step)yield bytes.subarray(at,Math.min(bytes.length,at+step));}
function sequence(fcs){const h=createHash('sha256');for(const f of complete){const b=fcs==='strip-declared4'&&f.input_format===1?f.mpdu.subarray(0,-4):f.mpdu;const n=Buffer.alloc(4);n.writeUInt32BE(b.length);h.update(n);h.update(b);}return h.digest('hex');}
const base={topic:'local344/raw',clientId:'NativeIngress344',fcs:'preserve',batchFrames:2,timeoutMs:2500};
const dry=[];for(const fcs of ['preserve','strip-declared4']){const r=await relayPcapng(chunks(wire),{...base,fcs});check(r.mode==='dry-run'&&r.decoded_frames===3&&r.dry_run_frames===3&&r.session_attempts===0&&!r.network_attempted,'Native C output passes existing relay dry-run');check(r.decoded_frame_sequence_sha256===sequence('preserve')&&r.completed_output_sequence_sha256===sequence(fcs),'Exact declared FCS policy and payload order');dry.push(r);}
let partialRelay;try{await relayPcapng(chunks(partial.bytes),base);}catch(e){partialRelay={code:e.code,cause:e.cause?.code,progress:e.progress};}check(partialRelay?.cause==='truncated_block'&&partialRelay.progress.decoded_frames===0&&partialRelay.progress.dry_run_frames===0,'Partial C record does not escape through relay');
const workBase=path.join(ROOT,'private/work/native-ingress-relay-3.344');fs.mkdirSync(workBase,{recursive:true});const work=fs.mkdtempSync(path.join(workBase,'run-'));
const openssl='C:/Program Files/Git/usr/bin/openssl.exe',commands=[];
const args=['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout','localhost.key','-out','localhost.pem'];
const certRun=spawnSync(openssl,args,{cwd:work,env:{...process.env,TEMP:work,TMP:work,RANDFILE:path.join(work,'random-seed')},encoding:'utf8',windowsHide:true,timeout:30000});commands.push({program:'local Git OpenSSL',arguments:args,exit:certRun.status});if(certRun.error||certRun.status!==0)throw Error('Local synthetic TLS certificate generation failed');
const cert=fs.readFileSync(path.join(work,'localhost.pem'),'utf8'),key=fs.readFileSync(path.join(work,'localhost.key'),'utf8');
const sockets=new Set(),state={connections:0,connect_packets:0,publications:0,disconnect_packets:0,errors:[]};const receivedHash=createHash('sha256');
const server=tls.createServer({key,cert,minVersion:'TLSv1.2'},s=>{
 sockets.add(s);state.connections++;let pending=Buffer.alloc(0),connected=false,ended=false;
 const bad=smsg=>{if(state.errors.length<8)state.errors.push(smsg);s.destroy();};s.on('error',()=>{});s.on('close',()=>sockets.delete(s));
 s.on('data',chunk=>{try{pending=Buffer.concat([pending,chunk]);if(pending.length>131072)throw Error('Brokerbufferbudget');
  while(pending.length>=2){let length=0,mul=1,k=0,last;do{if(1+k>=pending.length)return;last=pending[1+k];length+=(last&127)*mul;mul*=128;k++;if(k===4&&(last&128))throw Error('MQTT length');}while(last&128);if(k>1&&length<128**(k-1))throw Error('MQTT length encoding');const size=1+k+length;if(size>131072)throw Error('MQTT packet budget');if(pending.length<size)return;const type=pending[0],body=Buffer.from(pending.subarray(1+k,size));pending=Buffer.from(pending.subarray(size));
   if(!connected){check(type===0x10&&body.subarray(0,10).equals(Buffer.from([0,4,77,81,84,84,4,2,0,0]))&&body.readUInt16BE(10)===body.length-12&&body.subarray(12).toString('utf8')===base.clientId,'Actual local MQTT CONNECT');connected=true;state.connect_packets++;s.write(Buffer.from([0x20,2,0,0]));}
   else if(type===0x30&&!ended){const n=body.readUInt16BE(0),payload=body.subarray(2+n),f=complete[state.publications];check(!!f&&body.subarray(2,2+n).toString('utf8')===base.topic&&payload.equals(f.mpdu),'Local TLS broker receives exact new C output');const size=Buffer.alloc(4);size.writeUInt32BE(payload.length);receivedHash.update(size);receivedHash.update(payload);state.publications++;}
   else if(type===0xe0&&!body.length&&!ended){ended=true;state.disconnect_packets++;s.end();}
   else throw Error('Unexpected MQTT packet');
  }
 }catch(e){bad(e.message);}});
});
server.on('tlsClientError',e=>{if(state.errors.length<8)state.errors.push(e.message);});
let published;try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const address=server.address();check(address.address==='127.0.0.1','Only loopback listener');
 published=await relayPcapng(chunks(wire,11),{...base,publish:true,broker:'mqtts://127.0.0.1:'+address.port,ca:cert});
 for(let i=0;i<100&&state.disconnect_packets<3;i++)await new Promise(r=>setTimeout(r,10));
 /* 11Byte-Quellchunks liefern jeden kompletten Frame in einem eigenen Pull.
  * Das bestehende Relay leert die Queue nach jedem Quellenquantum; batchFrames
  * ist eine Obergrenze und erzwingt keine Zusammenfassung spaeterer Pulls. */
 check(published.frames_write_completed===3&&published.session_attempts===3&&published.network_attempted&&!published.broker_delivery_confirmed,'Existing relay completes three source-fragmented local sessions');
 check(state.connections===3&&state.connect_packets===3&&state.publications===3&&state.disconnect_packets===3&&!state.errors.length,'Actual local server packet counts');
 check(receivedHash.digest('hex')===sequence('preserve')&&published.completed_output_sequence_sha256===sequence('preserve'),'Local received sequence equals own C MPDUs');
}finally{for(const s of sockets)s.destroy();if(server.listening)await new Promise(r=>server.close(r));}
for(const[p,h]of Object.entries(hashes))check(sha(fs.readFileSync(resolve(p)))===h,'Host source remains unchanged');
const report={ok:true,work_milestone:'3.344',created_utc:new Date().toISOString(),component:'actual own C callback output through unchanged host decoder and relay to local TLS/MQTT observer',source_sha256:hashes,author_report:{path:path.relative(ROOT,authorPath).replaceAll(path.sep,'/'),sha256:sha(authorRaw)},production_ELF_sha256:author.production_ELF.sha256,fixture_index_sha256:sha(indexRaw),assertions,PCAPNG_input_bytes:wire.length,complete_C_records:3,callback_payload_bytes:complete.reduce((n,f)=>n+f.mpdu.length,0),chunkChecks,partial_record:{confirmed_bytes:partial.bytes.length,prepared_bytes:partial.record_bytes,decoder_error:cutError,new_section_append_error:appendError,frames_delivered:0,relay:partialRelay},dry_runs:dry,local_TLS_MQTT:{state,relay:published,received_payload_sequence_sha256:sequence('preserve')},commands,public_network_connections:0,physical_AP_access:false,actual_Cisco_RF_packets:0,actual_OpenTraffic_delivery:false,limits:['All input frames are own synthetic fixtures; confirmed C-callback bytes were produced in the bounded PPC software model.','The TLS/MQTT receiver is an independent local test observer, not OpenTraffic.','QoS0 progress is not an application delivery acknowledgement.','No physical serial,UART,MMIO,DMA,cache,radio or Cisco execution is performed.']};
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,C_records:3,PCAPNG_bytes:wire.length,local_broker_frames:state.publications,local_broker_sessions:state.connections,actual_Cisco_RF_packets:0}));
