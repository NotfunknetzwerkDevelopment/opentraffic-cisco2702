/* Eigene begrenzte Containertriage fuer zwei explizit gepinnte oeffentliche
 * Wireshark-Beispiele. Keine Capturebytes, Identitaeten oder Positionen im
 * Bericht; keine LinkType-Konvertierung und keine neue Capture-/Wire-ABI. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const SAMPLE_PAGE='https://wiki.wireshark.org/SampleCaptures';
const ATTACHMENTS='https://wiki.wireshark.org/uploads/__moin_import__/attachments/SampleCaptures/';
export const PUBLIC_CAM_INPUTS=Object.freeze({
 unsecured:Object.freeze({path:'private/reference/its-corpus-3.339/attempt-a/etsi-its-cam-unsecured.pcapng',bytes:1712,sha256:'c57b36aac903af20642ba78bb26f3753b553d793f3e67baf777405176efac6c6'}),
 secured:Object.freeze({path:'private/reference/its-corpus-3.339/attempt-a/etsi-its-cam-secured.pcapng',bytes:13368,sha256:'42a1401f6f90ce7eff7ba11c62cc2aa444f914f91e8c9d2d01c53e416dc4d116'})
});
const fail=code=>{throw Error('CAM341:'+code);};
const count=(rows,key)=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].sort((a,b)=>a-b).map(v=>[v,rows.filter(r=>r[key]===v).length]));

/* This is deliberately an analysis helper, not a universal PCAPNG reader.
 * Only SHB1.0/IDB/EPB/ISB are accepted, section length must be unspecified.
 * Returned offsets index the unchanged private file Buffer. They do not turn
 * Ethernet into an 802.11 MPDU. No FCS bytes are removed or authenticated. */
export function triageCamPcapng(input){
 if(!Buffer.isBuffer(input)||Object.getPrototypeOf(input)!==Buffer.prototype)fail('buffer');
 if(input.length<28||input.length>1024*1024)fail('file_budget');
 const b=Buffer.from(input),blocks=[],sections=[],interfaces=[],packets=[],gn_packets=[];
 let at=0,little=null,section=-1,sectionInterfaces=[];
 const need=(p,n,end=b.length)=>{if(!Number.isSafeInteger(p)||!Number.isSafeInteger(n)||p<0||n<0||p>end||n>end-p)fail('range');};
 const u16=p=>little?b.readUInt16LE(p):b.readUInt16BE(p);
 const u32=p=>little?b.readUInt32LE(p):b.readUInt32BE(p);
 function options(start,end,kind){
  const rows=[];let p=start;
  while(p<end){need(p,4,end);const code=u16(p),length=u16(p+2);p+=4;
   need(p,Math.ceil(length/4)*4,end);
   const r={code,length};
   if(code===0){if(length!==0)fail('option_end');for(let q=p;q<end;q++)if(b[q])fail('option_after_end');rows.push(r);return rows;}
   if(kind==='IDB'&&code===9){if(length!==1)fail('timestamp_resolution_option');r.base=b[p]&128?2:10;r.exponent=b[p]&127;}
   if(kind==='IDB'&&code===13){if(length!==1)fail('fcs_option');r.fcs_bits=b[p];}
   if(kind==='EPB'&&code===2){if(length!==4)fail('packet_flags_option');const flags=u32(p);r.fcs_octets=(flags>>>5)&15;}
   // Values of text/address/timestamp/counter options are never returned.
   rows.push(r);p+=Math.ceil(length/4)*4;
  }
  return rows;
 }
 while(at<b.length){
  need(at,12);const isSection=b.readUInt32BE(at)===0x0a0d0d0a;
  if(isSection){const magic=b.readUInt32LE(at+8);if(magic===0x1a2b3c4d)little=true;else if(magic===0x4d3c2b1a)little=false;else fail('byte_order_magic');}
  else if(little===null)fail('section_required');
  const length=u32(at+4),type=u32(at);if(length<12||length%4)fail('block_length');need(at,length);
  if(u32(at+length-4)!==length)fail('block_length_copy');
  if(blocks.length>=4096)fail('block_budget');
  const row={file_offset:at,block_type:type,block_bytes:length};
  if(isSection){
   if(length<28||u16(at+12)!==1||u16(at+14)!==0)fail('section_version');
   if(u32(at+16)!==0xffffffff||u32(at+20)!==0xffffffff)fail('section_length_profile');
   section++;sectionInterfaces=[];
   Object.assign(row,{section_index:section,little_endian:little,version_major:1,version_minor:0,section_length_unspecified:true,options:options(at+24,at+length-4,'SHB')});sections.push(row);
  }else if(type===1){
   if(length<20||u16(at+10)!==0)fail('interface_header');
   const linktype=u16(at+8),snaplen=u32(at+12);if(!snaplen)fail('snaplen');
   Object.assign(row,{section_index:section,interface_id:sectionInterfaces.length,linktype,snaplen,options:options(at+16,at+length-4,'IDB')});
   const fcs=row.options.filter(r=>r.code===13);if(fcs.length>1)fail('duplicate_fcs_option');
   row.fcs_bits_declared=fcs.length?fcs[0].fcs_bits:null;
   row.radiotap_linktype=linktype===127;row.ieee80211_linktype=linktype===105;
   sectionInterfaces.push(row);interfaces.push(row);
  }else if(type===6){
   if(length<32)fail('packet_header');const id=u32(at+8),iface=sectionInterfaces[id];if(!iface)fail('packet_interface');
   const cap=u32(at+20),wire=u32(at+24),offset=at+28,padded=Math.ceil(cap/4)*4;
   if(cap>wire||cap>iface.snaplen)fail('packet_length');need(offset,padded,at+length-4);
   const opts=options(offset+padded,at+length-4,'EPB'),flags=opts.filter(r=>r.code===2);if(flags.length>1)fail('duplicate_packet_flags');
   const fcsOctets=flags.length?flags[0].fcs_octets:0;
   const packet={packet_index:packets.length,section_index:section,interface_id:id,block_offset:at,packet_offset:offset,captured_bytes:cap,original_bytes:wire,truncated:cap!==wire,linktype:iface.linktype,timestamp_present:true,timestamp_values_exported:false,options:opts,fcs_bits_declared:fcsOctets?fcsOctets*8:iface.fcs_bits_declared};
   if(iface.linktype===1){
    if(cap<14)fail('ethernet_header');packet.ethernet_header_bytes=14;packet.ether_type=b.readUInt16BE(offset+12);
    if(packet.ether_type===0x8947){
     if(cap!==wire)fail('truncated_GN');const gnOffset=offset+14,gnLength=cap-14;if(gnLength<4)fail('GN_basic_header');
     const gn={packet_index:packet.packet_index,offset:gnOffset,length:gnLength,sha256:sha(b.subarray(gnOffset,gnOffset+gnLength)),basic_version:b[gnOffset]>>>4,basic_next:b[gnOffset]&15};
     const basic={version:gn.basic_version,next:gn.basic_next,reserved:b[gnOffset+1],remaining_hops:b[gnOffset+3]};
     if(gn.basic_next===1){
      if(gnLength<12)fail('GN_common_header');
      packet.GN_common={next:b[gnOffset+4]>>>4,reserved:b[gnOffset+4]&15,header_type:b[gnOffset+5]>>>4,header_subtype:b[gnOffset+5]&15,declared_payload_bytes:b.readUInt16BE(gnOffset+8),maximum_hops:b[gnOffset+10],reserved_last:b[gnOffset+11]};
      if(packet.GN_common.header_type===5&&packet.GN_common.header_subtype===0&&gnLength>=44){
       packet.GN_SHB_structure={common_plus_extended_bytes:40,btp_offset:40,btp_header_bytes:4,application_offset:44,application_bytes:gnLength-44,declared_payload_matches_span:packet.GN_common.declared_payload_bytes===gnLength-40};
       // Positions, GN source addresses, station IDs and application bytes stay opaque.
      }
     }else if(gn.basic_next===2){
      if(gnLength<5)fail('secured_prefix');packet.security_prefix={announced_by_basic_next:true,post_basic_first_octet:b[gnOffset+4],full_security_profile_validated:false,signature_or_certificate_verified:false};
     }
     packet.GN_basic=basic;packet.GN_span={offset:gnOffset,length:gnLength,sha256:gn.sha256,all_after_Ethernet_bytes_preserved:true,FCS_removed:false};gn_packets.push(gn);
    }
   }
   packets.push(packet);Object.assign(row,{section_index:section,packet_index:packet.packet_index,interface_id:id});
  }else if(type===5){
   if(length<24)fail('statistics_header');const id=u32(at+8);if(!sectionInterfaces[id])fail('statistics_interface');
   Object.assign(row,{section_index:section,interface_id:id,timestamp_present:true,timestamp_values_exported:false,options:options(at+20,at+length-4,'ISB')});
  }else fail('unsupported_block');
  blocks.push(row);at+=length;
 }
 if(!sections.length||!interfaces.length)fail('missing_interface');
 return {summary:{bytes:b.length,sha256:sha(b),section_count:sections.length,interface_count:interfaces.length,enhanced_packet_count:packets.length,simple_packet_count:0,block_type_histogram:count(blocks,'block_type'),ether_type_histogram:count(packets.filter(p=>p.ether_type!==undefined),'ether_type'),GN_packet_count:gn_packets.length,GN_length_histogram:count(gn_packets,'length'),sections,interfaces,blocks,packets,raw_capture_bytes_exported:false,addresses_positions_stationIDs_exported:false,timestamp_values_exported:false},gn_packets};
}

/* A fresh private file Buffer plus descriptors for its real Ethernet GN spans.
 * Callers needing exclusive GN input must copy each span before invoking C.
 * The name selects one fixed local path/hash, never a URL or device input. */
export function loadPublicCamSample(name){
 if(typeof name!=='string'||!Object.hasOwn(PUBLIC_CAM_INPUTS,name))fail('sample_name');const pin=PUBLIC_CAM_INPUTS[name];
 const bytes=fs.readFileSync(path.join(ROOT,pin.path));if(bytes.length!==pin.bytes||sha(bytes)!==pin.sha256)fail('input_pin');
 const triage=triageCamPcapng(bytes);return {bytes,summary:triage.summary,gn_packets:triage.gn_packets};
}

export function checkPublicCamContainer(){
 let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 const samples=Object.fromEntries(Object.keys(PUBLIC_CAM_INPUTS).map(name=>[name,loadPublicCamSample(name)]));
 for(const[name,s]of Object.entries(samples)){
  check(s.summary.bytes===PUBLIC_CAM_INPUTS[name].bytes&&s.summary.sha256===PUBLIC_CAM_INPUTS[name].sha256,'pinned private input '+name);
  check(s.summary.section_count===1&&s.summary.interface_count===1&&s.summary.interfaces[0].linktype===1&&s.summary.interfaces[0].snaplen===262144,'Ethernet section/interface '+name);
  check(s.summary.interfaces[0].fcs_bits_declared===null&&!s.summary.interfaces[0].radiotap_linktype&&!s.summary.interfaces[0].ieee80211_linktype,'no invented FCS/80211 context '+name);
  check(s.summary.packets.every(p=>!p.truncated&&p.fcs_bits_declared===null&&p.options.length===0),'complete EPBs, no per-packet FCS declaration '+name);
  for(const p of s.gn_packets){const packet=s.summary.packets[p.packet_index];check(p.offset===packet.packet_offset+14&&p.length===packet.captured_bytes-14&&sha(s.bytes.subarray(p.offset,p.offset+p.length))===p.sha256,'exact original GN span');}
 }
 const u=samples.unsecured.summary,s=samples.secured.summary;
 check(u.enhanced_packet_count===10&&u.GN_packet_count===10&&u.GN_length_histogram[87]===10,'unsecured counts');
 check(u.packets.every(p=>p.GN_basic.version===1&&p.GN_basic.next===1&&p.GN_basic.remaining_hops===1&&p.GN_common.next===2&&p.GN_common.header_type===5&&p.GN_common.header_subtype===0&&p.GN_common.maximum_hops===10&&p.GN_common.declared_payload_bytes===47&&p.GN_SHB_structure.declared_payload_matches_span),'unmodified unsecured SHB/BTP-B profile and MHL mismatch');
 check(s.enhanced_packet_count===41&&s.GN_packet_count===37&&s.GN_length_histogram[367]===22&&s.GN_length_histogram[182]===14&&s.GN_length_histogram[314]===1&&s.ether_type_histogram[2048]===2&&s.ether_type_histogram[2054]===2,'secured mixed Ethernet counts');
 check(s.packets.filter(p=>p.GN_basic).every(p=>p.GN_basic.version===0&&p.GN_basic.next===2&&p.security_prefix.post_basic_first_octet===3&&!p.security_prefix.full_security_profile_validated),'secured numeric prefix, no security validation');
 // Original samples are LE. This independent all-own fixture exercises BE
 // block lengths, interface and EPB fields without importing any capture data.
 const be=Buffer.alloc(96),w=(at,v)=>be.writeUInt32BE(v,at);
 w(0,0x0a0d0d0a);w(4,28);w(8,0x1a2b3c4d);be.writeUInt16BE(1,12);be.fill(255,16,24);w(24,28);
 w(28,1);w(32,20);be.writeUInt16BE(1,36);w(40,65535);w(44,20);
 w(48,6);w(52,48);w(68,14);w(72,14);be.writeUInt16BE(0x0800,88);w(92,48);
 const beReport=triageCamPcapng(be).summary;
 check(beReport.sections[0].little_endian===false&&beReport.interfaces[0].linktype===1&&beReport.enhanced_packet_count===1&&beReport.packets[0].ether_type===0x0800&&beReport.GN_packet_count===0,'own BE Ethernet fixture');
 const mixed=triageCamPcapng(Buffer.concat([be,be])).summary;
 check(mixed.section_count===2&&mixed.interface_count===2&&mixed.packets[1].section_index===1&&mixed.packets[1].interface_id===0,'section-local interface numbering in own BE fixture');
 const rejected=[];const original=samples.unsecured.bytes;
 function reject(name,mutate,expected){const b=Buffer.from(original);mutate(b);let error;try{triageCamPcapng(b);}catch(e){error=e;}check(error?.message==='CAM341:'+expected,'reject '+name);check(sha(original)===PUBLIC_CAM_INPUTS.unsecured.sha256,'original retained '+name);rejected.push({case:name,error:error.message});}
 reject('block-length-copy',b=>b.writeUInt32LE(180,172),'block_length_copy');
 reject('byte-order-magic',b=>b.writeUInt32LE(0,8),'byte_order_magic');
 reject('section-version',b=>b.writeUInt16LE(2,12),'section_version');
 reject('option-overflow',b=>b.writeUInt16LE(65535,26),'range');
 reject('unknown-interface',b=>b.writeUInt32LE(1,252),'packet_interface');
 reject('captured-exceeds-original',b=>b.writeUInt32LE(102,264),'packet_length');
 reject('truncated-GN',b=>b.writeUInt32LE(102,268),'truncated_GN');
 reject('captured-outside-block',b=>{b.writeUInt32LE(200,264);b.writeUInt32LE(200,268);},'range');
 reject('unsupported-block',b=>b.writeUInt32LE(3,244),'unsupported_block');
 let trailing;try{triageCamPcapng(Buffer.concat([original,Buffer.alloc(1)]));}catch(e){trailing=e.message;}check(trailing==='CAM341:range','trailing byte rejected');rejected.push({case:'trailing-byte',error:trailing});
 check(sha(fs.readFileSync(path.join(ROOT,PUBLIC_CAM_INPUTS.unsecured.path)))===PUBLIC_CAM_INPUTS.unsecured.sha256&&sha(fs.readFileSync(path.join(ROOT,PUBLIC_CAM_INPUTS.secured.path)))===PUBLIC_CAM_INPUTS.secured.sha256,'both private files unchanged');
 const sourceFiles=['src/analysis/triage_public_cam_3_341.mjs','src/its/notfunk_gn_shb.c','src/its/notfunk_gn_shb.h','src/bridge/pcapng_frames.mjs','src/bridge/mqtt_frame_publish.mjs','src/bridge/pcapng_stream.mjs','src/bridge/pcapng_mqtt_relay.mjs'];
 return {ok:true,work_milestone:'3.341',created_utc:new Date().toISOString(),component:'pinned public CAM sample container and Ethernet GN boundary triage',source_sha256:Object.fromEntries(sourceFiles.map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))])),assertions,own_synthetic_container_controls:2,negative_container_cases:rejected,inputs:Object.fromEntries(Object.entries(samples).map(([name,r])=>[name,{...PUBLIC_CAM_INPUTS[name],public_attachment:ATTACHMENTS+path.basename(PUBLIC_CAM_INPUTS[name].path),container:r.summary}])),provenance:{page:SAMPLE_PAGE,page_section:'ETSI Intelligent Transport Systems (ITS) Protocols',page_descriptions:{unsecured:'CAM sample in non secured mode; references EN302637-2',secured:'CAM sample in secured mode'},source_page_read_utc:'2026-12-02',capture_creation_method_independently_proven:false,actual_RF_capture_proven:false,Cisco_RX_proven:false,redistribution_license_inferred:false},format_sources:[{url:'https://www.ietf.org/archive/id/draft-ietf-opsawg-pcapng-05.html',revision:'draft-ietf-opsawg-pcapng-05, work in progress',sections:['4.1','4.2','4.3','4.3.1','4.6']},{url:'https://www.ietf.org/archive/id/draft-ietf-opsawg-pcaplinktype-13.html',revision:'draft-ietf-opsawg-pcaplinktype-13, work in progress',subject:'LINKTYPE_ETHERNET1'},{url:'https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.03.01_60/en_3026360401v010301p.pdf',revision:'ETSI EN302636-4-1 V1.3.1 (2017-08)',sections:['9.6','9.7','9.8']},{url:'https://www.etsi.org/deliver/etsi_ts/103000_103099/103097/01.03.01_60/ts_103097v010301p.pdf',revision:'ETSI TS103097 V1.3.1 (2017-10)',sections:['5.1','Annex A.2']}],parser_boundary:{entry:'nf_gn_shb_decode(exclusive_copy_of_GN_span, GN_bytes, out)',Ethernet_bytes_to_remove:14,GN_bytes_modified:false,unsecured_expected_result:'NF_GN_HOPS (-306): RHL1/MHL10, existing profile requires both1',secured_expected_result:'NF_GN_VERSION (-302): basic version0 is rejected before next2 check',PDU_decode_after_GN_failure:false,forwarder_profile:'Existing333/336/338 profile requires own SHB28/IDB105/FCS0or32/SPB; public Ethernet EPBs are expected preflight rejections, no header invention'},hardware_access:false,private_access_helpers_used:false,network_in_runner:false,limits:['Container metadata and original protocol fields are numerical facts, not evidence of real RF reception or Cisco RX.','No MAC addresses, positions, station IDs, application bytes, signatures, certificates, keys or timestamp values are emitted.','Missing if_fcslen and missing epb_flags leave FCS unknown; no tail bytes are stripped.','Security next2 plus post-basic octet3 is only a version-prefix observation consistent with IEEE1609.2 v3; no full COER/security profile or authenticity is validated.','No GN MHL/version normalization, synthetic80211 wrapper, CAM body decoder or transport success is introduced.']};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[out='-']=process.argv.slice(2);if(process.argv.length>3)fail('arguments');let dest=null;
 if(out!=='-'){dest=path.resolve(out);if(path.dirname(dest)!==path.join(ROOT,'evidence')||!/^public-cam-container-.+\.3\.341\.json$/.test(path.basename(dest))||fs.existsSync(dest))fail('new_evidence_path');}
 const report=checkPublicCamContainer();if(dest)fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:report.ok,assertions:report.assertions,negative_container_cases:report.negative_container_cases.length,inputs:Object.fromEntries(Object.entries(report.inputs).map(([n,r])=>[n,{bytes:r.bytes,sha256:r.sha256,EPBs:r.container.enhanced_packet_count,GN:r.container.GN_packet_count}])),report:dest?path.relative(ROOT,dest):null}));
}
