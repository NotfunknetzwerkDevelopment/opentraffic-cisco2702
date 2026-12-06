// Neue eigene endliche Nachprüfung aufgezeichneter synthetischer Software-IQ.
// Erzeugt keinen GR-Burst, verwendet kein Funkgerät und öffnet kein Netzwerk.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pcapngToOtv2Points} from '../bridge/pcapng_otv2_points.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const dataRoot=path.join(root,'artifacts/offline/phy-3.359');
const sha=b=>createHash('sha256').update(b).digest('hex');
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=='--out')throw Error('--out NEW_PROJECT_DIRECTORY required');
const out=path.resolve(root,args[1]);
const inside=(base,p)=>{const rel=path.relative(base,p);return rel!==''&&!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel);};
if(!inside(root,out)||fs.existsSync(out))throw Error('New project output directory required');
let ancestor=path.dirname(out);
while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);
if(ancestor!==root&&!inside(root,fs.realpathSync(ancestor)))throw Error('Output ancestor escapes project');
const indexBytes=fs.readFileSync(path.join(dataRoot,'artifact-index.json'));
const index=JSON.parse(indexBytes);
// Index pin is filled from the reviewed, byte-exact own artifact collection.
const INDEX_SHA256='caa4afd2ae1ed2fe11ce066c4d9a72cbc9fae7d0172d42395d493d7a6e977f42';
assert.equal(sha(indexBytes),INDEX_SHA256,'artifact index pin');
let checks=0;
const check=(condition,label)=>{assert.ok(condition,label);checks++;};
const same=(left,right,label)=>{assert.deepEqual(left,right,label);checks++;};
for(const row of index.files){
 const p=path.resolve(dataRoot,row.path);
 check(inside(dataRoot,p),'artifact path');
 const bytes=fs.readFileSync(p);
 same(bytes.length,row.bytes,'artifact length');same(sha(bytes),row.sha256,'artifact hash');
}
const decoder=await import(pathToFileURL(path.join(dataRoot,'sources/decode_mcs0.mjs')));
const quantizer=await import(pathToFileURL(path.join(dataRoot,'sources/quantize_cf32_cs8_v2.mjs')));
const read=name=>fs.readFileSync(path.join(dataRoot,name));
const expected=read('own-rsu-cam.mpdu.bin'),iq=read('synthetic.cf32le');
same(expected.length,108,'own PSDU size');
same(expected.subarray(78,104),read('cam.uper'),'unchanged own CAM26');
same(expected.readUInt32LE(104),decoder.crc32(expected.subarray(0,104)),'one valid FCS');
const manifest=JSON.parse(read('software-waveform.json'));
const manifestShape=quantizer.validateOwnManifest(manifest);
same(manifestShape.samples,4461,'actual shape');same(sha(iq),manifest.IQ_sha256,'actual IQ hash');
const cf32=decoder.decodeCF32LE(iq,{sampleRate:10000000});
same(cf32.report.PSDU.expected_comparison,null,'no expected payload supplied');
same(cf32.psdu,expected,'compare only after decoding');
const converted=quantizer.quantizeCF32LE(iq,{scale:240,headroomCounts:4,reconstruct:true});
same(converted.cs8,read('synthetic.cs8'),'exact CS8 reproduction');
same(converted.reconstructed,read('reconstructed.cf32le'),'exact reconstruction');
same(converted.cs8.length,8922,'CS8 geometry');
const cs8=decoder.decodeCF32LE(converted.reconstructed,{sampleRate:10000000});
same(cs8.report.PSDU.expected_comparison,null,'CS8 no expected payload supplied');
same(cs8.psdu,expected,'CS8 compare only after decoding');
for(const result of [cf32,cs8]){
 same(result.report.LSIG.LENGTH_bytes,108,'decoded LENGTH');
 same(result.report.timing.DATA_symbols,37,'decoded DATA symbols');
 same(result.report.FEC.LSIG_hard_mismatches,0,'LSIG bits');
 same(result.report.FEC.DATA_hard_mismatches,0,'DATA bits');
 check(result.report.PSDU.FCS_verified,'decoded FCS');
}
// Own narrow PCAPNG SHB28/IDB32/SPB124, explicitly FCS32 bits.
const pcapng=Buffer.alloc(184);
pcapng.writeUInt32LE(0x0a0d0d0a,0);pcapng.writeUInt32LE(28,4);pcapng.writeUInt32LE(0x1a2b3c4d,8);pcapng.writeUInt16LE(1,12);pcapng.fill(255,16,24);pcapng.writeUInt32LE(28,24);
pcapng.writeUInt32LE(1,28);pcapng.writeUInt32LE(32,32);pcapng.writeUInt16LE(105,36);pcapng.writeUInt32LE(108,40);pcapng.writeUInt16LE(13,44);pcapng.writeUInt16LE(1,46);pcapng[48]=32;pcapng.writeUInt32LE(32,56);
pcapng.writeUInt32LE(3,60);pcapng.writeUInt32LE(124,64);pcapng.writeUInt32LE(108,68);cf32.psdu.copy(pcapng,72);pcapng.writeUInt32LE(124,180);
const policy=Object.freeze({sourceUUID:'own:cam-rsu-simulation-3.359',unixSeconds:1234567890,accuracyMetres:3,knownMask:15});
const lines=[];
const progress=await pcapngToOtv2Points((async function*(){yield pcapng;})(),{
 policyForFrame(meta){same(meta.frameIndex,0,'one frame index');same(meta.mpduSha256,sha(cf32.psdu),'actual decoded bytes');return{frameIndex:meta.frameIndex,mpduSha256:meta.mpduSha256,...policy};},
 onPoint(bytes){lines.push(Buffer.from(bytes));}
});
const ndjson=Buffer.concat(lines);
same(ndjson.toString('utf8'),'{"uuid":"own:cam-rsu-simulation-3.359","lat":12.3456789,"lon":-98.7654321,"time":1234567890,"accuracy":3}\n','exact C output under explicit simulation policy');
same(progress.native_calls,1,'one native call');same(progress.native_rejections,0,'no C rejection');same(progress.points_completed,1,'one local point');
check(progress.source_EOF,'EOF reached');same(progress.input_sha256,sha(pcapng),'whole input hash');same(progress.completed_NDJSON_sha256,sha(ndjson),'whole output hash');
same(progress.delivery_confirmed,false,'no backend delivery');same(progress.whole_stream_atomicity,false,'no whole stream atomicity');
const result={schema:'notfunk-offline-cam-phy-check-v1',ok:true,created_utc:new Date().toISOString(),checks,
 artifact_index_sha256:INDEX_SHA256,PSDU_bytes:108,PSDU_sha256:sha(expected),
 IQ:{samples:4461,bytes:iq.length,sha256:sha(iq)},CS8:{bytes:converted.cs8.length,sha256:sha(converted.cs8),statistics:converted.statistics},
 decodes_without_expected_payload:2,CF32_decode:cf32.report,CS8_decode:cs8.report,
 transport:progress,NDJSON:{bytes:ndjson.length,sha256:sha(ndjson)},policy:{...policy,simulation_only:true},
 GNU_Radio_regenerated:false,hardware_access:false,RF_transmitted:false,physical_clock_measured:false,
 Cisco_RX_proof:false,CAM_service_conformance:false,actual_OpenTraffic_delivery:false};
fs.mkdirSync(out,{recursive:true});
const write=(name,bytes)=>fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});
write('cf32-decoded.bin',cf32.psdu);write('cs8-decoded.bin',cs8.psdu);write('decoded.pcapng',pcapng);write('points.ndjson',ndjson);write('report.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({ok:true,checks,PSDU_bytes:108,samples:4461,CS8_bytes:8922,NDJSON_bytes:ndjson.length,report:path.relative(root,path.join(out,'report.json')).split(path.sep).join('/')}));
