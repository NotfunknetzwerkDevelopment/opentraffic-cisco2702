/* Echte C-Ausgabekette: OTSH -> vorhandener Reader -> Snapshot parse/copy ->
 * PCAPNG. Synthetische exklusive MPDU-Kopien, keine Hardware oder GN-Filter.
 * node check_export_chain_3_333.mjs OTSH_ELF SNAPSHOT_ELF PCAPNG_ELF NEUER_BELEG
 * '-' arbeitet ohne Dateiausgabe. Kein Build und keine alten Selbsttests.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {crc32} from 'node:zlib';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {loadOwnELF,ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {parseRecord} from './snapshot_record_3_311.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const [otshPath,snapshotPath,pcapngPath,output]=process.argv.slice(2);
if(process.argv.length!==6||!otshPath||!snapshotPath||!pcapngPath||!output)
 throw Error('OTSH_ELF SNAPSHOT_ELF PCAPNG_ELF NEUER_BELEG erforderlich');
let reportPath=null,stem=null;
if(output!=='-') {
 reportPath=path.resolve(output);
 if(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^export-chain-.+\.3\.333\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath))
  throw Error('Neuer evidence/export-chain-*.3.333.json-Beleg erforderlich');
 stem=path.basename(reportPath).replace(/\.3\.333\.json$/,'');
}
const bindingFiles=['evidence/otsh-export-final.3.333.json','evidence/pcapng-build.3.333.json','evidence/offline-tests-3.302.json'];
const bindingHashes=Object.fromEntries(bindingFiles.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const otshBinding=JSON.parse(fs.readFileSync(path.join(ROOT,bindingFiles[0]))),pcapngBinding=JSON.parse(fs.readFileSync(path.join(ROOT,bindingFiles[1])));
for(const binding of[otshBinding,pcapngBinding]) {
 if(!binding.ok)throw Error('Erfolgreicher Encoderbuild erforderlich');
 for(const[p,h]of Object.entries(binding.source_sha256))if(sha256(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Buildquelle geaendert: '+p);
}
const otshELF=readPPCBuild(otshPath,otshBinding.ELF_sha256),pcapngELF=readPPCBuild(pcapngPath,pcapngBinding.ELF_sha256);
const snapshotELF=loadOwnELF(snapshotPath,'snapshot',path.join(ROOT,bindingFiles[2]));
if(otshELF.bytes!==otshBinding.ELF_bytes||pcapngELF.bytes!==pcapngBinding.ELF_bytes)throw Error('Artefaktgroesse');
const sources=['src/analysis/check_export_chain_3_333.mjs','src/analysis/snapshot_record_3_311.mjs',
 'src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs',
 'src/export/notfunk_otsh_export.c','src/export/notfunk_otsh_export.h','src/export/notfunk_pcapng.c','src/export/notfunk_pcapng.h',
 'src/rx/notfunk_rx_snapshot.c','src/rx/notfunk_rx_snapshot.h'];
const sourceHashes=Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const CPU=0x02010000,REQUEST=0x45000000,DATA=0x46000001,OUT=0x47000001,COUNT=0x48000000;
const SNAPSHOT_STRUCT=0x49000000,VIEW=0x49000020,T0=0x4a000000,T1=T0+8,COPIED=0x4b000001,COPY_COUNT=0x4c000000;
let assertions=0,calls=0,steps=0;
const check=(value,message)=>{assertions++;if(!value)throw Error(message);};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const exact=(m,a,n,fill=0xa5)=>same(m.readBytes(a,n),Buffer.alloc(n,fill));
function invoke(m,elf,symbol,args,state) {
 const r=invokeOwn(m,elf.symbols.get(symbol),args,2000000);calls++;steps+=r.steps;
 state.calls.push({symbol,result:r.result,steps:r.steps});return r;
}
function fixture(kind,withFCS,corruptFCS=false) {
 let bytes;
 if(kind==='secured-GN') {
  bytes=Buffer.alloc(24+8+60);bytes[0]=8;
  bytes.set([0xaa,0xaa,3,0,0,0,0x89,0x47],24);
  // GN BasicHeader NextHeader2: opaque secured envelope, no GN decoding.
  bytes.set([0x12,0,0x0d,1],32);
  for(let i=36;i<bytes.length;i++)bytes[i]=(i*13+7)&255;
 }else if(kind==='management') {
  bytes=Buffer.alloc(24+21);bytes[0]=0x80;bytes.fill(0xff,4,10);
  bytes.set([0x12,0x34,0x56,0x78,0x9a,0xbc],10);
  for(let i=24;i<bytes.length;i++)bytes[i]=(i*19+5)&255;
 }else if(kind==='opaque-MAC') {
  bytes=Buffer.alloc(37);bytes[0]=0x88;bytes[1]=0x40;
  for(let i=2;i<bytes.length;i++)bytes[i]=(i*41+3)&255;
 }else throw Error('Unbekannte Fixture');
 if(withFCS){const b=Buffer.alloc(bytes.length+4);bytes.copy(b);b.writeUInt32LE(crc32(bytes),bytes.length);bytes=b;}
 if(corruptFCS)bytes[bytes.length-1]^=0x80;
 return bytes;
}
function test(o) {
 const withFCS=o.withFCS??true,mpdu=fixture(o.kind??'secured-GN',withFCS,!!o.corruptFCS);
 const wire=128+mpdu.length,raw=Buffer.alloc(wire+(o.snapshotTail??7),0x6b);
 raw.fill(0,0,128);raw.writeUInt16LE(wire,0x60);mpdu.copy(raw,128);
 if(o.marker)raw.writeUInt32BE(o.marker,0x40);
 const snapshot=o.truncated?raw.subarray(0,wire-1):raw;
 const token=Buffer.alloc(4),after=Buffer.alloc(4);token.writeUInt32LE(o.empty?0:CPU+0x20000000);token.copy(after);
 if(o.unstable)after[0]^=4;
 const format=o.format??(withFCS?1:2),payloadKind=o.payloadKind??1,sourceKind=2;
 const state={name:o.name,fixture_kind:o.kind??'secured-GN',fixture_with_FCS:withFCS,fixture_corrupt_FCS:!!o.corruptFCS,
  declared_OTSH_format:format,payload_kind:payloadKind,source_kind:'unverified',source_kind_verified:false,
  fixture_MPDU_bytes:mpdu.length,fixture_MPDU_sha256:sha256(mpdu),calls:[],complete_copy:false,pcapng_packet_called:false};
 function stop(stage,reason){return {...state,stop:stage,reason};}
 // First C program: serialize the whole immutable snapshot.
 const em=ownModelMemory(otshELF),request=Buffer.alloc(36);
 [0x8006,payloadKind,format,CPU,snapshot.length,sourceKind].forEach((v,i)=>request.writeUInt32BE(v,i*4));
 request.set(token,24);request.set(after,28);request.writeUInt32BE(DATA,32);
 em.map('immutable-OTSH-request',REQUEST,36,'r',request);em.map('immutable-OTSH-snapshot',DATA,snapshot.length,'r',snapshot);
 const recordBytes=48+snapshot.length,recordStorage=Buffer.alloc(recordBytes+32,0xa5),encodedCount=Buffer.alloc(12,0xa5);
 em.map('OTSH-output-with-guards',OUT-1,recordStorage.length,'rw',recordStorage);em.map('OTSH-count-with-guards',COUNT-4,12,'rw',encodedCount);
 const er=invoke(em,otshELF,'nf_otsh_export_encode',[REQUEST,OUT,o.encoderCapacity??recordBytes+11,COUNT],state);
 if(er.result!==0){
  check(same(em.readBytes(OUT-1,recordStorage.length),recordStorage)&&same(em.readBytes(COUNT-4,12),encodedCount),o.name+' encoder failure preserves outputs');
  state.encoder_status=er.result;return stop('OTSH-encode','C_encoder_rejected');
 }
 check(em.read32(COUNT)===recordBytes,o.name+' exact encoded length');
 const encoded=Buffer.from(em.readBytes(OUT,recordBytes));state.actual_OTSH_sha256=sha256(encoded);
 check(em.read8(OUT-1)===0xa5&&exact(em,OUT+recordBytes,31),o.name+' OTSH tail and guards');
 const parsed=parseRecord(encoded);state.reader='unchanged parseRecord';
 check(parsed.format===format&&parsed.cpu_base===CPU&&parsed.source_kind_declared==='unverified'&&
  same(parsed.before,token)&&same(parsed.after,after)&&same(parsed.snapshot,snapshot),o.name+' reader consumes actual C bytes');
 if(![1,2].includes(parsed.format))return stop('declaration','unsupported_FCS_contract');
 const pcapFCS=parsed.format===1?2:1;
 state.explicit_FCS_translation={OTSH:parsed.format,PCAPNG:pcapFCS};
 // Second C program: fresh parse and full copy, no MPDU/GN classifier.
 const sm=ownModelMemory(snapshotELF),ss=Buffer.alloc(12);
 [DATA,parsed.snapshot.length,parsed.cpu_base].forEach((v,i)=>ss.writeUInt32BE(v,i*4));
 sm.map('immutable-reader-snapshot',DATA,parsed.snapshot.length,'r',parsed.snapshot);sm.map('immutable-snapshot-struct',SNAPSHOT_STRUCT,12,'r',ss);
 sm.map('immutable-before',T0,4,'r',parsed.before);sm.map('immutable-after',T1,4,'r',parsed.after);
 const viewRegion=sm.map('fresh-view',VIEW,28,'rw',Buffer.alloc(28,0xa5));
 const pr=invoke(sm,snapshotELF,'nf_rx_snapshot_parse',[0x8006,T0,T1,SNAPSHOT_STRUCT,VIEW],state);state.snapshot_parse_status=pr.result;
 if(pr.result!==0){check(exact(sm,VIEW,28),o.name+' parse failure preserves view');return stop('snapshot-parse','C_parse_not_OK');}
 const offset=sm.read32(VIEW+16),length=sm.read32(VIEW+20);
 check(offset===128&&length===mpdu.length,o.name+' actual parsed payload bounds');viewRegion.permissions='r';
 const capacity=o.copyCapacity??length+9,copyStore=Buffer.alloc(Math.max(capacity,1)+32,0xa5);
 sm.map('copy-output-with-guards',COPIED-1,copyStore.length,'rw',copyStore);
 const counter=Buffer.alloc(12,0xa5);if(o.aliasCopy)counter.writeUInt32BE(length,4);
 sm.map('copy-count-with-guards',COPY_COUNT-4,12,'rw',counter);
 const copyTarget=o.aliasCopy?DATA+offset:COPIED;
 const cr=invoke(sm,snapshotELF,'nf_rx_snapshot_copy_prefix',[VIEW,SNAPSHOT_STRUCT,copyTarget,capacity,COPY_COUNT],state);
 state.copy_status=cr.result;state.copied=sm.read32(COPY_COUNT);state.copy_capacity=capacity;
 if(cr.result!==0){check(same(sm.readBytes(COPIED-1,copyStore.length),copyStore)&&same(sm.readBytes(COPY_COUNT-4,12),counter),o.name+' copy failure preserves outputs even with old full counter');return stop('snapshot-copy','C_copy_not_OK');}
 check(state.copied===Math.min(capacity,length),o.name+' C copy count');
 if(state.copied)check(same(sm.readBytes(COPIED,state.copied),mpdu.subarray(0,state.copied)),o.name+' actual copied prefix');
 check(sm.read8(COPIED-1)===0xa5&&exact(sm,COPIED+state.copied,copyStore.length-1-state.copied),o.name+' copy tail and guards');
 if(state.copied!==length)return stop('full-copy','successful_prefix_is_incomplete');
 const copied=Buffer.from(sm.readBytes(COPIED,state.copied));
 state.complete_copy=true;state.actual_copied_sha256=sha256(copied);
 check(same(copied,mpdu)&&same(sm.readBytes(DATA,parsed.snapshot.length),parsed.snapshot),o.name+' complete actual copy and preserved source');
 // Third C program consumes ONLY bytes read from that actual C destination.
 const pm=ownModelMemory(pcapngELF),config=Buffer.alloc(12);
 [1,pcapFCS,o.snaplen??copied.length].forEach((v,i)=>config.writeUInt32BE(v,4*i));
 pm.map('immutable-PCAPNG-config',REQUEST,12,'r',config);
 pm.map('immutable-actual-C-copied-MPDU',DATA,copied.length,'r',copied);
 const packetNeed=16+Math.ceil(copied.length/4)*4,streamBytes=60+packetNeed,streamStore=Buffer.alloc(streamBytes+32,0xa5);
 pm.map('PCAPNG-stream-with-guards',OUT-1,streamStore.length,'rw',streamStore);pm.map('PCAPNG-count-with-guards',COUNT-4,12,'rw',Buffer.alloc(12,0xa5));
 const begin=invoke(pm,pcapngELF,'nf_pcapng_begin',[REQUEST,OUT,60,COUNT],state);
 check(begin.result===0&&pm.read32(COUNT)===60,o.name+' actual SHB/IDB C output');
 check(pm.read8(OUT+48)===(withFCS?32:0),o.name+' translated FCS BIT length');
 const beforePacket=Buffer.from(pm.readBytes(OUT-1,streamStore.length)),countBefore=Buffer.from(pm.readBytes(COUNT-4,12));
 let packetTarget=OUT+60,packetCapacity=o.pcapCapacity??packetNeed+7;
 if(o.pcapTailAlias){packetTarget=DATA-packetNeed-4;packetCapacity=packetNeed+20;}
 const packet=invoke(pm,pcapngELF,'nf_pcapng_packet',[REQUEST,DATA,copied.length,packetTarget,packetCapacity,COUNT],state);
 state.pcapng_packet_called=true;state.pcapng_status=packet.result;
 if(packet.result!==0){check(same(pm.readBytes(OUT-1,streamStore.length),beforePacket)&&same(pm.readBytes(COUNT-4,12),countBefore),o.name+' PCAPNG failure preserves stream/count');return stop('PCAPNG-packet','C_serializer_rejected');}
 check(pm.read32(COUNT)===packetNeed,o.name+' exact packet block size');
 const actual=Buffer.from(pm.readBytes(OUT,streamBytes));
 check(actual.readUInt32LE(4)===28&&actual.readUInt32LE(24)===28&&actual.readUInt32LE(28)===1&&
  actual.readUInt32LE(32)===32&&actual.readUInt32LE(56)===32,o.name+' actual SHB/IDB block lengths');
 check(actual.readUInt32LE(60)===3&&actual.readUInt32LE(64)===packetNeed&&actual.readUInt32LE(68)===copied.length&&
  actual.readUInt32LE(streamBytes-4)===packetNeed,o.name+' actual SPB lengths and timestamp-free type');
 check(same(actual.subarray(72,72+copied.length),copied),o.name+' final PCAPNG payload is actual C copied bytes');
 check(actual.subarray(72+copied.length,streamBytes-4).every(v=>v===0),o.name+' zero SPB padding');
 check(pm.read8(OUT-1)===0xa5&&exact(pm,OUT+streamBytes,31),o.name+' PCAPNG output tail/guards');
 check(same(pm.readBytes(DATA,copied.length),copied),o.name+' PCAPNG source unchanged');
 if(withFCS)check(same(actual.subarray(72+copied.length-4,72+copied.length),copied.subarray(-4)),o.name+' exact FCS trailer retained');
 state.actual_PCAPNG_bytes=actual.length;state.actual_PCAPNG_sha256=sha256(actual);
 state.PCAPNG_payload_sha256=sha256(actual.subarray(72,72+copied.length));state.GN_or_FCS_decoder_called=false;
 if(reportPath){const name=stem+'-'+o.name+'.3.333.pcapng';fs.writeFileSync(path.join(path.dirname(reportPath),name),actual,{flag:'wx'});state.artifact='evidence/'+name;}
 return stop('exported','actual_full_MAC_bytes_exported_without_GN_filter');
}
const positives=[],negatives=[];
try {
 for(const kind of['secured-GN','management','opaque-MAC'])for(const withFCS of[false,true]) {
  const r=test({name:kind+'-'+(withFCS?'with-FCS':'without-FCS'),kind,withFCS});
  check(r.stop==='exported'&&r.complete_copy&&r.pcapng_packet_called,'positive complete chain');positives.push(r);
 }
 const corrupt=test({name:'opaque-corrupt-FCS-preserved',kind:'opaque-MAC',withFCS:true,corruptFCS:true});
 check(corrupt.stop==='exported'&&corrupt.fixture_corrupt_FCS,'corrupt FCS remains opaque');positives.push(corrupt);
 const baseBytes=fixture('secured-GN',true).length,recordSize=48+128+baseBytes+7,packetSize=16+Math.ceil(baseBytes/4)*4;
 const negativeSpecs=[
  {name:'encoder-short-capacity',encoderCapacity:recordSize-1,stage:'OTSH-encode',status:-506,field:'encoder_status'},
  {name:'missing-MPDU-declaration',payloadKind:0,stage:'OTSH-encode',status:-502,field:'encoder_status'},
  {name:'unsupported-payload-declaration',payloadKind:2,stage:'OTSH-encode',status:-502,field:'encoder_status'},
  {name:'missing-FCS-declaration',format:0,stage:'OTSH-encode',status:-503,field:'encoder_status'},
  {name:'unsupported-FCS-declaration',format:3,stage:'OTSH-encode',status:-503,field:'encoder_status'},
  {name:'unstable-slot',unstable:true,stage:'snapshot-parse',status:-3,field:'snapshot_parse_status'},
  {name:'empty-slot',empty:true,stage:'snapshot-parse',status:1,field:'snapshot_parse_status'},
  {name:'special-marker',marker:0x0000ecec,stage:'snapshot-parse',status:-7,field:'snapshot_parse_status'},
  {name:'truncated-snapshot',truncated:true,stage:'snapshot-parse',status:-5,field:'snapshot_parse_status'},
  {name:'copy-zero-capacity',copyCapacity:0,stage:'full-copy'},
  {name:'copy-successful-prefix',copyCapacity:baseBytes-1,stage:'full-copy'},
  {name:'copy-alias-old-full-count',aliasCopy:true,stage:'snapshot-copy',status:-8,field:'copy_status'},
  {name:'PCAPNG-short-capacity',pcapCapacity:packetSize-1,stage:'PCAPNG-packet',status:-604,field:'pcapng_status'},
  {name:'PCAPNG-tail-alias',pcapTailAlias:true,stage:'PCAPNG-packet',status:-603,field:'pcapng_status'},
  {name:'PCAPNG-snaplen-too-small',snaplen:baseBytes-1,stage:'PCAPNG-packet',status:-605,field:'pcapng_status'}
 ];
 for(const spec of negativeSpecs){const r=test(spec);check(r.stop===spec.stage,'negative stage '+spec.name);
  if(spec.field)check(r[spec.field]===spec.status,'exact C error '+spec.name);
  check(r.pcapng_packet_called===(spec.stage==='PCAPNG-packet'),'no later serializer after early failure '+spec.name);
  if(spec.stage==='full-copy')check(r.copy_status===0&&!r.complete_copy,'prefix OK is not complete');negatives.push(r);
 }
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'source retained '+p);
 for(const[p,h]of Object.entries(bindingHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'binding retained '+p);
 for(const[p,elf]of[[otshPath,otshELF],[snapshotPath,snapshotELF],[pcapngPath,pcapngELF]])check(sha256(fs.readFileSync(p))===elf.sha256,'ELF retained');
 const report={ok:true,work_milestone:'3.333',component:'Actual C OTSH-to-Snapshot-to-PCAPNG composition',created_utc:new Date().toISOString(),
  source_sha256:sourceHashes,binding_sha256:bindingHashes,ELFs:[['OTSH',otshELF],['snapshot',snapshotELF],['PCAPNG',pcapngELF]].map(([name,e])=>({name,bytes:e.bytes,sha256:e.sha256})),
  positives,negatives,assertions,C_model_calls:calls,PPC_instruction_steps:steps,
  explicit_FCS_translation:{OTSH_1_present_to_PCAPNG:2,OTSH_2_absent_to_PCAPNG:1},
  old_C_or_ELF_modified:false,old_C_selftests_reexecuted:false,actual_C_destination_bytes_consumed:true,
  GN_success_required:false,FCS_validity_required:false,timestamps_invented:false,source_kind_verified:false,
  hardware_access:false,network_access:false,broker_connection:false,new_AP_image:false,Cisco_payload_identity_proven:false,live_ownership_proven:false,RF_reception_proven:false,
  limits:['Explizite synthetische MPDU/FCS-Deklarationen; Transportlayout allein beweist keine Cisco-MPDU-Identitaet.',
   'Getrennte ELF-Modellraeume mit expliziten unveraenderlichen Bytekopien dazwischen; kein IOS-/DMA-Transport.',
   'Kein GN/CAM/Sicherheits/FCS-Validierungsfilter; PCAPNG exportiert die vollstaendig kopierten MAC-Bytes inklusive deklarierter FCS.',
   'Parserfolg und passende Tokens belegen keine echte Live-Lease oder RF-/Zeitherkunft.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,positives:positives.length,negatives:negatives.length,assertions,C_model_calls:calls,PPC_steps:steps,hardware:false,GN_filter:false}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes},null,2)+'\n',{flag:'wx'});throw e;}
