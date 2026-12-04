/* Neuer eigener CPU-only PPC-DIAG-Build: frozen357-230Test + gesperrterGate.
 * --zig LOCAL_ZIG_0_13_0 --out NEW build/bootrom-diag-3.358/FOLDER
 * Keine Installation/Hardware/ARM-/PCI-/Radio-/DMAaktion; UART nur modelliert.
 */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {Memory} from './ppc32_integer_model.mjs';import {PPCBootDiag349} from './ppc_boot_diag_model_3_349.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig FILE --out NEWDIR');opt[k]=v}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows/explicit compiler/output required');
const sha=b=>createHash('sha256').update(b).digest('hex'),fileSHA=f=>sha(fs.readFileSync(f)),rel=f=>path.relative(ROOT,f).replaceAll(path.sep,'/');
const within=(d,p)=>{const r=path.relative(d,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)};
for(const p of [opt['--zig'],opt['--out']])if(/\0|^\\\\|^\/\/|^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(p)||p.replace(/^[A-Za-z]:/,'').includes(':'))throw Error('local path required');
const out=path.resolve(opt['--out']);if(!within(path.join(ROOT,'build/bootrom-diag-3.358'),out)||fs.existsSync(out))throw Error('fresh358 project output required');
let ancestor=path.dirname(out);while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);const physical=fs.realpathSync(ancestor),rootPhysical=fs.realpathSync(ROOT);if(physical!==rootPhysical&&!within(rootPhysical,physical))throw Error('output ancestor outside project');
const zig=fs.realpathSync(opt['--zig']);if(!fs.statSync(zig).isFile()||fileSHA(zig)!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Zig0.13 pin');
const pins={
 'src/host/notfunk_bootrom_owned_357.c':'99defbee15082d4b5247f84235ea188ece527721c7f19a8da014c12727f27cd7',
 'src/host/notfunk_bootrom_owned_357.h':'71759479470b160a2b97876c54b9c9b2369f70a09665084018a1760deee9b5e8',
 'src/host/notfunk_bootrom_owned_357_ppc.c':'da4c9f5ced52595cc89bd0da5dd5ccc57237ba5eeedab9088efcc00783c64636',
 'src/host/notfunk_radio_fwdl.c':'9a99481e1d4440252cfa744620bbca2a80d6d887f97222d2523f1afa4d22baf2',
 'src/host/notfunk_radio_fwdl.h':'e8d3611b2d1982a82ece75135b3d314c30255f36f01085923bd5cbd8b1c46ffd',
 'src/analysis/test_bootrom_owned_3_357.c':'a8e4461c016fc7290b31f1185a439a18d95ce792015736d3b1aa15e2c74ce02a',
 'src/analysis/ppc_boot_diag_model_3_349.mjs':'2397e8b9d1dcf0b0cc4e60784ede2b51d69aa4de7d6768c8f374d2eea55b95da',
 'src/analysis/ppc32_integer_model.mjs':'71af950df715d13c6d4ce74cd7da61c967e5aa9e9bb69d1cb1af8b2041013a1d',
 'src/analysis/read_ppc_build_3_310.mjs':'0d0bd02e90dcaf2220e5432e33c0bf1b72c09a93a380a6c88be804920cdd6c8e',
 'src/analysis/verify_preservation_3_301.mjs':'2ee9393a21f53f3e45076d927390867c8d643570e61eb355dc2f993987b428cf',
 'src/host/notfunk_rx_combined.S':'88441af6d7db8ce41c069dd489b4a95edf5e3b55a6328e013775a2be2519036d',
 'src/host/notfunk_rx_combined.ld':'55e8fea4db99016acaa926a7f8a4c0028787001504744275407c55af3b4c1fea'
};
for(const[f,h]of Object.entries(pins))if(fileSHA(path.join(ROOT,f))!==h)throw Error('frozen input '+f);
const prefix='src/host/notfunk_bootrom_diag_3_358',startup=prefix+'.S',main=prefix+'.c',ld=prefix+'.ld';
const sources=[startup,main,'src/host/notfunk_bootrom_owned_357.c','src/host/notfunk_radio_fwdl.c','src/analysis/test_bootrom_owned_3_357.c','src/host/notfunk_bootrom_owned_357_ppc.c'];
const tracked=[...new Set([...sources,ld,rel(import.meta.filename),...Object.keys(pins)])],sourceHashes=Object.fromEntries(tracked.map(f=>[f,fileSHA(path.join(ROOT,f))]));
fs.mkdirSync(path.dirname(out),{recursive:true});fs.mkdirSync(out);const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP);
for(const f of [startup,main,ld,rel(import.meta.filename)])fs.writeFileSync(path.join(out,path.basename(f)+'.snapshot'),fs.readFileSync(path.join(ROOT,f)),{flag:'wx'});
let assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m)},commands=[];
function run(exe,args){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',windowsHide:true,timeout:120000});commands.push({exe:exe===zig?'zig':path.basename(exe),args:args.map(x=>x.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),status:r.status,stdout:r.stdout,stderr:r.stderr});if(r.error||r.status!==0)throw Error(JSON.stringify(commands.at(-1)));return r.stdout.trim()}
function crc16(b,prev=0){let x=prev^65535;for(const v of b){x^=v<<8;for(let j=0;j<8;j++)x=((x<<1)^((x&32768)?0x1021:0))&65535}return x^65535}
function crc32(b){let x=0xffffffff;for(const v of b){x^=v;for(let j=0;j<8;j++)x=((x>>>1)^((x&1)?0xedb88320:0))>>>0}return(~x)>>>0}
function zip(b){const c=deflateRawSync(b,{level:9}),l=Buffer.alloc(31),d=Buffer.alloc(47),e=Buffer.alloc(22),crc=crc32(b);
 l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(8,8);l.writeUInt16LE(33,12);l.writeUInt32LE(crc,14);l.writeUInt32LE(c.length,18);l.writeUInt32LE(b.length,22);l.writeUInt16LE(1,26);l[30]=45;
 d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(8,10);d.writeUInt16LE(33,14);d.writeUInt32LE(crc,16);d.writeUInt32LE(c.length,20);d.writeUInt32LE(b.length,24);d.writeUInt16LE(1,28);d[46]=45;
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(l.length+c.length,16);const pad=(128-(112+l.length+c.length+d.length+22)%128)%128;e.writeUInt16LE(pad,20);
 check(inflateRawSync(c).equals(b),'ZIP roundtrip');return Buffer.concat([l,c,d,e,Buffer.alloc(pad)]);
}
// Exact compiler-generated error trap already present in frozen357 O0 parser.
// It is permitted in text; executing it is never emulated as success.
function allowed(w){if(w===0x7fe00008)return true;const op=w>>>26,xo=w>>>1&1023,spr=(w>>>16&31)|((w>>>11&31)<<5);
 if((op===10||op===11||op===31&&(xo===0||xo===32))&&(w&0x00200000))return false;
 if([7,8,10,11,12,13,14,15,16,18,20,21,23,24,25,26,27,28,29,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47].includes(op))return true;
 if(op===19)return[0,16,33,129,150,193,225,257,289,417,449,528].includes(xo);
 if(op!==31)return false;if(xo===339)return!(w&1)&&[1,8,9,287].includes(spr);if(xo===467)return!(w&1)&&[8,9].includes(spr);if(xo===83)return(w&0x001fffff)===0xa6;
 return[0,8,10,11,19,23,24,26,28,32,40,55,60,75,87,104,119,124,136,138,144,151,183,200,202,215,232,234,235,247,266,279,284,311,316,343,375,407,412,439,444,459,476,491,512,534,536,598,792,824,922,954].includes(xo);
}
const VERIFY=String.raw`param([string]$Image,[string]$PayloadSHA)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
[byte[]]$b=[IO.File]::ReadAllBytes($Image)
function BE32([int]$p){return [uint32](([uint64]$b[$p]*16777216)+([uint64]$b[$p+1]*65536)+([uint64]$b[$p+2]*256)+$b[$p+3])}
function CRC16([byte[]]$a,[int]$prev=0){[int]$v=$prev -bxor 65535;foreach($n in $a){$v=$v -bxor([int]$n -shl 8);for($i=0;$i -lt 8;$i++){if($v -band 32768){$p=4129}else{$p=0};$v=(($v -shl 1)-bxor$p)-band65535}};return($v-bxor65535)}
if($b.Length-lt112-or[Text.Encoding]::ASCII.GetString($b,0,4)-ne'MZIP'-or(BE32 4)-ne1-or(BE32 8)-ne0x02003000-or(BE32 12)-ne1-or(BE32 16)-ne1){throw 'header'}
$n=BE32 68;$output=BE32 72;$extent=BE32 76
if((BE32 56)-ne112-or(BE32 60)-ne0x02003000-or(BE32 64)-ne1-or112+$n-ne$b.Length-or$b.Length%128-ne0-or$output-gt$extent-or$extent-gt131072){throw 'span'}
if((CRC16 $b[0..55])-ne58096-or(([int]$b[52]*256)+$b[53])-ne(CRC16 $b[112..($b.Length-1)] (CRC16 $b[56..111]))){throw 'crc'}
$ms=[IO.MemoryStream]::new([byte[]]$b[112..($b.Length-1)],$false);$z=[IO.Compression.ZipArchive]::new($ms,[IO.Compression.ZipArchiveMode]::Read)
if($z.Entries.Count-ne1-or$z.Entries[0].FullName-ne'-'-or$z.Entries[0].Length-ne$output){throw 'zip'}
$dst=[IO.MemoryStream]::new();$src=$z.Entries[0].Open();$src.CopyTo($dst);[byte[]]$data=$dst.ToArray();$hash=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($data)).Replace('-','').ToLowerInvariant()
if($hash-ne$PayloadSHA-or$data.Length-ne$output){throw 'payload'}
$src.Dispose();$dst.Dispose();$z.Dispose();$ms.Dispose()
[pscustomobject]@{ok=$true;image_bytes=$b.Length;payload_bytes=$data.Length;extent=$extent;payload_sha256=$hash;ZIP_members=1}|ConvertTo-Json -Compress
`;
try{
 check(run(zig,['version'])==='0.13.0','compiler');
 const flags=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-O2','-g0','-ffreestanding','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/host')],objects=[],recipe=[];
 for(let i=0;i<sources.length;i++){
  const f=sources[i],parser=f==='src/host/notfunk_radio_fwdl.c',opts=parser?flags.map(x=>x==='-O2'?'-O0':x):flags,obj=path.join(out,'unit-'+i+'.o');
  check(parser?opts.includes('-O0')&&!opts.includes('-O2'):opts.includes('-O2'),'unit optimization');
  run(zig,['cc',...opts,...(f.endsWith('.c')?['-std=c11']:[]),...(f.endsWith('_ppc.c')?['-DNF_BOOTROM_357_ENABLE_ACTIVE=0']:[]),'-c',path.join(ROOT,f),'-o',obj]);objects.push(obj);recipe.push({unit:f,optimization:parser?'O0_REQUIRED':'O2',default_adapter_enable:0});
 }
 const elfPath=path.join(out,'notfunk-bootrom-core-diag-3.358.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_bootrom_diag_entry_358','-T',path.join(ROOT,ld),'-femit-bin='+elfPath]);
 const eb=fs.readFileSync(elfPath),elf=readPPCBuild(elfPath,sha(eb)),so=eb.readUInt32BE(32),ss=eb.readUInt16BE(46),sn=so+ss*eb.readUInt16BE(50),names=eb.subarray(eb.readUInt32BE(sn+16),eb.readUInt32BE(sn+16)+eb.readUInt32BE(sn+20));
 const sections=elf.sections.map(s=>{let name='';for(let i=0;i<eb.readUInt16BE(48);i++){let p=so+ss*i;if(eb.readUInt32BE(p+12)===s.base&&eb.readUInt32BE(p+16)===s.offset&&eb.readUInt32BE(p+20)===s.size){let a=eb.readUInt32BE(p);name=names.toString('ascii',a,names.indexOf(0,a));break}}return{...s,name}});
 const address=n=>elf.symbols.get(n),start=elf.entry,entry=address('nf_bootrom_diag_entry_358'),mainPC=address('nf_bootrom_diag_main_358'),uartPC=address('nf_bootrom_diag_putc_358'),saved=address('nf_bootrom_diag_saved_358'),bs=address('nf_bootrom_diag_bss_start_358'),be=address('nf_bootrom_diag_bss_end_358'),stack=sections.find(s=>s.name==='.stack'),top=address('nf_bootrom_diag_stack_top_358'),canary=address('nf_bootrom_diag_bss_canary_358'),selfPC=address('nf_br357_selftest'),gatePC=address('nf_bootrom_owned_357_ppc_run');
 check(start===0x02003000&&entry===start&&mainPC&&uartPC&&selfPC&&gatePC,'new entries');check(sections.every(s=>['.text','.rodata','.data','.bss','.stack'].includes(s.name)),'section profile');
 const initialized=sections.filter(s=>s.type!==8),end=Math.max(...initialized.map(s=>s.base+s.size)),extent=Math.ceil((Math.max(...sections.map(s=>s.base+s.size))-start)/4096)*4096,payload=Buffer.alloc(Math.ceil((end-start)/4)*4);
 check(extent<=131072&&stack.size===65536&&top===stack.base+65536,'fixed128KiB/64KiBstack');check(saved+8<=bs&&bs<be&&be<=stack.base&&canary>=bs&&canary+4<=be&&!(bs%4)&&!(be%4),'saved/BSS/canary separation');check(be-bs>=38304,'nonempty real selftest BSS with separately addressed canary');
 for(const s of initialized){check(s.base>=start&&s.base+s.size<=start+payload.length,'payloadspan');s.data.copy(payload,s.base-start)}
 const text=sections.filter(s=>s.flags&4),words=text.flatMap(s=>Array.from({length:s.size/4},(_,i)=>({PC:s.base+4*i,word:s.data.readUInt32BE(4*i)})));check(words.every(r=>allowed(r.word)),'scalar/canonical error-trap; noFP/SPE/cache/TLB/controlwrites');
 const codeWord=a=>{const s=text.find(s=>a>=s.base&&a+4<=s.base+s.size);if(!s)throw Error('code address');return s.data.readUInt32BE(a-s.base)};
 check(codeWord(gatePC)===0x3860f8ee&&codeWord(gatePC+4)===0x4e800020,'actual gate li-1810/blr');
 const forbidden=['owned','guards','cfg','command','bar','resident','nf_pcie_svr','nf_pcie_read_le32','nf_boot_tlb36_snapshot','nf_dma_clean_line','nf_dma_pause','nf_notfunk_c_entry','nf_notfunk_c_main','nf_radio_input','nf_mpdu_rx_pdu_ingress_selftest','nf_gn_lpv_raw_selftest','nf_otv2_location_json_selftest','nf_its_g5_otv2_json_selftest'];check(forbidden.every(n=>!elf.symbols.has(n)),'no active/legacy/ARM/241 dependencies');
 const sprWrites=[...new Set(words.filter(r=>r.word>>>26===31&&(r.word>>>1&1023)===467).map(r=>(r.word>>>16&31)|((r.word>>>11&31)<<5)))].sort((a,b)=>a-b);check(JSON.stringify(sprWrites)==='[8,9]','onlyLR/CTRwrites');
 const calls=words.filter(r=>r.word>>>26===18&&(r.word&1)).map(r=>{let d=r.word&0x3fffffc;if(d&0x2000000)d-=0x4000000;return{PC:r.PC,target:(r.PC+d)>>>0}});check(calls.every(r=>words.some(w=>w.PC===r.target)),'allBLinsideowntext');
 check(crc32(Buffer.from('123456789'))===0xcbf43926,'ZIPCRC');const zipped=zip(payload),header=Buffer.alloc(112);header.write('MZIP');[1,start,1,1].forEach((v,i)=>header.writeUInt32BE(v,4+4*i));[112,start,1,zipped.length,payload.length,extent].forEach((v,i)=>header.writeUInt32BE(v,56+4*i));header.writeUInt16BE(crc16(zipped,crc16(header.subarray(56))),52);const prev=crc16(header.subarray(0,54)),suffix=Buffer.alloc(2);let found=false;for(let v=0;v<65536;v++){suffix.writeUInt16BE(v);if(crc16(suffix,prev)===0xe2f0){suffix.copy(header,54);found=true;break}}check(found&&crc16(header.subarray(0,56))===0xe2f0,'MZIPCRC');
 const image=Buffer.concat([header,zipped]),imagePath=path.join(out,'notfunk-bootrom-core-diag-3.358.mzip'),payloadPath=path.join(out,'bootrom-diag-3.358.ppc-fixture');check(image.length%128===0&&112+header.readUInt32BE(68)===image.length,'container/alignment');fs.writeFileSync(imagePath,image,{flag:'wx'});fs.writeFileSync(payloadPath,payload,{flag:'wx'});
 const ps=path.join(out,'verify-container.ps1');fs.writeFileSync(ps,VERIFY,{flag:'wx'});const psExe=path.join(process.env.SystemRoot||'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');const containerReadback=JSON.parse(run(psExe,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',ps,'-Image',imagePath,'-PayloadSHA',sha(payload)]));check(containerReadback.ok,'independent.NETreadback');
 const kept=[2,...Array.from({length:19},(_,i)=>13+i)],ret=0x0a0025b4,monitorSP=0x0a7aff20,initial=kept.map(r=>(0xa5000000+r*0x10001)>>>0),expectedFields=[0,0,230,0xfffff8ee,0],frame=values=>'NFBRD358:'+values.map(x=>(x>>>0).toString(16).toUpperCase().padStart(8,'0')).join('')+'\r\n';
 function memory(){const m=new Memory();for(const s of sections){const r=m.map(s.name,s.base,s.size,s.flags&4?'rx':s.flags&1?'rw':'r',s.data);if(s.name==='.bss')r.bytes.fill(0xa5);if(s.name==='.stack')r.bytes.fill(0xc7)}m.map('monitor-stack',0x0a7a0000,65536,'rw');return m}
 function cpu(m,pc=start,sp=monitorSP,context={}){const c=new PPCBootDiag349(m,context);kept.forEach((r,i)=>c.r[r]=initial[i]);c.r[1]=sp;c.lr=ret;c.pc=pc;c.cr=0x5a5a5a5a;return c}
 function snapshot(c,m){return{r:Array.from(c.r),pc:c.pc,lr:c.lr,ctr:c.ctr,cr:c.cr,xer:c.xer,steps:c.steps,MSR_reads:c.MSR_reads,PVR_reads:c.PVR_reads,regions:m.regions.map(r=>({name:r.name,base:r.base,length:r.end-r.base,permissions:r.permissions,bytes:Buffer.from(r.bytes)}))}}
 function restore(s){const m=new Memory();for(const r of s.regions)m.map(r.name,r.base,r.length,r.permissions,r.bytes);const c=cpu(m);c.r.set(s.r);for(const k of ['pc','lr','ctr','cr','xer','steps','MSR_reads','PVR_reads'])c[k]=s[k];return{c,m}}
 let fork=null;const modelCases=[];
 function execute(name,c,m,{dlab=false,ready=true,fromSnapshot=false,expect,expectedUART,skipBssCheck=false}={}){
  let UART='',reads=0,privateWrites=0,selfEntries=0,gateEntries=0,mainEntries=0,bssZero=null,minSP=top,stackLow=top,stackHigh=stack.base,active=fromSnapshot,firstUART=true;const inherited=c.steps,rd=m.read8;
  m.read8=function(a){if(a===0xe0004503){reads++;return dlab?0x83:3}if(a===0xe0004505){reads++;return ready?0x60:0}return rd.call(this,a)};
  for(const[method,n]of [['write8',1],['write16',2],['write32',4]]){const orig=m[method];m[method]=function(a,v){if(method==='write8'&&a===0xe0004500){UART+=String.fromCharCode(v&255);return}if(!(a>=start&&a+n<=start+extent))throw Error('outsideprivatewrite');privateWrites++;if(a>=stack.base&&a+n<=top){stackLow=Math.min(stackLow,a);stackHigh=Math.max(stackHigh,a+n)}return orig.call(this,a,v)}}
  while(c.pc!==ret){
   if(c.steps-inherited>=30000000)throw Error('wholebootbudget');
   if(c.pc===mainPC){mainEntries++;active=true;bssZero=m.readBytes(bs,be-bs).every(x=>x===0);if(!skipBssCheck)check(bssZero,'actual full BSSzero before selftest')}
   if(c.pc===selfPC)selfEntries++;if(c.pc===gatePC)gateEntries++;
   if(c.pc===uartPC&&firstUART){firstUART=false;if(name==='normal')fork=snapshot(c,m)}
   c.step();if(active&&c.r[1]>=stack.base&&c.r[1]<=top)minSP=Math.min(minSP,c.r[1]);
  }
  check(c.r[1]===monitorSP&&c.lr===ret&&kept.every((r,i)=>c.r[r]===initial[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000)&&!m.misalignedCount,'ABI/unaligned '+name);
  check((c.r[3]|0)===expect&&UART===expectedUART,'result/frame '+name);
  check(m.readBytes(stack.base,64).every(x=>x===0xc7),'bottomstackguard '+name);
  if(name==='normal'){check(selfEntries===1&&gateEntries===1&&mainEntries===1,'one actual230test/defaultcall');check(m.read32(canary)===0,'realcanaryzero');check(m.read32(saved)===monitorSP&&m.read32(saved+4)===ret,'savedmonitorwords')}
  if(name.startsWith('guard-'))check(!selfEntries&&!gateEntries&&!reads&&!privateWrites,'entryrefusal no stores/periphery');
  if(fromSnapshot)check(!selfEntries&&!gateEntries,'no repeated selftests after realprefix snapshot');
  modelCases.push({name,result:c.r[3]|0,instruction_steps:c.steps-inherited,inherited_executed_prefix_steps:inherited,from_actual_preUART_snapshot:fromSnapshot,UART_frame:UART,UART_reads:reads,private_write_operations:privateWrites,selftest_entries:selfEntries,default_gate_entries:gateEntries,BSS_zero_at_main:bssZero,monitor_SP_LR_GPR_CR_restored:true,misaligned_accesses:m.misalignedCount,observed_private_stack_SP_drop:active?top-minSP:0,stack_store_interval:stackHigh>stack.base?{begin:stackLow,end_exclusive:stackHigh}:null,hardware_execution:false});
 }
 let m=memory();execute('normal',cpu(m),m,{expect:0,expectedUART:frame(expectedFields)});check(fork&&fork.steps>10000000,'actualselftestprefix snapshot');
 for(const[name,context]of [['LSB-reserved',{msr:0x02001201}],['EE',{msr:0x02009200}],['IS',{msr:0x02001220}],['DS',{msr:0x02001210}],['PR',{msr:0x02005200}],['PVR',{pvr:0x80200000}]]){m=memory();execute('guard-'+name,cpu(m,start,monitorSP,context),m,{expect:-381,expectedUART:''})}
 for(const[name,q]of [['UART-DLAB',{dlab:true,expect:-388}],['UART-timeout',{ready:false,expect:-387}]]){const f=restore(fork);execute(name,f.c,f.m,{...q,fromSnapshot:true,expectedUART:''})}
 for(const[f,h]of Object.entries(sourceHashes))check(fileSHA(path.join(ROOT,f))===h,'endpin '+f);
 const report={ok:true,milestone:'3.358',createdUtc:new Date().toISOString(),scope:'New CPU-only e500 diagnosis image; no APexecution or receiver claim',source_pins:sourceHashes,compiler:{version:'0.13.0',sha256:fileSHA(zig),recipe},expected_fields:expectedFields,expected_frame:frame(expectedFields),expected_frame_bytes:51,C_checks_executed_once_in_whole_boot_model:230,old_241_suite_linked_or_executed:false,default_gate:{address:gatePC,words:[codeWord(gatePC),codeWord(gatePC+4)],expected_signed_result:-1810},ELF:{path:rel(elfPath),sha256:elf.sha256,bytes:elf.bytes,entry:start,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},image:{path:rel(imagePath),bytes:image.length,sha256:sha(image),MD5:createHash('md5').update(image).digest('hex'),blocks128:image.length/128},payload:{path:rel(payloadPath),bytes:payload.length,sha256:sha(payload)},memory_extent:extent,sections:sections.map(({data,...s})=>s),layout:{saved,bss_start:bs,bss_end:be,canary,stack_bottom:stack.base,stack_top:top,raw_end:top,ceiling:0x02023000,raw_slack_bytes:0x02023000-top},SPR_write_destinations:sprWrites,compiler_error_trap_words:words.filter(r=>r.word===0x7fe00008).length,instructions:words.length,model_cases:modelCases,preUART_snapshot_from_actual_execution:{steps:fork.steps,no_callee_return_presets:true,selftests_repeated_in_UART_variants:false},independent_container_readback:containerReadback,assertions,commands,execution:{hardware:false,COM:false,network:false,install_or_transfer:false,UART_model_only:true,PCI_Radio_DMA_ARM_access:false,upload_mode_0xA5_written:false,old_sources_modified:false},limits:['Known configuredUART is intentional nativeMMIO; no global zeroMMIO claim for a futurehardwareboot.','Model uses syntheticMSR/PVR/UART; privilegedtrap/cache/IRQ/physicaltiming behavior is not proven. SupervisorBootmonitorentry is prerequisite.','BSSphysicalcanary zero alone is not everybytephysicaltrace; full dirtyBSSzeroing is verified in softwaremodel.','Selftest contextreset is syntheticRAM only, not productiveDMAreclaim. Defaultadapter context/code stays separate and blocked.','UARTcode has no finalTEMTdrain. Creturn/modelbytes do not by themselves prove completed physicalUARTdelivery.','No A5mode/ARMstart/PCI/Radio/DMA or receiver capability is authorized by this image.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,image:report.image,memory_extent:extent,raw_slack_bytes:report.layout.raw_slack_bytes,expected_frame:report.expected_frame,normal_steps:modelCases[0].instruction_steps,model_cases:modelCases.length,assertions,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_pins:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e}
