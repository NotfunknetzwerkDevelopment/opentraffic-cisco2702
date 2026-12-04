/* Oeffentlicher neuer357-Nachbau: nur eigene synthetische C-/PPC-Tests.
 * Keine Hardware/Serial/Originalfirmware/WASI/Downloads oder Installation. */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
import crypto from 'node:crypto';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {readPPCBuild}=await import(pathToFileURL(path.join(ROOT,'src/analysis/read_ppc_build_3_310.mjs')));
const {ownModelMemory,invokeOwn}=await import(pathToFileURL(path.join(ROOT,'src/analysis/offline_ppc_calls_3_308.mjs')));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const opt={};for(let i=2;i<process.argv.length;i+=2){if(!['--zig','--out'].includes(process.argv[i])||!process.argv[i+1]||opt[process.argv[i]])throw Error('--zig FILE --out NEWDIR');opt[process.argv[i]]=process.argv[i+1];}
if(!opt['--zig']||!opt['--out']||process.platform!=='win32')throw Error('Windows/--zig/--out required');
for(const value of [opt['--zig'],opt['--out']])if(/\0|^\\\\|^\/\/|^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value)||/^[A-Za-z]:[^\\/]/.test(value)||value.replace(/^[A-Za-z]:/,'').includes(':'))throw Error('local regular paths required; no UNC/device/URI/ADS');
const zig=fs.realpathSync(opt['--zig']),out=path.resolve(opt['--out']);
if(!fs.statSync(zig).isFile())throw Error('compiler must be regular file');
const within=(base,p)=>{let r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)};
if(!within(path.join(ROOT,'build/bootrom-owned-3.357'),out)||fs.existsSync(out))throw Error('new build/bootrom-owned-3.357 subdirectory required');
let p=path.dirname(out);while(!fs.existsSync(p))p=path.dirname(p);if(!within(fs.realpathSync(ROOT),fs.realpathSync(p))&&fs.realpathSync(p)!==fs.realpathSync(ROOT))throw Error('physical output ancestor');
const frozen={
 'src/host/notfunk_radio_fwdl.c':'9a99481e1d4440252cfa744620bbca2a80d6d887f97222d2523f1afa4d22baf2',
 'src/host/notfunk_radio_fwdl.h':'e8d3611b2d1982a82ece75135b3d314c30255f36f01085923bd5cbd8b1c46ffd',
 'src/host/notfunk_radio_context_host.c':'4d91112505edb71fc884997465a67e580ee8ec80db0d194c6ee7f2899985a84d',
 'src/host/notfunk_radio_context_host.S':'114ac6485f77ecc6151f891ff051125419cc77e161713f82034d837272eae960',
 'src/host/notfunk_bootrom_owned_357.h':'71759479470b160a2b97876c54b9c9b2369f70a09665084018a1760deee9b5e8',
 'src/host/notfunk_bootrom_owned_357.c':'99defbee15082d4b5247f84235ea188ece527721c7f19a8da014c12727f27cd7',
 'src/host/notfunk_bootrom_owned_357_ppc.c':'da4c9f5ced52595cc89bd0da5dd5ccc57237ba5eeedab9088efcc00783c64636',
 'src/analysis/read_ppc_build_3_310.mjs':'0d0bd02e90dcaf2220e5432e33c0bf1b72c09a93a380a6c88be804920cdd6c8e',
 'src/analysis/offline_ppc_calls_3_308.mjs':'c68737d07ff20aba29095ecd924b31c8a63e9fc5950e1ce9eb74071e90d728a4',
 'src/analysis/ppc32_integer_model.mjs':'71af950df715d13c6d4ce74cd7da61c967e5aa9e9bb69d1cb1af8b2041013a1d',
 'src/analysis/verify_preservation_3_301.mjs':'2ee9393a21f53f3e45076d927390867c8d643570e61eb355dc2f993987b428cf',
 'src/analysis/native_offline_entry.c':'7a15f7eea6f71060081aa2f4d213e58bea368d232e3bc83253ee73422f8b5267'};
function checkFrozen(){for(const[f,h]of Object.entries(frozen))if(sha(fs.readFileSync(path.join(ROOT,f)))!==h)throw Error('frozen '+f)}
checkFrozen();if(sha(fs.readFileSync(zig))!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Zig pin');
const units=['src/host/notfunk_bootrom_owned_357.c','src/host/notfunk_radio_fwdl.c','src/analysis/test_bootrom_owned_3_357.c'];
const tracked=[...units,'src/host/notfunk_bootrom_owned_357.h','src/host/notfunk_bootrom_owned_357_ppc.c','src/analysis/run_bootrom_owned_3_357.mjs',...Object.keys(frozen),'src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'];
const pins=Object.fromEntries([...new Set(tracked)].map(f=>[f,sha(fs.readFileSync(path.join(ROOT,f)))]));
fs.mkdirSync(out,{recursive:true});const env={...process.env,TEMP:path.join(out,'temp'),TMP:path.join(out,'temp'),ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')};fs.mkdirSync(env.TEMP);
for(const f of tracked.filter(f=>!Object.hasOwn(frozen,f)))fs.writeFileSync(path.join(out,path.basename(f)+'.snapshot'),fs.readFileSync(path.join(ROOT,f)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({exe:path.basename(exe),args:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),status,expected,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error(JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m)};
try{
 check(run(zig,['version'])==='0.13.0','version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/host')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_br357_selftest',...units.map(f=>path.join(ROOT,f)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'own-test.exe'),countExe=path.join(out,'own-count.exe');run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 // Zig0.13 PPC rejects strict-align. Frozen parser is compiled O0 to retain
 // byte helpers without changing its source; new core uses volatile byte IO.
 const objects=[],recipe=[];for(let i=0;i<units.length;i++){
  const parser=units[i]==='src/host/notfunk_radio_fwdl.c';
  const flags=parser?common.map(x=>x==='-O2'?'-O0':x):common;
  check(parser?flags.includes('-O0')&&!flags.includes('-O2'):flags.includes('-O2'),'per-unit mandatory optimization');
  recipe.push({unit:units[i],PPC_optimization:parser?'O0_REQUIRED_FOR_BYTE_ACCESS':'O2'});
  let o=path.join(out,'unit'+i+'.o');run(zig,['cc',...ppc,...flags,'-c',path.join(ROOT,units[i]),'-o',o]);objects.push(o);
 }
 const ld=path.join(out,'test.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_bootrom_owned_357_*)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const link=(objs,entry,target,script=ld)=>run(zig,['build-exe',...objs,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry='+entry,'-T',script,'-femit-bin='+target]);
 const testPath=path.join(out,'own-test.elf');link(objects,'nf_br357_selftest',testPath);
 const test=readPPCBuild(testPath,sha(fs.readFileSync(testPath))),memory=ownModelMemory(test);memory.map('test-count',0x45000000,32,'rw');
 const self=invokeOwn(memory,test.symbols.get('nf_br357_selftest'),[0x45000000],30000000),checks=memory.read32(0x45000000);
 check(self.result===0,'scripted C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const production=path.join(out,'core-production.elf');link(objects.slice(0,2),'nf_bootrom_owned_357_plan',production);
 const core=readPPCBuild(production,sha(fs.readFileSync(production)));check(!core.symbols.has('nf_br357_test')&&!core.symbols.has('image_storage'),'production excludes test');
 const asm=path.join(out,'accessors.o');run(zig,['cc',...ppc,'-c',path.join(ROOT,'src/host/notfunk_radio_context_host.S'),'-o',asm]);
 const adapter=path.join(out,'adapter-active-review.o');run(zig,['cc',...ppc,...common,'-DNF_BOOTROM_357_ENABLE_ACTIVE=1','-c',path.join(ROOT,'src/host/notfunk_bootrom_owned_357_ppc.c'),'-o',adapter]);
 const disabled=path.join(out,'adapter-disabled.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,'src/host/notfunk_bootrom_owned_357_ppc.c'),'-o',disabled]);
 const prodld=path.join(out,'adapter.ld');fs.writeFileSync(prodld,'SECTIONS { . = 0x02003000; .text : { *(.text*) } . = ALIGN(32); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(32); .data : { *(.data*) *(.sdata*) } .bss (NOLOAD) : { *(.bss*) *(.sbss*) *(COMMON) } . = ALIGN(32); __stack_bottom = .; . += 65536; __stack_top = .; ASSERT(. <= 0x02023000, "own128KiB extent") }\n',{flag:'wx'});
 const adapterPath=path.join(out,'adapter-active-review.elf');link([...objects.slice(0,2),adapter,asm],'nf_bootrom_owned_357_ppc_run',adapterPath,prodld);
 const active=readPPCBuild(adapterPath,sha(fs.readFileSync(adapterPath)));check(!active.symbols.has('nf_notfunk_c_entry')&&!active.symbols.has('nf_notfunk_c_main'),'no inherited startup/main');
 const owned=active.symbols.get('owned'),stackEnd=active.symbols.get('__stack_top');check(owned%32===0&&owned>=0x02003000&&stackEnd<=0x02023000,'actual larger context/link extent');
 const disabledPath=path.join(out,'adapter-disabled.elf');link([...objects.slice(0,2),disabled,asm],'nf_bootrom_owned_357_ppc_run',disabledPath,prodld);
 const inert=readPPCBuild(disabledPath,sha(fs.readFileSync(disabledPath))),im=ownModelMemory(inert),blocked=invokeOwn(im,inert.symbols.get('nf_bootrom_owned_357_ppc_run'),[0,0,15],10000);check(blocked.result===-1810,'default build blocked before any MMIO');
 const expectedProduction={core:'cae9361a63b464869a761d5c1f401af36a2426249e80f39a351899e712c79fa8',active:'d78f3d770f3ae29e2d09fe41e783cd77169c424e33a5cb35a6e0a575eea21ccb',disabled:'8f3930daae234598554fc576763069151f0a9245862172fbbd36359c746efda1'};
 check(core.sha256===expectedProduction.core,'exact reviewed core ELF reproduction');
 check(active.sha256===expectedProduction.active,'exact reviewed compile-only active adapter ELF reproduction');
 check(inert.sha256===expectedProduction.disabled,'exact reviewed default-disabled adapter ELF reproduction');
 check(checks===230&&self.steps===10201456&&self.misaligned_accesses===0,'same scripted C scope and zero unaligned accesses');
 checkFrozen();for(const[f,h]of Object.entries(pins))check(sha(fs.readFileSync(path.join(ROOT,f)))===h,'endpin '+f);
 const relative=f=>path.relative(ROOT,f).replaceAll(path.sep,'/');const artifact=e=>({path:relative(e===core?production:e===active?adapterPath:e===inert?disabledPath:testPath),sha256:e.sha256,bytes:e.bytes,entry:e.entry,symbols:Object.fromEntries(e.symbols),undefined:e.undefinedSymbols});
 const report={ok:true,milestone:'3.357',createdUtc:new Date().toISOString(),scope:'OWN software scripted observations and compile-only actual PPC adapter; NO hardware/ROM/RF execution',source_pins:pins,frozen_pins:frozen,compiler_recipe:recipe,reviewed_production_ELF_sha256:expectedProduction,Windows_C_checks:checks,PPC_C_checks:checks,scripted_selftest:self,observer_assertions:assertions,core_production:artifact(core),adapter_active_REVIEW_ONLY:artifact(active),adapter_default_disabled:artifact(inert),test_ELF_own_synthetics:artifact(test),default_gate_control:blocked,active_adapter_calls:0,arena:{bytes:16896,alignment:32,context_address:owned,stack_end:stackEnd},commands,hardware:false,MMIO_executed:false,AP_installation:false,new_MZIP:false,old_suites:false,old_sources_changed:false,limits:['Scripted observations are NOT device ACKs or session proof.','Enable build switch plus exactly15 caller conditions are explicit prerequisite assertions, no measurement/authentication.','Fresh terminal Busy->Done required; stale16 stays pending. No A5/READY/runtime cookie.','All staged slots stay resident after first publication commit; no free/reuse/monitor return.','PPC active-review artifact is a normal C entry, no boot startup/image and never executed by this runner.','Raw/mapping guards and DCBST ordering do not prove exceptions or RF safety.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,checks,PPC_steps:self.steps,assertions,owned,stackEnd,active_sha256:active.sha256,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.stack,source_pins:pins,commands},null,2)+'\n',{flag:'wx'});throw e;}
