/* Externe Ethernetreferenzen: unveraenderter enger C-Parser, keine Umdeutung. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
import {loadPublicCamSample} from './triage_public_cam_3_341.mjs';import {readPPCBuild} from './read_ppc_build_3_310.mjs';import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const ELF='firmware/offline-tests/combined-3.328.elf',ELF_SHA='0aa3e07d6957968287af216b8411f908ccf5e05f862383f9521f13eddb3705ba',ELF_BYTES=116816;
function inputAudit(m,base,n){const reads=[];let active=true;for(const[operation,width]of[['read8',1],['read16',2],['read32',4],['read32le',4]]){const read=m[operation].bind(m);m[operation]=a=>{const v=read(a);if(active&&a<base+n&&base<a+width)for(let i=0;i<width;i++)reads.push(a+i-base);return v;};}return{reads,stop(){active=false;}};}
export function analyzePublicCamInterop(name){
 if(!['unsecured','secured'].includes(name))throw Error('Pinned public sample name required');
 const sample=loadPublicCamSample(name),elf=readPPCBuild(path.join(ROOT,ELF),ELF_SHA),entry=elf.symbols.get('nf_gn_shb_decode');if(elf.bytes!==ELF_BYTES||!entry)throw Error('Pinned existing GN C entry required');
 const old=JSON.parse(fs.readFileSync(path.join(ROOT,'evidence/combined-offline-3.328.json'))),sourceBindings={};
 for(const p of['src/its/notfunk_gn_shb.c','src/its/notfunk_gn_shb.h','src/its/notfunk_its_g5.c','src/its/notfunk_its_g5.h','src/analysis/ppc32_integer_model.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/read_ppc_build_3_310.mjs']){
  const actual=sha(fs.readFileSync(path.join(ROOT,p)));if(actual!==old.source_sha256[p])throw Error('Existing parser/model source changed: '+p);sourceBindings[p]=actual;
 }
 const rows=[],statuses={};let steps=0,byteReads=0,gnSuccesses=0;
 for(const packet of sample.gn_packets){
  const gn=Buffer.from(sample.bytes.subarray(packet.offset,packet.offset+packet.length));if(gn.length!==packet.length||sha(gn)!==packet.sha256)throw Error('Triage GN copy binding');
  const m=ownModelMemory(elf),INPUT=0x46000001,OUT=0x47000020;m.map('private-exclusive-external-GN',INPUT,gn.length,'r',gn);m.map('output-before-guard',OUT-16,16,'r',Buffer.alloc(16,0x63));m.map('whole-private-output',OUT,64,'rw',Buffer.alloc(64,0xa5));m.map('output-after-guard',OUT+64,16,'r',Buffer.alloc(16,0x7c));
  const audit=inputAudit(m,INPUT,gn.length),reads=audit.reads;
  const result=invokeOwn(m,entry,[INPUT,gn.length,OUT],10000);audit.stop();steps+=result.steps;byteReads+=reads.length;statuses[result.result]=(statuses[result.result]??0)+1;if(result.result===0)gnSuccesses++;
  const expected=name==='unsecured'?-306:-302;if(result.result!==expected)throw Error('Unexpected unchanged GN profile result');
  // All47 actual inputs fail before LPV/BTP/application. Never expose field values.
  if(!reads.length||reads.some(a=>a<0||a>=12)||(name==='secured'&&reads.some(a=>a!==0)))throw Error('Unexpected body/private-field read');
  if(!Buffer.from(m.readBytes(INPUT,gn.length)).equals(gn)||!m.readBytes(OUT,64).every(b=>b===0xa5)||!m.readBytes(OUT-16,16).every(b=>b===0x63)||!m.readBytes(OUT+64,16).every(b=>b===0x7c)||m.misalignedCount!==0)throw Error('C error preservation/guards/ABI');
  rows.push({packet_index:packet.packet_index,GN_bytes:gn.length,GN_sha256:packet.sha256,C_status:result.result,model_instruction_steps:result.steps,C_input_byte_reads:reads.length,input_unchanged:true,whole_error_output_unchanged:true,output_guards_unchanged:true,C_reads_stopped_before_LPV:true,ITS_PDU_called:false});
 }
 if(gnSuccesses!==0||rows.length!==(name==='unsecured'?10:37))throw Error('Pinned profile corpus changed');
 for(const[p,h]of Object.entries(sourceBindings))if(sha(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Existing source mutated during model execution');
 return{sample:name,sample_sha256:sha(sample.bytes),sample_bytes:sample.bytes.length,GN_packets:rows.length,GN_C_status_counts:statuses,GN_C_successes:gnSuccesses,GN_model_instruction_steps:steps,GN_C_input_byte_reads:byteReads,GN_to_ITS_PDU_calls:0,GN_to_ITS_PDU_gate:'requires successful unchanged GN decode; no input in these pinned samples qualifies',existing_C_ELF:{path:ELF,bytes:ELF_BYTES,sha256:ELF_SHA},unchanged_source_sha256:sourceBindings,packets:rows,GN_header_bytes_rewritten:false,secured_payload_decoded:false,station_ID_or_position_values_in_result:false,raw_capture_or_GN_bytes_in_result:false,real_RF_capture_proven:false,Cisco_RX_proven:false};
}
/* Separate header operation on an explicitly declared caller schema. The app
 * span comes from pinned structural SHB/BTP boundaries, NOT successful GN C
 * output. This does not validate that the external CAM body uses that schema. */
export function readPublicUnsecuredPduHeaders(profile){
 if(profile!=='cdd-1.3.1-uper')throw Error('Caller must explicitly declare cdd-1.3.1-uper header schema');
 const sample=loadPublicCamSample('unsecured'),file='firmware/offline-tests/its-pdu-header-3.325.elf',expected='8925214a376f3e6341723e84a015c723f5582fdb8fc1c91c93db1edb8e8b6266',elf=readPPCBuild(path.join(ROOT,file),expected),entry=elf.symbols.get('nf_its_pdu_header_decode');
 if(elf.bytes!==79092||entry!==0x40001458)throw Error('Existing PDU C ELF binding');const old=JSON.parse(fs.readFileSync(path.join(ROOT,'evidence/combined-offline-3.328.json'))),sourceBindings={};
 for(const p of['src/its/notfunk_its_pdu_header.c','src/its/notfunk_its_pdu_header.h']){const h=sha(fs.readFileSync(path.join(ROOT,p)));if(h!==old.source_sha256[p])throw Error('Existing PDU source changed');sourceBindings[p]=h;}
 const rows=[];let steps=0;
 for(const packet of sample.gn_packets){
  const gn=Buffer.from(sample.bytes.subarray(packet.offset,packet.offset+packet.length));if(gn.length!==87||sha(gn)!==packet.sha256||gn[0]!==0x11||(gn[4]>>>4)!==2||gn[5]!==0x50||gn.readUInt16BE(8)!==47)throw Error('Pinned structural unsecured SHB/BTP boundaries');
  const app=Buffer.from(gn.subarray(44));if(app.length!==43)throw Error('Pinned structural app span');const m=ownModelMemory(elf),APP=0x46000001,OUT=0x47000020;
  m.map('exclusive-private-declared-schema-app',APP,app.length,'r',app);m.map('pdu-output-before-guard',OUT-16,16,'r',Buffer.alloc(16,0x63));m.map('private-pdu-output',OUT,24,'rw',Buffer.alloc(24,0xa5));m.map('pdu-output-after-guard',OUT+24,16,'r',Buffer.alloc(16,0x7c));
  const audit=inputAudit(m,APP,app.length),reads=audit.reads;const result=invokeOwn(m,entry,[1,APP,app.length,OUT],10000);audit.stop();steps+=result.steps;
  // Intentionally do not import or serialize the station-id output word.
  const version=m.read32(OUT+4),id=m.read32(OUT+8),bodyOffset=m.read32(OUT+16),bodyBytes=m.read32(OUT+20);
  if(result.result!==0||m.read32(OUT)!==1||version!==2||id!==2||bodyOffset!==6||bodyBytes!==37||reads.length!==6||[...reads].sort((a,b)=>a-b).some((n,i)=>n!==i)||m.misalignedCount!==0)throw Error('Actual existing C standalone header operation');
  if(!Buffer.from(m.readBytes(APP,app.length)).equals(app)||!m.readBytes(OUT-16,16).every(b=>b===0x63)||!m.readBytes(OUT+24,16).every(b=>b===0x7c))throw Error('Standalone app preservation/guards');
  rows.push({packet_index:packet.packet_index,C_status:result.result,caller_declared_header_profile:profile,application_bytes:app.length,application_sha256:sha(app),protocol_version:version,message_id:id,body_bytes:bodyBytes,model_instruction_steps:result.steps,C_input_byte_reads:reads.length,input_unchanged:true,output_guards_unchanged:true,GN_C_success_used:false,station_ID_value_exported:false,body_decoded:false});
 }
 return{sample:'unsecured',sample_sha256:sha(sample.bytes),standalone_PDU_calls:rows.length,model_instruction_steps:steps,caller_declared_header_profile:profile,external_schema_provenance_validated:false,GN_to_ITS_PDU_chain:false,extraction_basis:'Separate structural SHB28/BTP4 boundaries after Basic4/Common8 in pinned87Byte GN; no successful old GN view.',existing_PDU_ELF:{path:file,bytes:elf.bytes,sha256:expected},unchanged_source_sha256:sourceBindings,headers:rows,station_ID_or_position_values_in_result:false,CAM_body_decoded:false,authenticity_proven:false};
}
