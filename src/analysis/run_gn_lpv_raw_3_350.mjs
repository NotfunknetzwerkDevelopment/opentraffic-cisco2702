/* Neuer begrenzter Raw-LPV-C-Build und echte Produktionsaufrufe. Nur eigene
 * synthetische Bytes, kein Capture-/Cisco-/Hardware- oder Reportertransport. */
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
if(!within(path.join(ROOT,'build/gn-lpv-raw-3.350'),out)||fs.existsSync(out))throw Error('Neuer Unterordner in build/gn-lpv-raw-3.350 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physicalRoot=fs.realpathSync(ROOT),physicalParent=fs.realpathSync(parent);
if(physicalParent!==physicalRoot&&!within(physicalRoot,physicalParent))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/its/notfunk_gn_lpv_raw.c','src/its/test_gn_lpv_raw.c'];
const tracked=[...units,'src/its/notfunk_gn_lpv_raw.h','src/analysis/run_gn_lpv_raw_3_350.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const priorPath='evidence/mpdu-rx-pdu-ingress-final.3.348.json',priorBytes=fs.readFileSync(path.join(ROOT,priorPath)),prior=JSON.parse(priorBytes);
if(sha256(priorBytes)!=='4c6c637aff5c67f561fb9db4426bfb63ceb4c725be36c65342e6718a650d40e4')throw Error('Gefrorener348-Beleg');
const oldFiles=['src/rx/notfunk_mpdu_rx_pdu_ingress.c','src/rx/notfunk_mpdu_rx_pdu_ingress.h','src/rx/notfunk_mpdu_ingress.c','src/rx/notfunk_mpdu_ingress.h','src/its/notfunk_gn_rx_pdu.c','src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_gn_shb.c','src/its/notfunk_gn_shb.h','src/its/notfunk_its_pdu_header.c','src/its/notfunk_its_pdu_header.h'];
for(const p of oldFiles)if(sha256(fs.readFileSync(path.join(ROOT,p)))!==prior.source_sha256[p])throw Error('Alter Parser geaendert '+p);
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of [...units,'src/its/notfunk_gn_lpv_raw.h','src/analysis/run_gn_lpv_raw_3_350.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];const relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_gn_lpv_raw_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'lpv-test.exe'),countExe=path.join(out,'lpv-count.exe'),exitExe=path.join(out,'lpv-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const file=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',file]);objects.push(file);}
 const ld=path.join(out,'lpv.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_gn_lpv_raw_test_abi)) KEEP(*(.text.nf_gn_lpv_raw_decode)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'lpv-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_lpv_raw_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,32,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_gn_lpv_raw_selftest'),[0x45000000],2000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_gn_lpv_raw_test_abi'),[0x45000000]),abi=Array.from({length:6},(_,i)=>tm.read32(0x45000000+4*i));check(JSON.stringify(abi)===JSON.stringify([44,4,28,32,36,40]),'Actual PPC ABI');
 const production=path.join(out,'lpv-production.elf'),windowsObject=path.join(out,'lpv-production.windows.o');run(zig,['build-exe',objects[0],'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_gn_lpv_raw_decode','-T',ld,'-femit-bin='+production]);run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production))),object=readPPCBuild(objects[0],sha256(fs.readFileSync(objects[0]))),entry=elf.symbols.get('nf_gn_lpv_raw_decode');
 check(entry===0x40000000&&elf.undefinedSymbols.length===0&&object.undefinedSymbols.length===0,'Standalone production entry/no unresolved functions');check(!elf.symbols.has('nf_gn_lpv_raw_selftest')&&!elf.symbols.has('nf_gn_lpv_raw_test_abi')&&elf.sections.every(s=>!(s.flags&1)),'Production has no test/fixture/writable state');
 const rows=[],G=0x45001001,O=0x46002000;
 function modelCase(name,expected,q={}){
  const data=Buffer.alloc(24);const hi=q.hi??0xfedcba98,lo=q.lo??0x76543210,tst=q.tst??0xdeadbeef,lat=q.lat??-900000000,lon=q.lon??1800000000,sw=q.speed??0xc000,heading=q.heading??3599;
  [hi,lo,tst,lat,lon].forEach((v,i)=>data.writeUInt32BE(v>>>0,i*4));data.writeUInt16BE(sw,20);data.writeUInt16BE(heading,22);
  const n=q.bytes??24,cap=q.cap??64,source=q.join==='tail'?O+48:q.join==='actual'?O+8:q.join==='adjacent'?O+64:G;
  const mm=ownModelMemory(elf),sourceReserve=n>24&&n<=65536?n:24,outputReserve=cap<=65536?Math.max(44,cap):64;
  if(q.join){const extent=Math.max(outputReserve,source-O+24);const both=Buffer.alloc(extent+32,0xa5);data.copy(both,16+source-O);mm.map('own-joined-input-output',O-16,both.length,'rw',both);}
  else{const input=Buffer.alloc(sourceReserve+32,0x69);data.copy(input,16);mm.map('own-full-input-and-guards',G-16,input.length,'r',input);mm.map('own-full-output-and-guards',O-16,outputReserve+32,'rw',Buffer.alloc(outputReserve+32,0xa5));}
  const before=mm.regions.map(r=>({region:r,bytes:Buffer.from(r.bytes)})),events=[],reads=[],stores=[],outputReads=[],methods={};let active=true;
  for(const[method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[method]=mm[method];mm[method]=function(a,...rest){const v=methods[method].call(this,a,...rest);if(active){events.push({op:write?'w':'r',address:a>>>0,width,value:(write?rest[0]:v)>>>0});if(a>=source&&a<source+sourceReserve&&!write)reads.push({offset:a-source,width});if(a>=O&&a<O+outputReserve){if(write)stores.push({offset:a-O,width,value:rest[0]>>>0});else outputReads.push({offset:a-O,width});}}return v;};}
  const c=new PPC32(mm),SP=0x4400ff00,RET=0x0a003500,kept=[2,...Array.from({length:19},(_,i)=>i+13)];kept.forEach(i=>c.r[i]=(0xad000000+i*0x10003)>>>0);const saved=kept.map(i=>c.r[i]);c.r[1]=SP;c.pc=entry;c.lr=RET;c.cr=0x5ac396a5;const oldCR=c.cr;
  const args=[q.profile??1,q.sourcePointer??source,n,q.outPointer??O,cap];args.forEach((v,i)=>c.r[3+i]=v);const trace=[];
  while(c.pc!==RET){if(c.steps>=5000)throw Error(name+' production budget');trace.push(c.pc);c.step();}active=false;Object.assign(mm,methods);
  const call={result:c.r[3]|0,steps:c.steps,SP_restored:c.r[1]===SP,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:mm.misalignedCount,observed_SP_drop:SP-c.minimumSP};
  check(call.result===expected,name+' return');check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(oldCR&0x00fff000)&&!mm.misalignedCount&&c.services.size===0,name+' ABI/alignment/no services');
  const speedRaw=sw&0x7fff,speedSigned=Number(BigInt.asIntN(15,BigInt(speedRaw)));
  const flags=q.flags??0,words=[hi,lo,tst,lat>>>0,lon>>>0,sw>>>15,speedRaw,speedSigned>>>0,heading,flags,0];
  if(expected===0){check(reads.length===24&&reads.every(r=>r.width===1)&&JSON.stringify(reads.map(r=>r.offset).sort((a,b)=>a-b))===JSON.stringify(Array.from({length:24},(_,i)=>i)),name+' exactly24 byte reads, no padding read');check(stores.length===11&&new Set(stores.map(s=>s.offset)).size===11&&stores.every(s=>s.width===4&&s.offset%4===0&&s.offset<44&&s.value===(words[s.offset/4]>>>0)),name+' all11 output words');}
  else check(reads.length===0&&stores.length===0,name+' preflight before every input read/output store');
  check(outputReads.length===0,name+' no reads of previous output');
  for(const b of before){const got=Buffer.from(b.region.bytes);if(b.region.name==='synthetic-stack'){check(got.subarray(0,c.minimumSP-b.region.base).equals(b.bytes.subarray(0,c.minimumSP-b.region.base))&&got.subarray(SP+8-b.region.base).equals(b.bytes.subarray(SP+8-b.region.base)),name+' whole stack guards');continue;}const want=Buffer.from(b.bytes);if(expected===0&&O>=b.region.base&&O<b.region.end)words.forEach((v,i)=>want.writeUInt32BE(v>>>0,O-b.region.base+4*i));check(got.equals(want),name+' entire region '+b.region.name);}
  check(events.filter(e=>e.op==='w').every(e=>(e.address>=c.minimumSP&&e.address+e.width<=SP+8)||(expected===0&&e.address>=O&&e.address+e.width<=O+44)),name+' only stack/linkage and successful result stores');
  rows.push({name,expected,call,arguments:args,input_bytes:n,output_capacity:cap,raw_fields:{gn_addr_hi:hi,gn_addr_lo:lo,tst_mod32:tst,latitude_signed:lat,longitude_signed:lon,speed_word:sw,heading},expected_words:expected===0?words:null,reads,output_reads:outputReads,output_stores:stores,whole_memory_oracles:true,events,instruction_trace:trace});
 }
 modelCase('unaligned-raw-base',0);modelCase('all-zero-is-not-a-wire-unavailable-marker',0,{hi:0,lo:0,tst:0,lat:0,lon:0,speed:0,heading:0});
 modelCase('signed15-positive-limit',0,{speed:0x3fff});modelCase('signed15-negative-limit-PAI0',0,{speed:0x4000});modelCase('signed15-minus1-PAI0',0,{speed:0x7fff});
 modelCase('all-FF-raw-negative1-not-sentinel',0,{hi:0xffffffff,lo:0xffffffff,tst:0xffffffff,lat:-1,lon:-1,speed:0xffff,heading:65535,flags:4});
 modelCase('opposite-geographic-endpoints',0,{lat:900000000,lon:-1800000000,speed:0xbfff});
 modelCase('outside-geography-and-heading3600',0,{lat:-900000001,lon:1800000001,heading:3600,flags:7});
 modelCase('signed32-extrema-preserved',0,{lat:-2147483648,lon:2147483647,flags:3});
 modelCase('CDD-shaped-values-are-not-normalized',0,{lat:900000001,lon:1800000001,heading:3601,flags:7});
 modelCase('full-output-end-adjacent-input',0,{join:'adjacent'});
 for(const[name,expected,q]of [
  ['null-input',-1500,{sourcePointer:0}],['null-output',-1500,{outPointer:0}],
  ['short23',-1507,{bytes:23}],['long25',-1507,{bytes:25}],
  ['unknown-profile-before-length',-1506,{profile:0,bytes:23}],['capacity-before-profile',-1505,{profile:0,cap:43}],
  ['input-wrap',-1501,{sourcePointer:0xfffffff0}],['output-wrap',-1501,{outPointer:0xfffffff0}],
  ['output-unaligned',-1502,{outPointer:O+1}],['input-budget',-1504,{bytes:65536}],['output-budget',-1504,{cap:65536}],
  ['actual-view-alias',-1503,{join:'actual'}],['whole-output-tail-alias',-1503,{join:'tail'}]
 ])modelCase(name,expected,q);
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Source retained '+p);
 for(const p of oldFiles)check(sha256(fs.readFileSync(path.join(ROOT,p)))===prior.source_sha256[p],'Old decoder retained '+p);
 const report={ok:true,work_milestone:'3.350',created_utc:new Date().toISOString(),component:'standalone raw GNv1 LPV24 field decoder, no Reporter policy or transport',source_sha256:sourceHashes,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,PPC_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,observer_assertions:assertions,production_cases:rows,production_model_steps:rows.reduce((n,r)=>n+r.call.steps,0),production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_PPC_object:{path:relative(objects[0]),sha256:object.sha256,undefined_symbols:object.undefinedSymbols},production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},preserved_parser_sources:Object.fromEntries(oldFiles.map(p=>[p,prior.source_sha256[p]])),preservation_reference:{path:priorPath,sha256:sha256(priorBytes)},primary_definition:{url:'https://www.etsi.org/deliver/etsi_en/302600_302699/3026360401/01.04.01_60/en_3026360401v010401p.pdf',version:'EN302636-4-1 V1.4.1 (2020-01)',sections:['9.5.2/Table2','8.2.3'],raw_mapping_independently_cross_checked:true,wire_sentinel_mapping_not_assumed:true},commands,host_services_or_return_presets:false,old_suites_reexecuted:false,old_sources_changed:false,embedded_vendor_or_public_capture_bytes:false,original_CPU_instructions_executed:0,hardware_access:false,MMIO_access:false,network_access:false,limits:['Explicit profile1, exact24B; parsing success is not GN/GPS/identity/CAM/security/freshness/RF provenance.','All raw bits retained, signed15speed andsigned32coords interpreted portably. Geographical/canonical observations do not reject or normalize data.','Wire-sentinel policy remains unspecified: localEPVzero-init unknown and stationaryzero do not establish a unique wirezero/unavailable marker.','TST remains TAI-ms modulo2^32, no era/UTC/leap-second unwrap. PAI has no accuracy-metres mapping; address has no UUID mapping.','Range/alignment/wholecapacityalias/budget guards do not prove C-object ownership or a livelease. Model invalidpointer controls stop before data reads.','PPC software-model/Windows-native own C checks are not AP hardwareexecution or a Reporter/GPS adapter.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,C_checks:checks,production_cases:rows.length,observer_assertions:assertions,production_model_steps:report.production_model_steps,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
