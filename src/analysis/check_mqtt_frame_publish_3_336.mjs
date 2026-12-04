/* Lokale TLS-MQTT-Mocks ausschliesslich auf127.0.0.1, keine Cloudverbindung. */
import fs from 'node:fs';import path from 'node:path';import tls from 'node:tls';import {X509Certificate} from 'node:crypto';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';import {mqttFramePublish,MqttFrameError,MAX_BATCH_FRAMES} from '../bridge/mqtt_frame_publish.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[out]=process.argv.slice(2);
if(process.argv.length!==3||!out)throw Error('NEUER_EVIDENCE_BELEG_ODER_- erforderlich');
const reportPath=out==='-'?null:path.resolve(out);
if(reportPath&&(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^mqtt-frame-publish-.+\.3\.336\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath)))throw Error('Neuer evidence/mqtt-frame-publish-*.3.336.json-Beleg erforderlich');
const openssl='C:/Program Files/Git/usr/bin/openssl.exe';if(!fs.existsSync(openssl))throw Error('Lokales Git-OpenSSL fehlt; keine Zertifikatserstellung erfolgt');
const privateBase=path.join(ROOT,'private/work/mqtt-3.336');fs.mkdirSync(privateBase,{recursive:true});const work=fs.mkdtempSync(path.join(privateBase,'run-'));
const sourceFiles=['src/bridge/mqtt_frame_publish.mjs','src/analysis/check_mqtt_frame_publish_3_336.mjs','src/bridge/pcapng_frames.mjs'];
const sourceHashes=Object.fromEntries(sourceFiles.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
let assertions=0;const rows=[],commands=[];const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
function ssl(args){const r=spawnSync(openssl,args,{cwd:work,env:{...process.env,RANDFILE:path.join(work,'random-seed')},encoding:'utf8',windowsHide:true,timeout:30000});commands.push({program:'local Git OpenSSL',arguments:args,exit:r.status});if(r.error||r.status!==0)throw Error('OpenSSL generation failed '+r.stderr);}
function put(name,body){fs.writeFileSync(path.join(work,name),body,{flag:'wx'});}
function expectedPayload(input,fcs){const n=input.readUInt32LE(68),strip=fcs==='strip-declared4'&&input[48]===32;return input.subarray(72,72+n-(strip?4:0));}
const binding='evidence/export-chain-final.3.333.json',bindingHash=sha256(fs.readFileSync(path.join(ROOT,binding))),chain=JSON.parse(fs.readFileSync(path.join(ROOT,binding)));
const fixtures=chain.positives.map(row=>{const b=fs.readFileSync(path.join(ROOT,row.artifact));check(sha256(b)===row.actual_PCAPNG_sha256,'Actual333 artifact binding');return{...row,buffer:b};});
const options={topic:'local336/raw',clientId:'Local336Test',fcs:'preserve',timeoutMs:2000};
function decodePackets(b){
 const packets=[];let at=0;while(at<b.length){if(b.length-at<2)break;let n=0,mult=1,k=0,v,done=false;
  while(k<4){if(at+1+k>=b.length)return{packets,rest:b.subarray(at)};v=b[at+1+k];n+=(v&127)*mult;k++;if(!(v&128)){done=true;break;}mult*=128;}
  if(!done)throw Error('Broker received malformed Remaining Length');if(k>1&&n<128**(k-1))throw Error('Noncanonical Remaining Length');
  const size=1+k+n;if(at+size>b.length)break;packets.push({type:b[at],body:Buffer.from(b.subarray(at+1+k,at+size)),wire:Buffer.from(b.subarray(at,at+size))});at+=size;}
 return{packets,rest:b.subarray(at)};
}
let ca,serverKey,serverCert,wrongCert;
async function broker(mode,action){
 const sockets=new Set(),received=[],state={raw_connections:0,secure_connections:0,disconnected:false,CONNECT:null,publications:[],errors:[],CONNACK_writes:0};
 const server=tls.createServer({key:serverKey,cert:mode==='wrong-name'?wrongCert:serverCert,minVersion:'TLSv1.2'},s=>{
  state.secure_connections++;let pending=Buffer.alloc(0),connected=false;
  s.on('error',()=>{});
  function consume(chunk){pending=Buffer.concat([pending,chunk]);if(pending.length>262144){state.errors.push('broker-buffer-limit');s.destroy();return;}
   let parsed;try{parsed=decodePackets(pending);}catch(e){state.errors.push(e.message);s.destroy();return;}pending=parsed.rest;
   for(const p of parsed.packets){received.push(p.type);
    if(!connected){
     if(p.type!==0x10||p.body.length<12||!p.body.subarray(0,10).equals(Buffer.from([0,4,77,81,84,84,4,2,0,0]))){state.errors.push('invalid-CONNECT');s.destroy();return;}
     const len=p.body.readUInt16BE(10);if(len!==p.body.length-12){state.errors.push('CONNECT-client-length');s.destroy();return;}
     state.CONNECT={client_id:p.body.subarray(12).toString('utf8'),flags:p.body[7],keep_alive:p.body.readUInt16BE(8)};connected=true;
     if(mode==='silence')continue;if(mode==='early-close'){s.end();continue;}
     if(mode==='truncated-ACK'){s.end(Buffer.from([0x20,2,0]));continue;}
     const reply=mode==='rejected'?[0x20,2,0,5]:mode==='session-present'?[0x20,2,1,0]:mode==='reserved-flags'?[0x20,2,0x80,0]:mode==='bad-header'?[0x21,2,0,0]:mode==='bad-length'?[0x20,3,0,0,0]:mode==='extra-packet'?[0x20,2,0,0,0xd0,0]:[0x20,2,0,0];
     if(mode==='fragmented'){let i=0;const next=()=>{if(i<reply.length&&!s.destroyed){s.write(Buffer.from([reply[i++]]));state.CONNACK_writes++;setTimeout(next,2);}};next();}
     else{s.write(Buffer.from(reply));state.CONNACK_writes++;}
    }else if(p.type===0x30){
     if(p.body.length<2){state.errors.push('PUBLISH-short');s.destroy();return;}const n=p.body.readUInt16BE(0);if(n>p.body.length-2){state.errors.push('PUBLISH-topic-length');s.destroy();return;}
     state.publications.push({topic:p.body.subarray(2,2+n).toString('utf8'),payload:Buffer.from(p.body.subarray(2+n)),header:p.type});
    }else if(p.type===0xe0&&p.body.length===0){state.disconnected=true;s.end();}
    else{state.errors.push('unexpected-client-packet-'+p.type);s.destroy();}
   }
  }
  s.on('data',b=>{if(mode==='fragmented')for(let i=0;i<b.length;i++)consume(b.subarray(i,i+1));else consume(b);});
 });
 server.on('connection',s=>{state.raw_connections++;sockets.add(s);s.on('close',()=>sockets.delete(s));});server.on('tlsClientError',()=>{});
 await new Promise((res,rej)=>{server.once('error',rej);server.listen({host:'127.0.0.1',port:0},res);});
 const port=server.address().port;
 try{return await action({url:'mqtts://127.0.0.1:'+port,state,received});}
 finally{for(const s of sockets)s.destroy();await new Promise(res=>server.close(res));}
}
async function rejected(input,o,code){let caught;try{await mqttFramePublish(input,o);}catch(e){caught=e;}
 check(!!caught&&(code===undefined||caught.code===code),'Expected rejection '+code+' got '+caught?.code);return caught;}
try{
 put('ca.cnf','[req]\ndistinguished_name=dn\nx509_extensions=ca\nprompt=no\n[dn]\nCN=MQTT336 Local Test CA\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n');
 put('server.cnf','[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=127.0.0.1\n[server]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:127.0.0.1\n');
 put('wrong.cnf','[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=127.0.0.2\n[server]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:127.0.0.2\n');
 ssl(['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','2','-config','ca.cnf','-keyout','ca.key','-out','ca.pem']);
 ssl(['req','-newkey','rsa:2048','-nodes','-config','server.cnf','-keyout','server.key','-out','server.csr']);
 ssl(['x509','-req','-in','server.csr','-CA','ca.pem','-CAkey','ca.key','-CAcreateserial','-sha256','-days','2','-extfile','server.cnf','-extensions','server','-out','server.pem']);
 ssl(['req','-new','-key','server.key','-config','wrong.cnf','-out','wrong.csr']);
 ssl(['x509','-req','-in','wrong.csr','-CA','ca.pem','-CAkey','ca.key','-CAserial','ca.srl','-sha256','-days','2','-extfile','wrong.cnf','-extensions','server','-out','wrong.pem']);
 ca=fs.readFileSync(path.join(work,'ca.pem'),'utf8');serverKey=fs.readFileSync(path.join(work,'server.key'));serverCert=fs.readFileSync(path.join(work,'server.pem'));wrongCert=fs.readFileSync(path.join(work,'wrong.pem'));
 const cert=new X509Certificate(serverCert);check(Date.now()>=Date.parse(cert.validFrom)&&Date.now()<Date.parse(cert.validTo),'Generated certificate validity uses current local clock');
 const dry=[];
 for(const f of fixtures)for(const fcs of['preserve','strip-declared4']){
  const r=await mqttFramePublish(f.buffer,{...options,fcs});check(r.mode==='dry-run'&&!r.network_attempted&&r.frames[0].payload_sha256===sha256(expectedPayload(f.buffer,fcs))&&!r.broker_delivery_confirmed,'Dry-run full opaque/FCS bytes');dry.push({fixture:f.name,fcs,payload_sha256:r.frames[0].payload_sha256});}
 await broker('fragmented',async({url,state,received})=>{
  for(const f of fixtures)for(const fcs of['preserve','strip-declared4']){
   const before=state.publications.length,r=await mqttFramePublish(f.buffer,{...options,fcs,publish:true,broker:url,ca});
   check(state.publications.length===before+1,'Mock broker observes one actual publication');const p=state.publications.at(-1);
   check(p.topic===options.topic&&p.header===0x30&&p.payload.equals(expectedPayload(f.buffer,fcs)),'Exact local MQTT wire payload / no GN filter');
   check(r.connack_accepted&&r.QoS0_packet_writes_completed===1&&r.disconnect_write_completed&&!r.broker_delivery_confirmed,'No false QoS0 delivery claim');
   rows.push({case:'actual333-file',fixture:f.name,fcs,payload_bytes:p.payload.length,payload_sha256:sha256(p.payload),CONNACK_fragment_writes:4});
  }
  check(state.errors.length===0&&state.CONNECT.client_id===options.clientId&&state.CONNECT.flags===2&&state.CONNECT.keep_alive===0,'Normative CONNECT clean session/no auth/no will');
  check(received.every(n=>[0x10,0x30,0xe0].includes(n)),'No subscriptions/commands or extra packet types');
 });
 const joined=Buffer.concat(fixtures.map(f=>f.buffer));
 await broker('normal',async({url,state})=>{
  const mutable=Buffer.from(joined),opts={...options,topic:'x'.repeat(2048),publish:true,broker:url,ca};const run=mqttFramePublish(mutable,opts);mutable.fill(0);opts.topic='changed-after-call';
  const r=await run;check(state.publications.length===7&&state.publications.every((p,i)=>p.topic==='x'.repeat(2048)&&p.payload.equals(expectedPayload(fixtures[i].buffer,'preserve'))),'Private input and metadata snapshots before asynchronous network');
  check(r.write_backpressure_events>=7,'Sequential packet writes wait through backpressure');rows.push({case:'mixed-sections-multi-publish',frames:7,backpressure_events:r.write_backpressure_events});
 });
 await broker('normal',async({url,state})=>{
  const topic='local336/\u4e2d\u6587/\ud83d\udca1',r=await mqttFramePublish(fixtures[0].buffer,{...options,topic,publish:true,broker:url,ca});
  check(state.publications.length===1&&state.publications[0].topic===topic&&r.topic===topic,'Valid Unicode topic encoded by UTF8 byte length without normalization');rows.push({case:'valid-Unicode-topic',packets:1});
 });
 await broker('normal',async({url,state})=>{
  const base={...options,publish:true,broker:url,ca},b=fixtures[0].buffer;
  for(const[delta,code]of[
   [{topic:''},'topic_required'],[{topic:'a/#'},'topic_wildcard'],[{topic:'a/+'},'topic_wildcard'],[{topic:'a\0b'},'topic_UTF8'],[{topic:'a\ud800'},'topic_UTF8'],[{topic:'\uffff'},'topic_UTF8'],[{topic:'a'.repeat(65536)},'topic_length'],
   [{clientId:''},'client_id_required'],[{clientId:'\0'},'client_id_UTF8'],[{clientId:'\udfff'},'client_id_UTF8'],[{clientId:'é'},'client_id_portable_profile'],[{clientId:'a'.repeat(24)},'client_id_portable_profile'],
   [{fcs:'auto'},'explicit_FCS_handling_required'],[{publish:'true'},'publish_boolean'],[{broker:'mqtt://127.0.0.1:1'},'explicit_mqtts_broker_required'],[{broker:'mqtts://u:p@127.0.0.1:1'},'broker_URI'],
   [{broker:'mqtts://127.0.0.1:1/path'},'broker_URI'],[{broker:'mqtts://127.0.0.1:1?a'},'broker_URI'],[{broker:'mqtts://@127.0.0.1:1'},'broker_URI'],[{broker:'mqtts://127.0.0.1:\n1'},'broker_URI'],[{broker:'mqtts://127.0.0.1:0'},'broker_port'],[{timeoutMs:0},'timeout_limit'],[{timeoutMs:10001},'timeout_limit'],
   [{ca:'-----BEGIN PRIVATE KEY-----'},'CA_certificate'],[{rejectUnauthorized:false},'unknown_or_accessor_option']
  ])await rejected(b,{...base,...delta},code);
  const malformedCAs=[
   ['only-BEGIN','-----BEGIN CERTIFICATE-----'],
   ['invalid-base64','-----BEGIN CERTIFICATE-----\nnot-base64!\n-----END CERTIFICATE-----'],
   ['invalid-DER','-----BEGIN CERTIFICATE-----\nYQ==\n-----END CERTIFICATE-----'],
   ['wrong-END',ca.replace('-----END CERTIFICATE-----','-----END WRONG-----')],
   ['text-prefix','unexpected text\n'+ca],['text-suffix',ca+'\nunexpected text'],
   ['bad-second-block',ca+'\n-----BEGIN CERTIFICATE-----\nnot-base64\n-----END CERTIFICATE-----'],
   ['DER-trailing-byte','-----BEGIN CERTIFICATE-----\n'+Buffer.concat([new X509Certificate(ca).raw,Buffer.from([0])]).toString('base64')+'\n-----END CERTIFICATE-----']
  ];
  for(const[name,value]of malformedCAs){const before=state.raw_connections;await rejected(b,{...base,ca:value},'CA_certificate');check(state.raw_connections===before,'Malformed CA rejected before any connection: '+name);rows.push({case:'CA-preflight-'+name,connections:0});}
  await rejected(Buffer.concat([b,Buffer.from([0])]),base,'truncated_block');
  await rejected(b.subarray(0,60),base,'empty_batch');
  await rejected(Buffer.concat(Array(MAX_BATCH_FRAMES+1).fill(b)),base,'frame_budget');
  await rejected(Buffer.concat(Array(2048).fill(b)),{...base,topic:'q'.repeat(4096)},'batch_budget');
  const n=131000,padded=Math.ceil(n/4)*4,large=Buffer.alloc(60+16+padded);b.copy(large,0,0,60);large.writeUInt32LE(n,40);large.writeUInt32LE(3,60);large.writeUInt32LE(16+padded,64);large.writeUInt32LE(n,68);large.writeUInt32LE(16+padded,large.length-4);
  await rejected(large,{...base,topic:'q'.repeat(1000)},'packet_budget');
  let getter=0;const bad={...base};Object.defineProperty(bad,'topic',{get(){getter++;return'bad';}});await rejected(b,bad,'unknown_or_accessor_option');check(getter===0,'Accessor metadata rejected without invocation');
  let hook=0;const good=Buffer.from(b);Object.defineProperty(good,'valueOf',{value(){hook++;return Buffer.alloc(0);}});Object.defineProperty(good,'length',{get(){hook++;return 0;}});
  const dryResult=await mqttFramePublish(good,{...options});check(hook===0&&dryResult.frame_count===1,'Intrinsic whole-byte import ignores conversion/length hooks');
  await rejected(new Proxy(Buffer.from(b),{}),base,'buffer_required');const shared=Buffer.from(new SharedArrayBuffer(b.length));await rejected(shared,base,'shared_input');
  check(state.raw_connections===0&&state.publications.length===0,'Every malformed batch/metadata rejected before any network connection');rows.push({case:'preflight-before-network',connections:state.raw_connections});
 });
 await broker('normal',async({url,state})=>{
  const r=await mqttFramePublish(fixtures[0].buffer,{...options,publish:true,broker:url,ca:' \t\r\n'+ca+'\n\t'+ca+'\r\n '});
  check(r.connack_accepted&&state.publications.length===1,'Every valid block in an explicit multi-certificate trust bundle validated');rows.push({case:'valid-multiple-PEM-blocks',publications:1});
 });
 for(const[mode,expected]of[['rejected','CONNACK_rejected_5'],['session-present','CONNACK_flags_or_code'],['reserved-flags','CONNACK_flags_or_code'],['bad-header','CONNACK_header'],['bad-length','CONNACK_length'],['extra-packet','CONNACK_length'],['silence','deadline_exceeded'],['early-close','premature_server_end'],['truncated-ACK','premature_server_end']]){
  await broker(mode,async({url,state})=>{const e=await rejected(fixtures[0].buffer,{...options,timeoutMs:mode==='silence'?150:2000,publish:true,broker:url,ca},expected);
   check(state.publications.length===0&&e.progress.QoS0_packet_writes_completed===0&&state.raw_connections===1,'No publication or retry after rejected/malformed/missing CONNACK');rows.push({case:mode,error:e.code,publications:0,connections:state.raw_connections});});}
 for(const mode of['untrusted','wrong-name'])await broker(mode,async({url,state})=>{
  const o={...options,publish:true,broker:url};if(mode==='wrong-name')o.ca=ca;
  const e=await rejected(fixtures[0].buffer,o,'TLS_or_socket_error');check(state.CONNECT===null&&state.publications.length===0,'TLS validation failure before MQTT CONNECT');rows.push({case:mode,error:e.code,CONNECT:false});
 });
 const cli=path.join(ROOT,'src/bridge/mqtt_frame_publish.mjs');
 const a=spawnSync(process.execPath,[cli,'--input',path.join(ROOT,fixtures[0].artifact),'--topic','test/336','--client-id','Cli336','--fcs','preserve'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});
 check(a.status===0&&JSON.parse(a.stdout).mode==='dry-run'&&!JSON.parse(a.stdout).network_attempted,'CLI defaults to no network');
 const badCli=spawnSync(process.execPath,[cli,'--input',path.join(ROOT,fixtures[0].artifact),'--topic','test/336','--client-id','Cli336','--fcs','preserve','--publish'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});
 check(badCli.status===1&&JSON.parse(badCli.stderr).error==='explicit_mqtts_broker_required','CLI publish requires explicit broker');
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);check(sha256(fs.readFileSync(path.join(ROOT,binding)))===bindingHash,'Unchanged333 chain');
 const report={ok:true,work_milestone:'3.336',component:'generic dry-run / explicit TLS MQTT3.1.1 raw-frame publish with loopback-only tests',created_utc:new Date().toISOString(),source_sha256:sourceHashes,
  binding_sha256:{[binding]:bindingHash},assertions,dry_runs:dry,local_broker_cases:rows,OpenSSL_commands:commands,
  ephemeral_test_material:'project/private/work/mqtt-3.336; ignored and never included in this report',certificate_validity:{from:cert.validFrom,to:cert.validTo},
  certificate_or_private_key_bytes_published:false,Windows_truststore_changed:false,test_network_bind_host:'127.0.0.1',public_broker_connections:0,AP_or_COM_access:false,old_C_builds_or_suites_reexecuted:false,
  publish_requires_explicit_flag_and_mqtts_URI:true,TLS_verification_disabled:false,remote_commands_or_subscriptions:false,OpenTrafficMap_target_confirmed:false,legacy_8byte_bug_normalized:false,
  primary_source:'https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html',limits:['Only local synthetic fixture publication was observed.','QoS0 write completion does not acknowledge broker delivery.','No OpenTrafficMap compatibility/profile claim; legacy topic/tail version remains unresolved.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,assertions,actual333_fixture_modes:dry.length,local_broker_cases:rows.length,public_connections:0,TLS_verified:true,dry_run_default:true}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,OpenSSL_commands:commands},null,2)+'\n',{flag:'wx'});throw e;}
