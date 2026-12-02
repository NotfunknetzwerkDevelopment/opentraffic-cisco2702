/* Sechs unveraenderte C-Suites in einem eigenen Offlineprogramm. Kein AP-Image.
 * node run_offline_3_328.mjs --zig PFAD --out NEUER_REPO_ORDNER
 */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';import{spawnSync}from'node:child_process';
import{sha256}from'./verify_preservation_3_301.mjs';import{verifyWork327}from'./verify_preservation_3_328.mjs';
import{readPPCBuild}from'./read_ppc_build_3_310.mjs';import{observeCombined,SUITES}from'./observe_combined_3_328.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),args=process.argv.slice(2),o={};
for(let i=0;i<args.length;i+=2){if(!['--zig','--out'].includes(args[i])||!args[i+1]||o[args[i]])throw Error('--zig PFAD --out NEUER_ORDNER');o[args[i]]=args[i+1];}
if(!o['--zig']||!o['--out']||process.platform!=='win32')throw Error('Windows sowie --zig/--out erforderlich');
const zig=fs.realpathSync(o['--zig']),out=path.resolve(o['--out']),rel=path.relative(root,out);if(!rel||rel.startsWith('..')||path.isAbsolute(rel)||fs.existsSync(out))throw Error('Neuer Ausgabeordner im Repository erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);const physical=path.relative(fs.realpathSync(root),fs.realpathSync(parent));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabe ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const preservation=verifyWork327(root);fs.mkdirSync(out,{recursive:true});const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
const sources=['src/rx/notfunk_rx_snapshot.c','src/rx/test_rx_snapshot.c','src/rx/notfunk_rx_layout.c','src/rx/test_rx_layout.c','src/its/notfunk_its_g5.c','src/its/test_its_g5.c','src/its/notfunk_gn_shb.c','src/its/test_gn_shb.c','src/its/notfunk_snapshot_shb.c','src/its/test_snapshot_shb.c','src/its/notfunk_its_pdu_header.c','src/its/test_its_pdu_header.c','src/analysis/combined_offline_selftest_3_328.c'];
const tracked=[...sources,'src/rx/notfunk_rx_snapshot.h','src/rx/notfunk_rx_layout.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.h','src/its/notfunk_snapshot_shb.h','src/its/notfunk_its_pdu_header.h','src/analysis/native_offline_entry.c','src/analysis/ppc32_integer_model.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/observe_combined_3_328.mjs','src/analysis/verify_preservation_3_328.mjs','src/analysis/run_offline_3_328.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]));
function run(exe,argv,expected=0){const r=spawnSync(exe,argv,{cwd:root,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(root,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});
 if(r.error||status!==expected)throw Error('Offlineaufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));return r.stdout.trim();}
try {
 const version=run(zig,['version']);if(version!=='0.13.0')throw Error('Compiler-Version');
 const common=['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(root,'src/rx'),'-I',path.join(root,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_all_offline_selftest',...sources.map(p=>path.join(root,p)),path.join(root,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'all-offline.exe'),countExe=path.join(out,'all-offline-count.exe'),control=path.join(out,'exit-control.exe');run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(countExe,[],21145);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',control]);run(control,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<sources.length;i++){const object=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(root,sources[i]),'-o',object]);objects.push(object);}
 const ld=path.join(out,'all-offline.ld'),elfFile=path.join(out,'all-offline.elf');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_all_offline_results)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_all_offline_selftest','-T',ld,'-femit-bin='+elfFile]);
 const elf=readPPCBuild(elfFile,sha256(fs.readFileSync(elfFile))),observed=observeCombined(elf);
 for(const[p,h]of Object.entries(sourceHashes))if(sha256(fs.readFileSync(path.join(root,p)))!==h)throw Error('Quelle waehrend Build geaendert: '+p);
 const after=verifyWork327(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Erhaltung waehrend Build geaendert');
 const report={ok:true,work_milestone:'3.328',created_utc:new Date().toISOString(),node_version:process.version,compiler_version:version,compiler_sha256:compilerSHA,source_sha256:sourceHashes,hardware_access:false,network_access:false,new_AP_image:false,
  existing_C_checks_per_complete_run:21145,new_independent_C_test_cases_claimed:false,suite_expected_checks:Object.fromEntries(SUITES),native_Windows_result:0,native_count_exit:21145,native_exit_control:17,native_exe_sha256:sha256(fs.readFileSync(exe)),native_count_exe_sha256:sha256(fs.readFileSync(countExe)),native_control_exe_sha256:sha256(fs.readFileSync(control)),
  ELF_sha256:elf.sha256,ELF_bytes:elf.bytes,undefined_symbols:elf.undefinedSymbols,symbols:Object.fromEntries(['nf_all_offline_selftest','nf_all_offline_results',...SUITES.map(([n])=>n)].map(n=>[n,elf.symbols.get(n)])),observation:observed,
  legacy_C_and_PPC_engine_changed:false,native_AP_execution:false,RF_reception_proven:false,preservation:after,commands};
 fs.writeFileSync(path.join(out,'offline-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,existing_C_checks:21145,passes:observed.passes.map(p=>({steps:p.steps,stack_bytes:p.maximum_stack_use,suites:p.observed_suite_calls.length})),ELF_bytes:elf.bytes,ELF_sha256:elf.sha256,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.328',created_utc:new Date().toISOString(),error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
