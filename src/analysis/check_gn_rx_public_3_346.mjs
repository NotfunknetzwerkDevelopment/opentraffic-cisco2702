/* Unveraenderte private oeffentliche Ethernetreferenzen -> neuer eigener
 * GN-Beobachtungsdecoder -> alter PDU-Headerdecoder mit Aufruferschema.
 * Keine Capturebytes, Positionen oder StationIDs im oeffentlichen Beleg.
 */
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {loadPublicCamSample} from './triage_public_cam_3_341.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const [elfArg,buildArg,profile,outArg]=process.argv.slice(2);
if(process.argv.length!==6||profile!=='cdd-1.3.1-uper')throw Error('RX_ELF BUILD_REPORT cdd-1.3.1-uper NEUER_EVIDENCE_BELEG_ODER_-');
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
let output=null;if(outArg!=='-'){output=path.resolve(outArg);if(path.dirname(output)!==path.join(ROOT,'evidence')||!/^gn-rx-public-.+\.3\.346\.json$/.test(path.basename(output))||fs.existsSync(output))throw Error('Neuer Projektbeleg erforderlich');if(!within(fs.realpathSync(ROOT),fs.realpathSync(path.dirname(output))))throw Error('Ausgabevorfahr ausserhalbProjekt');}
const resolve=p=>{const r=fs.realpathSync(path.resolve(ROOT,p));if(!within(fs.realpathSync(ROOT),r))throw Error('Buildquelle ausserhalbProjekt');return r;};
const buildRaw=fs.readFileSync(resolve(buildArg)),build=JSON.parse(buildRaw);
if(!build.ok||build.work_milestone!=='3.346'||!build.production_ELF)throw Error('Erfolgreicher346Produktionsbuild erforderlich');
for(const[p,h]of Object.entries(build.source_sha256))if(sha(fs.readFileSync(resolve(p)))!==h)throw Error('Buildquelle geaendert '+p);
const elf=readPPCBuild(resolve(elfArg),build.production_ELF.sha256),entry=elf.symbols.get('nf_gn_shb_rx_decode');
if(elf.bytes!==build.production_ELF.bytes||!entry)throw Error('EigenerProduktionsentry');
const pduFile='firmware/offline-tests/its-pdu-header-3.325.elf',pduSHA='8925214a376f3e6341723e84a015c723f5582fdb8fc1c91c93db1edb8e8b6266',pdu=readPPCBuild(resolve(pduFile),pduSHA),pduEntry=pdu.symbols.get('nf_its_pdu_header_decode');
if(pdu.bytes!==79092||pduEntry!==0x40001458)throw Error('AlterPDUEntry');
const old=JSON.parse(fs.readFileSync(resolve('evidence/combined-offline-3.328.json')));
for(const p of ['src/its/notfunk_its_pdu_header.c','src/its/notfunk_its_pdu_header.h'])if(sha(fs.readFileSync(resolve(p)))!==old.source_sha256[p])throw Error('AlterPDUCodegeaendert');
const sources=['src/analysis/check_gn_rx_public_3_346.mjs','src/analysis/triage_public_cam_3_341.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_gn_shb.c','src/its/notfunk_gn_shb.h','src/its/notfunk_its_pdu_header.c','src/its/notfunk_its_pdu_header.h'];
const hashes=Object.fromEntries(sources.map(p=>[p,sha(fs.readFileSync(resolve(p)))]));
let assertions=0;const check=(p,s)=>{assertions++;if(!p)throw Error(s);};
const INPUT=0x46000001,OUT=0x47000020;
function audit(m,base,n){const reads=[];let active=true;for(const[op,width]of[['read8',1],['read16',2],['read32',4],['read32le',4]]){const f=m[op].bind(m);m[op]=a=>{const v=f(a);if(active&&a<base+n&&base<a+width)for(let i=0;i<width;i++)reads.push(a+i-base);return v;};}return{reads,stop(){active=false;}};}
function prepare(code,bytes,capacity){const m=ownModelMemory(code);m.map('exclusive-private-protocol-copy',INPUT,bytes.length,'r',bytes);m.map('guard-before',OUT-16,16,'r',Buffer.alloc(16,0x63));m.map('full-output-capacity',OUT,capacity,'rw',Buffer.alloc(capacity,0xa5));m.map('guard-after',OUT+capacity,16,'r',Buffer.alloc(16,0x7c));return m;}
function preserved(m,bytes,capacity){check(Buffer.from(m.readBytes(INPUT,bytes.length)).equals(bytes),'Whole input bytes preserved');check(m.readBytes(OUT-16,16).every(x=>x===0x63)&&m.readBytes(OUT+capacity,16).every(x=>x===0x7c),'Whole output guards preserved');}
const results=[],statusCounts={};let gnCalls=0,pduCalls=0,gnSteps=0,pduSteps=0;
for(const name of ['unsecured','secured']){
 const sample=loadPublicCamSample(name),sampleSHA=sha(sample.bytes),rows=[];
 for(const packet of sample.gn_packets){
  const gn=Buffer.from(sample.bytes.subarray(packet.offset,packet.offset+packet.length));check(sha(gn)===packet.sha256,'Bound unchanged GN span');
  const m=prepare(elf,gn,84),a=audit(m,INPUT,gn.length),call=invokeOwn(m,entry,[INPUT,gn.length,OUT,84],10000);a.stop();gnCalls++;gnSteps+=call.steps;statusCounts[call.result]=(statusCounts[call.result]??0)+1;preserved(m,gn,84);
  const row={packet_index:packet.packet_index,GN_bytes:gn.length,GN_sha256:packet.sha256,C_GN_status:call.result,GN_model_instruction_steps:call.steps,GN_header_bytes_rewritten:false,GN_to_PDU:false};
  if(name==='secured'){
   check(call.result===-302&&m.readBytes(OUT,84).every(x=>x===0xa5),'Legacy version remains unsupported without output mutation');check(a.reads.length>0&&a.reads.every(x=>x===0),'No secured body/header interpretation');
  }else{
   check(call.result===0,'Actual unchanged GN is structurally decoded');
   const remaining=m.read32(OUT+8),maximum=m.read32(OUT+12),appOffset=m.read32(OUT+56),appBytes=m.read32(OUT+60),observations=m.read32(OUT+64);
   check(remaining===gn[3]&&maximum===gn[10]&&remaining===1&&maximum===10&&observations===1,'Raw hop fields preserved and marked nondefault');
   check(appOffset===44&&appBytes===43&&appOffset<=gn.length&&appBytes<=gn.length-appOffset,'Application span comes from actual successful C output');
   check(m.readBytes(OUT+68,16).every(x=>x===0xa5),'Unwritten entire output tail');check(a.reads.every(x=>x>=0&&x<gn.length&&(x<12||x>=36&&x<44)),'GN parser leaves LPV and application bytes opaque');
   const app=Buffer.from(gn.subarray(appOffset,appOffset+appBytes)),pm=prepare(pdu,app,24),pa=audit(pm,INPUT,app.length),pc=invokeOwn(pm,pduEntry,[1,INPUT,app.length,OUT],10000);pa.stop();pduCalls++;pduSteps+=pc.steps;preserved(pm,app,24);
   const version=pm.read32(OUT+4),message=pm.read32(OUT+8),bodyOffset=pm.read32(OUT+16),bodyBytes=pm.read32(OUT+20);
   // The private StationID word at OUT+12 is neither read nor serialized.
   check(pc.result===0&&pm.read32(OUT)===1&&version===2&&message===2&&bodyOffset===6&&bodyBytes===37,'Real old PDU-header C call under explicit caller profile');check(pa.reads.length===6&&[...pa.reads].sort((a,b)=>a-b).every((x,i)=>x===i),'PDU decoder reads only the six-byte header');
   Object.assign(row,{remaining_hops:remaining,maximum_hops:maximum,observations,application_bytes:appBytes,GN_to_PDU:true,PDU_C_status:pc.result,PDU_model_instruction_steps:pc.steps,caller_declared_header_profile:profile,protocol_version:version,message_id:message,body_bytes:bodyBytes,external_schema_provenance_validated:false,CAM_body_decoded:false,station_ID_exported:false});
  }
  rows.push(row);
 }
 check(sha(loadPublicCamSample(name).bytes)===sampleSHA,'Original public reference file retained');results.push({sample:name,bytes:sample.bytes.length,sha256:sampleSHA,GN_packets:rows.length,rows});
}
check(gnCalls===47&&pduCalls===10&&statusCounts[0]===10&&statusCounts[-302]===37,'Actual corpus call totals');
for(const[p,h]of Object.entries(hashes))check(sha(fs.readFileSync(resolve(p)))===h,'All sources retained '+p);
const report={ok:true,work_milestone:'3.346',created_utc:new Date().toISOString(),component:'unchanged public GN references through new C observation decoder into existing explicitly profiled C PDU-header decoder',source_sha256:hashes,build_report:{path:path.relative(ROOT,resolve(buildArg)).replaceAll(path.sep,'/'),sha256:sha(buildRaw)},production_ELF:{path:path.relative(ROOT,resolve(elfArg)).replaceAll(path.sep,'/'),sha256:elf.sha256,bytes:elf.bytes},existing_PDU_ELF:{path:pduFile,sha256:pduSHA,bytes:pdu.bytes},assertions,GN_C_calls:gnCalls,GN_C_status_counts:statusCounts,GN_to_PDU_C_calls:pduCalls,GN_model_instruction_steps:gnSteps,PDU_model_instruction_steps:pduSteps,results,GN_header_bytes_rewritten:false,synthetic_80211_headers_added:false,station_ID_or_position_values_exported:false,raw_capture_bytes_published:false,security_payload_decoded:false,source_or_full_receiver_conformance_claimed:false,actual_RF_capture_proven:false,actual_Cisco_RF_packets:0,actual_OpenTraffic_delivery:false,hardware_access:false,network_access:false,limitations:['These are public reference files; their actual RF capture and Cisco provenance are not independently proved.','The new narrow observation profile parses receiver-side SHB geometry; it reports nondefault sender hop fields instead of normalizing them.','The PDU header profile is explicitly supplied by the caller; external schema provenance, CAM body, signatures and authenticity remain unvalidated.','Ethernet containers remain Ethernet. No802.11 wrapper or FCS declaration is invented, and no transport session is opened.']};
if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,GN_C_calls:gnCalls,chained_PDU_C_calls:pduCalls,actual_Cisco_RF_packets:0,output:output?path.relative(ROOT,output):null}));
