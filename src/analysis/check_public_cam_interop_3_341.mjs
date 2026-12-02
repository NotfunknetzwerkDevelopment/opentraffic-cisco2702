/* Keine Capturebytes/IDs/Positionen im Beleg. Keine echte Socketverbindung. */
import fs from 'node:fs';import path from 'node:path';import tls from 'node:tls';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
import {loadPublicCamSample} from './triage_public_cam_3_341.mjs';import {analyzePublicCamInterop,readPublicUnsecuredPduHeaders} from './public_cam_interop_3_341.mjs';
import {parsePcapngFrames} from '../bridge/pcapng_frames.mjs';import {mqttFramePublish} from '../bridge/mqtt_frame_publish.mjs';import {relayPcapng} from '../bridge/pcapng_mqtt_relay.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
if(process.argv.length!==3||!out)throw Error('NEUER_BELEG_ODER_- required');const reportPath=out==='-'?null:path.resolve(out);
if(reportPath&&(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^public-cam-interop-.+\.3\.341\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath)))throw Error('New341 evidence path required');
const sourceFiles=['src/analysis/triage_public_cam_3_341.mjs','src/analysis/public_cam_interop_3_341.mjs','src/analysis/check_public_cam_interop_3_341.mjs','src/bridge/pcapng_frames.mjs','src/bridge/pcapng_stream.mjs','src/bridge/mqtt_frame_publish.mjs','src/bridge/pcapng_mqtt_relay.mjs'];
const sourceHashes=Object.fromEntries(sourceFiles.map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));
let assertions=0,connectCalls=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};const analyses=[],rejections=[];
async function reject(fn){let e;try{await fn();}catch(x){e=x;}check(!!e,'Expected profile rejection');return e;}
async function* chunks(b,n){for(let at=0;at<b.length;at+=n)yield b.subarray(at,Math.min(b.length,at+n));}
const originalConnect=tls.connect;tls.connect=()=>{connectCalls++;throw Error('Unexpected network attempt rejected by341 test');};
try{
 for(const name of['unsecured','secured']){
  const sample=loadPublicCamSample(name),analysis=analyzePublicCamInterop(name);analyses.push(analysis);
  check(analysis.GN_C_successes===0&&analysis.GN_to_ITS_PDU_calls===0,'No fabricated successful GN-to-PDU chain');check(analysis.GN_C_status_counts[name==='unsecured'?'-306':'-302']===(name==='unsecured'?10:37),'Existing C rejection precedence');
  for(const row of analysis.packets)check(row.input_unchanged&&row.whole_error_output_unchanged&&row.output_guards_unchanged&&row.C_reads_stopped_before_LPV&&!row.ITS_PDU_called,'All actual C failures preserve bytes and skip body/PDU');
  const direct=await reject(()=>parsePcapngFrames(sample.bytes));check(direct.code==='section_profile','Original capture first fails the narrow section profile');rejections.push({sample:name,component:'333-frame-reader',status:direct.code??direct.message});
  for(const publish of[false,true]){
   const options={topic:'local341/never-published',clientId:'Local341Test',fcs:'preserve',publish};if(publish)options.broker='mqtts://127.0.0.1:1';
   const one=await reject(()=>mqttFramePublish(sample.bytes,options));check(one.code==='section_profile'&&connectCalls===0,'336 rejects original section profile before TLS');rejections.push({sample:name,component:'336-publisher',publish,status:one.code??one.message,TLS_connect_calls:connectCalls});
   for(const chunk of[1,4093]){
    const stream=await reject(()=>relayPcapng(chunks(sample.bytes,chunk),options));check(stream.code==='relay_failed'&&stream.cause?.code==='section_profile'&&stream.progress.frames_write_completed===0&&stream.progress.dry_run_frames===0&&stream.progress.session_attempts===0&&!stream.progress.network_attempted&&connectCalls===0,'338 rejects original section profile without frames or TLS');
    rejections.push({sample:name,component:'338-relay',publish,chunk_bytes:chunk,status:stream.cause?.code??stream.cause?.message,decoded_frames:stream.progress.decoded_frames,completed_batches:stream.progress.completed_batches,TLS_connect_calls:connectCalls});
   }
  }
 }
 for(const wrong of[undefined,null,'','auto','cdd-1.3.2-uper'])await reject(()=>readPublicUnsecuredPduHeaders(wrong));
 const standalone=readPublicUnsecuredPduHeaders('cdd-1.3.1-uper');check(standalone.standalone_PDU_calls===10&&!standalone.GN_to_ITS_PDU_chain&&!standalone.external_schema_provenance_validated,'Separate caller-declared PDU operation is not successful GN composition');
 for(const header of standalone.headers)check(header.C_status===0&&header.protocol_version===2&&header.message_id===2&&header.application_bytes===43&&header.body_bytes===37&&header.C_input_byte_reads===6&&!header.GN_C_success_used&&!header.station_ID_value_exported&&!header.body_decoded,'Actual existing PDU C header fields/status with private station output');
 check(connectCalls===0,'No actual TLS attempt on public reference bytes');
 for(const[p,h]of Object.entries(sourceHashes))check(sha(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);
 const result={ok:true,work_milestone:'3.341',created_utc:new Date().toISOString(),component:'actual unchanged C parser operations and unchanged333/336/338 container gates on pinned external public Ethernet references',source_sha256:sourceHashes,assertions,C_GN_calls:analyses.reduce((n,a)=>n+a.GN_packets,0),GN_to_ITS_PDU_calls:0,analyses,standalone_PDU_header_operation:standalone,forwarder_profile_rejections:rejections,TLS_connect_calls:connectCalls,actual_socket_connections:0,public_broker_connections:0,raw_capture_bytes_published:false,station_ID_or_position_values_published:false,existing_C_or_forwarder_changed:false,new_C_build:false,hardware_or_COM_access:false,limits:['These are publicly available reference files, not proof of real RF capture or Cisco RX.','Both captures are Ethernet LinkType1 with EPBs; the unchanged export readers accept the narrower802.11 LinkType105/SPB profile. No802.11 header or FCS declaration was invented.','Original captures are rejected first at section_profile; no simplified linktype rejection is attributed to those original bytes.','All ten unsecured GN packets violate the old narrow RHL=MHL=1 profile and return NF_GN_HOPS(-306). Header bytes were not normalized.','All37 secured GN packets return NF_GN_VERSION(-302) before the old secured check, because their Basic version is0. Security contents remain opaque.','No successful old GN-to-PDU chain exists in this corpus. Ten separate caller-declared CDD1.3.1/UPER ItsPduHeader operations use structural unsecured app boundaries and do not confirm external schema provenance, CAM body or authenticity. Station output remains private.','Forwarder checks are preflight rejection tests with a TLS.connect trap, not local or remote publication tests.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,C_GN_calls:result.C_GN_calls,GN_to_ITS_PDU_calls:0,separate_PDU_calls:standalone.standalone_PDU_calls,TLS_connect_calls:connectCalls}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,source_sha256:sourceHashes,connect_calls:connectCalls},null,2)+'\n',{flag:'wx'});throw e;}
finally{tls.connect=originalConnect;}
