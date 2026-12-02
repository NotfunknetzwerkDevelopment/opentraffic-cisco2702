/* Synthetische Testkomposition vorhandener eigener ELF-Funktionen.
 * Kein Produktadapter, keine Cisco-MPDU-Bindung, keine Live-Lease.
 * node check_snapshot_gn_chain_3_309.mjs SNAPSHOT_ELF GN_ELF NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {crc32} from 'node:zlib';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork308} from './verify_preservation_3_309.mjs';
import {loadOwnELF,ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const [snapshotPath,gnPath,output]=process.argv.slice(2);
if(process.argv.length!==5||!snapshotPath||!gnPath||!output)throw Error('SNAPSHOT_ELF GN_ELF NEUER_BELEG erforderlich');
if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork308(root);
const legacy=path.join(root,'evidence/offline-tests-3.302.json'),snapshotELF=loadOwnELF(snapshotPath,'snapshot',legacy),gnELF=loadOwnELF(gnPath,'gn-shb',legacy);
const DATA=0x46000001,S=0x47000000,VIEW=0x47000020,T0=0x48000000,T1=T0+8,DST=0x49000000,COUNT=0x4a000000;
const GN_INPUT=0x46000003,GN_OUT=0x47000000,CPU=0x02010000;
let assertions=0,totalCalls=0,totalSteps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
function frame(o={}) {
 const app=Buffer.from([0xa1,0xb2,0xc3,0xd4,0xe5,0xf6]),g=Buffer.alloc(44+app.length),transport=o.transport??2;
 g.set([0x11,0,0x0d,1,transport<<4,0x50,0xa5,0x80,0,app.length+4,1,0]);
 for(let i=12;i<36;i++)g[i]=(3*i+7)&255;
 g.writeUInt32BE(0x12345678,36);g.writeUInt16BE(0x1234,40);g.writeUInt16BE(0x5678,42);g.set(app,44);
 if(o.secured)g[0]=0x12;if(o.badGNLength)g.writeUInt16BE(app.length+5,8);
 const qos=!!o.qos,withFCS=o.withFCS??true,h=qos?26:24,p=Buffer.alloc(h+8+g.length+(withFCS?4:0));
 p[0]=qos?0x88:8;if(qos)p[24]=7;p.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);p.set(g,h+8);
 if(withFCS)p.writeUInt32LE(crc32(p.subarray(0,-4)),p.length-4);
 if(o.corruptFCS)p[p.length-1]^=1;
 return {mpdu:p,app,qos,withFCS,transport};
}
function test(o) {
 const f=frame(o),mpdu=f.mpdu,wire=128+mpdu.length,scratchCapacity=o.capacity??(mpdu.length+(o.capacityDelta??0));
 const state={name:o.name,synthetic:true,payload_kind:o.kind===undefined?'ieee80211_mpdu':o.kind,
  declared_input_format:o.format===undefined?(f.withFCS?1:2):o.format,fixture_with_FCS:f.withFCS,qos:f.qos,transport:f.transport,
  snapshot_calls:0,combined_decode_calls:0,copy_called:false,parse_result:null,copy_result:null,decode_result:null,
  copied:null,complete_copy:false,separate_model_memories:true,actual_destination_capacity:scratchCapacity,requested_copy_capacity:null,
  fixture_FCS_crc32_matches:f.withFCS?mpdu.readUInt32LE(mpdu.length-4)===crc32(mpdu.subarray(0,-4)):null};
 function invoke(m,elf,address,args) {const r=invokeOwn(m,address,args);totalCalls++;totalSteps+=r.steps;
  if(elf===snapshotELF)state.snapshot_calls++;else state.combined_decode_calls++;return r;}
 function stop(stage,reason){state.stop=stage;state.reason=reason;return state;}
 // Diese Prüfung ist ausschließlich Test-Orchestrierung, kein neuer C-Fehlercode.
 if(state.payload_kind!=='ieee80211_mpdu'||![1,2].includes(state.declared_input_format))return stop('declaration','missing_or_unsupported_explicit_contract');
 const raw=Buffer.alloc(wire);raw.writeUInt16LE(wire,0x60);mpdu.copy(raw,128);if(o.marker)raw.writeUInt32BE(o.marker,0x40);
 const input=o.truncated?raw.subarray(0,-1):raw,m=ownModelMemory(snapshotELF);
 m.map('immutable-snapshot',DATA,input.length,'r',input);
 const s=Buffer.alloc(12);[DATA,input.length,CPU].forEach((v,i)=>s.writeUInt32BE(v,4*i));m.map('immutable-snapshot-struct',S,12,'r',s);
 const token=Buffer.alloc(4),after=Buffer.alloc(4);token.writeUInt32LE(o.empty?0:CPU+0x20000000);token.copy(after);
 if(o.unstable)after[0]^=4;m.map('immutable-token-before',T0,4,'r',token);m.map('immutable-token-after',T1,4,'r',after);
 const viewRegion=m.map('view-output',VIEW,28,'rw',Buffer.alloc(28,0xa5));
 const parsed=invoke(m,snapshotELF,snapshotELF.symbols.get('nf_rx_snapshot_parse'),[0x8006,T0,T1,S,VIEW]);state.parse_result=parsed.result;
 if(parsed.result!==0){check(m.readBytes(VIEW,28).every(v=>v===0xa5),'Parsefehler/EMPTY erhält View');return stop('parse','snapshot_not_OK');}
 const payloadOffset=m.read32(VIEW+16),payloadLength=m.read32(VIEW+20);state.payload_length=payloadLength;
 check(payloadOffset===128&&payloadLength===mpdu.length,'Snapshotmetadaten aus tatsächlichem Parse');viewRegion.permissions='r';
 if(scratchCapacity<payloadLength)return stop('capacity','insufficient_full_copy_capacity');
 m.map('exact-copy-destination',DST,scratchCapacity,'rw',Buffer.alloc(scratchCapacity,0xa5));
 const counter=Buffer.alloc(4,0xa5);if(o.aliasCopy)counter.writeUInt32BE(payloadLength);
 m.map('copied-counter',COUNT,4,'rw',counter);
 const copyCapacity=o.requestPrefix?payloadLength-1:scratchCapacity,destination=o.aliasCopy?DATA+payloadOffset:DST;
 state.requested_copy_capacity=copyCapacity;
 const copied=invoke(m,snapshotELF,snapshotELF.symbols.get('nf_rx_snapshot_copy_prefix'),[VIEW,S,destination,copyCapacity,COUNT]);
 state.copy_called=true;state.copy_result=copied.result;state.copied=m.read32(COUNT);
 if(copied.result!==0){check(m.readBytes(DST,scratchCapacity).every(v=>v===0xa5)&&state.copied===payloadLength,'Copyfehler erhält altes Ziel/Zähler trotz scheinbar voller Länge');return stop('copy','copy_not_OK');}
 const transferred=Buffer.from(m.readBytes(DST,state.copied));
 check(transferred.equals(mpdu.subarray(0,state.copied)),'Weitergabe aus tatsächlichem Kopierziel');
 check(m.readBytes(DST+state.copied,scratchCapacity-state.copied).every(v=>v===0xa5),'Unbeschriebenes Zielende');
 if(state.copied!==payloadLength)return stop('full_copy','successful_prefix_is_incomplete');
 state.complete_copy=true;state.transferred_sha256=sha256(transferred);
 const gnMemory=ownModelMemory(gnELF);check(gnMemory!==m,'Eigenständiger zweiter Modellraum');
 gnMemory.map('immutable-actual-copied-MPDU',GN_INPUT,transferred.length,'r',transferred);
 gnMemory.map('exact-ITS-GN-output',GN_OUT,96,'rw',Buffer.alloc(96,0xa5));
 const decoded=invoke(gnMemory,gnELF,gnELF.symbols.get('nf_its_g5_shb_decode'),[state.declared_input_format,GN_INPUT,transferred.length,GN_OUT]);state.decode_result=decoded.result;
 if(decoded.result!==0){check(gnMemory.readBytes(GN_OUT,96).every(v=>v===0xa5),'ITS/GN-Fehler erhält gesamte Ausgabe');return stop('decode','combined_decoder_rejected');}
 const networkOffset=gnMemory.read32(GN_OUT+12),appOffsetGN=gnMemory.read32(GN_OUT+88),appLength=gnMemory.read32(GN_OUT+92),appOffsetMPDU=networkOffset+appOffsetGN;
 check(networkOffset===(f.qos?34:32)&&appOffsetGN===44&&appLength===f.app.length,'Relative Link-/GN-Offsets');
 const decodedApp=Buffer.from(gnMemory.readBytes(GN_INPUT+appOffsetMPDU,appLength));
 check(decodedApp.equals(f.app)&&Buffer.from(m.readBytes(DATA+payloadOffset+appOffsetMPDU,appLength)).equals(decodedApp),'Tatsächliche Anwendungsbytes über beide Kopiergrenzen');
 check(gnMemory.read32(GN_OUT)===state.declared_input_format&&gnMemory.read32(GN_OUT+20)===0x8947,'Explizites Format und EtherType');
 check(gnMemory.read32(GN_OUT+28)===(f.withFCS?1:0),'FCS-Softwarestatus aus explizitem Fixturevertrag');
 check(gnMemory.read32(GN_OUT+32)===1&&gnMemory.read32(GN_OUT+36)===3000&&gnMemory.read32(GN_OUT+56)===f.transport,'GN-Version/Lifetime/Transport');
 check(gnMemory.read32(GN_OUT+76)===0x1234&&gnMemory.read32(GN_OUT+80)===(f.transport===1?0x5678:0)&&
  gnMemory.read32(GN_OUT+84)===(f.transport===2?0x5678:0),'BTP-A/B-Zuordnung');
 state.fcs_verified=gnMemory.read32(GN_OUT+28);state.application_offset_GN=appOffsetGN;state.application_offset_MPDU=appOffsetMPDU;
 state.application_offset_snapshot=payloadOffset+appOffsetMPDU;state.application_hex=decodedApp.toString('hex');
 return stop('decoded','success_with_explicit_synthetic_contract');
}
const positives=[];
for(const qos of [false,true])for(const withFCS of [false,true])for(const transport of [1,2]) {
 const r=test({name:'Data/QoS-FCS-BTP',qos,withFCS,transport,capacityDelta:qos?1:0});
 check(r.stop==='decoded'&&r.complete_copy&&r.snapshot_calls===2&&r.combined_decode_calls===1,'Positive Gesamtkette');positives.push(r);
}
const negativeSpecs=[
 {name:'missing-payload-kind',kind:null,expectedStop:'declaration'},
 {name:'unknown-payload-kind',kind:'unproven_iq',expectedStop:'declaration'},
 {name:'missing-FCS-contract',format:null,expectedStop:'declaration'},
 {name:'invalid-FCS-contract',format:99,expectedStop:'declaration'},
 {name:'capacity-zero',capacity:0,expectedStop:'capacity'},
 {name:'capacity-N-minus-one',capacityDelta:-1,expectedStop:'capacity'},
 {name:'successful-prefix-blocked',requestPrefix:true,expectedStop:'full_copy',expectedCopy:0},
 {name:'copy-alias-with-old-full-counter',aliasCopy:true,expectedStop:'copy',expectedCopy:-8},
 {name:'unstable-slot',unstable:true,expectedStop:'parse',expectedParse:-3},
 {name:'empty-slot',empty:true,expectedStop:'parse',expectedParse:1},
 {name:'special-marker',marker:0x0000ecec,expectedStop:'parse',expectedParse:-7},
 {name:'truncated-snapshot',truncated:true,expectedStop:'parse',expectedParse:-5},
 {name:'corrupt-FCS',corruptFCS:true,expectedStop:'decode',expectedDecode:-206},
 {name:'secured-GN-with-correct-FCS',secured:true,expectedStop:'decode',expectedDecode:-303},
 {name:'present-FCS-declared-absent',withFCS:true,format:2,expectedStop:'decode',expectedDecode:-307},
 {name:'absent-FCS-declared-present',withFCS:false,format:1,expectedStop:'decode',expectedDecode:-206},
 {name:'wrong-GN-payload-length',badGNLength:true,expectedStop:'decode',expectedDecode:-307}
];
const negatives=[];
for(const o of negativeSpecs) {
 const r=test(o);check(r.stop===o.expectedStop,'Erwartete negative Stufe '+o.name);
 for(const[key,field]of [['expectedParse','parse_result'],['expectedCopy','copy_result'],['expectedDecode','decode_result']])
  if(o[key]!==undefined)check(r[field]===o[key],'Vorhandener API-Fehlercode '+o.name);
 const expectedSnapshotCalls=o.expectedStop==='declaration'?0:['parse','capacity'].includes(o.expectedStop)?1:2;
 check(r.combined_decode_calls===(o.expectedStop==='decode'?1:0)&&r.snapshot_calls===expectedSnapshotCalls&&
  r.copy_called===(expectedSnapshotCalls===2)&&r.complete_copy===(o.expectedStop==='decode'),
  'Keine spätere Stufe nach vorgelagertem Stopp');negatives.push(r);
}
for(const [file,elf]of [[snapshotPath,snapshotELF],[gnPath,gnELF]])if(sha256(fs.readFileSync(file))!==elf.sha256)throw Error('ELF geändert');
const after=verifyWork308(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
if(positives.length!==8||negatives.length!==17||assertions!==169||totalCalls!==49||totalSteps!==44601)
 throw Error('Fest gebundener Prüfumfang 3.309 abweichend');
const sources=['src/analysis/check_snapshot_gn_chain_3_309.mjs','src/analysis/verify_preservation_3_309.mjs','src/analysis/offline_ppc_calls_3_308.mjs',
 'src/analysis/ppc32_integer_model.mjs','src/rx/notfunk_rx_snapshot.c','src/rx/notfunk_rx_snapshot.h',
 'src/its/notfunk_its_g5.c','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.c','src/its/notfunk_gn_shb.h'];
const report={ok:true,work_milestone:'3.309',created_utc:new Date().toISOString(),hardware_access:false,
 own_ELFs:[snapshotELF,gnELF].map(e=>({suite:e.suite,bytes:e.bytes,sha256:e.sha256})),
 positive_cases:positives,negative_cases:negatives,assertions,C_model_calls:totalCalls,PPC_instruction_steps:totalSteps,
 C_sources_or_engines_changed:false,new_production_adapter:false,native_execution:false,historical_C_selftests_reexecuted:false,
 explicit_fixture_MPDU_and_FCS_contract:true,source_immutable_through_parse_and_copy:true,
 transfer_reads_actual_model_destination:true,separate_ELF_model_address_spaces:true,full_copy_requires_success_and_length:true,
 combined_decoder_called_fresh:true,all_ABI_checks_passed:true,misaligned_accesses:0,
 Cisco_payload_is_MPDU_proven:false,live_lease_or_cache_DMA_visibility_proven:false,RF_reception_proven:false,
 preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Reine Testkomposition bestehender C-Artefakte, kein Produktionsadapter oder neuer Livehook.',
  'MPDU/FCS sind explizite Annahmen synthetischer Fixtures, nicht aus Snapshotprofil/Marker/Modus oder Statusherkunft abgeleitet.',
  'Vollständige erfolgreiche Kopie bestätigt nur Byteübernahme der übergebenen Kopie, keine Generation oder sichere Live-Lease.',
  'Ohne FCS bleibt fcs_verified0; mit FCS nur Software-CRC synthetischer Bytes. Keine Hardwareprüfung oder Authentizität.',
  'Keine MMIO-/DMA-/IRQ-/RF-/Cache-/Zeitsemantik und keine CAM-/DENM-/Signatur-/Frischeprüfung.']};
if(output!=='-')fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,positives:positives.length,negatives:negatives.length,assertions,calls:totalCalls,steps:totalSteps,hardware:false}));
