/* Eigener ARMv7-Softwaretest; ausschliesslich neuer eigener C-Produktionscode.
 * Vendor-DLL/Header bleiben extern/private; keine Originalfirmware oder MMIO.
 */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(path.join(ROOT,p));
const options={};for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out','--elf'].includes(k)||!v||options[k])throw Error('--zig PFAD --out NEUER_ORDNER [--elf EIGENES_ELF]');options[k]=v;}
if(process.platform!=='win32'||!options['--zig']||!options['--out'])throw Error('Windows/--zig/--out erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const out=path.resolve(options['--out']),base=path.join(ROOT,'build/unicorn-arm-status-3.343');
if(!within(base,out)||fs.existsSync(out))throw Error('Neuer Projektbuildordner erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalbProjekt');
const zig=fs.realpathSync(options['--zig']);if(sha(fs.readFileSync(zig))!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('GepinnterZig0.13.0');
const vendor='private/tools/unicorn-2.1.4',dll=fs.realpathSync(path.join(ROOT,vendor,'core/unicorn.dll')),headers=path.join(ROOT,vendor,'core/include');
if(!within(path.join(ROOT,'private'),dll)||sha(fs.readFileSync(dll))!=='010d85dce84b8f6ffaec3d5420f1b5f7768f859eb831be574c7da23e656ee8f1')throw Error('GepinnteprivateUnicornDLLerforderlich');
for(const[n,h]of Object.entries({'unicorn.h':'0414b3948a8bdd3f28451f7f2ae03b5c790d08ea93e6e02b2e4db19a0de49507','arm.h':'7746a8a6714ddfce7036a3d41c4d26c59b3edaf532458f8a8a35127eb61b0381'}))if(sha(fs.readFileSync(path.join(headers,'unicorn',n)))!==h)throw Error('Headerpin '+n);
const elfPath=fs.realpathSync(options['--elf']??path.join(ROOT,'artifacts/offline/arm-rx-status-a32-3.342.elf'));
if(!within(ROOT,elfPath))throw Error('ELF muss im Projekt liegen');const elf=fs.readFileSync(elfPath),elfSHA=sha(elf);
if(elfSHA!=='7756756b79b1687ff62b3f1ff727a6f2ca486871134b11a54c482ff714ad5ea3'||elf.length!==66948)throw Error('Nur gepinnter eigenerProduktionsbuild');
if(elf.toString('hex',0,6)!=='7f454c460101'||elf.readUInt16LE(16)!==2||elf.readUInt16LE(18)!==40||elf.readUInt32LE(24)!==0x41000000||elf.readUInt32LE(36)!==0x05000200)throw Error('ELF32LE/ARM/EABI5soft/entry');
const page=Buffer.alloc(4096),loads=[];const ph=elf.readUInt32LE(28),stride=elf.readUInt16LE(42),count=elf.readUInt16LE(44);
if(stride!==32||count>16||ph+stride*count>elf.length)throw Error('ELFprogramheaders');
for(let i=0;i<count;i++){const p=ph+i*stride;if(elf.readUInt32LE(p)!==1)continue;const offset=elf.readUInt32LE(p+4),address=elf.readUInt32LE(p+8),filesz=elf.readUInt32LE(p+16),memsz=elf.readUInt32LE(p+20),flags=elf.readUInt32LE(p+24);
 if(!filesz||filesz!==memsz||address<0x41000000||address+filesz>0x41001000||offset+filesz>elf.length||(flags!==4&&flags!==5)||loads.some(s=>address<s.address+s.bytes&&s.address<address+filesz))throw Error('Nur eigene RX/R-LOADs in einerSeite');
 elf.copy(page,address-0x41000000,offset,offset+filesz);loads.push({address,bytes:filesz,flags,offset});}
if(loads.length!==2||loads.reduce((n,x)=>n+x.bytes,0)!==880||sha(page.subarray(0,864))!=='8fb8c82a9366018a6c7fe1857aaa1ad1c32dd12b314cb3479588f485c281bc97')throw Error('Eigenes864ByteText/16ByteExidxprofil');
const vectorPath='src/analysis/arm_rx_status_vectors_3_343.json',plan=JSON.parse(read(vectorPath)),v=plan.suggested_symbols;
if(plan.vectors.length!==16||v.REQ!==0x42000020||v.OUT!==0x43000020||v.SLOT!==0x44000011||v.COPY!==0x45000013||v.SP!==0x4600ff00||v.RETURN!==0x47000000)throw Error('IndependentvectorABI');
const tracked=['src/analysis/unicorn_arm_status_3_343.c','src/analysis/run_arm_rx_status_unicorn_3_343.mjs',vectorPath,'src/rx/notfunk_arm_rx_status.c','src/rx/notfunk_arm_rx_status.h'];
const source_sha256=Object.fromEntries(tracked.map(p=>[p,sha(read(p))]));
fs.mkdirSync(out,{recursive:true});const temp=path.join(out,'temp');fs.mkdirSync(temp);
const env={...process.env,TEMP:temp,TMP:temp,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')};
const commands=[];function run(exe,args,expected=0){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:4*1024*1024});commands.push({program:exe===zig?'zig':path.basename(exe),arguments:args.map(s=>s.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),exit:r.status,stderr:r.stderr});if(r.error||r.status!==expected)throw Error('Hostaufruf '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout;}
let assertions=0;const check=(p,s)=>{assertions++;if(!p)throw Error(s);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),results=[];
const exe=path.join(out,'unicorn-arm-status.exe'),pagePath=path.join(out,'own-a32-page.bin');fs.writeFileSync(pagePath,page,{flag:'wx'});
try{
 run(zig,['cc','-target','x86_64-windows-gnu','-std=c11','-O2','-Wall','-Wextra','-Werror','-I',headers,path.join(ROOT,tracked[0]),'-lbcrypt','-o',exe]);
 function invoke(c,budget=2000,requestOverride){const x=c.input,slot=x.slot_pointer_symbol==='OUT+20'?v.OUT+20:v.SLOT,copy=x.frame_copy_symbol==='OUT+20'?v.OUT+20:x.frame_copy_override??v.COPY;
  const args=[dll,pagePath,c.case_id,requestOverride??x.request_pointer_override??v.REQ,v.OUT,x.out_capacity,slot,x.slot_capacity,x.slot_bytes,copy,x.frame_capacity,x.frame_bytes,x.arm_copy_base,x.status_word,x.arm_frame,x.frame_length,(x.frame_copy_symbol==='OUT+20'?v.OUT+20:v.COPY)+x.copy_prefix_bytes,budget].map(String);
  return JSON.parse(run(exe,args));}
 for(const c of plan.vectors){const r=invoke(c),e=c.expected;check(r.id===c.case_id,c.name+' caseidentity');check(r.returned&&r.emu_error===0,c.name+' naturalreturn');check(r.cpu_model===14&&r.api_version===0x020104ff,c.name+' pinnedAPI/A7');check(r.signed_r0===e.signed_r0,c.name+' signedCresult');
  check(r.ABI_preserved&&r.SP===v.SP&&(r.CPSR&0x23f)===0x10,c.name+' r4-r11/SP/User-ARM-LE');check(r.inputs_unchanged&&r.output_guards_unchanged&&r.stack_guards_unchanged,c.name+' wholebufferoracles');
  check(!r.trace_overflow&&!r.bad_code&&r.invalid_memory.length===0,c.name+' nofaults');check(r.code_PCs.length>0&&r.code_PCs.length<2000&&r.code_PCs.every(p=>p>=0x41000000&&p<0x41000360&&p%4===0),c.name+' actualowncodePCs');
  if(e.view_words_LE)check(equal(r.view_words,e.view_words_LE),c.name+' exactLEView');else check(r.output_whole_unchanged,c.name+' wholeoutputpreserved');
  const reads=r.memory_events.filter(x=>x.type===16),writes=r.memory_events.filter(x=>x.type===17),expand=(events,base,n)=>events.filter(x=>x.address>=base&&x.address<base+n).flatMap(x=>Array.from({length:x.size},(_,i)=>x.address+i-base));
  const slot=xSlot(c),copy=xCopy(c);
  check(equal(expand(reads,slot,Math.min(c.input.slot_capacity,64)).sort((a,b)=>a-b),e.slot_byte_read_offsets),c.name+' exactslotreadbytes');
  check(equal(expand(reads,copy,Math.min(c.input.frame_capacity,64)).sort((a,b)=>a-b),e.frame_copy_byte_read_offsets),c.name+' exactcopyreadbytes');
  check(reads.filter(x=>x.address>=v.REQ&&x.address<v.REQ+28).every(x=>x.size===4&&e.permitted_request_word_offsets.includes(x.address-v.REQ)),c.name+' requestreadscope');
  check(reads.every(x=>x.address>=v.REQ&&x.address+x.size<=v.REQ+28||x.address>=slot&&x.address+x.size<=slot+c.input.slot_capacity||x.address>=copy&&x.address+x.size<=copy+Math.min(c.input.frame_capacity,65535)||x.address>=v.STACK&&x.address+x.size<=v.STACK+v.STACK_BYTES),c.name+' onlyownedreadregions');
  const ow=writes.filter(x=>x.address>=v.OUT&&x.address<v.OUT+c.input.out_capacity);
  check(e.view_words_LE?equal(ow.flatMap(x=>Array.from({length:x.size},(_,i)=>x.address+i-v.OUT)).sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i)):ow.length===0,c.name+' exactoutputwritebytes');
  check(writes.every(x=>x.address>=v.OUT&&x.address+x.size<=v.OUT+20||x.address>=r.minimum_SP&&x.address+x.size<=v.SP),c.name+' storesonlyout/activestack');
  results.push({case_key:c.case_key,name:c.name,...r});
 }
 function xSlot(c){return c.input.slot_pointer_symbol==='OUT+20'?v.OUT+20:v.SLOT;}
 function xCopy(c){return c.input.frame_copy_symbol==='OUT+20'?v.OUT+20:c.input.frame_copy_override??v.COPY;}
 const controls=[];
 const unmapped=invoke({...plan.vectors[0],case_id:17},2000,0x8000a300);check(unmapped.id===17&&!unmapped.returned&&unmapped.emu_error===6&&unmapped.invalid_memory.some(x=>x.type===19&&x.address===0x8000a300),'UC_ERR_READ_UNMAPPED/UC_MEM_READ_UNMAPPED');controls.push({name:'deliberately-invalid-host-request-pointer-not-a-production-validity-test',...unmapped});
 const limited=invoke({...plan.vectors[0],case_id:18},1);check(limited.id===18&&!limited.returned&&limited.emu_error===0&&limited.code_PCs.length===1,'UC_OKdoesnotimplyreturnatcountlimit');controls.push({name:'instruction-budget-control',...limited});
 for(const[p,h]of Object.entries(source_sha256))check(sha(read(p))===h,'sourceunchanged '+p);
 const report={ok:true,work_milestone:'3.343',created_utc:new Date().toISOString(),component:'Actual own A32 C instructions in pinned Unicorn Cortex-A7 ARMv7 software model',source_sha256,
  production_ELF:{path:path.relative(ROOT,elfPath).replaceAll(path.sep,'/'),bytes:elf.length,sha256:elfSHA,loads,text_bytes:864,code_page_sha256:sha(page)},
  tool:{name:'Unicorn',version:'2.1.4',wheel_sha256:'c1d53d2416d270cf8a6a6e38c2530ca436494d6c7f4377a03d5eb07b25d8dc27',DLL_sha256:sha(fs.readFileSync(dll)),CPU_model:'Cortex-A7',CPU_model_enum:14,Cortex_A5_emulation_claimed:false},
  assertions,production_cases:results.length,harness_controls:controls.length,actual_guest_instruction_steps:results.reduce((n,r)=>n+r.code_PCs.length,0),results,controls,commands,
  real_ARM_hardware_execution:false,MMIO_model:false,physical_AP_access:false,network_access:false,installable_AP_image:false,radio_reception_proven:false,
  limitations:['Cortex-A5-targeted C build runs on a selected Cortex-A7 ISA emulator, not Cortex-A5 silicon','Guest data hooks record pre-access attempts; read-value parameters are not treated as loaded data','Only own guest RAM is mapped; no device,cache,DMA,IRQ or timing validation','Normal C function entry,not an AP boot image; field matching does not prove frame identity or lease']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,cases:results.length,controls:controls.length,assertions,guest_steps:report.actual_guest_instruction_steps,hardware:false,CPU:'Cortex-A7 software model'}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,source_sha256,commands},null,2)+'\n',{flag:'wx'});throw e;}
