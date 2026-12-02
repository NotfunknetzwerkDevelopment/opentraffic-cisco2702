/* Real freestanding C composition, including a separately compiled typed C
 * memory-sink callback. All fixtures originate once in test_mpdu_rx_pdu_ingress.c. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
import {PPC32} from './ppc32_integer_model.mjs';
import {parsePcapngFrames} from '../bridge/pcapng_frames.mjs';
import {PcapngStream} from '../bridge/pcapng_stream.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),options={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||options[k])throw Error('--zig PFAD --out NEUER_ORDNER');options[k]=v;}
if(process.platform!=='win32'||!options['--zig']||!options['--out'])throw Error('Windows und beide Optionen erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(options['--zig']),out=path.resolve(options['--out']);
if(!within(path.join(ROOT,'build/mpdu-rx-pdu-ingress-3.348'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/mpdu-rx-pdu-ingress-3.348 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Physischer Ausgabevorfahr ausserhalb Projekt');
const compilerSHA=sha256(fs.readFileSync(zig));if(compilerSHA!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Gepinnter Zig0.13.0 erforderlich');
const productionSources=['src/rx/notfunk_mpdu_rx_pdu_ingress.c','src/its/notfunk_gn_rx_pdu.c','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_its_pdu_header.c','src/rx/notfunk_mpdu_ingress.c','src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb.c','src/export/notfunk_pcapng.c','src/export/notfunk_stream_sink.c'];
const testSource='src/rx/test_mpdu_rx_pdu_ingress.c',sources=[...productionSources,testSource];
const tracked=[...sources,'src/rx/notfunk_mpdu_rx_pdu_ingress.h','src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_its_pdu_header.h','src/rx/notfunk_mpdu_ingress.h','src/its/notfunk_its_g5.h','src/its/notfunk_gn_shb.h','src/export/notfunk_pcapng.h','src/export/notfunk_stream_sink.h','src/analysis/run_mpdu_rx_pdu_ingress_3_348.mjs','src/analysis/native_offline_entry.c','src/analysis/read_ppc_build_3_310.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs','src/bridge/pcapng_frames.mjs','src/bridge/pcapng_stream.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'fixtures'));
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of ['src/rx/notfunk_mpdu_rx_pdu_ingress.c','src/rx/notfunk_mpdu_rx_pdu_ingress.h',testSource,'src/analysis/run_mpdu_rx_pdu_ingress_3_348.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true}),status=r.status===null?null:r.status>>>0;commands.push({executable:exe===zig?'zig':path.basename(exe),arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),expected_exit:expected,actual_exit:status,stdout:r.stdout,stderr:r.stderr});if(r.error||status!==expected)throw Error('Offlineaufruf: '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
const rel=p=>path.relative(ROOT,p).replaceAll(path.sep,'/');
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
const zero=b=>Buffer.from(b).every(v=>v===0);
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const common=['-std=c11','-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/rx'),'-I',path.join(ROOT,'src/its'),'-I',path.join(ROOT,'src/export')];
 const native=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,'-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=nf_mpdu_rx_pdu_ingress_selftest',...sources.map(p=>path.join(ROOT,p)),path.join(ROOT,'src/analysis/native_offline_entry.c')];
 const exe=path.join(out,'ingress-test.exe'),countExe=path.join(out,'ingress-count.exe'),exitExe=path.join(out,'ingress-exit.exe');
 run(zig,[...native,'-o',exe]);run(exe,[]);run(zig,[...native,'-DNF_OFFLINE_COUNT','-o',countExe]);run(zig,[...native,'-DNF_OFFLINE_EXIT_CONTROL','-o',exitExe]);run(exitExe,[],17);
 const ppc=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
 const objects=[];for(let i=0;i<sources.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...ppc,...common,'-c',path.join(ROOT,sources[i]),'-o',f]);objects.push(f);}
 const ld=path.join(out,'ingress.ld'),helperLd=path.join(out,'callback.ld');
 fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { KEEP(*(.text.nf_mpdu_rx_pdu_ingress_run)) KEEP(*(.text.nf_mpdu_rx_pdu_test_fixture)) KEEP(*(.text.nf_mpdu_rx_pdu_test_abi)) *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 fs.writeFileSync(helperLd,'SECTIONS { . = 0x41000000; .text : { *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) *(.srodata*) } . = ALIGN(4096); .data : { *(.data*) *(.sdata*) } .bss : { *(.bss*) *(.sbss*) *(COMMON) } }\n',{flag:'wx'});
 const link=(obj,entry,script,target)=>run(zig,['build-exe',...obj,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry='+entry,'-T',script,'-femit-bin='+target]);
 const testPath=path.join(out,'ingress-test.elf'),prodPath=path.join(out,'ingress-production.elf'),helperPath=path.join(out,'capture-callback.elf');
 link(objects,'nf_mpdu_rx_pdu_ingress_selftest',ld,testPath);
 const test=readPPCBuild(testPath,sha256(fs.readFileSync(testPath))),tm=ownModelMemory(test);tm.map('test-query',0x45000000,0x3000,'rw');
 const self=invokeOwn(tm,test.symbols.get('nf_mpdu_rx_pdu_ingress_selftest'),[0x45000000],5000000),checks=tm.read32(0x45000000);
 check(self.result===0,'C selftest '+JSON.stringify({self,checks}));run(countExe,[],checks);
 const abiCall=invokeOwn(tm,test.symbols.get('nf_mpdu_rx_pdu_test_abi'),[0x45000000]),abi=Array.from({length:8},(_,i)=>tm.read32(0x45000000+4*i));
 check(JSON.stringify(abi)===JSON.stringify([40,4,36,140,4,48,12,524]),'Input/result/sink/capture PPC ABI');
 link(objects.slice(0,productionSources.length),'nf_mpdu_rx_pdu_ingress_run',ld,prodPath);
 link([objects.at(-1)],'nf_mpdu_rx_pdu_capture_byte',helperLd,helperPath);
 const prod=readPPCBuild(prodPath,sha256(fs.readFileSync(prodPath))),helper=readPPCBuild(helperPath,sha256(fs.readFileSync(helperPath)));
 check(!prod.undefinedSymbols.length&&!helper.undefinedSymbols.length,'Complete production and callback have no unresolved symbols');
 check(!prod.symbols.has('nf_mpdu_rx_pdu_ingress_selftest')&&!prod.symbols.has('nf_mpdu_rx_pdu_capture_byte')&&!prod.symbols.has('nf_mpdu_rx_pdu_test_fixture'),'Production excludes callback/fixtures/tests');
 check(helper.symbols.has('nf_mpdu_rx_pdu_capture_byte')&&!helper.symbols.has('nf_mpdu_rx_pdu_ingress_run')&&!helper.symbols.has('nf_mpdu_rx_pdu_ingress_selftest'),'Callback ELF only owns typed test sink');
 const nativeObj=path.join(out,'ingress-production.windows.o');run(zig,['cc','-target','x86_64-windows-gnu',...common,'-c',path.join(ROOT,productionSources[0]),'-o',nativeObj]);
 const fixtureInputs=[];
 for(let i=0;i<7;i++){
  const call=invokeOwn(tm,test.symbols.get('nf_mpdu_rx_pdu_test_fixture'),[i,0x45001000,128,0x45002000],100000),format=tm.read32(0x45002000),bytes=Buffer.from(tm.readBytes(0x45001000,call.result));
  check(call.result===[89,85,89,85,81,5,91][i]&&format===[1,2,1,2,2,2,1][i],'Single real C fixture '+i);
  fixtureInputs.push({index:i,bytes,format,expectedLink:[0,-203,-206,0,0,-202,0][i],expectedPacket:[0,1,1,-302,-502,1,0][i],generator_call:call});
 }
 const I=0x45000020,M=0x46000011,R=0x47000011,O=0x48000020,S=0x49000020,C=0x4a000020,entry=prod.symbols.get('nf_mpdu_rx_pdu_ingress_run'),callback=helper.symbols.get('nf_mpdu_rx_pdu_capture_byte'),rows=[],fixtureRows=[];
 const names=['nf_its_g5_classify','nf_gn_rx_pdu_decode','nf_gn_shb_rx_decode','nf_its_pdu_header_decode','nf_mpdu_ingress_run','nf_gn_shb_decode','nf_pcapng_begin','nf_pcapng_packet','nf_stream_send'];
 const entries=new Map(names.map(n=>[prod.symbols.get(n),n]));entries.set(callback,'callback');
 check([...entries.keys()].every(Number.isInteger)&&entries.size===10,'Own typed dependency entries');
 function observedCall(mm,args){
  const c=new PPC32(mm),SP=0x4400ff00,RET=0x0a0025b4,kept=[2,...Array.from({length:19},(_,i)=>i+13)],calls=[],active=[],counts=Object.fromEntries([...names,'callback'].map(n=>[n,0]));
  kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const saved=kept.map(r=>c.r[r]);
  c.r[1]=SP;c.minimumSP=SP;c.pc=entry;c.lr=RET;c.cr=0x5a5a5a5a;args.forEach((v,i)=>c.r[3+i]=v);
  while(c.pc!==RET){
   if(c.steps>=2000000)throw Error('348 own instruction budget');
   const pending=active.at(-1);if(pending&&c.pc===pending.LR){pending.return_step=c.steps;pending.return_value=c.r[3]|0;active.pop();}
   if(entries.has(c.pc)){
    const name=entries.get(c.pc),pc=(c.lr-4)>>>0,w=mm.fetch(pc);let delta=w&0x3fffffc;if(delta&0x2000000)delta-=0x4000000;
    const direct=w>>>26===18&&(w&3)===1&&((pc+delta)>>>0)===c.pc;
    const indirect=name==='callback'&&w===0x4e800421;
    if(!direct&&!indirect)throw Error('Actual typed call instruction missing '+name);
    const event={name,entry:c.pc,call_PC:pc,LR:c.lr,SP:c.r[1],entry_step:c.steps,arguments:Array.from(c.r.slice(3,7)),CPU_context:1};
    counts[name]++;if(name!=='callback')calls.push(event);active.push(event);
   }
   mm.observed_step=c.steps;mm.observed_phase=active.at(-1)?.name??'nf_mpdu_rx_pdu_ingress_run';c.step();
  }
  check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000)&&mm.misalignedCount===0,'348 actual ABI');
  return{result:c.r[3]|0,steps:c.steps,SP_restored:true,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],misaligned_accesses:mm.misalignedCount,observed_max_SP_drop:SP-c.minimumSP,internal_calls:calls,entry_counts:counts,single_CPU_context:true,services_used:0};
 }
 function modelCase(name,expected,{fixture=fixtureInputs[0],failAt=0xffffffff,analysis=1,profile=1,expectedLink=fixture.expectedLink,expectedPacket=fixture.expectedPacket,changes={},save=false,requestInTail=false}={}){
  const mm=ownModelMemory(prod);helper.sections.forEach((s,i)=>mm.map('own-typed-C-callback-'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
  const mpdu=Buffer.alloc(192,0x63);fixture.bytes.copy(mpdu);
  const record=Buffer.alloc(264,0xa5),result=Buffer.alloc(180,0xa5),context=Buffer.alloc(524,0x63),request=Buffer.alloc(40),sink=Buffer.alloc(12),ip=requestInTail?M+131:I;
  context.writeUInt32BE(0);context.writeUInt32BE(0,4);context.writeUInt32BE(failAt>>>0,8);
  const input=[M,192,fixture.bytes.length,fixture.format,analysis,R,256,S,256,profile];
  for(const[k,v]of Object.entries(changes)){const at={mpdu:0,mpdu_capacity:1,mpdu_bytes:2,input_format:3,analysis_enabled:4,record:5,record_capacity:6,sink:7,byte_budget:8,header_profile:9}[k];if(at!==undefined)input[at]=v;}
  input.forEach((v,i)=>request.writeUInt32BE(v>>>0,i*4));
  [changes.callback??callback,changes.context??C,changes.context_bytes??524].forEach((v,i)=>sink.writeUInt32BE(v>>>0,i*4));
  if(requestInTail)request.copy(mpdu,131);else mm.map('immutable-outer-request',I,40,'r',request);
  mm.map('immutable-MPDU-whole-capacity',M,192,'r',mpdu);mm.map('immutable-sink',S,12,'r',sink);
  mm.map('record-capacity-and-guards',R-4,264,'rw',record);mm.map('result-capacity-and-guards',O-4,180,'rw',result);mm.map('typed-callback-context',C,524,'rw',context);
  const before=mm.regions.map(region=>({region,bytes:Buffer.from(region.bytes)})),events=[],methods={};
  for(const[method,width,write]of [['read8',1,false],['read16',2,false],['read32',4,false],['read32le',4,false],['write8',1,true],['write16',2,true],['write32',4,true]]){methods[method]=mm[method];mm[method]=function(a,...rest){if(a>=M&&a<M+192||a>=R-4&&a<R+260||a>=O-4&&a<O+176||a>=C&&a<C+524)events.push({op:write?'w':'r',address:a,width,value:write?rest[0]>>>0:undefined,PC:this.currentPC,step:this.observed_step,phase:this.observed_phase});return methods[method].call(this,a,...rest);};}
  const call=observedCall(mm,[changes.request_pointer??ip,changes.result_pointer??O,changes.result_capacity??172]);Object.assign(mm,methods);
  check(call.result===expected,name+' main return');
  check(before.filter(x=>!['record-capacity-and-guards','result-capacity-and-guards','typed-callback-context','synthetic-stack'].includes(x.region.name)).every(x=>same(x.region.bytes,x.bytes)),name+' whole immutable input/code/helper capacities preserved');
  const ar=Buffer.from(mm.readBytes(R-4,264)),ao=Buffer.from(mm.readBytes(O-4,180)),ac=Buffer.from(mm.readBytes(C,524)),used=ac.readUInt32BE(0),attempts=ac.readUInt32BE(4),captured=ac.subarray(12,12+Math.min(used,512));
  const rw=events.filter(e=>e.op==='w'&&e.address>=R-4&&e.address<R+260),ow=events.filter(e=>e.op==='w'&&e.address>=O-4&&e.address<O+176),mpduReads=events.filter(e=>e.op==='r'&&e.address>=M&&e.address<M+192);
  const cc=call.entry_counts,header=fixture.index===6?26:24,network=header+8;
  let total=0,sent=0;
  if(expected===0||expected===-704){
   total=76+Math.ceil(fixture.bytes.length/4)*4;sent=expected===0?total:failAt;
   check(ao.readUInt32BE(4)===total&&ao.readUInt32BE(8)===sent&&used===sent&&attempts===sent+(expected===-704?1:0)&&cc.callback===attempts,name+' prepared record versus actual confirmed prefix');
   const words=[total,sent,expectedLink>>>0,expectedPacket>>>0,...Array(31).fill(0)];
   if(expectedLink===0)[fixture.format,header===26?0x88:8,header,network,fixture.bytes.length-(fixture.format===1?4:0)-network,0x8947,header===26?7:16,fixture.format===1?1:0].forEach((v,i)=>words[4+i]=v);
   if(expectedPacket===0)[1,3000,1,10,0xa5,1,2,12,0x12345678,40,13,0xcafe,0,0x0103,44,9,1,1,0xff,0x7e,0x11223344,6,3].forEach((v,i)=>words[12+i]=v);
   const want=Buffer.from(result);words.forEach((v,i)=>want.writeUInt32BE(v>>>0,4+i*4));
   check(same(ao,want),name+' exact 140B/35field result and entire cap/guards');
   check(ow.length===35&&ow.every(e=>e.width===4)&&JSON.stringify(ow.map(e=>e.address-O).sort((a,b)=>a-b))===JSON.stringify(Array.from({length:35},(_,i)=>4*i)),name+' 35 distinct external result stores');
   const raw=call.internal_calls.find(e=>e.name==='nf_mpdu_ingress_run');
   check(raw&&raw.return_value===expected&&ow.every(e=>e.step>=raw.return_step),name+' no outer publication before actual344 return');
   check(rw.length===total&&rw.every((e,i)=>e.width===1&&e.address===R+i),name+' exact full record byte stores');
   check(ar.subarray(4,4+sent).equals(captured)&&ar.subarray(76,76+fixture.bytes.length).equals(fixture.bytes),name+' actual typed callback/rawMPDU exact');
   check(ar.subarray(0,4).equals(record.subarray(0,4))&&ar.subarray(4+total).equals(record.subarray(4+total))&&ac.subarray(12+used).equals(context.subarray(12+used)),name+' record/context tails preserved');
   check(cc.nf_gn_shb_decode===0&&cc.nf_mpdu_ingress_run===1&&cc.nf_stream_send===1,name+' raw344analysis0 and no duplicate strictGN call');
   check(cc.nf_its_g5_classify===(analysis?1:0)&&cc.nf_gn_rx_pdu_decode===(analysis&&expectedLink===0?1:0),name+' optional fresh analysis entry counts');
   const expectGN=analysis&&expectedLink===0&&profile===1?1:0,expectPDU=expectGN&&fixture.index!==3?1:0;
   check(cc.nf_gn_shb_rx_decode===expectGN&&cc.nf_its_pdu_header_decode===expectPDU,name+' exact single GN/PDU receiver call counts');
   const decodeReads=mpduReads.filter(e=>e.phase==='nf_gn_shb_rx_decode'||e.phase==='nf_its_pdu_header_decode');
   check(decodeReads.every(e=>e.width===1&&e.address-M>=network&&e.address-M<network+50),name+' GN/PDU-only bounded byte reads; CRC/serializer unrestricted to full declaredMPDU');
   if(expected===0){const frames=parsePcapngFrames(Buffer.from(captured));check(frames.length===1&&frames[0].mpdu.equals(fixture.bytes)&&frames[0].fcs_bits_declared===(fixture.format===1?32:0),name+' unchanged host reader sees actual C bytes');}
   if(save){const file=path.join(out,'fixtures',name+'.pcapng');fs.writeFileSync(file,captured,{flag:'wx'});fixtureRows.push({name,path:rel(file),mpdu_hex:fixture.bytes.toString('hex'),input_format:fixture.format,expected_link_status:expectedLink,expected_gn_pdu_status:expectedPacket,record_bytes:total,sent_bytes:sent,complete:expected===0,return_code:expected,sha256:sha256(captured),callback_attempts:attempts});}
  }else{
   check(rw.length===0&&ow.length===0&&ar.equals(record)&&ao.equals(result)&&ac.equals(context),name+' all preflight mutables preserved');
   check(Object.values(cc).every(v=>v===0)&&mpduReads.length===0,name+' no analysis/344/serializer/stream/callback or MPDUread before preflight');
  }
  rows.push({name,expected,call,fixture_index:fixture.index,MPDU_bytes:fixture.bytes.length,input_format:fixture.format,analysis_enabled:analysis,header_profile:profile,changes,record_bytes:total,sent_bytes:sent,link_result:expectedLink,gn_pdu_result:expectedPacket,actual_callback_bytes:used,callback_attempts:attempts,events});
 }
 for(const f of fixtureInputs)modelCase(['received-1-10','protected','bad-FCS','GN-version0','PDU-truncated5','opaque-five-bytes','QoS-received-1-10'][f.index],0,{fixture:f,save:true});
 modelCase('unknown-profile',0,{profile:0,expectedPacket:-501,save:true});
 modelCase('analysis-disabled-profile-ignored',0,{analysis:0,profile:0xffffffff,expectedLink:1,expectedPacket:1,save:true});
 modelCase('readonly-request-in-MPDU-capacity-tail',0,{requestInTail:true});
 modelCase('partial-last-byte',-704,{failAt:167,save:true});
 const errors=[
  ['context-output-tail',-1103,{context:O+171,context_bytes:1}],['context-outer-request-profile-tail',-1103,{context:I+39,context_bytes:1}],
  ['context-record-tail',-1103,{context:R+255,context_bytes:1}],['record-outer-request-profile-tail',-1103,{record:I+39,record_capacity:1}],
  ['MPDU-output-tail-before-length',-1103,{mpdu:O+171,mpdu_capacity:1}],['record-capacity',-1106,{record_capacity:167}],
  ['outer-result-capacity',-1106,{result_capacity:139}],['byte-budget',-1104,{byte_budget:167}],
  ['analysis-flag',-1107,{analysis_enabled:2}],['request-end-wrap',-1101,{request_pointer:0xfffffff0}],
  ['result-end-wrap',-1101,{result_pointer:0xfffffff0}],['result-unaligned',-1102,{result_pointer:O+1}],
  ['whole-request-result-alias',-1103,{result_pointer:I}],['context-end-wrap',-1101,{context:0xfffffff0}]
 ];for(const [name,status,changes]of errors)modelCase(name,status,{changes});
 const complete=Buffer.concat(fixtureRows.filter(f=>f.complete).slice(0,3).map(f=>fs.readFileSync(path.join(ROOT,f.path)))),parsed=[];
 const decoder=new PcapngStream(f=>parsed.push(f));for(const b of complete)decoder.push(Buffer.from([b]));decoder.finish();
 check(parsed.length===3&&parsed.every((f,i)=>f.mpdu.equals(fixtureInputs[i].bytes)),'Three actual C sections as single-byte chunks');
 let partialError=null;try{parsePcapngFrames(fs.readFileSync(path.join(out,'fixtures/partial-last-byte.pcapng')));}catch(e){partialError=e.code;}
 check(partialError==='truncated_block','Actual failed callback prefix remains incomplete');
 const indexPath=path.join(out,'fixtures/index.json');fs.writeFileSync(indexPath,JSON.stringify({production_ELF_sha256:prod.sha256,fixtures:fixtureRows},null,2)+'\n',{flag:'wx'});
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(ROOT,p)))===h,'Sources preserved '+p);
 const report={ok:true,work_milestone:'3.348',created_utc:new Date().toISOString(),component:'native bounded MPDU Link/GN-RX/PDU diagnostics plus unchanged344 raw PCAPNG/typed-stream export',source_sha256:sourceHashes,compiler_sha256:compilerSHA,C_checks_per_Windows_and_PPC:checks,native_Windows_result:0,native_count_exit:checks,native_exit_control:17,observer_assertions:assertions,PPC_ABI:abi,PPC_ABI_query:abiCall,C_selftest_model:self,production_ELF:{path:rel(prodPath),sha256:prod.sha256,bytes:prod.bytes,symbols:Object.fromEntries(prod.symbols),undefined_symbols:prod.undefinedSymbols},test_callback_ELF:{path:rel(helperPath),sha256:helper.sha256,bytes:helper.bytes,symbol:'nf_mpdu_rx_pdu_capture_byte',entry:callback,context_layout:{bytes:524,used_BE32:0,attempts_BE32:4,fail_at_BE32:8,captured_bytes:12,capture_capacity:512}},test_ELF:{path:rel(testPath),sha256:test.sha256,bytes:test.bytes},production_Windows_object:{path:rel(nativeObj),sha256:sha256(fs.readFileSync(nativeObj))},single_fixture_source:{path:testSource,generator_symbol:'nf_mpdu_rx_pdu_test_fixture',calls:fixtureInputs.map(f=>f.generator_call)},production_cases:rows,production_model_steps:rows.reduce((n,r)=>n+r.call.steps,0),observed_max_SP_drop:Math.max(...rows.map(r=>r.call.observed_max_SP_drop)),fixtures_index:{path:rel(indexPath),sha256:sha256(fs.readFileSync(indexPath))},fixtures:fixtureRows,partial_callback_prefix_expected_error:partialError,defensive_unexecuted_boundaries:['Unexpected honest-callee Link/GN span inconsistency','Unexpected344 preflight/serializer/stream-preflight failures after complete outer preflight; nonzero/non704 status never reads local transfer result or commits outer result'],host_services_or_callback_return_presets:false,old_C_suites_reexecuted:false,embedded_vendor_or_public_capture_bytes:false,hardware_provider_linked_or_started:false,hardware_access:false,MMIO_access:false,network_access:false,commands,limits:['All MPDUs are single-source own synthetic C fixtures; public Ethernet captures are not reframed as80211.','Original full-MPDU ownership/FCS/source prerequisites are unchanged. No ARM/D62/D80/live lease/provider binding.','Only GN/PDU read phase excludes opaque body interpretation. Classification CRC and344 serialization/stream legitimately read full declaredMPDU/record spans.','Analysis diagnostics never filter raw export. Combined347view is wholly zero on its failure; LinkOK remains. Profile is explicit and ignored when analysis0.','35result fields commit after actual344 return0/-704; sent is the confirmed callback0 prefix, no retry or rollback. Partial block needs caller reset.','Observed stack drop applies only to these paths. Production is own freestanding RAM-model code, no installable receiver or backend transport.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,C_checks:checks,observer_assertions:assertions,production_cases:rows.length,production_model_steps:report.production_model_steps,observed_max_SP_drop:report.observed_max_SP_drop,production_ELF:report.production_ELF,callback_ELF:report.test_callback_ELF,fixtures_index:report.fixtures_index,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
