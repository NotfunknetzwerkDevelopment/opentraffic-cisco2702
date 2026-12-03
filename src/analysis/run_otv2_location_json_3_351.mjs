/* Neuer eigener RawFormatter-Punktserializer; kein Netzwerk/Reporterbetrieb.
 * Alle Build-, Cache- und Testdateien ausschliesslich unter neuem Projektbuild. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {PPC32} from './ppc32_integer_model.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig PFAD --out NEUER_ORDNER');opt[k]=v;}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(opt['--zig']),out=path.resolve(opt['--out']);
if(!within(path.join(ROOT,'build/otv2-location-json-3.351'),out)||fs.existsSync(out))throw Error('Neuer Unterordner in build/otv2-location-json-3.351 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physicalRoot=fs.realpathSync(ROOT),physicalParent=fs.realpathSync(parent);
if(physicalParent!==physicalRoot&&!within(physicalRoot,physicalParent))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/its/notfunk_otv2_location_json.c','src/its/notfunk_gn_lpv_raw.c','src/its/test_otv2_location_json.c'];
const tracked=[...units,'src/its/notfunk_otv2_location_json.h','src/its/notfunk_gn_lpv_raw.h','src/analysis/run_otv2_location_json_3_351.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const oldReportPath='evidence/gn-lpv-raw-final.3.350.json',oldReportBytes=fs.readFileSync(path.join(ROOT,oldReportPath));
if(sha256(oldReportBytes)!=='0a6956ec0f3ff56c0a9b9e14d6804355ba1291949274713abc70a4237e4f2ce7')throw Error('Gefrorener350-Beleg');
const oldReport=JSON.parse(oldReportBytes),preserved={...oldReport.preserved_parser_sources,...Object.fromEntries(['src/its/notfunk_gn_lpv_raw.c','src/its/notfunk_gn_lpv_raw.h','src/its/test_gn_lpv_raw.c','src/analysis/run_gn_lpv_raw_3_350.mjs'].map(p=>[p,oldReport.source_sha256[p]]))};
for(const[p,h]of Object.entries(preserved))if(sha256(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Gefrorene Quelle geaendert '+p);
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of ['src/its/notfunk_otv2_location_json.c','src/its/notfunk_otv2_location_json.h','src/its/test_otv2_location_json.c','src/analysis/run_otv2_location_json_3_351.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[],relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_otv2_location_json_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'location-test.exe'),countExe=path.join(out,'location-count.exe'),exitExe=path.join(out,'location-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const file=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',file]);objects.push(file);}
 const ld=path.join(out,'location.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_otv2_location_json_test_abi)) KEEP(*(.text.nf_otv2_location_json)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'location-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_otv2_location_json_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,32,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_otv2_location_json_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_otv2_location_json_test_abi'),[0x45000000]),abi=Array.from({length:6},(_,i)=>tm.read32(0x45000000+4*i));check(JSON.stringify(abi)==='[20,4,4,16,216,128]','PPC policy ABI');
 const production=path.join(out,'location-production.elf'),windowsObject=path.join(out,'location-production.windows.o');run(zig,['build-exe',objects[0],objects[1],'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_otv2_location_json','-T',ld,'-femit-bin='+production]);run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production))),entry=elf.symbols.get('nf_otv2_location_json'),rawEntry=elf.symbols.get('nf_gn_lpv_raw_decode');
 check(entry===0x40000000&&Number.isInteger(rawEntry)&&elf.undefinedSymbols.length===0,'Production entry/frozen350 resolved');check(!elf.symbols.has('nf_otv2_location_json_selftest')&&!elf.symbols.has('nf_otv2_location_json_test_abi')&&elf.sections.every(s=>!(s.flags&1)),'Production excludes test/fixture/writable state');
 const rows=[],L=0x45001001,P=0x45002000,U=0x45003003,O=0x46002001,W=0x47003000;
 const coordinate=x=>{const b=BigInt(x),a=b<0n?-b:b;return(b<0n?'-':'')+(a/10000000n)+'.'+(a%10000000n).toString().padStart(7,'0');};
 function modelCase(name,expected,q={}){
  const lat=q.lat??123456789,lon=q.lon??-987654321,seconds=q.seconds??1700000000,accuracy=q.accuracy??7,known=q.known??15;
  const id=Buffer.from(q.id??'own:1'),idn=q.uuidBytes??id.length,n=q.lpvBytes??24,cap=q.cap??256;
  const input=Buffer.alloc(24,0xff);input.writeInt32BE(lat,12);input.writeInt32BE(lon,16);
  const source=q.join==='lpv-tail'?O+240:L,policy=q.join==='policy-tail'?O+223:P,uuid=q.join==='uuid-tail'?O+240:q.join==='uuid-adjacent'?O+cap:U;
  const mm=ownModelMemory(elf);mm.map('own-LPV-and-guards',L-16,56,'r',Buffer.alloc(56,0x69));input.copy(mm.regions.at(-1).bytes,16);
  mm.map('own-policy-and-guards',P-16,52,'r',Buffer.alloc(52,0x77));
  mm.map('own-UUID-and-guards',U-16,Math.max(160,id.length+32),'r',Buffer.alloc(Math.max(160,id.length+32),0x68));id.copy(mm.regions.at(-1).bytes,16);
  const outputExtent=Math.max(256,cap<=65536?cap:256)+(q.join==='uuid-adjacent'?id.length:0);
  mm.map('own-output-and-guards',O-16,outputExtent+32,'rw',Buffer.alloc(outputExtent+32,0xa5));
  mm.map('own-written-and-guards',W-16,36,'rw',Buffer.alloc(36,0xa5));
  const writeInitial=(a,b)=>{const r=mm.regions.find(r=>a>=r.base&&a+b.length<=r.end);if(!r)throw Error('setup range');b.copy(r.bytes,a-r.base);};
  if(source!==L)writeInitial(source,input);
  if(uuid!==U)writeInitial(uuid,id);
  const policyData=Buffer.alloc(20);[q.uuidPointer??uuid,idn,seconds,accuracy,known].forEach((v,i)=>policyData.writeUInt32BE(v>>>0,4*i));writeInitial(policy,policyData);
  const sourcePointer=q.sourcePointer??source,policyPointer=q.policyPointer??policy,outPointer=q.outPointer??O,writtenPointer=q.writtenPointer??W;
  const before=mm.regions.map(r=>({region:r,bytes:Buffer.from(r.bytes)})),events=[],methods={};let active=true;
  for(const[method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[method]=mm[method];mm[method]=function(a,...rest){const v=methods[method].call(this,a,...rest);if(active)events.push({op:write?'w':'r',address:a>>>0,width,value:(write?rest[0]:v)>>>0});return v;};}
  const c=new PPC32(mm),SP=0x4400ff00,RET=0x0a003510,kept=[2,...Array.from({length:19},(_,i)=>i+13)];kept.forEach(i=>c.r[i]=(0xad000000+i*0x10003)>>>0);const saved=kept.map(i=>c.r[i]);c.r[1]=SP;c.pc=entry;c.lr=RET;c.cr=0x5ac396a5;const oldCR=c.cr;
  const args=[sourcePointer,n,policyPointer,outPointer,cap,writtenPointer];args.forEach((v,i)=>c.r[3+i]=v);const trace=[];let rawCalls=0,rawReturns=0,rawReturnPC=null;
  while(c.pc!==RET){if(c.steps>=50000)throw Error(name+' production budget');if(c.pc===rawEntry){rawCalls++;rawReturnPC=c.lr;}if(rawReturnPC!==null&&c.pc===rawReturnPC){rawReturns++;rawReturnPC=null;}trace.push(c.pc);c.step();}active=false;Object.assign(mm,methods);
  const call={result:c.r[3]|0,steps:c.steps,SP_restored:c.r[1]===SP,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:mm.misalignedCount,observed_SP_drop:SP-c.minimumSP};
  check(call.result===expected,name+' return '+call.result);check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(oldCR&0x00fff000)&&!mm.misalignedCount&&c.services.size===0,name+' ABI/alignment/no services');
  const isRead=e=>e.op==='r',inRange=(e,a,k)=>e.address<a+k&&e.address+e.width>a;
  const inputReads=events.filter(e=>isRead(e)&&inRange(e,source,24)),uuidReads=events.filter(e=>isRead(e)&&inRange(e,uuid,id.length)),policyReads=events.filter(e=>isRead(e)&&inRange(e,policy,20));
  const stores=events.filter(e=>e.op==='w'&&(inRange(e,O,outputExtent)||inRange(e,W,4))),outputReads=events.filter(e=>isRead(e)&&(inRange(e,O,cap)||inRange(e,W,4)));
  const hasRaw=expected===0||expected===-1609||expected===-1610;
  check(rawCalls===(hasRaw?1:0)&&rawReturns===rawCalls,name+' actual350 call and return');
  check(hasRaw?inputReads.length===24&&inputReads.every(e=>e.width===1)&&new Set(inputReads.map(e=>e.address-source)).size===24:inputReads.length===0,name+' guarded24Byte LPV reads');
  if(!['lpv-tail','policy-tail','uuid-tail'].includes(q.join))check(outputReads.length===0,name+' no reads of previous output');
  if(q.early)check(policyReads.length===0&&uuidReads.length===0&&inputReads.length===0,name+' early guard before policy/data reads');
  if(q.noUUID)check(uuidReads.length===0,name+' before UUID byte reads');
  const json='{"uuid":'+JSON.stringify(id.toString('ascii'))+',"lat":'+coordinate(lat)+',"lon":'+coordinate(lon)+',"time":'+seconds+',"accuracy":'+accuracy+'}';
  const expectedBytes=Buffer.from(json);
  if(expected===0){
   check(expectedBytes.length<=216&&expectedBytes.length<=cap,name+' independent length bound');
   const region=mm.regions.find(r=>r.name==='own-output-and-guards'),actual=Buffer.from(region.bytes.subarray(O-region.base,O-region.base+expectedBytes.length));
   check(actual.equals(expectedBytes),name+' actual output equals independent decimal-byte oracle');
   const parsed=JSON.parse(actual.toString('utf8'));check(parsed.uuid===id.toString('ascii')&&parsed.lat===lat/1e7&&parsed.lon===lon/1e7&&parsed.time===seconds&&parsed.accuracy===accuracy&&Object.keys(parsed).join(',')==='uuid,lat,lon,time,accuracy',name+' actual C JSON.parse and configured target field semantics');
   check(stores.length===expectedBytes.length+1&&stores.slice(0,-1).every((e,i)=>e.width===1&&e.address===O+i&&e.value===expectedBytes[i])&&stores.at(-1).width===4&&stores.at(-1).address===W&&stores.at(-1).value===expectedBytes.length,name+' exact byte stores, written last');
   check(uuidReads.length===id.length&&uuidReads.every(e=>e.width===1)&&new Set(uuidReads.map(e=>e.address-uuid)).size===id.length,name+' exact UUID byte reads');
  }else check(stores.length===0,name+' no external output writes on every error');
  for(const b of before){const got=Buffer.from(b.region.bytes);if(b.region.name==='synthetic-stack'){check(got.subarray(0,c.minimumSP-b.region.base).equals(b.bytes.subarray(0,c.minimumSP-b.region.base))&&got.subarray(SP+8-b.region.base).equals(b.bytes.subarray(SP+8-b.region.base)),name+' whole stack guards');continue;}const want=Buffer.from(b.bytes);if(expected===0&&b.region.name==='own-output-and-guards')expectedBytes.copy(want,O-b.region.base);if(expected===0&&b.region.name==='own-written-and-guards')want.writeUInt32BE(expectedBytes.length,W-b.region.base);check(got.equals(want),name+' entire region '+b.region.name);}
  check(events.filter(e=>e.op==='w').every(e=>(e.address>=c.minimumSP&&e.address+e.width<=SP+8)||(expected===0&&((e.address>=O&&e.address+e.width<=O+expectedBytes.length)||(e.address===W&&e.width===4)))),name+' exact external-write whitelist');
  rows.push({name,expected,call,arguments:args,own_synthetic:true,policy:{uuid_bytes:idn,unix_seconds:seconds,accuracy_m:accuracy,known_mask:known},latitude_1e7:lat,longitude_1e7:lon,expected_JSON:expected===0?json:null,written:expected===0?expectedBytes.length:null,raw350_actual_calls:rawCalls,raw350_actual_returns:rawReturns,LPV_reads:inputReads,UUID_reads:uuidReads,policy_reads:policyReads,external_stores:stores,whole_memory_oracles:true,events,instruction_trace:trace,target_float32_coordinates:expected===0?[Math.fround(lat/1e7),Math.fround(lon/1e7)]:null});
 }
 modelCase('fractional-signed-coordinates',0);modelCase('negative-unit-preserves-minuszero-prefix',0,{lat:-1,lon:-1,seconds:0,accuracy:0});
 modelCase('negative-geographic-endpoints-maximum-policy',0,{lat:-900000000,lon:-1800000000,seconds:4294967295,accuracy:2147483647});
 modelCase('positive-geographic-endpoints',0,{lat:900000000,lon:1800000000});modelCase('explicitly-known-zero-position-time-accuracy',0,{lat:0,lon:0,seconds:0,accuracy:0});
 modelCase('max216-exact-capacity-128UUID',0,{id:'Z'.repeat(128),lat:-900000000,lon:-1800000000,seconds:4294967295,accuracy:2147483647,cap:216});
 modelCase('readonly-UUID-adjacent-to-output-capacity',0,{join:'uuid-adjacent',id:'_.-:Az09'});
 for(const[name,code,q]of [
  ['missing-policy-bit',-1607,{known:14,noUUID:true}],['unknown-policy-bit',-1607,{known:31,noUUID:true}],
  ['accuracy-too-large',-1608,{accuracy:2147483648,noUUID:true}],['zero-UUID-length',-1606,{uuidBytes:0,noUUID:true}],['129-UUID-bytes',-1606,{uuidBytes:129,noUUID:true}],
  ['UUID-NUL',-1606,{id:Buffer.from([0])}],['UUID-quote',-1606,{id:'"'}],['UUID-backslash',-1606,{id:'\\'}],['UUID-control',-1606,{id:'\n'}],['UUID-DEL',-1606,{id:Buffer.from([127])}],['UUID-high-bit',-1606,{id:Buffer.from([128])}],
  ['latitude-overrange',-1609,{lat:900000001}],['INT32-MIN-coordinate',-1609,{lat:-2147483648}],['longitude-overrange',-1609,{lon:-1800000001}],
  ['one-byte-short-capacity',-1610,{cap:81}],['null-LPV',-1600,{sourcePointer:0,early:true}],['null-policy',-1600,{policyPointer:0,early:true}],['null-output',-1600,{outPointer:0,early:true}],['null-written',-1600,{writtenPointer:0,early:true}],
  ['LPV-wrap',-1601,{sourcePointer:0xfffffff0,early:true}],['policy-wrap',-1601,{policyPointer:0xfffffff0,early:true}],['output-wrap',-1601,{outPointer:0xfffffff0,early:true}],['written-wrap',-1601,{writtenPointer:0xfffffffe,early:true}],
  ['unaligned-policy',-1602,{policyPointer:P+1,early:true}],['unaligned-written',-1602,{writtenPointer:W+1,early:true}],['LPV-long25',-1605,{lpvBytes:25,early:true}],['LPV-short23',-1605,{lpvBytes:23,early:true}],
  ['whole-output-tail-LPV-alias',-1603,{join:'lpv-tail',early:true}],['whole-output-tail-policy-alias',-1603,{join:'policy-tail',early:true}],['whole-output-tail-UUID-alias',-1603,{join:'uuid-tail',noUUID:true}],
  ['written-alias-output-tail',-1603,{writtenPointer:O+255,early:true}],['written-alias-LPV',-1603,{writtenPointer:L+3,early:true}],
  ['UUID-wrap',-1601,{uuidPointer:0xffffffff,noUUID:true}],['null-UUID',-1600,{uuidPointer:0,noUUID:true}],['LPV-budget',-1604,{lpvBytes:65536,early:true}],['output-budget',-1604,{cap:65536,early:true}]
 ])modelCase(name,code,q);
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Source retained '+p);
 for(const[p,h]of Object.entries(preserved))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Frozen decoder retained '+p);
 const report={ok:true,work_milestone:'3.351',created_utc:new Date().toISOString(),component:'explicit caller-policy GNv1 LPV to OTv2 RawFormatter JSON point, no report batch or transport',source_sha256:sourceHashes,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,PPC_policy_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,observer_assertions:assertions,production_cases:rows,production_model_steps:rows.reduce((n,r)=>n+r.call.steps,0),production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},preserved_sources:preserved,preservation_reference:{path:oldReportPath,sha256:sha256(oldReportBytes)},target_primary_source:{repository:'https://github.com/opentraffic/reporter',commit:'dabab9f9798d1f8a614e2853f87c3b7a0b79207a',url:'https://github.com/opentraffic/reporter/blob/dabab9f9798d1f8a614e2853f87c3b7a0b79207a/src/main/java/io/opentraffic/reporter/Formatter.java#L97-L124',blob_sha1:'6428dc585f8ae124f483263dc37dc63ca66a6084',source_sha256:'aa740db9a1c1482dbbbe3086e941b6d0791fbc0f423ef8ee3c49155dc5111e97',required_RawFormatter_configuration:'@json@uuid@lat@lon@time@accuracy',native_upstream_Java_executed:false,target_float32_precision_limit:true},commands,host_services_or_return_presets:false,old_suites_reexecuted:false,old_sources_changed:false,embedded_vendor_or_public_capture_bytes:false,original_CPU_instructions_executed:0,hardware_access:false,MMIO_access:false,network_access:false,limits:['Format serializer only: all position/ID/Unixseconds/accuracy availability is explicitly asserted by caller mask15, not inferred from GN fields.','Restricted UUID ASCII1..128, no escaping/RFCUUID/vehicle or AP identity assertion. Coordinates remain own explicitly declared WGS84 inputs, bounded before exact7decimal formatting.','TST/PAI/GNaddress/speed/heading never replace caller Unixseconds/accuracy/sourceUUID. No time unwrap, authentication, freshness, mapmatching or RF claim.','Exact JSON object bytes, no NUL/LF or /report batch. Upstream RawFormatter stores coordinates as float32; seven decimals do not promise downstream precision.','All errors preserve whole outcapacity and written4; success commits exact bytes then written, tail unchanged. This is not atomic publication or proof of ownership/liveness.','PPC software model plus own Windows native C tests and Node JSON.parse do not establish actual upstream Java execution, server acceptance or delivery.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,C_checks:checks,production_cases:rows.length,observer_assertions:assertions,production_model_steps:report.production_model_steps,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
