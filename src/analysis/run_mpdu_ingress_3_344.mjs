/* Real freestanding C composition, including a separately compiled typed C
 * memory-sink callback. All fixtures originate once in test_mpdu_ingress.c. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {parsePcapngFrames} from '../bridge/pcapng_frames.mjs';
import {PcapngStream} from '../bridge/pcapng_stream.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),options={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||options[k])throw Error('--zig PFAD --out NEUER_ORDNER');options[k]=v;}
if(process.platform!=='win32'||!options['--zig']||!options['--out'])throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']);
if(!within(path.join(ROOT,'build/mpdu-ingress-3.344'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/mpdu-ingress-3.344 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Physischer Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const productionSources=['src/rx/notfunk_mpdu_ingress.c','src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb.c','src/export/notfunk_pcapng.c','src/export/notfunk_stream_sink.c'];
const testSource='src/rx/test_mpdu_ingress.c',sources=[...productionSources,testSource];
const tracked=[...sources,'src/rx/notfunk_mpdu_ingress.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.h','src/export/notfunk_pcapng.h','src/export/notfunk_stream_sink.h','src/analysis/run_mpdu_ingress_3_344.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs','src/bridge/pcapng_frames.mjs','src/bridge/pcapng_stream.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'fixtures'));
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of ['src/rx/notfunk_mpdu_ingress.c','src/rx/notfunk_mpdu_ingress.h',testSource,'src/analysis/run_mpdu_ingress_3_344.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const rel=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const zero=b=>Buffer.from(b).every(v=>v===0);
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/rx'),'-I',path.join(ROOT,'src/its'),'-I',path.join(ROOT,'src/export')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_mpdu_ingress_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'ingress-test.exe'),countExe=path.join(out,'ingress-count.exe'),exitExe=path.join(out,'ingress-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<sources.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[i]),'-o',f]);objects.push(f);}
 const ld=path.join(out,'ingress.ld'),helperLd=path.join(out,'callback.ld');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_mpdu_ingress_run)) KEEP(*(.text.nf_mpdu_ingress_test_fixture)) KEEP(*(.text.nf_mpdu_ingress_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 fs.writeFileSync(helperLd,'SECTIONS { . = 0x41000000; .text : { *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const link=(obj,entry,script,target)=>run(zig,['build-exe',...obj,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry='+entry,'-T',script,'-femit-bin='+target]);
 const testPath=path.join(out,'ingress-test.elf'),prodPath=path.join(out,'ingress-production.elf'),helperPath=path.join(out,'capture-callback.elf');
 link(objects,'nf_mpdu_ingress_selftest',ld,testPath);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('test-query',0x45000000,0x3000,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_mpdu_ingress_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_mpdu_ingress_test_abi'),[0x45000000]),abi=Array.from({length:10},(_,i)=>tm.read32(0x45000000+4*i));
 check(JSON.stringify(abi)===JSON.stringify([36,4,20,28,32,112,4,12,8,524]),'Input/result/sink/capture PPC ABI');
 link(objects.slice(0,productionSources.length),'nf_mpdu_ingress_run',ld,prodPath);
 link([objects.at(-1)],'nf_mpdu_ingress_capture_byte',helperLd,helperPath);
 const prod=readPPCBuild(prodPath,sha256(fs.readFileSync(prodPath))),helper=readPPCBuild(helperPath,sha256(fs.readFileSync(helperPath)));
 check(!prod.undefinedSymbols.length&&!helper.undefinedSymbols.length,'Complete production and callback have no unresolved symbols');
 check(!prod.symbols.has('nf_mpdu_ingress_selftest')&&!prod.symbols.has('nf_mpdu_ingress_capture_byte')&&!prod.symbols.has('nf_mpdu_ingress_test_fixture'),'Production excludes callback/fixtures/tests');
 check(helper.symbols.has('nf_mpdu_ingress_capture_byte')&&!helper.symbols.has('nf_mpdu_ingress_run')&&!helper.symbols.has('nf_mpdu_ingress_selftest'),'Callback ELF only owns typed test sink');
 const nativeObj=path.join(out,'ingress-production.windows.o');run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,productionSources[0]),'-o',nativeObj]);
 const fixtureInputs=[];
 for(let index=0;index<3;index++){
  const call=invokeOwn(tm,test.symbols.get('nf_mpdu_ingress_test_fixture'),[index,0x45001000,96,0x45002000],100000),format=tm.read32(0x45002000),bytes=Buffer.from(tm.readBytes(0x45001000,call.result));
  check(call.result===(index===1?78:82)&&format===(index===1?2:1),'Single C fixture source '+index);
  fixtureInputs.push({bytes,format,expectedLink:[0,-203,-206][index],expectedGN:[0,1,1][index],fixture_generator_call:call});
 }
 const I=0x45000020,M=0x46000011,R=0x47000011,O=0x48000020,S=0x49000020,C=0x4a000020,rows=[],fixtureRows=[];
 function modelCase(name,expected,{fixture=fixtureInputs[0],failAt=0xffffffff,analysis=1,expectedLink=fixture.expectedLink,expectedGN=fixture.expectedGN,changes={},save=false}={}){
  const mm=ownModelMemory(prod);helper.sections.forEach((s,i)=>mm.map('own-typed-C-callback-'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
  const mpdu=Buffer.alloc(96,0x63);fixture.bytes.copy(mpdu);
  const record=Buffer.alloc(264,0xa5),result=Buffer.alloc(160,0xa5),context=Buffer.alloc(524,0x63),request=Buffer.alloc(36),sink=Buffer.alloc(12);
  context.writeUInt32BE(0);context.writeUInt32BE(0,4);context.writeUInt32BE(failAt>>>0,8);
  const input=[M,96,fixture.bytes.length,fixture.format,analysis,R,256,S,256];
  for(const[k,v]of Object.entries(changes)){const index={mpdu:0,mpdu_capacity:1,mpdu_bytes:2,input_format:3,analysis_enabled:4,record:5,record_capacity:6,sink:7,byte_budget:8}[k];if(index!==undefined)input[index]=v;}
  input.forEach((v,i)=>request.writeUInt32BE(v>>>0,i*4));
  [changes.callback??helper.symbols.get('nf_mpdu_ingress_capture_byte'),changes.context??C,changes.context_bytes??524].forEach((v,i)=>sink.writeUInt32BE(v>>>0,i*4));
  mm.map('immutable-request',I,36,'r',request);mm.map('immutable-MPDU-and-capacity-tail',M,96,'r',mpdu);mm.map('immutable-sink-descriptor',S,12,'r',sink);
  mm.map('record-whole-capacity-with-guards',R-4,264,'rw',record);mm.map('result-whole-capacity-with-guards',O-4,160,'rw',result);mm.map('mutable-capture-context',C,524,'rw',context);
  const before=mm.regions.map(region=>({region,bytes:Buffer.from(region.bytes)}));
  const events=[],methods={};for(const[method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[method]=mm[method];mm[method]=function(a,...rest){if(a>=M&&a<M+96||a>=R-4&&a<R+260||a>=O-4&&a<O+156||a>=C&&a<C+524)events.push({op:write?'w':'r',address:a,width});return methods[method].call(this,a,...rest);};}
  const call=invokeOwn(mm,prod.symbols.get('nf_mpdu_ingress_run'),[changes.request_pointer??I,changes.result_pointer??O,changes.result_capacity??152],2000000);Object.assign(mm,methods);
  check(call.result===expected,name+' main return');
  check(before.filter(x=>!['record-whole-capacity-with-guards','result-whole-capacity-with-guards','mutable-capture-context','synthetic-stack'].includes(x.region.name)).every(x=>same(x.region.bytes,x.bytes)),name+' entire immutable inputs/helper/ELF bytes unchanged');
  const actualRecord=Buffer.from(mm.readBytes(R-4,264)),actualResult=Buffer.from(mm.readBytes(O-4,160)),actualContext=Buffer.from(mm.readBytes(C,524));
  const used=actualContext.readUInt32BE(0),attempts=actualContext.readUInt32BE(4),captured=actualContext.subarray(12,12+Math.min(used,512));
  const recordWrites=events.filter(e=>e.op==='w'&&e.address>=R-4&&e.address<R+260),resultWrites=events.filter(e=>e.op==='w'&&e.address>=O-4&&e.address<O+156);
  let recordBytes=0,sentBytes=0,linkResult=null,gnResult=null;
  if(expected===0||expected===-704){
   recordBytes=actualResult.readUInt32BE(4);sentBytes=actualResult.readUInt32BE(8);linkResult=actualResult.readInt32BE(12);gnResult=actualResult.readInt32BE(16);
   const required=76+Math.ceil(fixture.bytes.length/4)*4,expectedSent=expected===0?required:failAt;
   check(recordBytes===required&&sentBytes===expectedSent&&used===expectedSent&&attempts===expectedSent+(expected===-704?1:0),name+' full prepared record/confirmed callback prefix');
   check(linkResult===expectedLink&&gnResult===expectedGN,name+' independent link/GN expectations do not filter export');
   check(recordWrites.length===required&&recordWrites.every((e,i)=>e.width===1&&e.address===R+i),name+' complete record byte stores only');
   check(resultWrites.length===28&&resultWrites.every(e=>e.width===4&&e.address>=O&&e.address<O+112),name+' result committed even on sink failure');
   check(actualRecord.subarray(4,4+expectedSent).equals(captured)&&actualRecord.subarray(76,76+fixture.bytes.length).equals(fixture.bytes),name+' actual C callback prefix/raw MPDU exact');
   check(actualRecord.readUInt32LE(44)===fixture.bytes.length&&actualRecord[52]===(fixture.format===1?32:0),name+' exact SnapLen/FCS enum mapping');
   check(actualRecord.subarray(0,4).equals(record.subarray(0,4))&&actualRecord.subarray(4+required).equals(record.subarray(4+required))&&actualResult.subarray(0,4).equals(result.subarray(0,4))&&actualResult.subarray(116).equals(result.subarray(116)),name+' whole record/result tails and guards');
   check(actualContext.subarray(12+used).equals(context.subarray(12+used)),name+' callback capture tail untouched');
   if(expectedLink!==0)check(zero(actualResult.subarray(20,52)),name+' Link view zero on Error/NotRun');
   if(expectedGN!==0)check(zero(actualResult.subarray(52,116)),name+' GN view zero on Error/NotRun');
   if(expected===0){const parsed=parsePcapngFrames(Buffer.from(captured));check(parsed.length===1&&parsed[0].mpdu.equals(fixture.bytes)&&parsed[0].fcs_bits_declared===(fixture.format===1?32:0),name+' unchanged host reader accepts actual callback bytes');}
   if(save){const file=path.join(out,'fixtures',name+'.pcapng');fs.writeFileSync(file,captured,{flag:'wx'});fixtureRows.push({name,path:rel(file),mpdu_hex:fixture.bytes.toString('hex'),input_format:fixture.format,expected_link_status:expectedLink,expected_gn_status:expectedGN,record_bytes:recordBytes,sent_bytes:sentBytes,complete:expected===0,return_code:expected,sha256:sha256(captured),callback_attempts:attempts});}
  }else{
   check(recordWrites.length===0&&resultWrites.length===0&&actualRecord.equals(record)&&actualResult.equals(result)&&actualContext.equals(context),name+' preflight preserves every mutable byte and starts no callback');
   check(events.filter(e=>e.op==='r'&&e.address>=M&&e.address<M+96).length===0,name+' preflight precedes MPDU byte analysis/copy');
  }
  check(!events.some(e=>e.op==='w'&&e.address>=M&&e.address<M+96),name+' no MPDU mutation');
  rows.push({name,expected,call,mpdu_bytes:fixture.bytes.length,input_format:fixture.format,analysis_enabled:analysis,changes,record_bytes:recordBytes,sent_bytes:sentBytes,link_result:linkResult,gn_result:gnResult,callback_attempts:attempts,actual_callback_bytes:used,record_writes:recordWrites.length,result_writes:resultWrites.length,events});
  return {captured:Buffer.from(captured),prepared:actualRecord.subarray(4,4+recordBytes)};
 }
 const complete=[];for(const[name,i]of [['good-unsecured-ITS',0],['protected-opaque',1],['bad-FCS',2]])complete.push(modelCase(name,0,{fixture:fixtureInputs[i],save:true}).captured);
 const partial=modelCase('sink-partial',-704,{failAt:79,save:true});
 modelCase('analysis-disabled',0,{analysis:0,expectedLink:1,expectedGN:1});
 modelCase('Link-OK-empty-GN-exported',0,{fixture:{...fixtureInputs[0],bytes:fixtureInputs[0].bytes.subarray(0,32),format:2,expectedLink:0,expectedGN:-301}});
 const negatives=[
  ['null-request',-1100,{request_pointer:0}],['null-result',-1100,{result_pointer:0}],['request-endwrap',-1101,{request_pointer:0xfffffff0}],['result-endwrap',-1101,{result_pointer:0xfffffff0}],
  ['request-unaligned',-1102,{request_pointer:I+1}],['result-unaligned',-1102,{result_pointer:O+1}],['request-result-alias',-1103,{result_pointer:I}],
  ['null-MPDU',-1100,{mpdu:0}],['null-record',-1100,{record:0}],['null-sink',-1100,{sink:0}],['sink-unaligned',-1102,{sink:S+1}],['MPDU-endwrap',-1101,{mpdu:0xfffffff0}],
  ['zero-MPDU-capacity',-1104,{mpdu_capacity:0}],['zero-bytes',-1105,{mpdu_bytes:0}],['bytes-exceed-capacity',-1105,{mpdu_bytes:97}],['FCS-less-than-four',-1105,{mpdu_bytes:3}],
  ['bad-format',-1107,{input_format:0}],['bad-analysis-flag',-1107,{analysis_enabled:2}],['short-record',-1106,{record_capacity:159}],['short-result',-1106,{result_capacity:111}],['short-budget',-1104,{byte_budget:159}],['over-budget',-1104,{byte_budget:1048577}],
  ['null-callback',-1100,{callback:0}],['context-null-with-size',-1100,{context:0}],['context-size-zero',-1100,{context_bytes:0}],['context-endwrap',-1101,{context:0xfffffff0}],
  ['record-MPDU-capacity-tail-alias',-1103,{record:M+95,record_capacity:1}],['result-MPDU-capacity-tail-alias',-1103,{mpdu:O+151,mpdu_capacity:1,mpdu_bytes:1}],
  ['record-result-tail-alias',-1103,{record:O+151,record_capacity:1}],['context-record-tail-alias',-1103,{context:R+255,context_bytes:1}],['context-result-tail-alias',-1103,{context:O+151,context_bytes:1}],
  ['context-MPDU-capacity-tail-alias',-1103,{context:M+95,context_bytes:1}],['context-request-tail-alias',-1103,{context:I+35,context_bytes:1}],['context-sink-tail-alias',-1103,{context:S+11,context_bytes:1}]
 ];for(const[name,status,changes]of negatives)modelCase(name,status,{changes});
 const concatenated=Buffer.concat(complete),seen=[];const stream=new PcapngStream(f=>seen.push(f),1000);
 for(let at=0;at<concatenated.length;at+=7)stream.push(concatenated.subarray(at,at+7));stream.finish();
 check(seen.length===3&&seen.every((f,i)=>f.section_index===i&&f.mpdu.equals(fixtureInputs[i].bytes)&&f.fcs_bits_declared===(fixtureInputs[i].format===1?32:0)),'Repeated actual C sections preserve all raw/Protected/bad-FCS data');
 let partialError;const broken=new PcapngStream(()=>{},1000);try{broken.push(partial.captured);broken.finish();}catch(e){partialError=e.code;}
 check(partialError==='truncated_block','Actual callback prefix fails as incomplete SPB, no repair/retry');
 const index={production_ELF_sha256:prod.sha256,fixtures:fixtureRows},indexPath=path.join(out,'fixtures/index.json');fs.writeFileSync(indexPath,JSON.stringify(index,null,2)+'\n',{flag:'wx'});
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Sources unchanged '+p);
 const report={ok:true,work_milestone:'3.344',created_utc:new Date().toISOString(),component:'native bounded full-MPDU analysis/PCAPNG/typed-stream composition',source_sha256:sourceHashes,compiler_sha256:compilerSHA,C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:rel(prodPath),sha256:prod.sha256,bytes:prod.bytes,symbols:Object.fromEntries(prod.symbols),undefined_symbols:prod.undefinedSymbols},test_callback_ELF:{path:rel(helperPath),sha256:helper.sha256,bytes:helper.bytes,symbol:'nf_mpdu_ingress_capture_byte',entry:helper.symbols.get('nf_mpdu_ingress_capture_byte'),context_layout:{bytes:524,used_BE32:0,attempts_BE32:4,fail_at_BE32:8,captured_bytes:12,capture_capacity:512},undefined_symbols:helper.undefinedSymbols},test_ELF:{path:rel(testPath),sha256:test.sha256,bytes:test.bytes},production_Windows_object:{path:rel(nativeObj),sha256:sha256(fs.readFileSync(nativeObj))},single_fixture_source:{path:testSource,generator_symbol:'nf_mpdu_ingress_test_fixture',calls:fixtureInputs.map(f=>f.fixture_generator_call)},production_cases:rows,production_model_steps:rows.reduce((n,r)=>n+r.call.steps,0),fixtures_index:{path:rel(indexPath),sha256:sha256(fs.readFileSync(indexPath))},fixtures:fixtureRows,repeated_actual_sections:3,partial_callback_prefix_expected_error:partialError,host_services_or_callback_return_presets:false,old_C_suites_reexecuted:false,embedded_vendor_or_public_capture_bytes:false,hardware_provider_linked_or_started:false,hardware_access:false,MMIO_access:false,network_access:false,commands,limits:['The explicit input contract starts with a complete immutable caller-declared MPDU; no CiscoD62/D80 or ARM/Hosttoken reconstruction is present.','Existing narrow Link/GN analysis is optional and never filters raw export; parser errors/NotRun do not become valid GN/CAM/RF claims.','Each call produces one full Section with IDB105/FCS0or32 and SPB, no timestamps. Root transport integration is separate.','The actual typed C test callback only confirms its captured prefix. Failed callback external effects, live delivery and bounded callback latency are not guaranteed.','A midblock sink failure needs caller stream abort/reset; appending a new Section is not a recovery manager.','The production ELF contains own coordinator plus existing own C dependencies, no fixture/test callback/provider. Separate callback ELF is own synthetic test code, not a hardware sink.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,production_ELF:report.production_ELF,callback_ELF:report.test_callback_ELF,fixtures_index:report.fixtures_index,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
