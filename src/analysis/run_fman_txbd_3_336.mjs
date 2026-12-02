/* Eigener Offline-TX-BD-Formatter: Windows und unveraendertes PPC-RAM-Modell.
 * Kein Framebodyread, keine Hardware, kein Netzwerk, kein Vendorinput.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),options={};
for(let i=2;i<process.argv.length;i+=2) {
 const key=process.argv[i],value=process.argv[i+1];
 if(!['--zig','--out'].includes(key)||!value||options[key])throw Error('--zig PFAD --out NEUER_ORDNER');options[key]=value;
}
if(!options['--zig']||!options['--out']||process.platform!=='win32')throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']);
if(!within(path.join(ROOT,'build','fman-txbd-3.336'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/fman-txbd-3.336 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalb Repository');
const compilerSHA=sha256(fs.readFileSync(zig));
if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const sources=['src/platform/notfunk_fman_txbd.c','src/platform/test_fman_txbd.c'];
const tracked=[...sources,'src/platform/notfunk_fman_txbd.h','src/analysis/run_fman_txbd_3_336.mjs',
 'src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs',
 'src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),
 TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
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
const abiPin={repository:'u-boot/u-boot',commit:'183acb700378a8cfc5d50a01a65de93fb2c24586',tag:'v2013.10',
 primary_files:[
  {path:'drivers/net/fm/fm.h',git_blob_sha1:'38fdbcdc421e5b70779c4e9fbcc776134a04b5eb',lines:'33..86;137..138',
   url:'https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/fm.h#L33-L86'},
  {path:'drivers/net/fm/eth.c',git_blob_sha1:'cb099cd84962fa7ba09da632683c1fd8622466ff',lines:'101..131;261..317;445..498',
   url:'https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/drivers/net/fm/eth.c#L445-L498'},
  {path:'arch/powerpc/include/asm/io.h',git_blob_sha1:'1f12c29ba8351584974052d97d292de57c786cd4',lines:'110..113',
   url:'https://github.com/u-boot/u-boot/blob/183acb700378a8cfc5d50a01a65de93fb2c24586/arch/powerpc/include/asm/io.h#L110-L113'}],
 TX_BD:{bytes:16,endian:'BE',status_offset:0,length_offset:2,reserved_offsets:[4,5,6,7,8,9],
  address_high_BE16_offset:10,address_low_BE32_offset:12,READY:'8000',LAST:'0800',TX_error_bits_defined_in_pin:false},
 QD:{bytes:32,endian:'BE',gen_BE16:0,ring_high_BE16:2,ring_low_BE32:4,ring_bytes_BE16:8,
  offset_in_BE16:10,offset_out_BE16:12,reserved_bytes:'14..31',reference_BDs:8,reference_ring_bytes:128},
 PRAM:{bytes:256,alignment:256,RX_QD_offset:32,TX_QD_offset:64,TX_QD_pointer_is_MURAM_relative:true},
 reference_publish_order:['buffer_high=0,buffer_low=u32(buf),length','sync','status=READY|LAST','sync','QD.offset_in+=16 with ring wrap','sync','wait READY clear'],
 prepared_status:'0800',prepared_READY:false,prepared_QD_changed:false,reference_driver_address_subset_bits:32,
 address_field_representation_bits:48,actual_Cisco_DMA_address_bits_proven:false,CPU_to_DMA_mapping_proven:false,
 CCSR_base_implies_FMan_or_PHY_identity:false,source_license:'GPL-2.0+',source_implementation_copied:false,vendor_bytes_used:false};

/* Normoracle nur aus der obigen Bytefeldkarte, ohne C-Hilfsfunktion. */
function expectedBD(length,bus) {
 const b=Buffer.alloc(16);b.writeUInt16BE(0x0800,0);b.writeUInt16BE(length,2);b.writeUInt32BE(bus>>>0,12);return b;
}
try {
 check(run(zig,['version'])==='0.13.0','Compiler-Version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables',
  '-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/platform')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console',
  '-DNF_OFFLINE_TEST=nf_fman_txbd_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'txbd-test.exe'),countExe=path.join(out,'txbd-test-count.exe'),exitExe=path.join(out,'txbd-exit-control.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);
 run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);
 run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx',
  '-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding',
  '-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];
 for(let i=0;i<sources.length;i++) {
  const object=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[i]),'-o',object]);objects.push(object);
 }
 const ld=path.join(out,'txbd.ld');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_fman_txbd_test_abi)) KEEP(*(.text.nf_fman_txbd_prepare)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const elfPath=path.join(out,'txbd-test.elf');
 run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_fman_txbd_selftest','-T',ld,'-femit-bin='+elfPath]);
 const testELF=readPPCBuild(elfPath,sha256(fs.readFileSync(elfPath))),m=ownModelMemory(testELF);m.map('test-count',0x45000000,32,'rw');
 const selftest=invokeOwn(m,testELF.symbols.get('nf_fman_txbd_selftest'),[0x45000000],10000000),checks=m.read32(0x45000000);
 check(selftest.result===0,'C-Selbsttest '+JSON.stringify({selftest,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(m,testELF.symbols.get('nf_fman_txbd_test_abi'),[0x45000000]),abi=Array.from({length:6},(_,i)=>m.read32(0x45000000+4*i));
 check(abiCall.result===0&&sameWords(abi,[20,4,4,8,12,16]),'PPC-Input-ABI');
 const prodPath=path.join(out,'txbd-production.elf'),winObject=path.join(out,'txbd-production.windows.o');
 run(zig,['build-exe',objects[0],'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections',
  '-fentry=nf_fman_txbd_prepare','-T',ld,'-femit-bin='+prodPath]);
 run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,sources[0]),'-o',winObject]);
 const prodELF=readPPCBuild(prodPath,sha256(fs.readFileSync(prodPath))),prodObject=readPPCBuild(objects[0],sha256(fs.readFileSync(objects[0])));
 check(!prodELF.symbols.has('nf_fman_txbd_selftest')&&!prodELF.symbols.has('nf_fman_txbd_test_abi')&&!prodELF.symbols.has('frame'),'Produktions-ELF ohne Testbindung');
 const IN=0x45000000,FRAME=0x46000000,BD=0x47000000,positives=[],negatives=[];
 function modelCase(name,status,{length=16,frameCapacity=32,capacity=32,hi=0,bus=0x01020304,
  inputAddress=IN,frameAddress=FRAME,bdAddress=BD,declaredFrame,args,preRequest=false,guards=true}={}) {
  const mm=ownModelMemory(prodELF),request=Buffer.alloc(20),body=Buffer.alloc(frameCapacity>0&&frameCapacity<=65535?frameCapacity:32,0x63);
  const actualCapacity=capacity>=16&&capacity<=65535?capacity:32,outStart=bdAddress-(guards?1:0),outBytes=Buffer.alloc(actualCapacity+(guards?2:0),0xa5);
  [declaredFrame??frameAddress,frameCapacity,length,hi,bus].forEach((v,i)=>request.writeUInt32BE(v>>>0,4*i));
  mm.map('immutable-request',inputAddress,20,'r',request);mm.map('immutable-frame-unread',frameAddress,body.length,'r',body);
  mm.map('exclusive-offline-BD-span',outStart,outBytes.length,'rw',outBytes);
  let bodyReads=0,bodyWrites=0,requestReads=0,outputReads=0,outputWrites=0,wideWrites=0;const stores=[];
  const methods={};
  for(const [method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]) {
   methods[method]=mm[method];mm[method]=function(address,...rest){
    if(address>=frameAddress&&address<frameAddress+body.length){if(write)bodyWrites++;else bodyReads++;}
    if(!write&&address>=inputAddress&&address<inputAddress+20)requestReads++;
    if(address>=outStart&&address<outStart+outBytes.length) {
     if(write){outputWrites++;if(width!==1)wideWrites++;stores.push({offset:address-bdAddress,width});}else outputReads++;
    }
    return methods[method].call(this,address,...rest);
   };
  }
  const result=invokeOwn(mm,prodELF.symbols.get('nf_fman_txbd_prepare'),args??[inputAddress,bdAddress,capacity],10000);
  Object.assign(mm,methods);
  check(result.result===status,name+' exakter Status');
  check(bodyReads===0&&bodyWrites===0,name+' keinerlei Framebodyzugriff');
  check(outputReads===0&&wideWrites===0,name+' BD ungelesen und nur Bytestores');
  check(equal(mm.readBytes(inputAddress,20),request)&&equal(mm.readBytes(frameAddress,body.length),body),name+' ganze Eingabespannen erhalten');
  if(preRequest)check(requestReads===0,name+' Abweisung vor Requestread');
  const record={name,status,model:result,frame_bytes:length,frame_capacity:frameCapacity,BD_capacity:capacity,
   bus_high:hi,bus_low:bus,CPU_frame_address:declaredFrame??frameAddress,body_reads:bodyReads,body_writes:bodyWrites,
   output_reads:outputReads,output_writes:outputWrites,wide_output_writes:wideWrites};
  if(status) {
   check(outputWrites===0&&equal(mm.readBytes(outStart,outBytes.length),outBytes),name+' gesamte Ausgabe fehleratomar');negatives.push(record);
  } else {
   const actual=Buffer.from(mm.readBytes(bdAddress,16)),expected=expectedBD(length,bus);
   check(actual.equals(expected),name+' echte C-Ausgabe gegen Formatkarte');
   check(outputWrites===16&&stores.every((s,i)=>s.offset===i&&s.width===1),name+' genau16 geordnete Bytestores');
   check((!guards||mm.read8(bdAddress-1)===0xa5)&&equal(mm.readBytes(bdAddress+16,actualCapacity-16+(guards?1:0)),Buffer.alloc(actualCapacity-16+(guards?1:0),0xa5)),name+' gesamter Tail und Guards erhalten');
   check((actual.readUInt16BE(0)&0x8000)===0&&actual.readUInt16BE(0)===0x0800,name+' READY0 und ausschliesslich LAST');
   positives.push({...record,descriptor_hex:actual.toString('hex'),descriptor_sha256:sha256(actual)});
  }
 }
 for(const length of [1,2,16,255,256,0x1234,65535])
  for(const bus of [0,0x01020304,(0x100000000-length)>>>0])
   for(const capacity of [16,33,65535])modelCase('length-bus-capacity-'+[length,bus,capacity].join('-'),0,{length,frameCapacity:65535,bus,capacity});
 for(let fa=0;fa<4;fa++)for(let ba=0;ba<4;ba++)
  modelCase('byte-alignments-'+fa+'-'+ba,0,{length:0x1234,frameCapacity:65535,frameAddress:FRAME+fa,bdAddress:BD+ba});
 modelCase('CPU-span-near-end-distinct-bus',0,{length:1,frameCapacity:1,frameAddress:0xfffffffe,bus:0xffffffff});
 modelCase('request-span-near-end',0,{inputAddress:0xffffffe8});
 modelCase('BD-span-near-end',0,{bdAddress:0xffffffee,capacity:16});
 for(const [name,change,status]of [
  ['zero-frame-capacity',{frameCapacity:0},-904],['large-frame-capacity',{frameCapacity:65536},-904],
  ['large-BD-capacity',{capacity:65536},-904],['zero-length',{length:0},-905],['long-length',{length:65536,frameCapacity:65535},-905],
  ['length-over-capacity',{length:33,frameCapacity:32},-905],['high-address-one',{hi:1},-906],['high-address-16bit',{hi:0xffff},-906],
  ['high-address-32bit',{hi:0xffffffff},-906],['bus-last-byte-overflow',{length:2,bus:0xffffffff},-906],
  ['bus-16byte-overflow',{length:16,bus:0xfffffff1},-906],['bus-max-length-overflow',{length:65535,frameCapacity:65535,bus:0xffff0002},-906],
  ['null-frame',{declaredFrame:0},-900],['wrapped-frame-pointer',{declaredFrame:0xfffffff0},-901],
  ['frame-pointer-exclusive-end-overflow',{declaredFrame:0xffffffff,frameCapacity:1,length:1},-901],
  ['frame-capacity-pointer-overflow',{declaredFrame:0xfffffff0,frameCapacity:65535,length:1},-901],
  ['frame-request-alias',{declaredFrame:IN,frameCapacity:20},-903],
  ['frame-tail-request-alias',{declaredFrame:IN-16,frameCapacity:32,length:1},-903],
  ['frame-tail-BD-alias',{declaredFrame:BD-16,frameCapacity:32,length:1},-903],
  ['frame-BD-tail-alias',{declaredFrame:BD+31,frameCapacity:1,length:1},-903]
 ])modelCase(name,status,change);
 for(let capacity=0;capacity<16;capacity++)modelCase('short-BD-capacity-'+capacity,-907,{capacity});
 for(const [name,args,status,preRequest]of [
  ['null-request',[0,BD,32],-900,true],['null-BD',[IN,0,32],-900,true],
  ['wrapped-request',[0xfffffff0,BD,32],-901,true],['request-exclusive-end-overflow',[0xffffffec,BD,32],-901,true],
  ['wrapped-BD',[IN,0xfffffff0,32],-901,true],['BD-exclusive-end-overflow',[IN,0xfffffff0,16],-901,true],
  ['wrapped-BD-capacity',[IN,BD,0xffffffff],-901,true],
  ['unaligned-request',[IN+1,BD,32],-902,true],
  ['BD-request-alias',[IN,IN,32],-903,true],['BD-tail-request-alias',[IN,IN-32,64],-903,true],
  ['request-last-byte-BD-alias',[IN,IN+19,16],-903,true],
  ['BD-frame-alias',[IN,FRAME,32],-903,false],['BD-tail-frame-alias',[IN,FRAME-32,64],-903,false],
  ['frame-last-byte-BD-alias',[IN,FRAME+31,16],-903,false]
 ])modelCase(name,status,{args,preRequest});
 // Alle sechs Ordnungen unmittelbar angrenzender ganzer Objektspannen.
 for(const order of [['I','F','B'],['I','B','F'],['F','I','B'],['F','B','I'],['B','I','F'],['B','F','I']]) {
  let address=0x50000000;const positions={};
  for(const kind of order){positions[kind]=address;address+=kind==='I'?20:32;}
  modelCase('adjacent-order-'+order.join(''),0,{inputAddress:positions.I,frameAddress:positions.F,bdAddress:positions.B,guards:false});
 }
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Quellen erhalten '+p);
 const report={ok:true,work_milestone:'3.336',created_utc:new Date().toISOString(),node_version:process.version,
  source_sha256:sourceHashes,compiler_sha256:compilerSHA,format_provenance:abiPin,
  C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,
  native_exe_sha256:sha256(fs.readFileSync(exe)),test_ELF_sha256:testELF.sha256,test_ELF_bytes:testELF.bytes,
  production_ELF_sha256:prodELF.sha256,production_ELF_bytes:prodELF.bytes,
  production_PPC_object_sha256:prodObject.sha256,production_Windows_object_sha256:sha256(fs.readFileSync(winObject)),
  undefined_symbols:prodELF.undefinedSymbols,production_object_undefined_symbols:prodObject.undefinedSymbols,
  production_symbols:Object.fromEntries(prodELF.symbols),PPC_input_abi:abi,abi_query_model:abiCall,C_selftest_model:selftest,
  observer_assertions:assertions,positive_cases:positives,negative_cases:negatives,
  production_model_steps:[...positives,...negatives].reduce((sum,c)=>sum+c.model.steps,0),
  production_framebody_reads:0,production_framebody_writes:0,CPU_to_DMA_address_derived:false,
  descriptor_READY_published:false,QD_changed:false,queue_advanced:false,barriers_executed:false,cache_or_DMA_started:false,
  MMIO_access:false,hardware_access:false,network_access:false,embedded_vendor_bytes:false,
  actual_hardware_address_bits_proven:false,real_ownership_or_coherence_proven:false,old_C_suites_reexecuted:false,commands};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 fs.writeFileSync(path.join(out,'abi-provenance.json'),JSON.stringify(abiPin,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,PPC_selftest_steps:selftest.steps,observer_assertions:assertions,
  positive_cases:positives.length,negative_cases:negatives.length,production_ELF_sha256:prodELF.sha256,framebody_reads:0,READY:false,hardware:false}));
}catch(e) {
 fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.336',error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;
}
