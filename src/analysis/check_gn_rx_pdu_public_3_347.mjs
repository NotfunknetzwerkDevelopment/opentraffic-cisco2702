/* Tatsachlicher einzelner eigener C-Kompositionsaufruf pro privater
 * oeffentlicher GN-Referenz: GN- und PDU-Decoder im selben CPU-Kontext.
 * Der Aufrufer deklariert das Headerprofil. Keine Capture-/Stationsdatenexporte.
 */
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {loadPublicCamSample} from './triage_public_cam_3_341.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const [elfArg,buildArg,profile,outArg]=process.argv.slice(2);
if(process.argv.length!==6||profile!=='cdd-1.3.1-uper')throw Error('RX_PDU_ELF BUILD_REPORT cdd-1.3.1-uper NEUER_EVIDENCE_BELEG_ODER_-');
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
let output=null;if(outArg!=='-'){output=path.resolve(outArg);if(path.dirname(output)!==path.join(ROOT,'evidence')||!/^gn-rx-pdu-public-[A-Za-z0-9._-]+\.3\.347\.json$/.test(path.basename(output))||fs.existsSync(output)||!within(fs.realpathSync(ROOT),fs.realpathSync(path.dirname(output))))throw Error('Neuer Projektbeleg erforderlich');}
const resolve=p=>{const r=fs.realpathSync(path.resolve(ROOT,p));if(!within(fs.realpathSync(ROOT),r))throw Error('Buildquelle ausserhalbProjekt');return r;};
const buildRaw=fs.readFileSync(resolve(buildArg)),build=JSON.parse(buildRaw);if(!build.ok||build.work_milestone!=='3.347'||!build.production_ELF)throw Error('Gepruefter347Produktionsbuild erforderlich');
for(const[p,h]of Object.entries(build.source_sha256))if(sha(fs.readFileSync(resolve(p)))!==h)throw Error('Buildquelle geaendert '+p);
const elf=readPPCBuild(resolve(elfArg),build.production_ELF.sha256),symbols=['nf_gn_rx_pdu_decode','nf_gn_shb_rx_decode','nf_its_pdu_header_decode'];
if(elf.bytes!==build.production_ELF.bytes||symbols.some(s=>!elf.symbols.get(s)))throw Error('Drei echte produktive C-Einstiege erforderlich');
const sources=['src/analysis/check_gn_rx_pdu_public_3_347.mjs','src/analysis/triage_public_cam_3_341.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/its/notfunk_gn_rx_pdu.c','src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_its_pdu_header.c','src/its/notfunk_its_pdu_header.h'];
const hashes=Object.fromEntries(sources.map(p=>[p,sha(fs.readFileSync(resolve(p)))]));
let assertions=0;const check=(p,s)=>{assertions++;if(!p)throw Error(s);};
const INPUT=0x46000001,OUT=0x47000020,CAP=108;
const analyses=[];let calls=0,gnCalls=0,pduCalls=0,steps=0,successes=0;
for(const name of ['unsecured','secured']){
 const sample=loadPublicCamSample(name),sampleSHA=sha(sample.bytes),rows=[];
 for(const packet of sample.gn_packets){
  const gn=Buffer.from(sample.bytes.subarray(packet.offset,packet.offset+packet.length));check(sha(gn)===packet.sha256,'Bound unchanged GN span');
  const m=ownModelMemory(elf);m.map('exclusive-private-GN',INPUT,gn.length,'r',gn);m.map('guard-before',OUT-16,16,'r',Buffer.alloc(16,0x63));m.map('complete-output-capacity',OUT,CAP,'rw',Buffer.alloc(CAP,0xa5));m.map('guard-after',OUT+CAP,16,'r',Buffer.alloc(16,0x7c));
  let active=true;const reads=[],entries=Object.fromEntries(symbols.map(s=>[s,0]));
  for(const[op,width]of [['read8',1],['read16',2],['read32',4],['read32le',4]]){const f=m[op].bind(m);m[op]=a=>{const v=f(a);if(active&&a<INPUT+gn.length&&INPUT<a+width)for(let i=0;i<width;i++)reads.push(a+i-INPUT);return v;};}
  const fetch=m.fetch.bind(m);m.fetch=a=>{if(active)for(const s of symbols)if(a===elf.symbols.get(s))entries[s]++;return fetch(a);};
  const result=invokeOwn(m,elf.symbols.get(symbols[0]),[1,INPUT,gn.length,OUT,CAP],15000);active=false;calls++;gnCalls+=entries[symbols[1]];pduCalls+=entries[symbols[2]];steps+=result.steps;
  check(entries[symbols[0]]===1&&entries[symbols[1]]===1,'One actual native composition and GN entry');
  check(Buffer.from(m.readBytes(INPUT,gn.length)).equals(gn),'Whole input preserved');check(m.readBytes(OUT-16,16).every(x=>x===0x63)&&m.readBytes(OUT+CAP,16).every(x=>x===0x7c),'Whole output guards');
  const row={packet_index:packet.packet_index,GN_bytes:gn.length,GN_sha256:packet.sha256,C_status:result.result,same_CPU_context:true,actual_entry_counts:entries,model_instruction_steps:result.steps,header_bytes_rewritten:false};
  if(name==='secured'){
   check(result.result===-302&&entries[symbols[2]]===0,'Version0 remains unsupported and PDU decoder is not called');check(m.readBytes(OUT,CAP).every(x=>x===0xa5)&&reads.length>0&&reads.every(x=>x===0),'No output or secured body interpretation');
  }else{
   check(result.result===0&&entries[symbols[2]]===1,'Actual GN and PDU C callees return through the same native caller');
   const remaining=m.read32(OUT+8),maximum=m.read32(OUT+12),appOffset=m.read32(OUT+56),appBytes=m.read32(OUT+60),observations=m.read32(OUT+64);
   const pduProfile=m.read32(OUT+68),version=m.read32(OUT+72),id=m.read32(OUT+76),bodyOffset=m.read32(OUT+84),bodyBytes=m.read32(OUT+88);
   // OUT+80 is the private StationID word. It is not imported or serialized.
   check(remaining===1&&maximum===10&&remaining===gn[3]&&maximum===gn[10]&&observations===1,'Actual raw hops with nondefault diagnostic');check(appOffset===44&&appBytes===43&&appOffset<=gn.length&&appBytes<=gn.length-appOffset,'Native GN application bounds');
   check(pduProfile===1&&version===2&&id===2&&bodyOffset===6&&bodyBytes===37,'Explicitly profiled native PDU header fields');check(m.readBytes(OUT+92,16).every(x=>x===0xa5),'Whole unused output tail');check(reads.every(x=>x>=0&&x<gn.length&&(x<12||x>=36&&x<50)),'No LPV or application body reads');
   successes++;Object.assign(row,{remaining_hops:remaining,maximum_hops:maximum,observations,GN_application_offset:appOffset,application_bytes:appBytes,caller_declared_header_profile:profile,protocol_version:version,message_id:id,body_offset_in_application:bodyOffset,body_bytes:bodyBytes,StationID_exported:false,CAM_body_decoded:false});
  }
  rows.push(row);
 }
 check(sha(loadPublicCamSample(name).bytes)===sampleSHA,'Reference file remains byte-identical');analyses.push({sample:name,bytes:sample.bytes.length,sha256:sampleSHA,rows});
}
check(calls===47&&gnCalls===47&&pduCalls===10&&successes===10,'Actual single-context composition totals');
for(const[p,h]of Object.entries(hashes))check(sha(fs.readFileSync(resolve(p)))===h,'Sources preserved '+p);
const report={ok:true,work_milestone:'3.347',created_utc:new Date().toISOString(),component:'single native C GN-observation/PDU-header composition on unchanged public references',source_sha256:hashes,build_report:{path:path.relative(ROOT,resolve(buildArg)).replaceAll(path.sep,'/'),sha256:sha(buildRaw)},production_ELF:{path:path.relative(ROOT,resolve(elfArg)).replaceAll(path.sep,'/'),sha256:elf.sha256,bytes:elf.bytes},assertions,actual_native_composition_calls:calls,actual_internal_GN_calls:gnCalls,actual_internal_PDU_calls:pduCalls,successful_same_context_GN_PDU_calls:successes,model_instruction_steps:steps,analyses,header_bytes_rewritten:false,synthetic_80211_headers_added:false,station_ID_or_position_values_exported:false,raw_capture_bytes_published:false,security_payload_decoded:false,external_schema_provenance_validated:false,CAM_body_decoded:false,source_or_complete_receiver_conformance_claimed:false,actual_RF_capture_proven:false,actual_Cisco_RF_packets:0,actual_OpenTraffic_delivery:false,hardware_access:false,network_access:false,limits:['Each packet invokes one real native C composition entry; both decoder callees run in that same bounded software CPU context.','Inputs remain the unchanged public Ethernet references; their actual RF capture/Cisco provenance is not independently proved.','Caller declares the supported PDU-header encoding profile. Header parsing does not validate CAM body, signatures, identities, position or schema provenance.','No fake802.11 header/FCS, capture rewrite or transport session is introduced.']};
if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,native_calls:calls,same_context_GN_PDU:successes,actual_Cisco_RF_packets:0}));
