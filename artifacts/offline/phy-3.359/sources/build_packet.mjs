// Own finite synthetic packet fixture. No capture, transmitter or device I/O.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {types} from 'node:util';
import {fileURLToPath} from 'node:url';

export const ROOT=path.resolve(import.meta.dirname,'../../../..');
export const CAM_SHA='4988e72002102430ad870dcd6f592e7d461ec1ec4d59802565a9056293472759';
const BASE='private/work/its-cam-source-next/';
const INPUTS=[
  [BASE+'rsu-encode-root-a/cam.uper',26,CAM_SHA],
  [BASE+'asn1tools-second-codec/run-root-a/reencoded.uper',26,CAM_SHA],
  [BASE+'rsu-preparation/synthetic-values.json',3388,'d823b17155b380fb026cefb4765088a20d1e0b90212de9780c1bc5632a98c31a'],
  [BASE+'rsu-encode-root-a/report.json',5725,'566f80bb525c035eaa30f087cf648f5b30f7f9c7755dc9714f7631d65dd9ef9f'],
  [BASE+'asn1tools-second-codec/run-root-a/report.json',5054,'f437f1d5a56f5fb1c8a70a5c39c7c5209d9ce8467dde9102ddca99f7a4f7d883'],
];
const TA=Object.getPrototypeOf(Uint8Array.prototype);
const lengthGet=Object.getOwnPropertyDescriptor(TA,'byteLength').get;
const offsetGet=Object.getOwnPropertyDescriptor(TA,'byteOffset').get;
const bufferGet=Object.getOwnPropertyDescriptor(TA,'buffer').get;
const set=Uint8Array.prototype.set;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const require=(x,label)=>{if(!x)throw new Error(label);};

function snapshot26(value){
  require(types.isUint8Array(value),'CAM_U8_REQUIRED');
  const length=Reflect.apply(lengthGet,value,[]),offset=Reflect.apply(offsetGet,value,[]);
  const buffer=Reflect.apply(bufferGet,value,[]);
  require(types.isAnyArrayBuffer(buffer)&&!types.isSharedArrayBuffer(buffer),'CAM_SHARED_REJECTED');
  require(length===26,'CAM_EXACT_26_REQUIRED');
  const view=new Uint8Array(buffer,offset,length),copy=new Uint8Array(length);
  Reflect.apply(set,copy,[view]);
  require(sha(copy)===CAM_SHA,'CAM_PIN');
  return copy;
}

export function crc32Ieee(bytes){
  let crc=0xffffffff;
  for(let i=0;i<bytes.length;i++){
    crc^=bytes[i];
    for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
}

export function buildOwnRsuCamPacket(cam){
  const app=snapshot26(cam);
  const p=Buffer.alloc(108),g=34;
  p.writeUInt16LE(0x0088,0); // QoS Data, NoDS, no Protected/Order/fragment flags.
  p.fill(0xff,4,10); // DA / RA broadcast.
  Buffer.from('020000000001','hex').copy(p,10); // Explicit simulated local SA.
  p.fill(0xff,16,22); // Explicit wildcard BSSID / address3.
  p.writeUInt16LE(0x0020,24); // TID/UP0, No Ack policy1; no A-MSDU/Mesh.
  Buffer.from('aaaa030000008947','hex').copy(p,26);
  p[g]=0x11; p[g+2]=0x05; p[g+3]=1; // Basic: V1/Common NH, lifetime1s, RHL1.
  p[g+4]=0x20; p[g+5]=0x50; // Common NH BTP-B / SHB; TC0/mobile0/reserved0.
  p.writeUInt16BE(30,g+8); p[g+10]=1; // BTP4 + CAM26; maximum hop1.
  p.writeUInt16BE((1<<15)|(15<<10),g+12); // M1/ST15/Reserved0, not country code.
  p.copy(p,g+14,10,16); // MID exactly the explicitly declared six-byte SA.
  p.writeUInt32BE(0x1234,g+20); // Simulated truncated test clock, not actual UTC.
  p.writeInt32BE(123456789,g+24); p.writeInt32BE(-987654321,g+28);
  p.writeUInt16BE(0x8000,g+32); // Explicit simulated PAI1, signed speed0.
  // Heading0 and four media-dependent bytes remain explicit synthetic zeros.
  p.writeUInt16BE(2001,g+40); p.writeUInt16BE(0,g+42);
  p.set(app,g+44);
  p.writeUInt32LE(crc32Ieee(p.subarray(0,104)),104); // Exactly one FCS, little endian.
  return p;
}

export function testLedger(){
  return {
    kind:'Explicit synthetic RSU packet fixture; no measured station inputs',
    MAC:{frame_control_hex:'0088',duration:0,DA:'ff:ff:ff:ff:ff:ff',SA:'02:00:00:00:00:01',address3:'ff:ff:ff:ff:ff:ff',sequence:0,fragment:0,QoS_control_hex:'0020',user_priority:0,ack_policy:1},
    GN:{version:1,basic_next:1,lifetime_wire_hex:'05',lifetime_ms:1000,remaining_hops:1,common_next:2,type:5,subtype:0,traffic_class:0,mobile:0,payload_bytes:30,maximum_hops:1,
      address:{raw_hex:'bc00020000000001',manually_configured:1,station_type:15,reserved10:0,MID:'02:00:00:00:00:01',country_code_field:false},
      LPV:{TST_tai_ms_mod32:4660,latitude_1e7:123456789,longitude_1e7:-987654321,PAI:1,speed_signed_cms:0,heading_deci_degrees:0},media_dependent_u32:0},
    BTP:{kind:'BTP-B',destination_port:2001,destination_port_info:0},
    CAM:{bytes:26,sha256:CAM_SHA,protocolVersion:2,messageID:2,stationID:1398361649,generationDeltaTime:4660,stationType:15},
    simulation_assumptions:{
      PAI:'Declared test assumption only: itsGnPaiInterval80m; CAM semiMajorConfidence300cm=3m<40m; not an accuracy measurement or Reporter accuracy conversion.',
      time:'GN TST32=0x00001234 and CAM deltaTime16=0x1234 are chosen consistent test residues; no actual UTC/TAI acquisition, era or freshness.',
      identity:'MAC/MID and manually chosen SYN1 CAM station ID are independent declared fixture identities, not a GN-to-UUID or vehicle-ID derivation.',
      stationarity:'Test RSU is declared stationary; mobile0/speed0/heading0. No physical station or zero-value availability inference.',
    },
    limits:['No complete CAM-service/sender/security/GN/MAC/OCB/PHY conformity proof.','QoS NoAck is an encoded bitfield, not a hardware TX suppression gate.','No RF/hardware/receiver/clock/actual endpoint delivery result.'],
  };
}

export function readPinnedInputs(){
  const rows=[],bytes=[];
  for(const [name,n,expected]of INPUTS){
    const file=path.join(ROOT,name),real=fs.realpathSync(file),s=fs.lstatSync(file);
    require(real.startsWith(ROOT+path.sep)&&s.isFile()&&!s.isSymbolicLink()&&s.size===n,'INPUT_FILE_PROFILE');
    const fd=fs.openSync(file,'r');let data;
    try{data=Buffer.alloc(n+1);const got=fs.readSync(fd,data,0,n+1,0);require(got===n,'INPUT_LENGTH');data=data.subarray(0,n);}finally{fs.closeSync(fd);}
    require(sha(data)===expected,'INPUT_PIN:'+name);bytes.push(data);rows.push({path:name,bytes:n,sha256:expected});
  }
  require(bytes[0].equals(bytes[1]),'CODECS_DIFFER');
  const ledger=JSON.parse(bytes[2]),a=JSON.parse(bytes[3]),b=JSON.parse(bytes[4]);
  const pos=ledger.value.cam.camParameters.basicContainer.referencePosition;
  require(pos.latitude===123456789&&pos.longitude===-987654321&&pos.positionConfidenceEllipse.semiMajorConfidence===300,'DECLARED_POSITION');
  require(ledger.value.header.stationID===0x53594e31&&ledger.value.cam.generationDeltaTime===0x1234,'DECLARED_CAM_PROFILE');
  require(a.status==='PASS'&&a.tests.length===20&&a.expected_rejects===18&&a.encoded.sha256===CAM_SHA,'FIRST_CODEC_REPORT');
  require(b.status==='PASS'&&b.checks===14&&b.expected_rejects===9&&b.encoded.sha256===CAM_SHA&&b.independent_second_codec===true,'SECOND_CODEC_REPORT');
  return {cam:Buffer.from(bytes[0]),rows};
}

export function newOutputDirectory(value){
  require(typeof value==='string'&&value.length>0&&value.length<=240&&!/[\x00-\x1f]/.test(value),'OUTPUT_PATH');
  require(!/^(?:\\\\|\/\/|[A-Za-z]:(?![\\/]))/.test(value),'OUTPUT_DEVICE_OR_DRIVE_RELATIVE');
  const parsed=path.parse(value),rest=parsed.root?value.slice(parsed.root.length):value;
  for(const component of rest.split(/[\\/]/)){
    require(/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(component)&&component!=='.'&&component!=='..'&&!component.endsWith('.'),'OUTPUT_COMPONENT');
    require(!/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(component),'OUTPUT_RESERVED');
  }
  const out=path.resolve(ROOT,value);
  require(out.startsWith(ROOT+path.sep),'OUTPUT_PROJECT_ONLY');
  require(!fs.existsSync(out),'OUTPUT_MUST_BE_NEW');
  const parent=fs.realpathSync(path.dirname(out));
  require((parent===ROOT||parent.startsWith(ROOT+path.sep))&&fs.statSync(parent).isDirectory(),'OUTPUT_REAL_PARENT');
  return path.join(parent,path.basename(out));
}

export function writeFixture(outName){
  const out=newOutputDirectory(outName),input=readPinnedInputs(); // All pins before mkdir/writes.
  const packet=buildOwnRsuCamPacket(input.cam),ledger=testLedger();
  const manifest={schema:'notfunk-own-mpdu-phy-input-v2',origin:'own-synthetic',payload_file:'own-rsu-cam.mpdu.bin',payload_bytes:packet.length,payload_sha256:sha(packet),payload_kind:'complete-ieee80211-mpdu-octets',container:'none',
    fcs:{included:true,bits:32,bytes:4,offset:104,wire_octet_order:'little-endian CRC32'},
    classification:{synthetic:true,standard_conformance_proved:false,CAM_body_encoded_or_validated:true,CAM_service_conformance_proved:false,RF_validated:false},
    provenance:{kind:'New own byte fixture composed around the actual identical output of two isolated offline UPER codecs',inputs:input.rows,builder:{path:path.relative(ROOT,fileURLToPath(import.meta.url)).replaceAll(path.sep,'/'),sha256:sha(fs.readFileSync(fileURLToPath(import.meta.url)))},test_ledger_file:'test-ledger.json'},
    layout:{MAC:{offset:0,bytes:26},LLC_SNAP:{offset:26,bytes:8,ether_type_hex:'8947'},GN:{offset:34,header_bytes:40,bytes:70},BTP:{offset:74,bytes:4},CAM:{offset:78,bytes:26},FCS:{offset:104,bytes:4}},
    psdu_interface:{minimum_bytes_including_fcs:4,maximum_length_field_bytes_including_fcs:4095,meaning:'12-bit LENGTH field profile; separate actual runtime admission below.'},
    actual_GR_runtime_interface:{minimum_bytes_including_fcs:4,maximum_bytes_including_fcs:1528,maximum_DATA_symbols:511,MCS:0,source_commit:'ad0598e4a874f4b8e1f391a1e0323e80df2b34ff',meaning:'Closed mapper plus matched-RX limit; mapper-only MCS0 arithmetic permits1530 but matched RX caps PSDU at1528.'},
    source_expected:{MCS:0,data_symbols:37,pad_bits:2,core_samples:3360,tagged_samples_with_rolloff2_flush:3361,front_guard_samples:100,tail_guard_samples:1000,total_samples:4461,CF32LE_bytes:35688,CS8_bytes:8922,not_runtime_observed:true},
    limits:ledger.limits};
  fs.mkdirSync(out); // No recursive mkdir and no overwriting files.
  const write=(name,data)=>fs.writeFileSync(path.join(out,name),data,{flag:'wx'});
  write('own-rsu-cam.mpdu.bin',packet);write('test-ledger.json',JSON.stringify(ledger,null,2)+'\n');
  write('own-rsu-cam.manifest.json',JSON.stringify(manifest,null,2)+'\n');
  return Object.freeze({output:path.relative(ROOT,out).replaceAll(path.sep,'/'),bytes:packet.length,sha256:manifest.payload_sha256,manifest_sha256:sha(fs.readFileSync(path.join(out,'own-rsu-cam.manifest.json'))),CAM_sha256:CAM_SHA,synthetic:true,RF_validated:false});
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const a=process.argv.slice(2);
    require(a.length===3&&a[0]==='--own-synthetic'&&a[1]==='--out','usage: node build_packet.mjs --own-synthetic --out NEW_PROJECT_DIRECTORY');
    console.log(JSON.stringify(writeFixture(a[2])));
  }catch(e){console.error(String(e?.message||e).slice(0,512));process.exitCode=1;}
}
