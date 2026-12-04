/* Eigene C-Decoder auf unveraenderten oeffentlichen Ethernetreferenzen.
 * Kein Funkheader, kein Export von LPV-, Positions-, Adress- oder Stationswerten. */
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {loadPublicCamSample} from './triage_public_cam_3_341.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const [arg]=process.argv.slice(2);if(process.argv.length!==3||!arg)throw Error('NEUER_EVIDENCE_BELEG_ODER_-');
let output=null;if(arg!=='-'){output=path.resolve(arg);if(path.dirname(output)!==path.join(ROOT,'evidence')||!/^lpv-public-reference-[A-Za-z0-9._-]+\.3\.352\.json$/.test(path.basename(output))||fs.existsSync(output)||fs.realpathSync(path.dirname(output))!==fs.realpathSync(path.join(ROOT,'evidence')))throw Error('Neuer Projektbeleg erforderlich');}
const resolve=p=>{const x=fs.realpathSync(path.resolve(ROOT,p)),r=path.relative(fs.realpathSync(ROOT),x);if(!r||r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r))throw Error('Quelle ausserhalbProjekt');return x;};
const read=p=>fs.readFileSync(resolve(p));
const specs=[
 {name:'GN/PDU prevalidation',report:'evidence/gn-rx-pdu-final.3.347.json',reportSHA:'a5f7144a2238843050af0a3f46a9fd316d044d29b2b894a408819c5267ef8dc5',elf:'artifacts/offline/gn-rx-pdu-production-3.347.elf',entry:'nf_gn_rx_pdu_decode'},
 {name:'Raw LPV',report:'evidence/gn-lpv-raw-final.3.350.json',reportSHA:'0a6956ec0f3ff56c0a9b9e14d6804355ba1291949274713abc70a4237e4f2ce7',elf:'artifacts/offline/gn-lpv-raw-production-3.350.elf',entry:'nf_gn_lpv_raw_decode'},
 {name:'Explicit-policy JSON',report:'evidence/otv2-location-json-final.3.351.json',reportSHA:'87b3c7717a0b20f871383bd0927f4085a01f506fa8b7d3a01dd584c410405db8',elf:'artifacts/offline/otv2-location-json-production-3.351.elf',entry:'nf_otv2_location_json'}
];
const sourceHashes={};
for(const s of specs){const raw=read(s.report);if(sha(raw)!==s.reportSHA)throw Error('Buildreport geaendert');s.build=JSON.parse(raw);if(!s.build.ok)throw Error('Build nichtbestanden');for(const[p,h]of Object.entries(s.build.source_sha256)){if(sha(read(p))!==h)throw Error('Buildquelle geaendert '+p);if(sourceHashes[p]&&sourceHashes[p]!==h)throw Error('Quellkonflikt');sourceHashes[p]=h;}s.code=readPPCBuild(resolve(s.elf),s.build.production_ELF.sha256);if(s.code.bytes!==s.build.production_ELF.bytes||!s.code.symbols.get(s.entry))throw Error('EigenerEntry fehlt');}
for(const p of ['src/analysis/check_lpv_public_3_352.mjs','src/analysis/triage_public_cam_3_341.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'])sourceHashes[p]=sha(read(p));
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const G=0x46000001,O=0x47000020,CAP=60,P=0x48000020,U=0x49000001,W=0x4a000020;
const results=[],samples=[],counts={GN_prevalidation:0,unsupported_legacy_versions:0,LPV_C_calls:0,missing_policy_C_calls:0,reporter_points_emitted:0},steps={GN:0,LPV:0,policy_reject:0};
const observe=(m,base,n)=>{let active=true;const reads=[],stores=[];const methods={};for(const[op,width,write]of[['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[op]=m[op];m[op]=function(a,...rest){if(active&&a<base+n&&base<a+width)(write?stores:reads).push({address:a-base,width});return methods[op].call(this,a,...rest);};}return{reads,stores,stop(){active=false;Object.assign(m,methods);}};};
for(const name of ['unsecured','secured']){
 const sample=loadPublicCamSample(name),fileSHA=sha(sample.bytes);samples.push({name,bytes:sample.bytes.length,sha256:fileSHA});
 for(const packet of sample.gn_packets){
  const gn=Buffer.from(sample.bytes.subarray(packet.offset,packet.offset+packet.length));check(sha(gn)===packet.sha256,'Unchanged GN span');
  const c=specs[0].code,m=ownModelMemory(c);m.map('unchanged-GN',G,gn.length,'r',gn);m.map('private-GN-result',O,108,'rw',Buffer.alloc(108,0xa5));
  const pre=invokeOwn(m,c.symbols.get(specs[0].entry),[1,G,gn.length,O,108],15000);counts.GN_prevalidation++;steps.GN+=pre.steps;
  check(Buffer.from(m.readBytes(G,gn.length)).equals(gn),'GN source preserved');
  const row={sample:name,packet_index:packet.packet_index,GN_bytes:gn.length,GN_sha256:packet.sha256,GN_C_status:pre.result,LPV_processed:false};
  if(name==='secured'){check(pre.result===-302,'Legacy remains unsupported');check(m.readBytes(O,108).every(x=>x===0xa5),'Legacy result preserved');counts.unsupported_legacy_versions++;}
  else{
   check(pre.result===0,'Same unchanged supported GN/PDU input');
   // Only a public span offset is imported. No StationID or LPV field value.
   const off=m.read32(O+28);check(off===12&&off<=gn.length&&24<=gn.length-off,'Source LPV span bound');
   const lpv=Buffer.from(gn.subarray(off,off+24)),l=specs[1].code,lm=ownModelMemory(l);
   lm.map('private-LPV24',G,24,'r',lpv);lm.map('LPV-output-with-guards',O-16,16+CAP+16,'rw',Buffer.alloc(16+CAP+16,0xa5));
   const la=observe(lm,G,24),oa=observe(lm,O,CAP),lr=invokeOwn(lm,l.symbols.get(specs[1].entry),[1,G,24,O,CAP],10000);oa.stop();la.stop();counts.LPV_C_calls++;steps.LPV+=lr.steps;
   check(lr.result===0&&la.stores.length===0,'Actual raw LPV C accepts24B');
   check(la.reads.length===24&&la.reads.every(x=>x.width===1)&&new Set(la.reads.map(x=>x.address)).size===24,'Exactly24 actual byte reads');
   check(oa.stores.length===11&&oa.stores.every(x=>x.width===4)&&new Set(oa.stores.map(x=>x.address)).size===11&&oa.stores.every(x=>x.address>=0&&x.address<44),'Exactly11 output words');
   check(Buffer.from(lm.readBytes(G,24)).equals(lpv)&&lm.readBytes(O-16,16).every(x=>x===0xa5)&&lm.readBytes(O+44,CAP-44+16).every(x=>x===0xa5),'Input and all tails preserved');
   const j=specs[2].code,jm=ownModelMemory(j),uuid=Buffer.from('source-unavailable','ascii'),policy=Buffer.alloc(20);
   [U,uuid.length,0,0,0].forEach((v,i)=>policy.writeUInt32BE(v>>>0,4*i)); // No identity/time/accuracy/availability supplied.
   jm.map('private-real-LPV24',G,24,'r',lpv);jm.map('explicit-unknown-policy',P,20,'r',policy);jm.map('non-source-dummy-ID',U,uuid.length,'r',uuid);
   jm.map('full-JSON-out-capacity',O,256,'rw',Buffer.alloc(256,0xa5));jm.map('written-word',W,4,'rw',Buffer.alloc(4,0x63));
   const ja=observe(jm,G,24),out=observe(jm,O,256);let inner=0;const fetch=jm.fetch.bind(jm);jm.fetch=a=>{if(a===j.symbols.get('nf_gn_lpv_raw_decode'))inner++;return fetch(a);};
   const jr=invokeOwn(jm,j.symbols.get(specs[2].entry),[G,24,P,O,256,W],15000);jm.fetch=fetch;out.stop();ja.stop();counts.missing_policy_C_calls++;steps.policy_reject+=jr.steps;
   check(jr.result===-1607&&inner===0,'Missing explicit context rejected before real LPV callee');
   check(ja.reads.length===0&&out.stores.length===0&&jm.readBytes(O,256).every(x=>x===0xa5)&&jm.readBytes(W,4).every(x=>x===0x63),'No inferred point and both outputs preserved');
   check(Buffer.from(jm.readBytes(G,24)).equals(lpv)&&Buffer.from(jm.readBytes(P,20)).equals(policy)&&Buffer.from(jm.readBytes(U,uuid.length)).equals(uuid),'All source spans preserved');
   Object.assign(row,{LPV_processed:true,LPV_bytes:24,LPV_offset_in_GN:off,LPV_C_status:lr.result,LPV_byte_reads:24,LPV_result_words:11,LPV_model_steps:lr.steps,missing_policy_status:jr.result,missing_policy_model_steps:jr.steps,reporter_point_emitted:false,LPV_field_values_imported_into_host_report:false});
  }
  results.push(row);
 }
 check(sha(loadPublicCamSample(name).bytes)===fileSHA,'Whole reference file unchanged');
}
check(counts.GN_prevalidation===47&&counts.unsupported_legacy_versions===37&&counts.LPV_C_calls===10&&counts.missing_policy_C_calls===10&&counts.reporter_points_emitted===0,'Bounded reference totals');
for(const[p,h]of Object.entries(sourceHashes))check(sha(read(p))===h,'Sources preserved '+p);
const report={ok:true,work_milestone:'3.352',created_utc:new Date().toISOString(),component:'Raw LPV C decode and missing-context rejection on unchanged public GN references',source_sha256:sourceHashes,builds:specs.map(s=>({report:s.report,report_sha256:s.reportSHA,ELF:s.elf,ELF_sha256:s.code.sha256,ELF_bytes:s.code.bytes})),assertions,counts,model_steps:steps,samples,results,caller_PDU_header_profile:1,separate_CPU_contexts_per_C_operation:true,host_mediated_operations:true,native_MPDU_wrapper_test:false,synthetic_80211_headers_added:false,header_bytes_normalized:false,LPV_values_position_time_ID_or_capture_bytes_published:false,raw_source_bytes_preserved:true,actual_GPS_fixes_proven:false,actual_Cisco_RF_packets:0,actual_OpenTraffic_delivery:false,hardware_access:false,network_access:false,limits:['Public Ethernet references remain Ethernet, no synthetic wireless wrapper or FCS.','Ten supported GN references reach the real raw LPV decoder without LPV field values entering this report.','Zero/absent caller metadata never becomes fabricated identity, Unix time or accuracy; point serializer rejects each missing-context call.','Three separately invoked production code objects, not one native outer MPDU call; independent352synthetic-wrapper testing is separate.','Reference provenance is not independently established as a real RF capture; no Cisco receiver or backend success.']};
if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,counts,model_steps:steps,actual_Cisco_RF_packets:0,position_or_identifier_values_exported:false}));

