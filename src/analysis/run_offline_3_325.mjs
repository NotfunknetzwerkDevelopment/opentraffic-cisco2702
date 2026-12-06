/* Nur eigener Offline-Build und Windows-/PPC-Modelltest, kein AP-Image.
 * node run_offline_3_325.mjs --zig PFAD --out NEUER_REPO_ORDNER
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork324} from './verify_preservation_3_325.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {guardItsPduHeader} from './guard_its_pdu_header_3_325.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),args=process.argv.slice(2),options={};
for(let i=0;i<args.length;i+=2){if(!['--zig','--out'].includes(args[i])||!args[i+1]||options[args[i]])throw Error('--zig PFAD --out NEUER_ORDNER');options[args[i]]=args[i+1];}
if(!options['--zig']||!options['--out']||process.platform!=='win32')throw Error('Windows sowie --zig/--out erforderlich');
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']),rel=path.relative(root,out);
if(!rel||rel.startsWith('..')||path.isAbsolute(rel)||fs.existsSync(out))throw Error('Neuer Ausgabeordner im Repository erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physical=path.relative(fs.realpathSync(root),fs.realpathSync(parent));
if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabevorfahr außerhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));
if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Verifizierter Zig0.13.0 erforderlich');
const preservation=verifyWork324(root);fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
const sources=['src/rx/notfunk_rx_snapshot.c','src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb.c',
 'src/its/notfunk_snapshot_shb.c','src/its/notfunk_its_pdu_header.c','src/its/test_its_pdu_header.c'];
const tracked=[...sources,'src/rx/notfunk_rx_snapshot.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.h',
 'src/its/notfunk_snapshot_shb.h','src/its/notfunk_its_pdu_header.h','src/analysis/native_offline_entry.c','src/analysis/ppc32_integer_model.mjs',
 'src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/verify_preservation_3_325.mjs',
 'src/analysis/guard_its_pdu_header_3_325.mjs','src/analysis/run_offline_3_325.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]));
function run(exe,argv,expected=0) {
 const r=spawnSync(exe,argv,{cwd:root,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(root,'$REPO')),
  expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});
 if(r.error||status!==expected)throw Error('Offline-Aufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));
 return r.stdout.trim();
}
try {
 const version=run(zig,['version']);if(version!=='0.13.0')throw Error('Compiler-Version abweichend');
 const common=['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables',
  '-Wall','-Wextra','-Werror','-I',path.join(root,'src/rx'),'-I',path.join(root,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console',
  '-DNF_OFFLINE_TEST=nf_its_pdu_header_selftest',...sources.map(p=>path.join(root,p)),path.join(root,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'its-pdu-header.exe'),countExe=path.join(out,'its-pdu-header-count.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 const exitControl=path.join(out,'exit-control.exe');run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitControl]);run(exitControl,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx',
  '-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding',
  '-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];
 for(let i=0;i<sources.length;i++){const obj=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(root,sources[i]),'-o',obj]);objects.push(obj);}
 const ld=path.join(out,'its-pdu-header.ld'),elfFile=path.join(out,'its-pdu-header.elf');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_its_pdu_header_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) } . = ALIGN(4096); .data : { *(.data*) } .bss : { *(.bss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_its_pdu_header_selftest','-T',ld,'-femit-bin='+elfFile]);
 const elf=readPPCBuild(elfFile,sha256(fs.readFileSync(elfFile))),m=ownModelMemory(elf);m.map('selftest-count',0x45000000,20,'rw');
 const result=invokeOwn(m,elf.symbols.get('nf_its_pdu_header_selftest'),[0x45000000],30000000),checks=m.read32(0x45000000);
 if(result.result!==0||checks!==1215)throw Error('Neuer C-Selbsttest fehlgeschlagen: '+JSON.stringify({result,checks}));
 run(countExe,[],checks);
 const abiResult=invokeOwn(m,elf.symbols.get('nf_its_pdu_header_test_abi'),[0x45000000]),abi=Array.from({length:5},(_,i)=>m.read32(0x45000000+i*4));
 if(abiResult.result!==0||JSON.stringify(abi)!==JSON.stringify([24,4,12,16,20]))throw Error('PPC-Request-/Ergebnislayout abweichend');
 const guarded=guardItsPduHeader(elf);
 for(const[p,h]of Object.entries(sourceHashes))if(sha256(fs.readFileSync(path.join(root,p)))!==h)throw Error('Quelle während Build geändert: '+p);
 const after=verifyWork324(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
 const report={ok:true,work_milestone:'3.325',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,new_AP_image:false,
  node_version:process.version,compiler_version:version,compiler_sha256:compilerSHA,source_sha256:sourceHashes,
  new_C_checks:checks,native_Windows_result:0,native_count_exit:checks,native_exe_sha256:sha256(fs.readFileSync(exe)),
  native_count_exe_sha256:sha256(fs.readFileSync(countExe)),native_exit_control:17,native_exit_control_sha256:sha256(fs.readFileSync(exitControl)),guarded_inputs:guarded,
  ELF_sha256:elf.sha256,ELF_bytes:elf.bytes,undefined_symbols:elf.undefinedSymbols,
  symbols:Object.fromEntries(['nf_its_pdu_header_decode','nf_its_pdu_header_selftest','nf_its_pdu_header_test_abi'].map(n=>[n,elf.symbols.get(n)])),
  C_selftest_model:result,ABI_query_model:abiResult,PPC_layout:abi,Windows_output_bytes:24,explicit_input_profile:1,
  legacy_C_sources_changed:false,PPC_engine_changed:false,historical_C_selftests_reexecuted:false,
  live_lease_or_Cisco_MPDU_binding_proven:false,RF_reception_proven:false,preservation:after,commands};
 fs.writeFileSync(path.join(out,'offline-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_steps:result.steps,ELF_bytes:elf.bytes,ELF_sha256:elf.sha256,hardware:false}));
} catch(e) {
 fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.325',error:e.message,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});
 throw e;
}
