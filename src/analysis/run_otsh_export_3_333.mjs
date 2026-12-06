/* Neuer OTSH-C-Exporter: Windows, PPC-Modell und vorhandener JS-Reader.
 * Kein AP-Image, keine Hardware und kein Netzwerk.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {parseRecord} from './snapshot_record_3_311.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),options={};
for(let i=2;i<process.argv.length;i+=2) {
 const key=process.argv[i],value=process.argv[i+1];
 if(!['--zig','--out'].includes(key)||!value||options[key])throw Error('--zig PFAD --out NEUER_ORDNER');
 options[key]=value;
}
if(!options['--zig']||!options['--out']||process.platform!=='win32')throw Error('Windows und --zig/--out erforderlich');
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']);
const allowed=path.join(ROOT,'build','otsh-export-3.333'),relative=path.relative(allowed,out);
if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative)||fs.existsSync(out))throw Error('Neuer Ordner unter build/otsh-export-3.333 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(parent));
if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabevorfahr ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));
if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const sources=['src/export/notfunk_otsh_export.c','src/export/test_otsh_export.c'];
const tracked=[...sources,'src/export/notfunk_otsh_export.h','src/analysis/run_otsh_export_3_333.mjs',
 'src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs',
 'src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/snapshot_record_3_311.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
function run(exe,argv,expected=0) {
 const r=spawnSync(exe,argv,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true});
 const status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),
  expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});
 if(r.error||status!==expected)throw Error('Offlineaufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));
 return r.stdout.trim();
}
let assertions=0;
function check(value,message){assertions++;if(!value)throw Error(message);}
const bytesEqual=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
try {
 check(run(zig,['version'])==='0.13.0','Compiler-Version');
 const common=['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/export')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console',
  '-DNF_OFFLINE_TEST=nf_otsh_export_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'otsh-export.exe'),countExe=path.join(out,'otsh-export-count.exe'),exitExe=path.join(out,'exit-control.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx',
  '-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding',
  '-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];
 for(let i=0;i<sources.length;i++){
  const object=path.join(out,'unit-'+i+'.o');
  run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[i]),'-o',object]);objects.push(object);
 }
 const ld=path.join(out,'otsh-export.ld'),elfPath=path.join(out,'otsh-export.elf');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_otsh_export_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_otsh_export_selftest','-T',ld,'-femit-bin='+elfPath]);
 const elf=readPPCBuild(elfPath,sha256(fs.readFileSync(elfPath))),m=ownModelMemory(elf);
 m.map('own-selftest-count',0x45000000,16,'rw');
 const selftest=invokeOwn(m,elf.symbols.get('nf_otsh_export_selftest'),[0x45000000],100000000),checks=m.read32(0x45000000);
 check(selftest.result===0,'C-Selbsttest '+JSON.stringify({selftest,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(m,elf.symbols.get('nf_otsh_export_test_abi'),[0x45000000]);
 const abi=Array.from({length:4},(_,i)=>m.read32(0x45000000+4*i));
 check(abiCall.result===0&&JSON.stringify(abi)===JSON.stringify([36,32,24,28]),'PPC-Request-ABI');
 const REQUEST=0x45000000,SOURCE=0x46000001,DEST=0x47000001,WRITTEN=0x48000000;
 function fixture(n=17,format=2,sourceKind=2,change={}) {
  const mem=ownModelMemory(elf),snapshot=Buffer.from(Array.from({length:n},(_,i)=>(13*i+71)&255));
  const request=Buffer.alloc(36);[0x8006,1,format,0xfedcba98,n,sourceKind].forEach((v,i)=>request.writeUInt32BE(v,4*i));
  request.set([0x81,0x32,0x76,0x54,0x91,0x42,0x86,0x64],24);request.writeUInt32BE(change.source??SOURCE,32);
  for(const[at,v]of Object.entries(change.words??{}))request.writeUInt32BE(v,Number(at));
  mem.map('immutable-request',REQUEST,request.length,'r',request);
  mem.map('immutable-snapshot',SOURCE,n,'r',snapshot);
  const destBytes=Buffer.alloc(n+48+64,0xa5);mem.map('exclusive-output-with-guards',DEST-1,destBytes.length,'rw',destBytes);
  const writtenBytes=Buffer.alloc(12,0xa5);mem.map('exclusive-count-with-guards',WRITTEN-4,12,'rw',writtenBytes);
  return {mem,snapshot,request,destBytes,writtenBytes};
 }
 const compatibility=[];
 for(const n of[1,257,65536])for(const format of[1,2])for(const sourceKind of[1,2]){
  const f=fixture(n,format,sourceKind),r=invokeOwn(f.mem,elf.symbols.get('nf_otsh_export_encode'),[REQUEST,DEST,n+48+13,WRITTEN],2000000);
  check(r.result===0&&f.mem.read32(WRITTEN)===n+48,'Frischer Export '+[n,format,sourceKind]);
  const actual=Buffer.from(f.mem.readBytes(DEST,n+48)),parsed=parseRecord(actual);
  check(parsed.format===format&&parsed.cpu_base===0xfedcba98&&parsed.source_kind_declared===(sourceKind===1?'synthetic':'unverified'),'Vorhandener JS-Reader: Metadaten');
  check(bytesEqual(parsed.snapshot,f.snapshot)&&bytesEqual(parsed.before,[0x81,0x32,0x76,0x54])&&bytesEqual(parsed.after,[0x91,0x42,0x86,0x64]),'JS-Reader: echte C-Ausgabebytes');
  check(f.mem.read8(DEST-1)===0xa5&&bytesEqual(f.mem.readBytes(DEST+n+48,63),Buffer.alloc(63,0xa5)),'Erfolg erhaelt Tail und Guards');
  check(f.mem.read32(WRITTEN-4)===0xa5a5a5a5&&f.mem.read32(WRITTEN+4)===0xa5a5a5a5,'Countguards');
  const artifact='ppc-record-'+n+'-'+format+'-'+sourceKind+'.otsh';fs.writeFileSync(path.join(out,artifact),actual,{flag:'wx'});
  compatibility.push({snapshot_bytes:n,input_format:format,source_kind:sourceKind,record_bytes:actual.length,record_sha256:sha256(actual),artifact,model:r});
 }
 const rejected=[];
 const guards=[
  ['short-capacity',{},[REQUEST,DEST,64,WRITTEN],-506],
  ['zero-capacity',{},[REQUEST,DEST,0,WRITTEN],-506],
  ['null-request',{},[0,DEST,100,WRITTEN],-500],
  ['null-destination',{},[REQUEST,0,100,WRITTEN],-500],
  ['null-count',{},[REQUEST,DEST,100,0],-500],
  ['null-snapshot',{source:0},[REQUEST,DEST,100,WRITTEN],-500],
  ['bad-profile',{words:{0:1}},[REQUEST,DEST,100,WRITTEN],-501],
  ['bad-payload-kind',{words:{4:2}},[REQUEST,DEST,100,WRITTEN],-502],
  ['bad-format',{words:{8:3}},[REQUEST,DEST,100,WRITTEN],-503],
  ['bad-source',{words:{20:3}},[REQUEST,DEST,100,WRITTEN],-504],
  ['zero-length',{words:{16:0}},[REQUEST,DEST,100,WRITTEN],-505],
  ['oversize',{words:{16:65537}},[REQUEST,DEST,100,WRITTEN],-505],
  ['wrapped-length',{words:{16:0xffffffff}},[REQUEST,DEST,100,WRITTEN],-505],
  ['request-range',{},[0xfffffff0,DEST,100,WRITTEN],-508],
  ['destination-range',{},[REQUEST,0xfffffff0,100,WRITTEN],-508],
  ['count-range',{},[REQUEST,DEST,100,0xfffffffe],-508],
  ['snapshot-range',{source:0xfffffff0},[REQUEST,DEST,100,WRITTEN],-508],
  ['destination-request',{},[REQUEST,REQUEST,100,WRITTEN],-507],
  ['count-request',{},[REQUEST,DEST,100,REQUEST],-507],
  ['destination-count',{},[REQUEST,DEST,100,DEST+3],-507],
  ['destination-snapshot',{},[REQUEST,SOURCE,100,WRITTEN],-507],
  ['count-snapshot',{},[REQUEST,DEST,100,SOURCE+3],-507],
  ['tail-snapshot',{source:DEST+80},[REQUEST,DEST,100,WRITTEN],-507],
  ['tail-request',{},[REQUEST,REQUEST-80,120,WRITTEN],-507],
  ['tail-count',{},[REQUEST,WRITTEN-80,120,WRITTEN],-507]
 ];
 for(const[name,change,args,status]of guards){
  const f=fixture(17,2,2,change),r=invokeOwn(f.mem,elf.symbols.get('nf_otsh_export_encode'),args,20000);
  check(r.result===status,name+' genauer Status');
  check(bytesEqual(f.mem.readBytes(DEST-1,f.destBytes.length),f.destBytes)&&bytesEqual(f.mem.readBytes(WRITTEN-4,12),f.writtenBytes),name+' alle Ausgaben unveraendert');
  check(bytesEqual(f.mem.readBytes(REQUEST,36),f.request)&&bytesEqual(f.mem.readBytes(SOURCE,17),f.snapshot),name+' alle Eingaben unveraendert');
  rejected.push({name,status,model:r});
 }
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Quellen erhalten: '+p);
 const report={ok:true,work_milestone:'3.333',created_utc:new Date().toISOString(),node_version:process.version,
  compiler_sha256:compilerSHA,source_sha256:sourceHashes,C_checks:checks,observer_assertions:assertions,
  native_Windows_result:0,native_count_exit:checks,native_exit_control:17,native_exe_sha256:sha256(fs.readFileSync(exe)),
  ELF_sha256:elf.sha256,ELF_bytes:elf.bytes,undefined_symbols:elf.undefinedSymbols,PPC_request_layout:abi,
  symbols:Object.fromEntries(['nf_otsh_export_encode','nf_otsh_export_selftest','nf_otsh_export_test_abi'].map(n=>[n,elf.symbols.get(n)])),
  selftest_model:selftest,abi_query_model:abiCall,JS_reader_compatibility:compatibility,guard_cases:rejected,
  old_C_suites_reexecuted:false,hardware_access:false,network_access:false,new_AP_image:false,live_ownership_proven:false,
  metadata_provenance_verified:false,RF_reception_proven:false,commands};
 fs.writeFileSync(path.join(out,'otsh-export-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_steps:selftest.steps,observer_assertions:assertions,compatibility:compatibility.length,guards:rejected.length,ELF_sha256:elf.sha256,hardware:false}));
}catch(e){
 fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.333',error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;
}
