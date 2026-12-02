/* Eigene eng begrenzte Snifferformat-/ARM-Statusherkunft, keine RX-Anbindung.
 * Alte Engines/Probes bleiben unverändert. Numerische Anker statt Firmwareexport. */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{fileURLToPath}from'node:url';
import{Memory}from'./ppc32_integer_model.mjs';import{PPC32Isel}from'./ppc32_isel_3_275.mjs';import{loadOriginalARM}from'./arm_records_3_304.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const PPC_SHA="ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db";
const ARM_SHA="961bf05fc0e599bcd61022fd598ed7121b40b7c3fa363fa094b720346e759a89";
const PPC_ANCHORS=[{"FILE":9608444,"word":964558976},{"FILE":9608452,"word":962461794},{"FILE":9608624,"word":2694709344},{"FILE":9608656,"word":2417623104},{"FILE":9608660,"word":2440495156},{"FILE":9608664,"word":2441019428},{"FILE":9608704,"word":2080833616},{"FILE":9608708,"word":2954821704},{"FILE":9611068,"word":1942650880},{"FILE":9611076,"word":2157903908},{"FILE":9611080,"word":947519522},{"FILE":9611088,"word":950009860},{"FILE":9611100,"word":1229772341},{"FILE":9611108,"word":959053820},{"FILE":9611112,"word":2973696072},{"FILE":9367980,"word":2149056548},{"FILE":9367984,"word":949616674},{"FILE":9367988,"word":2692218952},{"FILE":9367992,"word":950009860},{"FILE":9368000,"word":1230015441},{"FILE":9368008,"word":958988292},{"FILE":9368012,"word":2973237320},{"FILE":9368036,"word":1317012513},{"FILE":9882144,"word":2416573416},{"FILE":9882180,"word":2416573416},{"FILE":10397404,"word":2694774856},{"FILE":10397416,"word":1267810229},{"FILE":10397480,"word":2954756168},{"FILE":10397492,"word":2476605476},{"FILE":10397692,"word":2973630536},{"FILE":10397704,"word":2476605476},{"FILE":10397788,"word":949617856},{"FILE":10397856,"word":2424176676},{"FILE":10397860,"word":2973630536},{"FILE":10397864,"word":1228985577},{"FILE":10391656,"word":2954690632},{"FILE":10391668,"word":2482831396},{"FILE":10391672,"word":2436693961},{"FILE":10391680,"word":2552168452},{"FILE":10391688,"word":2436825093},{"FILE":10391692,"word":2417950729},{"FILE":10396924,"word":2424111140},{"FILE":10396928,"word":2973565000},{"FILE":10396968,"word":2140950430},{"FILE":10396972,"word":961216488},{"FILE":10396976,"word":963313688},{"FILE":10396988,"word":2977759304},{"FILE":10396996,"word":2482831396},{"FILE":10397916,"word":730007004},{"FILE":10397932,"word":1267821097},{"FILE":10398116,"word":2973630536},{"FILE":10398172,"word":1275059393},{"FILE":10398208,"word":1275059357}];
const ARM_ANCHORS=[{"PC":178072,"word":191080},{"PC":178076,"word":1},{"PC":178080,"word":2097152},{"PC":178084,"word":1},{"PC":178088,"word":32},{"PC":3506577676,"word":3808637552},{"PC":3506577680,"word":3812634624},{"PC":3506577684,"word":3778019123},{"PC":3506577724,"word":3851059200},{"PC":12916,"word":3785416704},{"PC":12920,"word":3785408513},{"PC":12940,"word":3785363470},{"PC":12944,"word":3785367564},{"PC":12948,"word":3959422859},{"PC":12500,"word":3785379841},{"PC":12612,"word":3808871761},{"PC":12616,"word":3812671490},{"PC":12620,"word":3778019132},{"PC":12624,"word":3796918272},{"PC":12628,"word":167772185},{"PC":12736,"word":3852283908},{"PC":12740,"word":3800236036},{"PC":12744,"word":3766484996},{"PC":12748,"word":3787456516},{"PC":12752,"word":3841994756},{"PC":12760,"word":3818917888},{"PC":12764,"word":3785367557},{"PC":12768,"word":3959422897},{"PC":12460,"word":3813801984},{"PC":12464,"word":19922718},{"PC":12468,"word":3766497282},{"PC":12472,"word":3837792257},{"PC":12476,"word":3780116483},{"PC":12480,"word":452984828},{"PC":12484,"word":3778019102},{"PC":3506578256,"word":3851624604},{"PC":3506578264,"word":452984704},{"PC":3506577876,"word":3850575876},{"PC":3506577880,"word":3833790472},{"PC":110956,"word":3851706372},{"PC":110960,"word":3788912304},{"PC":110976,"word":3657434332},{"PC":115960,"word":3851757056},{"PC":115968,"word":3850577008},{"PC":115972,"word":3788928690},{"PC":111012,"word":3851841620},{"PC":111016,"word":3851251716},{"PC":111116,"word":3852300292},{"PC":111120,"word":3874435191},{"PC":111124,"word":3850776660},{"PC":113500,"word":3816958721},{"PC":113504,"word":3850575956},{"PC":114300,"word":3817028353},{"PC":114304,"word":3850776660},{"PC":114552,"word":3817028353},{"PC":114556,"word":3850776660},{"PC":115416,"word":3817028609},{"PC":115420,"word":3850776660},{"PC":115656,"word":3817793793},{"PC":115660,"word":3850821716},{"PC":111320,"word":58929280},{"PC":111364,"word":58929280},{"PC":111408,"word":58929280},{"PC":111444,"word":3854966803},{"PC":111448,"word":3850776584}];
const PPC_RANGES=[{"FILE_start":9608432,"FILE_end":9608744,"sha256":"1f804fc82db25a9e5b744fef96d8d0b9279dc0f807366970d39b6bfcf1c40a66"},{"FILE_start":9611036,"FILE_end":9611132,"sha256":"9349cbc68e1bc08e4df2e81e00925dc249ca5edd7dfb79f845c838c3f6e422c1"},{"FILE_start":9331244,"FILE_end":9331924,"sha256":"7e1c5abe1090916a4b5dcb1c991bec4203ea286584d7504a1c0ef7cab2490c15"},{"FILE_start":9367884,"FILE_end":9368040,"sha256":"eac3d31731bf608d0e6d205fb89776085df2e38f98ed974f35edcc56500ad48d"},{"FILE_start":9882104,"FILE_end":9882204,"sha256":"1e0604e74f374df6dc885a02c0c13bba621076773aac0e69355b2e25b405ebe3"},{"FILE_start":10396852,"FILE_end":10397148,"sha256":"81336d32bb59d69a1d4d92786c3b3bf9b9d4cdc1a7f731b2e2a09f26e3a0339d"},{"FILE_start":10397148,"FILE_end":10398972,"sha256":"f2f19e42195d45b9bc780d661de12cb7de9fa4d19d714ec78c66aec6ea5745a8"},{"FILE_start":10391588,"FILE_end":10391696,"sha256":"e31c89dd23bb369a2f271b51bdcc1171ba9e40091200d4666daf5b626e01e7a0"},{"FILE_start":10397148,"FILE_end":10398972,"sha256":"f2f19e42195d45b9bc780d661de12cb7de9fa4d19d714ec78c66aec6ea5745a8"},{"FILE_start":10391636,"FILE_end":10391696,"sha256":"fb094a8bde160f12c8ca8cdcad8d21f9cd44ce0d069986138ec908a330919ae1"}];
const ARM_RANGES=[{"start":12460,"end":12488,"sha256":"d48c87e6408cd6732899c78a42aa63c4fa240a4d5c9d829c4afac12c247d1386"},{"start":12488,"end":12784,"sha256":"177e59d220bc37590c7d6c92ab108018d1d41d9559c47e299b81fd5ec7a5c811"},{"start":12912,"end":12980,"sha256":"ab3279c6340a0ff2fe67766b468e002a797ac45d31316dd73a30254e9d785ab1"},{"start":3506577584,"end":3506577756,"sha256":"40e28ae2257f91a11d3c6d483f756e8f65e834495e388366dcf60d4c2b0737a0"},{"start":3506578192,"end":3506578268,"sha256":"f9b7ac7fbe9b0f926db8d6bb627d2403077beba2af76a230f1963e7e808d71a3"},{"start":110848,"end":111128,"sha256":"7fbcd63ff64d7014bb93f8dfda43dc443244f6472149a70fd9c5c532ca3f9e21"},{"start":115960,"end":116004,"sha256":"b26760e7605d94a6ba6568541081ba04e4f38d3fae8b5088eabbff0e4ac12494"},{"start":111280,"end":111452,"sha256":"bf6e6761a30d7fd15f0646e0628ca659676667e50c293e9b06e8c2b80d5d29eb"}];
const DEPENDENCIES={"src/analysis/ppc32_integer_model.mjs":"71af950df715d13c6d4ce74cd7da61c967e5aa9e9bb69d1cb1af8b2041013a1d","src/analysis/ppc32_isel_3_275.mjs":"1d039cb2ea0b0093ee2126ea1a88bba3f4f7f58b326231e981a746c584fd3b54","src/analysis/arm_records_3_304.mjs":"b42a33144b80083abe18bf33e23652ef14a007e650f4f0f37499c063061572bd","src/analysis/verify_preservation_3_301.mjs":"2ee9393a21f53f3e45076d927390867c8d643570e61eb355dc2f993987b428cf"};
const REVIEWED_PPC_BODY_SHA256="2eacb8b7220a5adbafff0079897cbf31424573c9b48314b4ca634161780166d1";
function checkPPCPrefix(raw,ppcPath){
const CB=0x01003000,va=a=>a+CB,P=0x60000000,M=0x61000000,FRAME=0x65001000,G=0x0563fbe8;
let assertions=0,steps=0;
const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const ranges=[[0x9ea5dc,0x9eacfc],[0x9e9054,0x9e9090]];
const rows=[];
function fixture(global,metaC,length){
 const m=new Memory();for(const[a,z]of ranges)m.map('original bounded code',va(a),z-a,'rx',raw.subarray(a,z));
 const globalBytes=Buffer.alloc(4);globalBytes.writeUInt32BE(global);m.map('own format global',G,4,'r',globalBytes);
 const meta=Buffer.alloc(64,0);meta.writeUInt32BE(metaC,12);meta.writeUInt32BE(2,8);
 meta[0x13]=0x11;meta[0x17]=0x31;meta[0x18]=0x33;meta[0x19]=0x42;meta[0x1d]=0x22;
 m.map('own metadata',M,64,'r',meta);
 const pkt=Buffer.alloc(0x100,0xa5);pkt.writeUInt32BE(FRAME,0x24);pkt.writeUInt16BE(length,0x48);
 m.map('own packet',P,pkt.length,'rw',pkt);m.map('own headroom',FRAME-128,128,'rw',Buffer.alloc(128,0xa5));
 m.map('own two FC bytes only',FRAME,2,'r',Buffer.from([8,0x40]));
 const counters=Buffer.alloc(0x1000,0);m.map('own counters',0x057e6ea8,counters.length,'rw',counters);
 return{m,meta,pkt};
}
function cpu(m,start){const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=va(start);c.r[3]=P;c.r[29]=M;c.r[30]=P;c.r[31]=P;c.r[26]=0x057e6ea8;c.r[28]=0x05640000;c.cr=0x5a5aa5a5;return c;}
function run(c,stops){const seen=[];while(!stops.includes(c.pc-CB)){if(c.steps>150)throw Error('bounded steps');seen.push(c.pc-CB);c.step();}steps+=c.steps;check(c.services.size===0,'No host services');return seen;}
const globals=[0,1,0xffffffff],flags=[0,4,0x4000,0x40000,0x44000,0x80000000,0xffffffff],lengths=[0,64,0xffff];
for(const global of globals)for(const metaC of flags){
 const {m,pkt,meta}=fixture(global,metaC,64),c=cpu(m,0x9ea6c4);
 const seen=run(c,[0x9ea6dc]);const wanted=global===0&&(metaC&0x44000)?0x18f:0x16c;
 check(c.r[20]===wanted&&c.r[21]===wanted,'selector headroom');
 check(Buffer.from(m.readBytes(P,pkt.length)).equals(pkt),'selector preserves whole packet');
 check(Buffer.from(m.readBytes(FRAME-128,128)).equals(Buffer.alloc(128,0xa5)),'selector preserves headroom');
 check(Buffer.from(m.readBytes(M,meta.length)).equals(meta),'selector preserves metadata');
 rows.push({kind:'selector',global,metadata_C:metaC,requested_headroom:wanted,stop_FILE:0x9ea6dc,steps:c.steps,first_headroom_call_executed:false});
}
for(const global of globals)for(const metaC of flags)for(const length of lengths){
 const {m,pkt,meta}=fixture(global,metaC,length),c=cpu(m,0x9ea6f4);
 const seen=run(c,[0x9ea744,0x9eab94,0x9eaca8,0x9eacdc]);
 const want=global!==0?'ABCD20':(metaC&0x44000)?'NG55-call-boundary':'legacy20';
 const prefix=Buffer.alloc(128,0xa5),expected=Buffer.from(pkt),at=108;
 if(want!=='NG55-call-boundary'){
  expected.writeUInt32BE(FRAME-20,0x24);expected.writeUInt16BE((length+20)&65535,0x48);
  prefix.writeUInt16BE(length,at+2);prefix.writeUInt16BE(length,at+4);
  if(want==='ABCD20')prefix.writeUInt16BE(0xabcd,at);
  else{prefix[at]=0xcf;prefix[at+1]=0xbe;prefix[at+6]=2;prefix[at+7]=4|((metaC&4)?0x40:0);prefix[at+16]=0x11;prefix[at+17]=0x22;prefix[at+18]=0x33;prefix[at+19]=0;}
 }
 check(Buffer.from(m.readBytes(P,pkt.length)).equals(expected),'exact whole packet phase '+want);
 check(Buffer.from(m.readBytes(FRAME-128,128)).equals(prefix),'exact prefix and untouched guards '+want);
 check(Buffer.from(m.readBytes(M,meta.length)).equals(meta),'metadata unchanged');
 check(Buffer.from(m.readBytes(FRAME,2)).equals(Buffer.from([8,0x40])),'two FCbytes unchanged');
 check(!seen.includes(0x9e9024)&&!seen.includes(0x1b4e844)&&!seen.includes(0x2fe69c),'helper/clock/allocator not entered');
 if(want==='ABCD20')check(c.pc===va(0x9ea744),'ABCD clock stop');
 else if(want==='legacy20')check(c.pc===va(0x9eab94),'legacy clock stop');
 else check(c.r[3]===P&&c.r[4]===M&&[va(0x9eaca8),va(0x9eacdc)].includes(c.pc),'actual NG formatter arguments before BL');
 rows.push({kind:'post_headroom_separate_start',global,metadata_C:metaC,initial_length:length,selection:want,stop_FILE:c.pc-CB,steps:c.steps,active_helper_executed:false,full_frame_mapped:false});
}
for(const length of lengths){
 const {m,pkt}=fixture(0,0x40000,length),c=cpu(m,0x9e9054);c.r[29]=P;
 const seen=run(c,[0x9e9090]),expected=Buffer.from(pkt),prefix=Buffer.alloc(128,0xa5);
 expected.writeUInt32BE(FRAME-55,0x24);expected.writeUInt16BE((length+55)&65535,0x48);
 prefix.writeUInt32BE(0x00ffabcd,73);prefix[77]=2;prefix.writeUInt32BE(55,78);prefix.writeUInt32BE(6,82);
 check(Buffer.from(m.readBytes(P,pkt.length)).equals(expected),'NG exact packet geometry');
 check(Buffer.from(m.readBytes(FRAME-128,128)).equals(prefix),'NG exact declarative prefix and guards');
 rows.push({kind:'NG_prefix_separate_start',initial_length:length,added_header_bytes:55,magic:0xffabcd,version:2,type:6,stop_FILE:0x9e9090,steps:c.steps,earlier_helper_executed:false,full_frame_mapped:false});
}

check(hash(fs.readFileSync(ppcPath))===PPC_SHA,'Original unchanged');
if(rows.length!==87||assertions!==556||steps!==1739)throw Error('Reviewed PPC scope changed');
return{cases:rows,assertions,original_steps:steps,separate_starts:true,full_body_mapped:false,only_two_synthetic_FC_bytes:true,allocator_clock_and_sending_executed:false};
}
function scanARM(image,raw){
const intervals=[];for(let p=256;p<raw.length;){const a=raw.readUInt32LE(p+4),n=raw.readUInt32LE(p+8);if(n>4)intervals.push([a,a+n-4]);p+=16+n;}
intervals.sort((a,b)=>a[0]-b[0]);const merged=[];for(const[a,z]of intervals){const last=merged.at(-1);if(last&&a<=last[1])last[1]=Math.max(last[1],z);else merged.push([a,z]);}
const ror=(n,s)=>(s?((n>>>s)|(n<<(32-s))):n)>>>0;
const stores=[],byte80=[],addresses=[];let words=0;
for(const[a,z]of merged)for(let p=Math.ceil(a/4)*4;p+4<=z;p+=4){
 const w=image.word(p);words++;const cond=w>>>28,rd=(w>>>12)&15,rn=(w>>>16)&15;
 if(cond===15)continue;
 if(((w>>>26)&3)===1&&!(w&0x02000000)&&!(w&0x00100000)&&[0x54,0x55].includes(w&4095))
  stores.push({PC:p,word:w,kind:w&0x00400000?'STRB':'STR',rn,rd,offset:w&4095,add:!!(w&0x00800000),pre:!!(w&0x01000000),writeback:!!(w&0x00200000),condition:cond});
 if((w&0x0e000090)===0x90&&(w&0x00400000)&&!(w&0x00100000)){
  const sh=(w>>>5)&3,imm=((w>>>4)&0xf0)|(w&15);
  if([1,3].includes(sh)&&[0x54,0x55].includes(imm))stores.push({PC:p,word:w,kind:sh===1?'STRH':'STRD',rn,rd,offset:imm,add:!!(w&0x00800000),pre:!!(w&0x01000000),writeback:!!(w&0x00200000),condition:cond});
 }
 if((w&0x0e000000)===0x02000000){const op=(w>>>21)&15,imm=ror(w&255,((w>>>8)&15)*2);
  if(imm===0x80&&[0,1,8,12,13,14].includes(op))byte80.push({PC:p,word:w,operation:{0:'AND',1:'EOR',8:'TST',12:'ORR',13:'MOV',14:'BIC'}[op],rn,rd,condition:cond});
  if([0x54,0x55].includes(imm)&&[2,4,13].includes(op))addresses.push({PC:p,word:w,operation:{2:'SUB',4:'ADD',13:'MOV'}[op],rn,rd,immediate:imm,condition:cond});
 }
}

return{aligned_words:words,mapped_intervals:merged.map(([start,end])=>({start,end,bytes:end-start})),store54_55_candidate_addresses:stores.map(r=>r.PC),store54_55_candidates:stores.length,bit80_immediate_candidates:byte80.length,computed54_55_candidates:addresses.length,code_or_alias_proof:false,original_CPU_execution:false};
}
export function resolveSnifferReportDestination(output){
 if(output==='-')return null;
 if(typeof output!=='string'||!output)throw Error('Neuer Projektbeleg oder - erforderlich');
 const destination=path.resolve(output),name=path.basename(destination);
 if(/[<>:"|?*]/.test(name))throw Error('Unzulässiger Belegname');
 const relative=path.relative(ROOT,destination);
 if(!relative||path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))throw Error('Beleg muss im Projekt liegen');
 const parent=fs.realpathSync(path.dirname(destination)),realRoot=fs.realpathSync(ROOT),realRelative=path.relative(realRoot,parent);
 if(path.isAbsolute(realRelative)||realRelative==='..'||realRelative.startsWith('..'+path.sep))throw Error('Realer Belegordner liegt außerhalb des Projekts');
 const target=path.join(parent,name);if(fs.existsSync(target))throw Error('Bestehenden Beleg erhalten');
 return target;
}
export function checkSnifferProvenance(ppcPath,armPath){
 const raw=fs.readFileSync(ppcPath);if(raw.length!==44866296||hash(raw)!==PPC_SHA)throw Error('Unbekanntes PPC-Original');
 const image=loadOriginalARM(armPath);if(image.source_sha256!==ARM_SHA)throw Error('ARM-Pin');
 for(const[p,h]of Object.entries(DEPENDENCIES))if(hash(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Geänderte Abhängigkeit '+p);
 for(const{FILE,word}of PPC_ANCHORS)if(raw.readUInt32BE(FILE)!==word)throw Error('PPC-Anker '+FILE.toString(16));
 for(const{PC,word}of ARM_ANCHORS)if(image.word(PC)!==word)throw Error('ARM-Anker '+PC.toString(16));
 for(const r of PPC_RANGES)if(hash(raw.subarray(r.FILE_start,r.FILE_end))!==r.sha256)throw Error('PPC-Bereich');
 for(const r of ARM_RANGES)if(hash(image.read(r.start,r.end-r.start))!==r.sha256)throw Error('ARM-Bereich');
 if(raw.readBigUInt64BE(0x0409a6fc-0x021177a0)!==0xaaaa030000000800n)throw Error('Äußeres SNAP');
 for(const[va,text]of[[0x042e2944,'Disabled Wireshark Header for 11AC sniffer'],[0x042e2974,'Enabled Wireshark Header for 11AC sniffer']]){
  const p=va-0x021177a0,z=raw.indexOf(0,p);if(z<p||!raw.subarray(p,z).toString().includes(text))throw Error('Formatlogger');
 }
 const ppc_prefix=checkPPCPrefix(raw,ppcPath),arm_scan=scanARM(image,fs.readFileSync(armPath));
 if(arm_scan.aligned_words!==272339||arm_scan.store54_55_candidates!==170||arm_scan.bit80_immediate_candidates!==405||arm_scan.computed54_55_candidates!==44)throw Error('Gebundener statischer Scanumfang');
 const ror=(n,s)=>(s?((n>>>s)|(n<<(32-s))):n)>>>0;
 for(const[p,mask]of[[0x1bb5c,0x400],[0x1be7c,0x400],[0x1bf78,0x400],[0x1c2d8,0x100],[0x1c3c8,0x4000]]){const w=image.word(p);if(ror(w&255,((w>>>8)&15)*2)!==mask)throw Error('RMW-Maske');}
 if(hash(fs.readFileSync(ppcPath))!==PPC_SHA||hash(fs.readFileSync(armPath))!==ARM_SHA)throw Error('Originaländerung während Prüfung');
 const sources=['src/analysis/check_sniffer_provenance_3_345.mjs',...Object.keys(DEPENDENCIES)];
 return{ok:true,work_milestone:'3.345',created_utc:new Date().toISOString(),original_PPC_sha256:PPC_SHA,original_ARM_sha256:ARM_SHA,ARM_record_validation:image.summary,
 source_sha256:Object.fromEntries(sources.map(p=>[p,hash(fs.readFileSync(path.join(ROOT,p)))])),reviewed_private_PPC_scope:{source_sha256:'1d2bfaaf31237001d5e5d8d1b6168b4b26ec9dfb490a0e94485a0bcfe665b1c7',copied_body_sha256:REVIEWED_PPC_BODY_SHA256,preserved_private_provenance_source_sha256:'c492694679236a100423779d0efcaea1c384baecf46dcc157cbe93d74149d043'},
 PPC_static_anchors:PPC_ANCHORS,PPC_range_sha256:PPC_RANGES,ARM_static_anchors:ARM_ANCHORS,ARM_range_sha256:ARM_RANGES,ppc_prefix,arm_scan,
 format_facts:[
 {edge:'Vorcallback-Bodygeometrie',anchors:[0x929cfc,0x929d04,0x929dd0,0x929dd4,0x929dd8,0x929db0,0x929e00,0x929e04],result:'Normal8006: P24/P34=D+80h, Meta40=D+62h und P48=LE16(D60)-80h modulo16. Hier wird keine FCS subtrahiert.'},
 {edge:'Bedingter alter Tailcut',anchors:[0x92a73c,0x92a744,0x92a75c,0x92a764,0x92a768],result:'BE16(D54)&8000h steuert Copy von vier alten Endbytes nach Meta22..25 und P48-4. Keine FCS-Semantik aus dem Bitnamen abgeleitet.'},
 {edge:'Neuer Vierbyteanhang',anchors:[0x8ef1ac,0x8ef1b0,0x8ef1b8,0x8ef1c0,0x8ef1cc],result:'Vier Meta22..25-Bytes werden separat an P24+P48 angehängt. Spanminus4 entfernt genau diesen Anhang; FCS-Abwesenheit im verbleibenden Body folgt daraus nicht.'},
 {edge:'Headergrenze',anchors:[0x8e62f8,0x8e6334,0x8e6344,0x8e64b8,0x8ef1a8],result:'NoDS-Basis24; zwei Softwarebytes unter zusätzlichem Descriptor-/Metadatenguard. QoS88 allein wählt keine26. FC80-Store benutzt erhaltenes r25. Keine produktive FCS-absent-Teilklasse freigegeben.'},
 {edge:'Capturedeklaration',anchors:[0x96ca20,0x96ca44,0x9ea6c4,0x9ea718,0x9e9054],result:'0563FBE8 steuert Exportformat. G!=0: ABCD20; G=0 und MetaC&44000h: NG55; sonst anderer20B-Präfix. Die Präfixdeklaration beweist keine MPDU-/FCS-/Entschlüsselungsidentität.'},
 {edge:'Spätere Kapselungsphasen',anchors:[0x9ea7fc,0x9ea808,0x9ea8a0,0x9ea8a4,0x9ea4fc,0x9ea500,0x9ea544],result:'Nach Capture20/55 folgen UDP8, Netzwerkheader20, äußeres SNAP8 mit EtherType0800 und äußerer80211-Header24/26. Diese späteren Helfercalls sind nur statisch gebunden, nicht im Präfixmodell ausgeführt.'},
 {edge:'Zweitpaketpfad',anchors:[0x9ea8dc,0x9ea8ec,0x9ea9a4,0x9ea9dc,0x9eaa00],result:'Netzwerkpaketlänge>1500 erreicht einen Allokations-/Zweitpaketpfad mit zwei Weitergaben. Keine Allokation oder Sendefunktion ausgeführt; ein späterer Containeradapter müsste die Fragmentphase klären.'}
 ],ARM_origin:{
 conditional_zero_fill:{writer_PC:0x30b8,value:0,request_bytes:0x200000,alignment:32,request_table:0x2b798,target_state_pointer:0x2ea68,call_chain:[0xd1022114,0x3270,0x3294,0x30c8,0x31e0,0x30ac],unexecuted_Thumb_allocator:0x26551,result:'Nur unter gültigem erfolgreichem Allokatorvertrag nullt der originale Bytefüllloop den Framepool einschließlich54. Kein Allokatorerfolg, Speicherobjekt oder Livewert eingesetzt. Das erzeugt Bit80 nicht.'},
 first_read:{PC:0x1b1a4,frame_pointer_load_PC:0x1b16c,saved_status_store_PC:0x1b1a8,result:'RAMslot+4 liefert r6. Der begrenzte Ready-/Längenweg liest vor1B1A4 Frame54 nicht schreibend um; vorgelagerte MMIO-Zugriffe bleiben unausgeführt.'},
 preserving_writes:[{PC:0x1b214,operation:'UXTH of saved status',preserves_bit80:true},{PC:0x1bb60,mask:0x400,preserves_bit80:true},{PC:0x1be80,mask:0x400,preserves_bit80:true},{PC:0x1bf7c,mask:0x400,preserves_bit80:true},{PC:0x1c2dc,mask:0x100,preserves_bit80:true},{PC:0x1c3cc,mask:0x4000,preserves_bit80:true}],
 misleading_ORR80:{PCs:[0x1b2d8,0x1b304,0x1b330],actual_store_PC:0x1b358,actual_frame_offset:8,result:'Diese EQ-ORR80 bauen ein anderes gepacktes Metadatenwort, nicht Frame54.'},
 unresolved:'Nichtnulliger Bit80-Ursprung zwischen Initialisierung/Reuse und erstem Frame54-Read bleibt ungebunden. Weder Hardwareursprung noch FCS-Semantik oder globale Nichtaliasfreiheit behauptet.'},
 next_requirement:'Tatsächlichen Producer-/Status-/Längenvertrag für Frame54.Bit80 und zulässige Header-/QoS-Geometrie binden. Eine vollständige stabile Sourcekopie, Besitz und Cache-/DMA-Sichtbarkeit bleiben getrennte Voraussetzungen.',
 limits:['Eigene getrennte RAM-Einstiege und synthetische Register/Flags; keine fortlaufende Original-Snifferfunktion.','Zwei synthetische FCbytes, kein vollständiger Framebody oder Capture exportiert.','Statischer A32-Wortscan kann Daten/Thumb/Literale als Kandidaten enthalten und erfasst keinen vollständigen Alias-/STM-/Füllbeweis.','Alle Original-Allokations-, Clock-, Formatter- und Sendecallees hinter den Stopps bleiben unbetreten.','Nullfill ist ein bedingter Initialisierungspfad, kein späterer Freshness-/Livewert.','Keine MPDU-/FCS-/OTA-Identität, RF-, 5900MHz-/10MHz-, TXsafe- oder Hardwareprovider-Freigabe.'],
 hardware_access:false,MMIO_execution:false,new_C_API:false,old_source_changes:false,vendor_binary_or_capture_bytes_in_report:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[ppc,arm,output]=process.argv.slice(2);if(process.argv.length!==5||!ppc||!arm||!output)throw Error('ORIGINAL_PPC ORIGINAL_ARM NEUER_PROJEKTBELEG_ODER_- erforderlich');
 const destination=resolveSnifferReportDestination(output),r=checkSnifferProvenance(ppc,arm);if(destination)fs.writeFileSync(destination,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,PPC_cases:r.ppc_prefix.cases.length,PPC_assertions:r.ppc_prefix.assertions,PPC_steps:r.ppc_prefix.original_steps,PPC_anchors:r.PPC_static_anchors.length,ARM_anchors:r.ARM_static_anchors.length,ARM_words:r.arm_scan.aligned_words,ARM_CPU_steps:0,hardware:false,output:destination||'-'}));
}
