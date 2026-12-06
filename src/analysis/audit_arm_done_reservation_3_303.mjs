/* Statische Bindung eigener numerischer Belege an den lokalen Recordstream.
 * Keine ARM-Ausfuehrung, kein MMIO, keine Extraktion voller Originalimages.
 * node src/analysis/audit_arm_done_reservation_3_303.mjs ORIGINAL_RECORDS NEUER_BELEG
 * Ausgabe '-' bleibt rein lesend und liefert nur die Kurzmeldung.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork302} from './verify_preservation_3_303.mjs';
const [inputPath,outputPath]=process.argv.slice(2);
if(process.argv.length!==4||!inputPath||!outputPath)throw Error('ORIGINAL_RECORDS NEUER_BELEG erforderlich');
if(outputPath!=='-'&&fs.existsSync(outputPath))throw Error('Bestehenden Beleg nicht ueberschreiben');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork302(root);
const expected='961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89';
const raw=fs.readFileSync(inputPath);
if(raw.length!==1176356||sha256(raw)!==expected)throw Error('Unbekannter innerer Originalstream');
const table=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i<<24;for(let bit=0;bit<8;bit++)c=((c<<1)^((c>>>31)?0x04c11db7:0))>>>0;table[i]=c;}
function crc(bytes){let c=0;for(const b of bytes)c=((c<<8)^table[(c>>>24)^b])>>>0;return c;}
function bitCRC(bytes){let c=0;for(const b of bytes){c^=b<<24;for(let i=0;i<8;i++)c=((c<<1)^((c>>>31)?0x04c11db7:0))>>>0;}return c;}
function parseRecords(bytes) {
 if(bytes.length<272)throw Error('Recordstream zu kurz');
 const memory=new Map();let at=0x100,records=0,payloadRecords=0,payloadBytes=0,overlaps=0,headerCRCs=0,payloadCRCs=0;
 while(at<bytes.length) {
  if(bytes.length-at<16)throw Error('Abgeschnittener Recordheader');
  const address=bytes.readUInt32LE(at+4),length=bytes.readUInt32LE(at+8);
  if(crc(bytes.subarray(at,at+12))!==bytes.readUInt32BE(at+12))throw Error('Header-CRC');headerCRCs++;
  if(length>bytes.length-at-16)throw Error('Abgeschnittene Recordpayload');
  if(length) {
   if(length<4)throw Error('Positive Recordlaenge ohne CRC');
   const payload=bytes.subarray(at+16,at+16+length-4);
   if(address+payload.length>0x100000000)throw Error('Adressumlauf im Record');
   if(crc(payload)!==bytes.readUInt32BE(at+16+length-4))throw Error('Payload-CRC');payloadCRCs++;
   for(let i=0;i<payload.length;i++) {
    const a=address+i,old=memory.get(a);
    if(old!==undefined){if(old!==payload[i])throw Error('Widerspruechliche Records');overlaps++;}
    else memory.set(a,payload[i]);
   }
   payloadBytes+=payload.length;payloadRecords++;
  }
  at+=16+length;records++;
 }
 return {memory,records,payload_records:payloadRecords,payload_bytes:payloadBytes,
  unique_mapped_bytes:memory.size,identical_overlap_bytes:overlaps,header_CRC_checks:headerCRCs,
  payload_CRC_checks:payloadCRCs,exact_end:at===bytes.length};
}
let checks=0;
function check(value,message){checks++;if(!value)throw Error(message);}
function record(address,payload) {
 const b=Buffer.alloc(16+payload.length+4);b.writeUInt32LE(address,4);b.writeUInt32LE(payload.length+4,8);
 b.writeUInt32BE(crc(b.subarray(0,12)),12);payload.copy(b,16);b.writeUInt32BE(crc(payload),16+payload.length);return b;
}
function synthetic(...records){return Buffer.concat([Buffer.alloc(256),...records]);}
function controls() {
 let cases=0;
 for(const n of [0,1,2,3,4,12,16,31,32,64,255]) {
  const b=Buffer.from(Array.from({length:n},(_,i)=>(i*73+19)&255));
  check(crc(b)===bitCRC(b),'CRC-Tabellen-/Bitvergleich');cases++;
 }
 check(crc(Buffer.from('123456789'))===0x89a1897f,'Feste CRC-Kontrolle');cases++;
 const good=record(0x1000,Buffer.from([1,2,3,4]));
 const equal=parseRecords(synthetic(good,good));
 check(equal.records===2&&equal.unique_mapped_bytes===4&&equal.identical_overlap_bytes===4,'Identische Ueberlappung');cases++;
 const headerCRC=Buffer.from(good);headerCRC[0]^=1;
 const payloadCRC=Buffer.from(good);payloadCRC[16]^=1;
 const badLength=Buffer.from(good);badLength.writeUInt32LE(1,8);badLength.writeUInt32BE(crc(badLength.subarray(0,12)),12);
 const invalid=[Buffer.alloc(0),Buffer.alloc(267),synthetic(headerCRC),synthetic(payloadCRC),synthetic(badLength),
  synthetic(good).subarray(0,-1),synthetic(good,record(0x1000,Buffer.from([4,3,2,1]))),
  synthetic(record(0xfffffff0,Buffer.alloc(32))),Buffer.concat([synthetic(good),Buffer.from([0])])];
 for(const bytes of invalid){let rejected=false;try{parseRecords(bytes);}catch{rejected=true;}check(rejected,'Negativer Recordfall');cases++;}
 return {cases,assertions:checks,original_bytes_used:false};
}
const parserControls=controls(),parsed=parseRecords(raw);
check(parsed.records===4327&&parsed.payload_records===4326,'Recordanzahl');
check(parsed.payload_bytes===1089564&&parsed.unique_mapped_bytes===1089356&&parsed.identical_overlap_bytes===208,'Sparsemap-Umfang');
check(parsed.header_CRC_checks===4327&&parsed.payload_CRC_checks===4326&&parsed.exact_end,'CRC-Anzahl/Ende');
function read(address,n) {
 const b=Buffer.alloc(n);
 for(let i=0;i<n;i++){const v=parsed.memory.get(address+i);if(v===undefined)throw Error('Loch in ARM-Sparsemap');b[i]=v;}
 return b;
}
const anchors=new Map([
 [0x192a4,0xe92d4010],[0x192a8,0xe1a04000],[0x192ac,0xe5901030],[0x192f0,0x0a00000c],
 [0x19328,0xe5900004],[0x1932c,0xe594202c],[0x19330,0xe5802008],[0x19334,0xe5942030],
 [0x19338,0xe5802004],[0x1933c,0xe1c030b0],[0x19344,0xe580300c],[0x19348,0xe5803010],
 [0x1934c,0xebfffe19],[0x19350,0xe309321c],[0x19354,0xe3403001],[0x19358,0xe5843024],
 [0x1935c,0xe284000c],[0x19360,0xe30c3284],[0x19364,0xe3403000],[0x19368,0xe12fff33],[0x1936c,0xe8bd8010],
 [0x1921c,0xe92d4010],[0x19220,0xe5904008],[0x19224,0xebffffbd],[0x19228,0xe5840008],
 [0x1922c,0xe3a03000],[0x19230,0xe584300c],[0x19234,0xe1a00004],[0x19238,0xebfffe5e],[0x1923c,0xe8bd8010],
 [0x19120,0xe30e39cc],[0x19124,0xe3403002],[0x19128,0xe593006c],[0x1912c,0xe2802004],
 [0x19130,0xe583206c],[0x19134,0xe5933068],[0x19138,0xe1520003],[0x1913c,0x830e39cc],
 [0x19140,0x83403002],[0x19144,0x85932064],[0x19148,0x8583206c],[0x1914c,0xe12fff1e],
 [0x18bb8,0xf57ff04f],[0x18bbc,0xe5903004],[0x18bc8,0xe5902008],[0x18bd8,0xe1c030b2],
 [0x18be4,0xe5933008],[0x18bec,0x1a00000d],[0x18bf0,0xe3a03a0e],[0x18bf4,0xe3483000],
 [0x18bf8,0xe5830834],[0x18bfc,0xe3a02c1d],[0x18c00,0xe3402080],[0x18c04,0xe5832844],
 [0x18c10,0xe5830008],[0x18c20,0xe5803018],[0x18c24,0xe12fff1e],[0x18c30,0xe593300c],
 [0x18c40,0x15933010],[0x18c44,0xe583000c],[0x18c50,0xe590300c],[0x18c54,0xe3530000],
 [0x18c58,0x1afffffb],[0x18c64,0xe5830010],[0x18c68,0xe12fff1e]
]);
for(const [a,w] of anchors)check(read(a,4).readUInt32LE()===w,'ARM-Anker '+a.toString(16));
const ranges={cursor:[0x19120,0x19150,'6d08f07c8f0d885ec04b989f229354f5a041209003f743a10479d48ad3be6bbc'],
 callback:[0x1921c,0x19240,'08f01affa1bf0d23192b9c0a606efd3f16c61b5c59a3511e2955afdf71904557'],
 descriptor_A:[0x192a4,0x19370,'cffb088e3df71ae7e8025145d79d12579d9a9ac7aa0020d0de2106c3ba6948fd'],
 submit:[0x18bb8,0x18c6c,'96390330fb5f209861f238e223b392b0ee238f2622b88c02e8ca0520bfd769f4']};
for(const [a,b,h] of Object.values(ranges))check(sha256(read(a,b-a))===h,'ARM-Bereichshash');
const callTargets=[];
for(const [at,target] of [[0x19224,0x19120],[0x19238,0x18bb8],[0x1934c,0x18bb8]]) {
 const word=read(at,4).readUInt32LE(),destination=(at+8+((word<<8)>>6))>>>0;
 check((word>>>24)===0xeb&&destination===target,'Direkter ARM-BL');
 callTargets.push({ARM:at,target,kind:'A32-BL'});
}
if(parserControls.cases!==22||parserControls.assertions!==22||anchors.size!==65||checks!==97)
 throw Error('Fest gebundener ARM-Auditumfang abweichend');
if(sha256(fs.readFileSync(inputPath))!==expected)throw Error('Originalstream waehrend Audit geaendert');
const afterPreservation=verifyWork302(root);
if(JSON.stringify(afterPreservation)!==JSON.stringify(preservation))throw Error('Basis waehrend Audit geaendert');
const sources=['src/analysis/audit_arm_done_reservation_3_303.mjs','src/analysis/verify_preservation_3_303.mjs',
 'src/analysis/verify_preservation_3_302.mjs','src/analysis/verify_preservation_3_301.mjs'];
const {memory,...recordSummary}=parsed;
const report={ok:true,work_milestone:'3.303',created_utc:new Date().toISOString(),hardware_access:false,
 mode:'hash_bound_static_ARM_record_audit',inner_record_sha256:expected,inner_record_bytes:raw.length,
 outer_original_reference_sha256:'e5a60e16caa4e28bf08425d515f07cef8083b9d71e0b5239e53ecfbce2d5acdd',
 outer_image_reparsed_in_this_run:false,record_format:{begin:256,header_bytes:16,header_numeric_fields:'LE32',
  CRC_fields:'BE32',CRC_polynomial:'04c11db7',CRC_initial:0,CRC_final_XOR:0,positive_length_includes_CRC_bytes:4},
 parser_controls:parserControls,record_summary:recordSummary,total_CRC_comparisons:parsed.header_CRC_checks+parsed.payload_CRC_checks,
 anchors:[...anchors].map(([ARM,word])=>({ARM,word:word.toString(16).padStart(8,'0')})),
 ranges:Object.fromEntries(Object.entries(ranges).map(([name,[a,b,h]])=>[name,{ARM_begin:a,ARM_end_exclusive:b,sha256:h}])),
 direct_calls:callTargets,assertions:checks,
 static_dataflow:{descriptor_A:'[Obj+4]:+8=[Obj+2c],+4=[Obj+30];danach Submit18bb8',
  callback_registration:'[Obj+24]=1921c;Obj+c an c284;Scheduler/Wiederaufruf nicht ausgefuehrt',
  descriptor_B:'[Obj+8]:+8=alter Done-Slot aus19120,+c=0;danach Submit18bb8',
  cursor_state:'Basis2e9cc:+64=Beginn,+68=inklusivesEnde,+6c=Cursor;Erhoehung vor Deskriptor-B-Store19228',
  second_descriptor_source_and_length_bound:false,CPU_done_slot_value_store_bound:false,
  cursor_advance_is_not_completion:true,DSB_location:'18bb8 vor Kontrollstore18bd8 und spaeteren MMIO-Stores',
  MMIO_addresses_seen:['8000e834','8000e844'],MMIO_store_value_seen:'00801d00',MMIO_semantics_proven:false},
 ARM_code_executed:false,DMA_or_RF_executed:false,complete_original_bytes_exported:false,preservation:afterPreservation,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Statische Originaldaten und eigene Recordparser-Kontrollen; keine ARM-/DMA-/RF-Ausfuehrung.',
  'Cursorreservierung und Deskriptoradresse sind kein Beweis fuer eine abgeschlossene Slotpublikation.',
  'Quelle und Laenge des zweiten Deskriptors, Scheduler, Registersemantik und PPC-Sichtbarkeit bleiben offen.',
  'Der DSB vor spaeteren Stores beweist keine vollstaendige Cache-/DMA-Kohaerenz.']};
if(outputPath!=='-')fs.writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,records:parsed.records,CRC_checks:report.total_CRC_comparisons,anchors:anchors.size,
 assertions:checks,parser_control_cases:parserControls.cases,ARM_execution:false,hardware:false}));
