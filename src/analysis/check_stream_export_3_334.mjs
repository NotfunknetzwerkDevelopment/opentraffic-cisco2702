/* Offline-Komposition echter vorhandener C-Ausgabebytes und C-Sink-Aufrufe.
 * Fragmentierung ist ausschliesslich eine gepufferte Hostsimulation.
 * node check_stream_export_3_334.mjs STREAM_STUB_ELF NEUER_BELEG_ODER_-
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {parsePcapngFrames,PcapngError} from '../bridge/pcapng_frames.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const [elfPath,output]=process.argv.slice(2);
if(process.argv.length!==4||!elfPath||!output)throw Error('STREAM_STUB_ELF NEUER_BELEG_ODER_- erforderlich');
let reportPath=null;
if(output!=='-'){
 reportPath=path.resolve(output);
 if(path.dirname(reportPath)!==path.join(ROOT,'evidence')||!/^stream-export-.+\.3\.334\.json$/.test(path.basename(reportPath))||fs.existsSync(reportPath))throw Error('Neuer evidence/stream-export-*.3.334.json-Beleg erforderlich');
}
const bindings=['evidence/export-chain-final.3.333.json','evidence/stream-sink-final.3.334.json','evidence/offline-manifest-3.333.json'];
const bindingHashes=Object.fromEntries(bindings.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const chain=JSON.parse(fs.readFileSync(path.join(ROOT,bindings[0]))),sink=JSON.parse(fs.readFileSync(path.join(ROOT,bindings[1]))),manifest=JSON.parse(fs.readFileSync(path.join(ROOT,bindings[2])));
if(!chain.ok||!sink.ok||chain.positives.length!==7)throw Error('Erfolgreiche C-Kette und Sinkbeleg erforderlich');
for(const r of[chain,sink])for(const[p,h]of Object.entries(r.source_sha256))if(sha256(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Gebundene Quelle geaendert '+p);
const parserPath='src/bridge/pcapng_frames.mjs',parserBinding=manifest.files.find(x=>x.path===parserPath),parserBytes=fs.readFileSync(path.join(ROOT,parserPath));
if(!parserBinding||parserBytes.length!==parserBinding.bytes||sha256(parserBytes)!==parserBinding.sha256)throw Error('333-Hostparserbindung');
const elf=readPPCBuild(elfPath,sink.ELF_sha256);if(elf.bytes!==sink.ELF_bytes)throw Error('Sink-ELF-Groesse');
const captureEntry=elf.symbols.get('nf_stream_test_capture'),callbackEntry=elf.symbols.get('nf_stream_test_sink');
if(!captureEntry||!callbackEntry||elf.symbols.has('nf_boot_uart_putc'))throw Error('Ausschliesslich Stub-ELF erforderlich');
const tracked=['src/analysis/check_stream_export_3_334.mjs',parserPath,'src/export/notfunk_stream_sink.c','src/export/notfunk_stream_sink.h',
 'src/export/test_stream_sink.c','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
let assertions=0,calls=0,steps=0,hostParseAttempts=0;const cases=[];
const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const equal=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
function chunkSizes(bytes,plan){
 const sizes=[];let at=0,i=0;
 while(at<bytes){const n=Math.min(bytes-at,plan[i++%plan.length]);sizes.push(n);at+=n;}
 return sizes;
}
function simulateChunks(captured,plan,originalBytes,expected){
 const sizes=chunkSizes(captured.length,plan),chunks=[],observations=[];let at=0,delivered=0;
 // Empty prefixes must be checked as well; no byte is invented to wake a parser.
 const checkpoints=sizes.length?sizes:[0];
 for(const size of checkpoints){
  if(size){chunks.push(Buffer.from(captured.subarray(at,at+size)));at+=size;}
  const assembled=Buffer.concat(chunks);check(equal(assembled,captured.subarray(0,at)),'Chunking preserves actual successful C prefix');
  let frames,error=null;hostParseAttempts++;
  try{frames=parsePcapngFrames(assembled);}catch(e){check(e instanceof PcapngError,'Only declared parser rejection');error=e.code;}
  if(at<originalBytes){
   check(!frames||frames.length===0,'No frame returned from incomplete one-frame transfer');
   observations.push({assembled_bytes:at,frames_returned:frames?.length??0,error});
  }else{
   check(!error&&frames.length===1,'Complete real C transfer parses exactly one frame');
   const f=frames[0];check(f.mpdu.length===expected.fixture_MPDU_bytes&&sha256(f.mpdu)===expected.fixture_MPDU_sha256&&sha256(f.mpdu)===expected.PCAPNG_payload_sha256,'Host receives original opaque MAC bytes');
   check(f.fcs_bits_declared===(expected.fixture_with_FCS?32:0)&&!('timestamp' in f)&&!('source' in f),'Only declared FCS, no time/provenance label');
   delivered+=frames.length;observations.push({assembled_bytes:at,frames_returned:frames.length,error:null,frame_sha256:sha256(f.mpdu),fcs_bits_declared:f.fcs_bits_declared});
  }
 }
 check(at===captured.length&&delivered===(captured.length===originalBytes?1:0),'Expected final buffered delivery count');
 return {chunk_sizes:sizes,assembled_sha256:sha256(Buffer.concat(chunks)),frames_returned:delivered,observations};
}
try{
 for(const row of chain.positives){
  const bytes=fs.readFileSync(path.join(ROOT,row.artifact));
  check(bytes.length===row.actual_PCAPNG_bytes&&sha256(bytes)===row.actual_PCAPNG_sha256&&bytes.length<=512,'Bound actual333 C-PCAPNG artifact');
  const failPoints=[0,1,28,60,72,bytes.length-1,bytes.length];
  for(const failAt of failPoints){
   const m=ownModelMemory(elf),IN=0x46000001,OUT=0x47000000,storage=Buffer.alloc(560,0xa5);
   m.map('immutable-actual333-PCAPNG',IN,bytes.length,'r',bytes);m.map('exclusive-C-capture-with-guards',OUT-16,storage.length,'rw',storage);
   let byteReads=0,callbackCalls=0;const read=m.read8.bind(m),fetch=m.fetch.bind(m);
   m.read8=a=>{if(a>=IN&&a<IN+bytes.length)byteReads++;return read(a);};m.fetch=a=>{if(a===callbackEntry)callbackCalls++;return fetch(a);};
   const r=invokeOwn(m,captureEntry,[IN,bytes.length,failAt,OUT],2000000);calls++;steps+=r.steps;
   const successful=m.read32(OUT),used=m.read32(OUT+4),attempts=m.read32(OUT+8),status=m.read32(OUT+12)|0;
   const expectedStatus=failAt<bytes.length?-704:0,expectedAttempts=failAt<bytes.length?failAt+1:failAt;
   check(r.result===expectedStatus&&status===expectedStatus&&successful===failAt&&used===failAt,'Actual C status and exact successful prefix');
   check(attempts===expectedAttempts&&callbackCalls===expectedAttempts&&byteReads===expectedAttempts,'No C callback/read beyond first failure');
   const captured=Buffer.from(m.readBytes(OUT+16,successful));
   check(equal(captured,bytes.subarray(0,successful))&&equal(m.readBytes(OUT+16+successful,512-successful),Buffer.alloc(512-successful,0xa5)),'Real captured C bytes and unused capture tail');
   check(equal(m.readBytes(IN,bytes.length),bytes)&&equal(m.readBytes(OUT-16,16),Buffer.alloc(16,0xa5))&&equal(m.readBytes(OUT+528,16),Buffer.alloc(16,0xa5)),'Source and capture neighbors preserved');
   const simulations=[
    {name:'one-byte-chunks',plan:[1]},
    {name:'irregular-chunks',plan:[1,2,7,3,11,5]},
    {name:'PCAPNG-boundaries',plan:[28,32,12,4,31]},
    {name:'one-buffer',plan:[bytes.length]}
   ].map(({name,plan})=>({name,...simulateChunks(captured,plan,bytes.length,row)}));
   cases.push({name:row.name,artifact:row.artifact,input_bytes:bytes.length,input_sha256:sha256(bytes),
    fixture_kind:row.fixture_kind,declared_FCS_present:row.fixture_with_FCS,fixture_corrupt_FCS:row.fixture_corrupt_FCS,
    fail_at:failAt,result:r.result,successful_prefix:successful,actual_capture_sha256:sha256(captured),callback_attempts:attempts,observed_callback_entries:callbackCalls,source_byte_reads:byteReads,
    actual_C_capture_bytes_consumed_by_host:true,model:r,chunking_simulations:simulations});
  }
 }
 check(cases.length===49&&cases.filter(c=>c.result===0).length===7,'Fixed composition scope');
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged source '+p);
 for(const[p,h]of Object.entries(bindingHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Unchanged evidence '+p);
 check(sha256(fs.readFileSync(elfPath))===elf.sha256,'Stub ELF preserved');
 const report={ok:true,work_milestone:'3.334',component:'actual C export bytes -> actual C bounded sink -> actual C capture bytes -> unchanged333 host parser',created_utc:new Date().toISOString(),
  source_sha256:sourceHashes,binding_sha256:bindingHashes,ELF_sha256:elf.sha256,ELF_bytes:elf.bytes,
  assertions,C_model_calls:calls,PPC_steps:steps,host_parse_attempts:hostParseAttempts,fixtures:chain.positives.length,cases,
  complete_transfers:7,failed_transfers:42,chunkings_per_transfer:4,all_incomplete_one_frame_transfers_return_zero_frames:true,
  FCS_validation_filter:false,GN_filter:false,timestamps_invented:false,hardware_access:false,COM15_access:false,network_access:false,broker_connection:false,
  UART_adapter_or_provider_executed:false,old_C_selftests_reexecuted:false,new_AP_boot_image:false,RF_reception_proven:false,
  limits:['All inputs are existing synthetic exclusive C-export fixtures; no live Cisco-MPDU or RF identity.','Chunking is deterministic buffered host simulation, not a serial receive or hardware test.',
   'The eager parser sees a complete supplied buffer each time; no new streaming parser or serial resynchronization contract is claimed.',
   'A 60-byte SHB+IDB prefix is a valid empty stream; it returns zero frames rather than an error.',
   'Only acknowledged stub bytes are collected; physical effects of a failed real callback remain unknown.',
   'Each fixture contains exactly one frame. Completeness assertions use its known test length and do not invent a production transport framing ABI.']};
 if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,fixtures:7,complete_transfers:7,failed_transfers:42,C_calls:calls,PPC_steps:steps,assertions,host_parse_attempts:hostParseAttempts,fragmentation:'buffered simulation only',hardware:false}));
}catch(e){if(reportPath&&!fs.existsSync(reportPath))fs.writeFileSync(reportPath,JSON.stringify({ok:false,error:e.message,source_sha256:sourceHashes},null,2)+'\n',{flag:'wx'});throw e;}
