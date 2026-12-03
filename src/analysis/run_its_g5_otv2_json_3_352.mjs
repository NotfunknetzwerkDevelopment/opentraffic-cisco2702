/* Neue native MPDU/GN/RawFormatter-Punktkomposition; kein Netzwerk/Reporterbetrieb.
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
if(!within(path.join(ROOT,'build/its-g5-otv2-json-3.352'),out)||fs.existsSync(out))throw Error('Neuer Unterordner in build/its-g5-otv2-json-3.352 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physicalRoot=fs.realpathSync(ROOT),physicalParent=fs.realpathSync(parent);
if(physicalParent!==physicalRoot&&!within(physicalRoot,physicalParent))throw Error('Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const units=['src/its/notfunk_its_g5_otv2_json.c','src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_otv2_location_json.c','src/its/notfunk_gn_lpv_raw.c','src/its/test_its_g5_otv2_json.c'];
const tracked=[...units,'src/its/notfunk_its_g5_otv2_json.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_gn_shb.h','src/its/notfunk_otv2_location_json.h','src/its/notfunk_gn_lpv_raw.h','src/analysis/run_its_g5_otv2_json_3_352.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
const frozenReports=[['evidence/otv2-location-json-final.3.351.json','87b3c7717a0b20f871383bd0927f4085a01f506fa8b7d3a01dd584c410405db8'],['evidence/gn-shb-rx-boundary-final.3.346.json','02250ead7b08b9bf950d0e11445a66449ced90eac91fb6c7d44c98e2c19a5acc'],['evidence/mpdu-rx-pdu-ingress-final.3.348.json','4c6c637aff5c67f561fb9db4426bfb63ceb4c725be36c65342e6718a650d40e4']];
const preserved={};for(const [p,h]of frozenReports){const b=fs.readFileSync(path.join(ROOT,p));if(sha256(b)!==h)throw Error('Frozen dependency report '+p);preserved[p]=h;const r=JSON.parse(b);for(const [file,hash]of Object.entries(r.source_sha256))if(file.endsWith('.c')||file.endsWith('.h'))preserved[file]=hash;}
for(const[p,h]of Object.entries(preserved))if(sha256(fs.readFileSync(path.join(ROOT,p)))!==h)throw Error('Frozen dependency changed '+p);
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of ['src/its/notfunk_its_g5_otv2_json.c','src/its/notfunk_its_g5_otv2_json.h','src/its/test_its_g5_otv2_json.c','src/analysis/run_its_g5_otv2_json_3_352.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[],relative=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/its')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_its_g5_otv2_json_selftest',...units.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'location-test.exe'),countExe=path.join(out,'location-count.exe'),exitExe=path.join(out,'location-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<units.length;i++){const file=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,units[i]),'-o',file]);objects.push(file);}
 const ld=path.join(out,'location.ld');fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_its_g5_otv2_test_abi)) KEEP(*(.text.nf_its_g5_otv2_json)) KEEP(*(.text.nf_its_g5_otv2_test_fixture)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const testPath=path.join(out,'location-test.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_its_g5_otv2_json_selftest','-T',ld,'-femit-bin='+testPath]);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('own-test-count',0x45000000,32,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_its_g5_otv2_json_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_its_g5_otv2_test_abi'),[0x45000000]),abi=Array.from({length:7},(_,i)=>tm.read32(0x45000000+4*i));check(JSON.stringify(abi)==='[7,20,4,4,16,216,128]','PPC policy ABI');
 const production=path.join(out,'location-production.elf'),windowsObject=path.join(out,'location-production.windows.o');run(zig,['build-exe',...objects.slice(0,5),'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_its_g5_otv2_json','-T',ld,'-femit-bin='+production]);run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,units[0]),'-o',windowsObject]);
 const elf=readPPCBuild(production,sha256(fs.readFileSync(production))),entry=elf.symbols.get('nf_its_g5_otv2_json');
 const stageNames=['nf_its_g5_classify','nf_gn_shb_rx_decode','nf_otv2_location_json','nf_gn_lpv_raw_decode'],entries=new Map(stageNames.map(n=>[elf.symbols.get(n),n]));
 check(entry===0x40000000&&entries.size===4&&[...entries.keys()].every(Number.isInteger)&&elf.undefinedSymbols.length===0,'Five real typed own C entries');
 check(!elf.symbols.has('nf_its_g5_otv2_json_selftest')&&!elf.symbols.has('nf_its_g5_otv2_test_fixture')&&!elf.symbols.has('nf_its_pdu_header_decode')&&!elf.symbols.has('nf_gn_shb_decode')&&elf.sections.every(s=>!(s.flags&1)),'Production excludes fixtures/PDU/strictGN/writable state');
 tm.map('own-fixture-query',0x45001000,256,'rw');const fixtures=[];
 for(let i=0;i<11;i++){const call=invokeOwn(tm,test.symbols.get('nf_its_g5_otv2_test_fixture'),[i,0x45001000,128,0x45000010],100000),format=tm.read32(0x45000010),bytes=Buffer.from(tm.readBytes(0x45001000,call.result));check(call.result===[76,82,80,76,76,76,76,76,83,76,108][i]&&format===[2,1,1,2,2,2,2,2,2,2,2][i],'Single C fixture '+i);fixtures.push({index:i,format,bytes,g:i===1?34:32,call});}
 const rows=[],M=0x45001001,P=0x45102000,U=0x45203003,O=0x46002001,W=0x47003000;
 const coordinate=v=>{const b=BigInt(v),a=b<0n?-b:b;return(b<0n?'-':'')+(a/10000000n)+'.'+(a%10000000n).toString().padStart(7,'0');};
 function modelCase(name,expected,q={}){
  const fixture=fixtures[q.fixture??0],n=q.bytes??fixture.bytes.length,cap=q.cap??512,id=Buffer.from(q.id??'own:352'),idn=q.uuidBytes??id.length,seconds=q.seconds??(fixture.index===1?0:1700000000),accuracy=q.accuracy??(fixture.index===1?0:7),known=q.known??15;
  const mm=ownModelMemory(elf),mpduStorage=Buffer.alloc(Math.max(256,Math.min(n,65536))+32,0x69);fixture.bytes.copy(mpduStorage,16);
  mm.map('whole-MPDU-and-guards',M-16,mpduStorage.length,'r',mpduStorage);
  mm.map('original-policy-and-guards',P-16,64,'r',Buffer.alloc(64,0x77));
  mm.map('UUID-and-guards',U-16,Math.max(192,id.length+32),'r',Buffer.alloc(Math.max(192,id.length+32),0x68));
  const outputExtent=Math.max(1024,Math.min(cap,65536))+id.length;
  mm.map('whole-output-and-guards',O-16,outputExtent+32,'rw',Buffer.alloc(outputExtent+32,0xa5));
  mm.map('written-and-guards',W-16,36,'rw',Buffer.alloc(36,0xa5));
  const setup=(a,b)=>{const r=mm.regions.find(r=>a>=r.base&&a+b.length<=r.end);if(!r)throw Error('Own fixture setup extent');b.copy(r.bytes,a-r.base);};
  const policy=q.join==='policy-output-tail'?O+223:q.join==='policy-MPDU-body'?M+83:P;
  const uuid=q.join==='uuid-output-tail'?O+480:q.join==='uuid-output-adjacent'?O+cap:q.join==='uuid-MPDU-body'?M+76:U;
  setup(uuid,id);const policyData=Buffer.alloc(20);[q.uuidPointer??uuid,idn,seconds,accuracy,known].forEach((v,i)=>policyData.writeUInt32BE(v>>>0,i*4));setup(policy,policyData);
  const args=q.args??[q.format??fixture.format,q.sourcePointer??M,n,q.policyPointer??policy,q.outPointer??O,cap,q.writtenPointer??W];
  const before=mm.regions.map(r=>({region:r,bytes:Buffer.from(r.bytes)})),events=[],methods={};
  for(const[method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[method]=mm[method];mm[method]=function(a,...rest){const value=methods[method].call(this,a,...rest);events.push({op:write?'w':'r',address:a>>>0,width,value:(write?rest[0]:value)>>>0,PC:this.currentPC,step:this.observed_step,phase:this.observed_phase});return value;};}
  const c=new PPC32(mm),SP=0x4400ff00,RET=0x0a003520,kept=[2,...Array.from({length:19},(_,i)=>i+13)],calls=[],active=[];
  kept.forEach(r=>c.r[r]=(0xad000000+r*0x10003)>>>0);const saved=kept.map(r=>c.r[r]);c.r[1]=SP;c.minimumSP=SP;c.pc=entry;c.lr=RET;c.cr=0x5ac396a5;const oldCR=c.cr;args.forEach((v,i)=>c.r[3+i]=v);let previousPC=null;
  const finishReturns=()=>{while(active.length&&c.pc===active.at(-1).return_PC){const f=active.pop();f.return_step=c.steps;f.return_value=c.r[3]|0;}};
  while(c.pc!==RET){
   if(c.steps>=100000)throw Error(name+' own production budget');finishReturns();
   if(entries.has(c.pc)){
    if(previousPC===null)throw Error('Missing actual call instruction');const word=mm.fetch(previousPC);let d=word&0x3fffffc;if(d&0x2000000)d-=0x4000000;
    check(word>>>26===18&&!(word&2)&&((previousPC+d)>>>0)===c.pc,name+' actual direct typed C transfer');
    const f={name:entries.get(c.pc),entry:c.pc,transfer_PC:previousPC,transfer_word:word,kind:word&1?'BL':'tail-branch',entry_step:c.steps,return_PC:c.lr,SP:c.r[1],arguments:Array.from(c.r.slice(3,10)),CPU_context:1};calls.push(f);active.push(f);
   }
   mm.observed_step=c.steps;mm.observed_phase=active.at(-1)?.name??'nf_its_g5_otv2_json';previousPC=c.pc;c.step();
  }
  finishReturns();Object.assign(mm,methods);
  const call={result:c.r[3]|0,steps:c.steps,SP_restored:c.r[1]===SP,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:mm.misalignedCount,observed_SP_drop:SP-c.minimumSP,single_CPU_context:true,services_used:c.services.size,internal_calls:calls};
  check(call.result===expected,name+' return '+call.result);check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(oldCR&0x00fff000)&&!mm.misalignedCount&&!c.services.size,name+' seven-arg ABI/alignment/no services');
  const range=(e,a,n)=>e.address<a+n&&e.address+e.width>a,reads=events.filter(e=>e.op==='r'),writes=events.filter(e=>e.op==='w'),packetReads=reads.filter(e=>range(e,M,Math.max(fixture.bytes.length,n<=65536?n:0))),policyReads=reads.filter(e=>range(e,policy,20)),uuidReads=reads.filter(e=>range(e,uuid,id.length));
  const expectedStages=q.stages??[1,1,1,1],counts=stageNames.map(n=>calls.filter(c=>c.name===n).length);check(JSON.stringify(counts)===JSON.stringify(expectedStages),name+' actual Link→346→351→350 counts');
  check(JSON.stringify(calls.map(f=>f.name))===JSON.stringify(stageNames.filter((n,i)=>expectedStages[i])),name+' exact typed call entry order');
  check(calls.every(f=>Number.isInteger(f.return_step)&&f.return_value!==undefined),name+' actual typed return boundaries');
  const jsonCall=calls.find(f=>f.name==='nf_otv2_location_json'),rawCall=calls.find(f=>f.name==='nf_gn_lpv_raw_decode'),gnCall=calls.find(f=>f.name==='nf_gn_shb_rx_decode');
  if(gnCall)check(gnCall.arguments[0]===M+fixture.g&&gnCall.arguments[1]===n-(fixture.format===1?4:0)-fixture.g&&gnCall.arguments[3]===68,name+' actual bounded GN arguments');
  if(jsonCall)check(jsonCall.arguments[0]===M+fixture.g+12&&jsonCall.arguments[1]===24&&jsonCall.arguments[2]===policy&&jsonCall.arguments[3]===O&&jsonCall.arguments[4]===cap&&jsonCall.arguments[5]===W,name+' LPV bound and ORIGINAL policy forwarded');
  if(rawCall)check(rawCall.arguments[0]===1&&rawCall.arguments[1]===M+fixture.g+12&&rawCall.arguments[2]===24&&rawCall.arguments[4]===44,name+' actual raw350 ABI');
  const lastPublicStage=jsonCall??gnCall??calls.find(f=>f.name==='nf_its_g5_classify');if(lastPublicStage)check(lastPublicStage.return_value===expected,name+' inner error/result forwarded unchanged');
  const lpvReads=reads.filter(e=>e.phase==='nf_gn_lpv_raw_decode'&&range(e,M+fixture.g+12,24));
  check(rawCall?lpvReads.length===24&&lpvReads.every(e=>e.width===1)&&new Set(lpvReads.map(e=>e.address-(M+fixture.g+12))).size===24:lpvReads.length===0,name+' exact raw35024byte reads; classification CRC may read full frame');
  if(q.early)check(packetReads.length===0&&policyReads.length===0&&uuidReads.length===0,name+' outer guards before policy/packet/UUID data reads');
  if(q.noPacket)check(packetReads.length===0,name+' before first packet read');
  check(reads.filter(e=>range(e,args[4],cap)||range(e,args[6],4)).length===0,name+' no reads of prior output/written bytes');
  const lat=fixture.bytes.readInt32BE(fixture.g+24),lon=fixture.bytes.readInt32BE(fixture.g+28),json='{"uuid":'+JSON.stringify(id.toString('ascii'))+',"lat":'+coordinate(lat)+',"lon":'+coordinate(lon)+',"time":'+seconds+',"accuracy":'+accuracy+'}',expectedBytes=Buffer.from(json);
  const externalWrites=writes.filter(e=>!(e.address>=c.minimumSP&&e.address+e.width<=SP+8));
  if(expected===0){
   check(expectedBytes.length<=216&&expectedBytes.length<=cap,name+' exact formatter size');
   check(Buffer.from(mm.readBytes(O,expectedBytes.length)).equals(expectedBytes)&&mm.read32(W)===expectedBytes.length,name+' actual JSON bytes/written');
   const parsed=JSON.parse(Buffer.from(mm.readBytes(O,expectedBytes.length)).toString('utf8'));check(parsed.uuid===id.toString('ascii')&&parsed.lat===lat/1e7&&parsed.lon===lon/1e7&&parsed.time===seconds&&parsed.accuracy===accuracy,name+' parsed actual C JSON under caller policy');
   check(externalWrites.length===expectedBytes.length+1&&externalWrites.slice(0,-1).every((e,i)=>e.width===1&&e.address===O+i&&e.value===expectedBytes[i])&&externalWrites.at(-1).address===W&&externalWrites.at(-1).width===4&&externalWrites.at(-1).value===expectedBytes.length,name+' exact external bytes then written4');
  }else check(externalWrites.length===0,name+' every error has no external stores');
  for(const b of before){const got=Buffer.from(b.region.bytes),want=Buffer.from(b.bytes);if(b.region.name==='synthetic-stack'){check(got.subarray(0,c.minimumSP-b.region.base).equals(want.subarray(0,c.minimumSP-b.region.base))&&got.subarray(SP+8-b.region.base).equals(want.subarray(SP+8-b.region.base)),name+' complete stack guards');continue;}if(expected===0&&b.region.name==='whole-output-and-guards')expectedBytes.copy(want,O-b.region.base);if(expected===0&&b.region.name==='written-and-guards')want.writeUInt32BE(expectedBytes.length,W-b.region.base);check(got.equals(want),name+' entire region preserved except exact outputs '+b.region.name);}
  rows.push({name,expected,call,arguments:args,fixture_index:fixture.index,MPDU_bytes:n,input_format:args[0],original_policy_address:args[3],prepared_policy_address:policy,UUID_address:q.uuidPointer??uuid,UUID_backing_address:uuid,policy:{uuid_bytes:idn,unix_seconds:seconds,accuracy_m:accuracy,known_mask:known},whole_memory_oracles:true,own_synthetic:true,expected_JSON:expected===0?json:null,written:expected===0?expectedBytes.length:null,stage_counts:counts,LPV_raw_reads:lpvReads,external_stores:externalWrites,packet_reads:packetReads,policy_reads:policyReads,UUID_reads:uuidReads,events});
 }
 modelCase('Data-App0-received-1-10',0);modelCase('QoS-BTPA-NH0-App0-goodFCS-negative-unit',0,{fixture:1});
 modelCase('216-max-exact-capacity-UUID-adjacent',0,{fixture:9,id:'Z'.repeat(128),seconds:0xffffffff,accuracy:0x7fffffff,cap:216,join:'uuid-output-adjacent'});
 modelCase('readonly-UUID-in-GN-application',0,{fixture:8,join:'uuid-MPDU-body'});
 modelCase('readonly-originalPolicy-in-GN-application',0,{fixture:10,join:'policy-MPDU-body'});
 modelCase('capacity31-reaches351-and350',-1610,{cap:31});
 modelCase('known14-not-inferred-from-GN',-1607,{known:14,stages:[1,1,1,0]});
 modelCase('accuracy-outside-explicit-policy',-1608,{accuracy:0xffffffff,stages:[1,1,1,0]});
 modelCase('UUID-alphabet',-1606,{id:'bad"id',stages:[1,1,1,0]});
 modelCase('UUID-length-zero-inner-policy',-1606,{uuidBytes:0,stages:[1,1,1,0]});
 for(const [fixture,code,name,stages]of [[2,-206,'badFCS',[1,0,0,0]],[3,-203,'Protected',[1,0,0,0]],[4,-303,'secured-GN',[1,1,0,0]],[5,-306,'RHL-greater-than-MHL',[1,1,0,0]],[6,-302,'GN-version0',[1,1,0,0]],[7,-1609,'coordinates-after-raw350',[1,1,1,1]]])modelCase(name,code,{fixture,stages});
 modelCase('one-byte-short-declared-packet',-307,{bytes:75,stages:[1,1,0,0]});
 modelCase('short-MAC-before-frame-read',-202,{bytes:31,stages:[1,0,0,0],noPacket:true});
 const errors=[
  ['MPDU-header-output-alias',-1703,{outPointer:M,cap:1}],['MPDU-last-byte-output-alias',-1703,{outPointer:M+75,cap:1}],
  ['written-in-MACheader',-1703,{writtenPointer:M+3}],['OriginalPolicy-in-output-tail',-1703,{join:'policy-output-tail'}],
  ['format-before-policy-read',-201,{format:99}],['packet-budget',-1704,{bytes:65536}],['output-budget',-1704,{cap:65536}],
  ['packet-exclusive-end-wrap',-1701,{sourcePointer:0xfffffff0}],['output-exclusive-end-wrap',-1701,{outPointer:0xfffffff0}],
  ['policy-alignment',-1702,{policyPointer:P+1}],['written-alignment',-1702,{writtenPointer:W+1}],
  ['null-packet',-1700,{sourcePointer:0}],['null-policy',-1700,{policyPointer:0}],['null-written',-1700,{writtenPointer:0}]
 ];for(const [name,code,q]of errors)modelCase(name,code,{...q,stages:[0,0,0,0],early:true});
 for(const [name,code,q]of [['UUID-in-output-tail',-1703,{join:'uuid-output-tail'}],['UUID-exclusive-end-wrap',-1701,{uuidPointer:0xffffffff}],['UUID-null',-1700,{uuidPointer:0}]])modelCase(name,code,{...q,stages:[0,0,0,0],noPacket:true});
 for(const[p,h]of Object.entries({...preserved,...sourceHashes}))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Preserved source '+p);
 const report={ok:true,work_milestone:'3.352',created_utc:new Date().toISOString(),component:'pure native full-MPDU Link/GN-RX/explicit-policy OTv2 JSON/rawLPV composition',source_sha256:sourceHashes,preserved_dependencies:preserved,compiler_sha256:compilerSHA,compiler_version:'0.13.0',C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_policy_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:relative(production),sha256:elf.sha256,bytes:elf.bytes,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},production_Windows_object:{path:relative(windowsObject),sha256:sha256(fs.readFileSync(windowsObject))},test_ELF:{path:relative(testPath),sha256:test.sha256,bytes:test.bytes},single_C_fixture_source:{path:'src/its/test_its_g5_otv2_json.c',generator_symbol:'nf_its_g5_otv2_test_fixture',fixture_calls:fixtures.map(f=>({index:f.index,format:f.format,bytes:f.bytes.length,call:f.call}))},production_cases:rows,production_model_steps:rows.reduce((n,r)=>n+r.call.steps,0),observed_max_SP_drop:Math.max(...rows.map(r=>r.call.observed_SP_drop)),defensive_span_branches:{dynamically_forced:false,reason:'Unchanged classifier binds network_end=n-FCS; unchanged346success binds LPVoffset12 inGN>=44. Bounds are statically checked without return/view mocks.'},one_CPU_context_per_entry:true,host_services_or_return_presets:false,old_suites_reexecuted:false,old348raw_export_unchanged:true,PDU_header_or_CAM_schema_required:false,embedded_vendor_or_public_capture_bytes:false,hardware_access:false,network_access:false,MMIO_access:false,commands,limits:['Only own synthetic complete MPDUs, no reconstructed CiscoD62/D80 bytes or reframed public Ethernet samples.','Narrow existing Data/QoS LLC/SNAP, GNv1 unsecured SHB/BTPAorB byte profile; no PHY/OCB or complete GN receiver proof.','KnownMask15/UUID/Unixseconds/accuracy are untouched explicit caller policy, not inferred from GN_ADDR/TST/PAI or successful decoding.','JSON byte serialization is not GPS/authentication/freshness/CAM/RF/reporter-delivery evidence. Downstream float32 may lose coordinate precision.','An error here does not imply dropped348 raw export;348 is separately preserved.','CRC classification may read all declaredMPDU bytes. Exact24byte LPV read assertions apply only inside350, not globally.','Successful written4 is last per351; no atomic publication/lifetime/cache/DMA guarantee. Observed stack only covers these cases.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,observed_max_SP_drop:report.observed_max_SP_drop,production_ELF:report.production_ELF,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
