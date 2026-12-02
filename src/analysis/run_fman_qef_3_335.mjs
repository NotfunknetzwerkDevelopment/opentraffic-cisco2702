/* Ausschliesslich lokale Windows-/PPC-Formatpruefung, kein Loader/Hardware.
 * Der private Referenzinput wird nicht heruntergeladen oder exportiert.
 * Testbinaries enthalten oeffentlichen NXP-Code und bleiben im Buildbereich.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const referencePin={
 repository:'nxp-qoriq/qoriq-fm-ucode',commit:'83e8467a356316265c7695bdc7741f23066795aa',
 path:'fsl_fman_ucode_p1023_r1.1_160_0_18.bin',git_blob_sha1:'add901187e8e26453af1004c8db0926c6114f9ef',
 url:'https://github.com/nxp-qoriq/qoriq-fm-ucode/blob/83e8467a356316265c7695bdc7741f23066795aa/fsl_fman_ucode_p1023_r1.1_160_0_18.bin',
 bytes:22760,sha256:'d591b0b7dbe7ba846963194048c725311fd8e75851b8032c96059ce27b3d25e3',
 code_sha256:'d7facd29f1b82a373a77e8c1a89698650cc71e1fcfa1d3c005ff9cd652692055',
 license_url:'https://github.com/nxp-qoriq/qoriq-fm-ucode/blob/83e8467a356316265c7695bdc7741f23066795aa/NXP-Binary-EULA.txt'
};
const formatSources={repository:'u-boot/u-boot',commit:'183acb700378a8cfc5d50a01a65de93fb2c24586',
 files:{'drivers/qe/qe.h':'c82ac7b0710eaac96497d3539e2d5dbf525c6bf8',
 'drivers/net/fm/fm.c':'bca20b3330361690e1aed72d7386b5a6ae3b24a5',
 'lib/crc32.c':'97592124867abb815d576899f8789545c3aef1aa'},
 implementation_copied:false};
const options={};
for(let i=2;i<process.argv.length;i+=2) {
 const key=process.argv[i],value=process.argv[i+1];
 if(!['--zig','--reference','--out'].includes(key)||!value||options[key])throw Error('--zig PFAD --reference PRIVATE_BIN --out NEUER_ORDNER');
 options[key]=value;
}
if(!options['--zig']||!options['--reference']||!options['--out']||process.platform!=='win32')throw Error('Windows und alle drei Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(options['--zig']),referencePath=fs.realpathSync(options['--reference']);
const privateReference=path.join(ROOT,'private','reference');
if(!within(fs.realpathSync(ROOT),fs.realpathSync(privateReference)))throw Error('Private Referenzwurzel ausserhalb Repository');
if(!within(fs.realpathSync(privateReference),referencePath))throw Error('Referenz muss unter private/reference liegen');
const reference=fs.readFileSync(referencePath);
if(reference.length!==referencePin.bytes||sha256(reference)!==referencePin.sha256||sha256(reference.subarray(244,-4))!==referencePin.code_sha256)throw Error('Gepinnter oeffentlicher Referenzinput erforderlich');
const out=path.resolve(options['--out']);
if(!within(path.join(ROOT,'build','fman-qef-3.335'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/fman-qef-3.335 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));
if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const sources=['src/platform/notfunk_fman_qef.c','src/platform/test_fman_qef.c'];
const tracked=[...sources,'src/platform/notfunk_fman_qef.h','src/analysis/run_fman_qef_3_335.mjs',
 'src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs',
 'src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const header=path.join(path.dirname(referencePath),'fman_qef_public_reference.h');
const headerText='/* Private generierte Testdaten, Copyright 2017 NXP. All rights reserved.\n'+
 ' * Vollstaendiger unveraenderter oeffentlicher QEF-Input; NXP-Binary-EULA.txt\n'+
 ' * gilt fuer diese Testdaten. Kein eigener/Vendorcode-freier Testbinary.\n'+
 ' * SHA256 '+referencePin.sha256+'\n */\n'+
 'static const uint8_t nf_qef_public_reference[] = {\n'+
 Array.from({length:Math.ceil(reference.length/16)},(_,i)=>'    '+Array.from(reference.subarray(i*16,i*16+16),b=>'0x'+b.toString(16).padStart(2,'0')).join(',')+',').join('\n')+'\n};\n';
if(fs.existsSync(header)) {if(fs.readFileSync(header,'utf8')!==headerText)throw Error('Vorhandener privater Testheader weicht ab');}
else fs.writeFileSync(header,headerText,{flag:'wx'});
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),
 TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};
fs.mkdirSync(env.TEMP,{recursive:true});
const commands=[];
function run(exe,argv,expected=0) {
 const r=spawnSync(exe,argv,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true});
 const status=r.status===null?null:r.status>>>0;
 commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:argv.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),
  expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});
 if(r.error||status!==expected)throw Error('Offlineaufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));
 return r.stdout.trim();
}
let assertions=0;
function check(v,message){assertions++;if(!v)throw Error(message);}
const equal=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const sameWords=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function crc(bytes) {
 // Tabellenoracle, getrennt vom bitweisen C-Kern. Init0/Xorout0.
 const table=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
 let c=0;for(const b of bytes)c=(c>>>8)^table[(c^b)&255];return c>>>0;
}
function seal(b){b.writeUInt32BE(crc(b.subarray(0,-4)),b.length-4);return b;}
function synthetic() {
 const b=Buffer.alloc(252);b.writeUInt32BE(252);b.write('QEF',4,'ascii');b[7]=1;b[71]=1;b.writeUInt16BE(1023,72);b[74]=1;b[75]=1;
 b.writeUInt32BE(0x20800000,220);b.writeUInt32BE(1,228);b.writeUInt32BE(244,232);b[236]=160;b[238]=18;b.writeUInt32BE(0x12345678,244);return seal(b);
}
try {
 check(run(zig,['version'])==='0.13.0','Compiler-Version');
 check(crc(Buffer.from('123456789'))===0x2dfd2d88&&crc(Buffer.from('123456789'))!==0xcbf43926,'QEF-CRC gegen ZIP-Konvention');
 check(crc(reference.subarray(0,-4))===0x6804efb0&&reference.readUInt32BE(reference.length-4)===0x6804efb0,'Oeffentliche unabhaengige CRC-Oracle');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables',
  '-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/platform')];
 const testFlags=['-DNF_FMAN_QEF_TEST','-DNF_FMAN_QEF_PUBLIC_REFERENCE','-I',path.dirname(referencePath)];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,...testFlags,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console',
  '-DNF_OFFLINE_TEST=nf_fman_qef_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'qef-test.exe'),countExe=path.join(out,'qef-test-count.exe'),exitExe=path.join(out,'qef-exit-control.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx',
  '-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding',
  '-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];
 for(let i=0;i<sources.length;i++) {
  const object=path.join(out,'test-unit-'+i+'.o');
  run(zig,['cc',...ppc,...common,...testFlags,'-c',path.join(ROOT,sources[i]),'-o',object]);objects.push(object);
 }
 const ld=path.join(out,'qef.ld');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_fman_qef_test_abi)) KEEP(*(.text.nf_fman_qef_preflight)) KEEP(*(.text.nf_fman_qef_test_crc32)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const elfPath=path.join(out,'qef-test.elf');
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_fman_qef_selftest','-T',ld,'-femit-bin='+elfPath]);
 const testELF=readPPCBuild(elfPath,sha256(fs.readFileSync(elfPath))),mem=ownModelMemory(testELF);
 mem.map('test-count',0x45000000,32,'rw');
 const selftest=invokeOwn(mem,testELF.symbols.get('nf_fman_qef_selftest'),[0x45000000],100000000),checks=mem.read32(0x45000000);
 check(selftest.result===0,'C-Selbsttest '+JSON.stringify({selftest,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(mem,testELF.symbols.get('nf_fman_qef_test_abi'),[0x45000000]);
 const abi=Array.from({length:6},(_,i)=>mem.read32(0x45000000+4*i));
 check(abiCall.result===0&&sameWords(abi,[28,48,4,4,24,44]),'PPC-Policy/View-ABI');
 const prodObject=path.join(out,'qef-production.ppc.o'),winObject=path.join(out,'qef-production.windows.o');
 run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[0]),'-o',prodObject]);
 run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,sources[0]),'-o',winObject]);
 const prodPath=path.join(out,'qef-production.elf');
 run(zig,['build-exe',prodObject,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_fman_qef_preflight','-T',ld,'-femit-bin='+prodPath]);
 const prodBytes=fs.readFileSync(prodPath),prodELF=readPPCBuild(prodPath,sha256(prodBytes));
 const prodObjectBytes=fs.readFileSync(prodObject),prodObjectELF=readPPCBuild(prodObject,sha256(prodObjectBytes));
 check(!prodELF.symbols.has('nf_fman_qef_test_crc32')&&!prodELF.symbols.has('nf_fman_qef_selftest')&&!prodELF.symbols.has('nf_qef_public_reference'),'Produktions-ELF ohne Test-/Vendordatenbindung');
 check(!prodBytes.includes(reference)&&!prodBytes.includes(reference.subarray(244,-4)),'Produktions-ELF ohne vollstaendigen Vendorinput/Code');
 check(!prodObjectBytes.includes(reference)&&!prodObjectBytes.includes(reference.subarray(244,-4))&&!prodObjectELF.symbols.has('nf_qef_public_reference'),'Produktionsobjekt ohne Vendorinput/Code');
 check(fs.readFileSync(elfPath).includes(reference),'Test-ELF enthaelt tatsaechlichen kompletten oeffentlichen QEF-Input');
 const SOURCE=0x46000000,POLICY=0x47000000,OUTPUT=0x48000004;
 const policyWords=[1023,1,1,160,0,18,22512];
 const policyBuffer=values=>{const b=Buffer.alloc(28);values.forEach((v,i)=>b.writeUInt32BE(v>>>0,4*i));return b;};
 const positives=[],negatives=[];
 function modelCase(name,blob,expected,{align=0,args,policy=policyWords,early=false,maxRead}={}) {
  const m=ownModelMemory(prodELF),source=SOURCE+align,policyBytes=policyBuffer(policy),outputBytes=Buffer.alloc(56,0xa5);
  m.map('immutable-QEF-exact-span',source,blob.length,'r',blob);m.map('immutable-policy',POLICY,28,'r',policyBytes);
  m.map('exclusive-view-with-guards',OUTPUT-4,56,'rw',outputBytes);
  let inputReads=0,policyReads=0,lastRead=-1,wideReads=0;
  const originals={};
  for(const [method,width]of [['read8',1],['read16',2],['read32',4],['read32le',4]]) {
   originals[method]=m[method];m[method]=function(address){
    if(address>=source&&address<source+blob.length){inputReads++;lastRead=Math.max(lastRead,address-source+width-1);if(width!==1)wideReads++;}
    if(address>=POLICY&&address<POLICY+28)policyReads++;
    return originals[method].call(this,address);
   };
  }
  const call=invokeOwn(m,prodELF.symbols.get('nf_fman_qef_preflight'),args??[source,blob.length,POLICY,OUTPUT],5000000);
  Object.assign(m,originals);
  check(call.result===expected,name+' exakter Status');
  check(equal(m.readBytes(source,blob.length),blob)&&equal(m.readBytes(POLICY,28),policyBytes),name+' Eingaben erhalten');
  check(wideReads===0,name+' alle QEF-Reads byteweise');
  if(early)check(inputReads===0&&policyReads===0,name+' vor erstem Eingaberead');
  if(maxRead!==undefined)check(lastRead<=maxRead,name+' begrenzte fruehe Lesekante');
  const result={name,status:expected,model:call,input_reads:inputReads,last_input_read:lastRead,wide_input_reads:wideReads};
  if(expected) {
   check(equal(m.readBytes(OUTPUT-4,56),outputBytes),name+' ganze Ausgabe fehleratomar');negatives.push(result);
  } else {
   const view=Array.from({length:12},(_,i)=>m.read32(OUTPUT+4*i));
   check(sameWords(view.slice(0,5),[blob.length,244,blob.length-248,(blob.length-248)/4,0]),name+' Codegrenzen');
   check(view[5]===1023&&view[6]===1&&view[7]===policy[2]&&view[8]===policy[3]&&view[9]===policy[4]&&view[10]===policy[5]&&view[11]===crc(blob.subarray(0,-4)),name+' Versionen/CRC');
   check(m.read32(OUTPUT-4)===0xa5a5a5a5&&m.read32(OUTPUT+48)===0xa5a5a5a5,name+' Ausgabe-Guards');
   check(lastRead===blob.length-1,name+' CRC exakt bis letztem Inputbyte');positives.push({...result,view});
  }
  return result;
 }
 for(let align=0;align<4;align++)modelCase('public-reference-align-'+align,reference,0,{align});
 const small=synthetic();modelCase('synthetic-one-word',small,0);
 const r10=Buffer.from(small);r10[75]=0;r10[238]=10;seal(r10);
 modelCase('explicit-synthetic-revision-1.0',r10,0,{policy:[1023,1,0,160,0,10,4]});
 for(const [name,at,value,width,status]of [
  ['magic-Q',4,0,1,-806],['magic-E',5,0,1,-806],['magic-F',6,0,1,-806],['layout-version',7,2,1,-807],
  ['split',70,1,1,-808],['count-zero',71,0,1,-808],['count-two',71,2,1,-808],['count-255',71,255,1,-808],
  ['iram-offset',224,4,4,-808],['code-offset-zero',232,0,4,-808],['code-overlaps-descriptor',232,120,4,-808],
  ['code-unaligned',232,245,4,-808],['code-past-container',232,0xfffffffc,4,-808],
  ['zero-words',228,0,4,-809],['word-count-mismatch',228,2,4,-809],['size-add-overflow',228,0x3fffffc2,4,-809],['size-multiply-overflow',228,0x40000000,4,-809],
  ['declared-size-short',0,248,4,-809],['declared-size-huge',0,0xffffffff,4,-809],
  ['soc-model',73,254,1,-811],['soc-major',74,2,1,-811],['soc-minor',75,0,1,-811],
  ['ucode-major',236,159,1,-811],['ucode-minor',237,1,1,-811],['ucode-revision',238,17,1,-811]
 ]) {
  const b=Buffer.from(small);if(width===4)b.writeUInt32BE(value>>>0,at);else b[at]=value;
  modelCase(name,b,status);
 }
 for(const at of [8,69,76,80,88,120,124,156,220,239,240,243,244,247,248,249,250,251]) {
  const b=Buffer.from(small);b[at]^=1;modelCase('crc-bit-flip-'+at,b,-812);
 }
 for(const at of [8,69,76,80,88,120,124,156,220,239,240,243]) {
  const b=Buffer.from(small);b[at]^=0x80;seal(b);modelCase('opaque-metadata-valid-crc-'+at,b,0);
 }
 for(const [name,at,status]of [['LE-header-length',0,-809],['LE-code-word-count',228,-809],['LE-code-offset',232,-808],['LE-stored-CRC',248,-812]]) {
  const b=Buffer.from(small),value=b.readUInt32BE(at);b.writeUInt32LE(value,at);modelCase(name,b,status);
 }
 for(const n of [0,1,7,8,70,71,123,124,223,224,227,228,231,232,235,236,239,240,243,244,247,248,249,250,251])
  modelCase('declared-prefix-'+n,small,n<248?-805:-809,{args:[SOURCE,n,POLICY,OUTPUT],maxRead:n<248?-1:235});
 const tail=Buffer.concat([small,Buffer.from([0xa5])]);modelCase('extra-undeclared-tail',tail,-809);
 tail.writeUInt32BE(tail.length);modelCase('extra-declared-tail',tail,-809);
 for(const [name,args,status]of [
  ['null-input',[0,252,POLICY,OUTPUT],-800],['null-policy',[SOURCE,252,0,OUTPUT],-800],['null-output',[SOURCE,252,POLICY,0],-800],
  ['wrapped-input',[0xfffffff0,252,POLICY,OUTPUT],-801],['wrapped-policy',[SOURCE,252,0xfffffff0,OUTPUT],-801],
  ['wrapped-output',[SOURCE,252,POLICY,0xfffffff0],-801],['wrapped-declared-span',[SOURCE,0xffffffff,POLICY,OUTPUT],-801],
  ['unaligned-policy',[SOURCE,252,POLICY+1,OUTPUT],-802],['unaligned-output',[SOURCE,252,POLICY,OUTPUT+1],-802],
  ['input-policy-overlap',[SOURCE,252,SOURCE+224,OUTPUT],-803],['input-output-overlap',[SOURCE,252,POLICY,SOURCE+224],-803],
  ['policy-output-overlap',[SOURCE,252,POLICY,POLICY+24],-803],
  ['input-tail-policy-overlap',[POLICY-4,8,POLICY,OUTPUT],-803],['input-tail-output-overlap',[OUTPUT-4,8,POLICY,OUTPUT],-803],
  ['output-tail-policy-overlap',[SOURCE,252,POLICY,POLICY-44],-803]
 ])modelCase(name,small,status,{args,early:true});
 for(const [name,index,value,status]of [
  ['policy-model-hex',0,0x1023,-804],['policy-major',1,2,-804],['policy-minor',2,2,-804],
  ['policy-ucode-major-width',3,256,-804],['policy-ucode-minor-width',4,256,-804],['policy-ucode-revision-width',5,256,-804],
  ['policy-budget-zero',6,0,-804],['policy-budget-unaligned',6,5,-804],['policy-budget-overflow',6,0xfffffffc,-804],
  ['policy-revision-mismatch',2,0,-811],['policy-version-mismatch',5,17,-811]
 ]) {const p=[...policyWords];p[index]=value;modelCase(name,small,status,{policy:p,maxRead:status===-804?-1:238});}
 modelCase('public-reference-budget',reference,-810,{policy:[1023,1,1,160,0,18,22508],maxRead:235});
 modelCase('public-reference-revision-mismatch',reference,-811,{policy:[1023,1,0,160,0,18,22512],maxRead:238});
 modelCase('synthetic-raw-array-rejected',Buffer.alloc(252,0xff),-806,{maxRead:6});
 for(const [p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Quellen unveraendert '+p);
 check(sha256(fs.readFileSync(referencePath))===referencePin.sha256&&fs.readFileSync(header,'utf8')===headerText,'Private Referenzbytes erhalten');
 const report={ok:true,work_milestone:'3.335',created_utc:new Date().toISOString(),node_version:process.version,
  source_sha256:sourceHashes,compiler_sha256:compilerSHA,public_reference:referencePin,format_sources:formatSources,
  private_reference_header_sha256:sha256(Buffer.from(headerText)),public_reference_downloaded_by_runner:false,
  C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,
  native_exe_sha256:sha256(fs.readFileSync(exe)),test_ELF_sha256:testELF.sha256,test_ELF_bytes:testELF.bytes,
  embedded_public_vendor_test_bytes:true,test_binaries_exportable_as_own_code_only:false,test_binaries_remain_private_build:true,
  production_source_files:[sources[0],'src/platform/notfunk_fman_qef.h'],production_PPC_object_sha256:sha256(fs.readFileSync(prodObject)),
  production_Windows_object_sha256:sha256(fs.readFileSync(winObject)),production_ELF_sha256:prodELF.sha256,production_ELF_bytes:prodELF.bytes,
  production_embedded_public_vendor_bytes:false,production_undefined_symbols:prodELF.undefinedSymbols,
  production_object_undefined_symbols:prodObjectELF.undefinedSymbols,production_object_embedded_public_vendor_bytes:false,
  production_symbols:Object.fromEntries(prodELF.symbols),PPC_abi:abi,abi_query_model:abiCall,C_selftest_model:selftest,
  observer_assertions:assertions,positive_cases:positives,negative_cases:negatives,
  production_model_steps:[...positives,...negatives].reduce((n,c)=>n+c.model.steps,0),
  CRC_convention:{reflected_polynomial:'EDB88320',initial:0,xorout:0,vector_123456789:'2DFD2D88',ZIP_vector_123456789:'CBF43926',public_container_crc:'6804EFB0'},
  ignored_metadata_applied_to_hardware:false,code_uploaded:false,vendor_microcode_executed:false,hardware_access:false,network_access:false,
  real_board_revision_proven:false,IRAM_capacity_proven:false,signature_authenticity_proven:false,old_C_suites_reexecuted:false,commands};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_selftest_steps:selftest.steps,observer_assertions:assertions,
  positive_cases:positives.length,negative_cases:negatives.length,production_ELF_sha256:prodELF.sha256,embedded_public_vendor_test_bytes:true,hardware:false}));
} catch(e) {
 fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.335',error:e.message,stack:e.stack,
  source_sha256:sourceHashes,public_reference:referencePin,embedded_public_vendor_test_bytes:true,commands},null,2)+'\n',{flag:'wx'});throw e;
}
