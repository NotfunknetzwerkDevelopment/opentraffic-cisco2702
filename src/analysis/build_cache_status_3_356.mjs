/* Reproduzierbarer eigener Cache-Diagnosebuild aus oeffentlichen Quellen.
 * Historische Builder und Quellen bleiben unveraendert.
 * All new files/caches stay in a new project output folder. No hardware. */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {Memory} from './ppc32_integer_model.mjs';
import {PPCCacheStatus356} from './ppc_boot_cache_model_3_356.mjs';
const HERE=import.meta.dirname,ROOT=path.resolve(HERE,'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig FILE --out NEW_PROJECT_FOLDER');opt[k]=v;}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows and both options required');
const sha=b=>createHash('sha256').update(b).digest('hex'),fileSHA=f=>sha(fs.readFileSync(f)),rel=f=>path.relative(ROOT,f).replaceAll(path.sep,'/');
const inside=(d,f)=>{const r=path.relative(d,f);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const out=path.resolve(opt['--out']);
if(!inside(path.join(ROOT,'build/cache-status3.356'),out)||fs.existsSync(out))throw Error('New allowed356 build directory required');
let ancestor=path.dirname(out);while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);
if(fs.realpathSync(ancestor)!==fs.realpathSync(ROOT)&&!inside(fs.realpathSync(ROOT),fs.realpathSync(ancestor)))throw Error('Output ancestor outside project');
const zig=fs.realpathSync(opt['--zig']);if(fileSHA(zig)!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Zig0.13 pin');
const prefix='src/host/',startup='src/host/notfunk_rx_combined.S',ld='src/host/notfunk_rx_combined.ld';
const pins={
 'src/analysis/ppc_boot_cache_model_3_356.mjs':'8815cae011cac1be82674a697d5211fc97e89f830ba0e4df34694b79953a2186',
 [startup]:'88441af6d7db8ce41c069dd489b4a95edf5e3b55a6328e013775a2be2519036d',
 [ld]:'55e8fea4db99016acaa926a7f8a4c0028787001504744275407c55af3b4c1fea',
 [prefix+'notfunk_boot_cache_probe.S']:'c0b7d44183bd7ba3092590ca48037f38cc60a7f3d9c2ecaf982bd66f0eadae72',
 [prefix+'notfunk_boot_cache_probe.h']:'77a42f583dae64692408f2d4dbee3374778d666c7949a73444c29c97059898bd',
 [prefix+'notfunk_boot_cache_main.c']:'2971f6ab736329ee4acb3267acd2d50e678a9765abc1b2ddb29cc8e5917a4288',
 'src/analysis/ppc_boot_diag_model_3_349.mjs':'2397e8b9d1dcf0b0cc4e60784ede2b51d69aa4de7d6768c8f374d2eea55b95da'
};
for(const[f,h]of Object.entries(pins))if(fileSHA(path.join(ROOT,f))!==h)throw Error('Frozen input '+f);
const sources=[startup,prefix+'notfunk_boot_cache_probe.S',prefix+'notfunk_boot_cache_main.c'];
const tracked=[...Object.keys(pins),rel(import.meta.filename),'src/analysis/ppc_boot_cache_model_3_356.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceSHA=Object.fromEntries(tracked.map(f=>[f,fileSHA(path.join(ROOT,f))]));
fs.mkdirSync(out,{recursive:true});const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp'),PYTHONDONTWRITEBYTECODE:'1'};fs.mkdirSync(env.TEMP,{recursive:true});
for(const f of [...sources,prefix+'notfunk_boot_cache_probe.h',ld,rel(import.meta.filename),'src/analysis/ppc_boot_cache_model_3_356.mjs'])fs.writeFileSync(path.join(out,path.basename(f)+'.snapshot'),fs.readFileSync(path.join(ROOT,f)),{flag:'wx'});
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},commands=[];
const run=(exe,args)=>{const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true});commands.push({executable:exe===zig?'zig':exe,arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),exit_code:r.status,stdout:r.stdout,stderr:r.stderr});if(r.error||r.status!==0)throw Error('Build command failed '+JSON.stringify(commands.at(-1)));return r.stdout.trim();};
function crc16(bytes,previous=0){let v=previous^65535;for(const b of bytes){v^=b<<8;for(let k=0;k<8;k++)v=((v<<1)^((v&0x8000)?0x1021:0))&65535;}return v^65535;}
function crc32(bytes){let v=0xffffffff;for(const b of bytes){v^=b;for(let k=0;k<8;k++)v=((v>>>1)^((v&1)?0xedb88320:0))>>>0;}return(~v)>>>0;}
function zipped(payload){const c=deflateRawSync(payload,{level:9}),l=Buffer.alloc(31),d=Buffer.alloc(47),e=Buffer.alloc(22),crc=crc32(payload);
 l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(8,8);l.writeUInt16LE(33,12);l.writeUInt32LE(crc,14);l.writeUInt32LE(c.length,18);l.writeUInt32LE(payload.length,22);l.writeUInt16LE(1,26);l[30]=45;
 d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(8,10);d.writeUInt16LE(33,14);d.writeUInt32LE(crc,16);d.writeUInt32LE(c.length,20);d.writeUInt32LE(payload.length,24);d.writeUInt16LE(1,28);d[46]=45;
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(l.length+c.length,16);const pad=(128-((112+l.length+c.length+d.length+e.length)%128))%128;e.writeUInt16LE(pad,20);
 check(inflateRawSync(c).equals(payload),'Node ZIP payload');return Buffer.concat([l,c,d,e,Buffer.alloc(pad)]);
}
function allowed(w){const op=w>>>26,xo=w>>>1&1023,spr=(w>>>16&31)|((w>>>11&31)<<5);
 if((op===10||op===11||op===31&&(xo===0||xo===32))&&(w&0x00200000))return false;
 if([7,8,10,11,12,13,14,15,16,18,20,21,23,24,25,26,27,28,29,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47].includes(op))return true;
 if(op===19)return[0,16,33,129,150,193,225,257,289,417,449,528].includes(xo);
 if(op!==31)return false;if(xo===339)return!(w&1)&&[1,8,9,287,1010,1011].includes(spr);if(xo===467)return!(w&1)&&[8,9].includes(spr);if(xo===83)return(w&0x001fffff)===0xa6;
 return[0,8,10,11,19,23,24,26,28,32,40,55,60,75,87,104,119,124,136,138,144,151,183,200,202,215,232,234,235,247,266,279,284,311,316,343,375,407,412,439,444,459,476,491,512,534,536,598,792,824,922,954].includes(xo);
}
const containerPS=String.raw`param([string]$Image,[string]$PayloadSHA)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
[byte[]]$b=[IO.File]::ReadAllBytes($Image)
function BE32([int]$p){return [uint32](([uint64]$b[$p]*16777216)+([uint64]$b[$p+1]*65536)+([uint64]$b[$p+2]*256)+$b[$p+3])}
function CRC16([byte[]]$a,[int]$prev=0){[int]$v=$prev -bxor 65535;foreach($n in $a){$v=$v -bxor ([int]$n -shl 8);for($i=0;$i -lt 8;$i++){if($v -band 32768){$p=4129}else{$p=0};$v=(($v -shl 1) -bxor $p) -band 65535}};return($v -bxor 65535)}
if($b.Length -lt 112 -or [Text.Encoding]::ASCII.GetString($b,0,4) -ne 'MZIP' -or (BE32 4) -ne 1 -or (BE32 8) -ne 0x02003000 -or (BE32 12) -ne 1 -or (BE32 16) -ne 1){throw 'header'}
$n=BE32 68;$output=BE32 72;$extent=BE32 76
if((BE32 56) -ne 112 -or (BE32 60) -ne 0x02003000 -or (BE32 64) -ne 1 -or 112+$n -ne $b.Length -or $b.Length%128 -ne 0 -or $output -gt $extent -or $extent -gt 131072){throw 'span'}
if((CRC16 $b[0..55]) -ne 58096 -or (([int]$b[52]*256)+$b[53]) -ne (CRC16 $b[112..($b.Length-1)] (CRC16 $b[56..111]))){throw 'CRC'}
$ms=[IO.MemoryStream]::new([byte[]]$b[112..($b.Length-1)],$false);$z=[IO.Compression.ZipArchive]::new($ms,[IO.Compression.ZipArchiveMode]::Read)
if($z.Entries.Count -ne 1 -or $z.Entries[0].FullName -ne '-' -or $z.Entries[0].Length -ne $output){throw 'ZIP'}
$dst=[IO.MemoryStream]::new();$src=$z.Entries[0].Open();$src.CopyTo($dst);[byte[]]$data=$dst.ToArray()
$hash=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($data)).Replace('-','').ToLowerInvariant()
if($hash -ne $PayloadSHA -or $data.Length -ne $output){throw 'payload'}
$src.Dispose();$dst.Dispose();$z.Dispose();$ms.Dispose()
[pscustomobject]@{ok=$true;image_bytes=$b.Length;payload_bytes=$data.Length;extent=$extent;payload_sha256=$hash;ZIP_members=1} | ConvertTo-Json -Compress
`;
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const flags=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-O2','-g0','-ffreestanding','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/host')];
 const objects=[];for(let i=0;i<sources.length;i++){const f=path.join(out,'unit-'+i+'.o');run(zig,['cc',...flags,...(sources[i].endsWith('.c')?['-std=c11']:[]),'-c',path.join(ROOT,sources[i]),'-o',f]);objects.push(f);}
 const elfPath=path.join(out,'notfunk-cache-status-3.356.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_notfunk_c_entry','-T',path.join(ROOT,ld),'-femit-bin='+elfPath]);
 const elf=readPPCBuild(elfPath,fileSHA(elfPath)),eb=fs.readFileSync(elfPath),sh=eb.readUInt32BE(32),st=eb.readUInt16BE(46),ni=eb.readUInt16BE(50),np=sh+st*ni,ns=eb.subarray(eb.readUInt32BE(np+16),eb.readUInt32BE(np+16)+eb.readUInt32BE(np+20));
 const sections=elf.sections.map(s=>{let name=null;for(let i=0;i<eb.readUInt16BE(48);i++){const p=sh+i*st;if(eb.readUInt32BE(p+12)===s.base&&eb.readUInt32BE(p+16)===s.offset&&eb.readUInt32BE(p+20)===s.size){const n=eb.readUInt32BE(p);name=ns.toString('ascii',n,ns.indexOf(0,n));break;}}return{...s,name};});
 const start=elf.entry,stack=sections.find(s=>s.name==='.stack'),stackTop=elf.symbols.get('nf_stack_top'),main=elf.symbols.get('nf_notfunk_c_main'),leaf=elf.symbols.get('nf_boot_cache_read');
 check(start===0x02003000&&main&&leaf&&stack.size===65536,'Entry/symbols/64KiBstack');
 check(sections.every(s=>['.text','.rodata','.data','.bss','.stack'].includes(s.name)),'Own section profile');
 const initialized=sections.filter(s=>s.type!==8),end=Math.max(...initialized.map(s=>s.base+s.size)),extent=Math.ceil((Math.max(...sections.map(s=>s.base+s.size))-start)/4096)*4096,payload=Buffer.alloc(Math.ceil((end-start)/4)*4);
 check(extent<=0x20000&&stackTop===stack.base+65536,'128KiB memory ceiling');for(const s of initialized){check(s.base>=start&&s.base+s.size<=start+payload.length,'Payload range');s.data.copy(payload,s.base-start);}
 const saved=elf.symbols.get('nf_boot_saved'),bs=elf.symbols.get('nf_bss_start'),be=elf.symbols.get('nf_bss_end');check(saved+8<=bs&&bs<=be&&be<=stack.base,'Saved monitor words outside BSS/stack');
 const words=sections.filter(s=>s.flags&4).flatMap(s=>Array.from({length:s.size/4},(_,i)=>({PC:s.base+4*i,word:s.data.readUInt32BE(4*i)})));
 check(words.every(r=>allowed(r.word)),'Scalar scope and no control/TLB/cache opcodes');
 const sprn=w=>(w>>>16&31)|((w>>>11&31)<<5),sr=words.filter(r=>r.word>>>26===31&&(r.word>>>1&1023)===339).map(r=>({...r,SPR:sprn(r.word)})),sw=words.filter(r=>r.word>>>26===31&&(r.word>>>1&1023)===467).map(r=>({...r,SPR:sprn(r.word)}));
 check(sr.filter(r=>r.SPR===1010).length===1&&sr.filter(r=>r.SPR===1011).length===1&&sw.every(r=>[8,9].includes(r.SPR)),'Only two new cache reads; LR/CTR restores only');
 const calls=words.filter(r=>r.word>>>26===18&&(r.word&1)).map(r=>{let d=r.word&0x3fffffc;if(d&0x2000000)d-=0x4000000;return{PC:r.PC,target:(r.PC+d)>>>0};});check(calls.every(r=>words.some(w=>w.PC===r.target)),'All direct calls stay in own text');
 check(crc32(Buffer.from('123456789'))===0xcbf43926,'ZIP CRC reference');const zip=zipped(payload),header=Buffer.alloc(112);header.write('MZIP');[1,start,1,1].forEach((v,i)=>header.writeUInt32BE(v,4+4*i));[112,start,1,zip.length,payload.length,extent].forEach((v,i)=>header.writeUInt32BE(v,56+4*i));header.writeUInt16BE(crc16(zip,crc16(header.subarray(56))),52);
 const prev=crc16(header.subarray(0,54)),tail=Buffer.alloc(2);let found=false;for(let v=0;v<65536;v++){tail.writeUInt16BE(v);if(crc16(tail,prev)===0xe2f0){tail.copy(header,54);found=true;break;}}check(found&&crc16(header.subarray(0,56))===0xe2f0,'MZIP header residue');
 const image=Buffer.concat([header,zip]),imagePath=path.join(out,'notfunk-cache-status-3.356.mzip'),payloadPath=path.join(out,'cache-status-3.356.ppc-fixture');check(image.length%128===0,'128byte packet count');fs.writeFileSync(imagePath,image,{flag:'wx'});fs.writeFileSync(payloadPath,payload,{flag:'wx'});
 const ps=path.join(out,'verify-container.ps1');fs.writeFileSync(ps,containerPS,{flag:'wx'});const psExe=path.join(process.env.SystemRoot||'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');const independent=JSON.parse(run(psExe,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',ps,'-Image',imagePath,'-PayloadSHA',sha(payload)]));check(independent.ok,'Independent .NET container/inflate');
 const expected=(pvr,msr,a,b)=>'NFCSR356:'+[pvr,msr,a,b].map(v=>(v>>>0).toString(16).toUpperCase().padStart(8,'0')).join('')+'\r\n';
 const modelMemory=()=>{const m=new Memory();for(const s of sections)m.map(s.name,s.base,s.size,s.flags&4?'rx':s.flags&1?'rw':'r',s.data);return m;};
 const kept=[2,...Array.from({length:19},(_,i)=>i+13)],ret=0x0a0025b4,msrDefault=0x02001200,pvrDefault=0x80212151;
 function init(m,entry,sp,args=[],context={}){const c=new PPCCacheStatus356(m,context);kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const v=kept.map(r=>c.r[r]);c.r[1]=sp;c.lr=ret;c.pc=entry;c.cr=0x5a5a5a5a;args.forEach((x,i)=>c.r[3+i]=x>>>0);return{c,v};}
 function abi(c,v,sp,label){check(c.r[1]===sp&&c.lr===ret&&kept.every((r,i)=>c.r[r]===v[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000)&&!c.memory.misalignedCount,'ABI '+label);}
 function boot(name,{msr=msrDefault,pvr=pvrDefault,a=0,b=0,dlab=false,ready=true}={}){
  const m=modelMemory();m.map('monitor-stack',0x0a7a0000,65536,'rw');const sp=0x0a7aff20,{c,v}=init(m,start,sp,[],{msr,pvr,synthetic_l1csr0:a,synthetic_l1csr1:b}),stores=[];let uart='',lcr=0,lsr=0,minSP=stackTop,lo=stackTop,hi=stack.base,active=false,leafOut=null;
  const read8=m.read8;m.read8=function(x){if(x===0xe0004503){lcr++;return dlab?0x83:3;}if(x===0xe0004505){lsr++;return ready?0x60:0;}return read8.call(this,x);};
  for(const[method,n]of [['write8',1],['write16',2],['write32',4]]){const original=m[method];m[method]=function(x,value){if(method==='write8'&&x===0xe0004500){uart+=String.fromCharCode(value&255);return;}if(!(x>=start&&x+n<=start+extent))throw Error('Nonprivate store');stores.push({PC:this.currentPC,address:x,width:n,value:value>>>0});if(x>=stack.base&&x<stackTop){lo=Math.min(lo,x);hi=Math.max(hi,x+n);}return original.call(this,x,value);};}
  while(c.pc!==ret){if(c.steps>=10000000)throw Error('Boot model budget');if(c.pc===main)active=true;if(c.pc===leaf)leafOut=c.r[3];c.step();if(active&&c.r[1]>=stack.base&&c.r[1]<=stackTop)minSP=Math.min(minSP,c.r[1]);}
  abi(c,v,sp,name);const result=c.r[3]|0,contextFail=(msr&0xc031)!==0||(pvr>>>16)!==0x8021;
  if(contextFail)check(result===-381&&uart===''&&stores.length===0&&c.cache_reads.length===0&&lcr===0&&lsr===0,'Startup guard '+name);
  else{check(c.cache_reads.length===2&&c.cache_reads[0].SPR===1010&&c.cache_reads[0].value===(a>>>0)&&c.cache_reads[1].SPR===1011&&c.cache_reads[1].value===(b>>>0),'Raw synthetic cache samples '+name);const outBytes=Buffer.from(m.readBytes(leafOut,16)),want=Buffer.alloc(16);[pvr,msr,a,b].forEach((x,i)=>want.writeUInt32BE(x>>>0,4*i));check(outBytes.equals(want),'All four actual leaf output words '+name);if(dlab)check(result===-388&&uart===''&&lcr===1&&lsr===0,'DLAB noTHR');else if(!ready)check(result===-387&&uart===''&&lcr===1&&lsr===1048576,'Timeout noTHR');else check(result===0&&uart===expected(pvr,msr,a,b)&&uart.length===43&&lcr===43&&lsr===43,'Full43B raw frame '+name);}
  return{name,synthetic_inputs:{MSR:msr,PVR:pvr,L1CSR0:a>>>0,L1CSR1:b>>>0,dlab,ready},result,instruction_steps:c.steps,MSR_reads:c.MSR_reads,PVR_reads:c.PVR_reads,cache_reads:c.cache_reads,UART_frame:uart,UART_LCR_reads:lcr,UART_LSR_reads:lsr,UART_THR_writes:uart.length,output_pointer:leafOut,stores,observed_stack_SP_drop:active?stackTop-minSP:0,observed_stack_store_interval:hi>stack.base?{begin:lo,end_exclusive:hi}:null,SP_LR_nonvolatile_ABI:true};
 }
 const boots=[boot('raw-zero'),boot('raw-enabled',{a:1,b:1}),boot('raw-opaque',{a:0xffffffff,b:0x80000000}),boot('raw-mixed',{a:0x10001,b:0x10000}),...[[1,'reserved-LSB'],[0x8000,'EE'],[0x4000,'PR-software-predicate-only'],[0x20,'IS'],[0x10,'DS']].map(([bit,name])=>boot('MSR-'+name,{msr:msrDefault|bit})),boot('PVR-other',{pvr:0x80200000}),boot('UART-DLAB',{dlab:true}),boot('UART-timeout',{ready:false})];
 function leafCase(name,{pointer=0x45000020,cap=16,msr=msrDefault,pvr=pvrDefault,a=0x12345679,b=0x87654320,success=false,code=-1800}={}){
  const m=modelMemory();m.map('direct-stack',0x44000000,65536,'rw');const high=pointer===0xffffffec,base=high?0xffffffe0:0x45000000,len=high?32:128,region=m.map('output-whole-guards',base,len,'rw',Buffer.alloc(len,0xa5)),before=Buffer.from(region.bytes),allBefore=m.regions.map(r=>Buffer.from(r.bytes));
  const sp=0x4400ff00,{c,v}=init(m,leaf,sp,[pointer,cap],{msr,pvr,synthetic_l1csr0:a,synthetic_l1csr1:b}),stores=[];const write=m.write32;m.write32=function(x,value){stores.push({PC:this.currentPC,address:x,width:4,value:value>>>0});return write.call(this,x,value);};
  while(c.pc!==ret){if(c.steps>=100)throw Error('Leaf budget');c.step();}abi(c,v,sp,name);check((c.r[3]|0)===(success?0:code),'Leaf return '+name);
  if(success){const want=Buffer.from(before);[pvr,msr,a,b].forEach((x,i)=>want.writeUInt32BE(x>>>0,pointer-base+4*i));check(Buffer.from(region.bytes).equals(want)&&stores.length===4&&stores.every((r,i)=>r.address===pointer+4*i),'All words/tails/stores '+name);check(c.cache_reads.length===2,'Actual cache reads '+name);}
  else{check(stores.length===0&&m.regions.every((r,i)=>Buffer.from(r.bytes).equals(allBefore[i])),'WholeRAM/output preservation '+name);check(c.cache_reads.length===0,'No cache reads on reject '+name);}
  return{name,args:{pointer,cap},synthetic_context:{MSR:msr,PVR:pvr,L1CSR0:a,L1CSR1:b},result:c.r[3]|0,steps:c.steps,cache_reads:c.cache_reads,stores,output_before_hex:before.toString('hex'),output_after_hex:Buffer.from(region.bytes).toString('hex'),whole_error_RAM_unchanged:!success};
 }
 const leaves=[leafCase('valid-owned16',{success:true}),leafCase('valid-high-no-wrap',{pointer:0xffffffec,success:true}),leafCase('null',{pointer:0}),...[1,2,3].map(i=>leafCase('unaligned-'+i,{pointer:0x45000020+i})),...[0,15,17,0xffffffff].map(cap=>leafCase('capacity-'+cap,{cap})),leafCase('end-wrap',{pointer:0xfffffff0}),leafCase('context-MSR',{msr:msrDefault|0x8000,code:-381}),leafCase('context-PVR',{pvr:0x80200000,code:-381})];
 const formControls=[];for(const [name,spr,rc,accepted]of [['L1CSR0',1010,0,true],['L1CSR1',1011,0,true],['L1CSR0-Rc1',1010,1,false],['L1CSR1-Rc1',1011,1,false],['unlisted1012',1012,0,false]]){const word=(31<<26)|(4<<21)|((spr&31)<<16)|((spr>>>5)<<11)|(339<<1)|rc,m=new Memory(),data=Buffer.alloc(4);data.writeUInt32BE(word>>>0);m.map('form',0x1000,4,'rx',data);const c=new PPCCacheStatus356(m);c.pc=0x1000;let error=null;try{c.step();}catch(e){error=e.message;}check((error===null)===accepted,'Exact MFSpr form '+name);formControls.push({name,word:word>>>0,accepted:error===null,error});}
 for(const[f,h]of Object.entries(sourceSHA))check(fileSHA(path.join(ROOT,f))===h,'Frozen source after run '+f);
 const report={ok:true,work_milestone:'3.356',created_utc:new Date().toISOString(),source_sha256:sourceSHA,compiler_sha256:fileSHA(zig),compiler_version:'0.13.0',node_version:process.version,zlib_version:process.versions.zlib,assertions,component:'own boot-only cache raw sample diagnostic, not Ethernet/RF driver',sources_linked:sources,production_diag_ELF:{path:rel(elfPath),sha256:elf.sha256,bytes:elf.bytes,entry:start,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},image:{path:rel(imagePath),sha256:sha(image),MD5:createHash('md5').update(image).digest('hex'),bytes:image.length,transfer_blocks_128:image.length/128},payload:{path:rel(payloadPath),sha256:sha(payload),bytes:payload.length},memory_extent:extent,sections:sections.map(({data,...s})=>s),container:{magic:'MZIP',header_bytes:112,segment_count:1,compression_kind:1,output_bytes:payload.length,header_CRC_residue:0xe2f0,segment_CRC16:header.readUInt16BE(52),trailing_bytes:0},independent_container_readback:independent,instructions:words.length,SPR_reads:sr,SPR_writes:sw,control_SPR_writes:0,direct_calls:calls,whole_image_model_cases:boots,direct_leaf_cases:leaves,narrow_adapter_controls:formControls,frame_contract:{prefix:'NFCSR356:',words:['PVR','MSR','L1CSR0','L1CSR1'],bytes:43,encoding:'8uppercaseASCIIhex per raw uint32 plusCRLF'},all_register_UART_states_synthetic:true,hardware_access:false,installed_or_transferred:false,RF_PCI_ARM_DMA_start:false,old_sources_changed:false,embedded_original_or_vendor_bytes:false,commands,limits:['MFSpr values are explicitly injected synthetic model inputs, not new cache readings.','PR/IS/DS/reserved-LSB guard models a supervisor-side software predicate, not exception-safe usermode execution. Real exceptions and partial store faults are not trapped.','L1CSR reads are sequential raw samples, not a DMA/WIMG/TLB/cache-coherence proof or IOS runtime profile.','UART putc0 has no separate final-byte drain/host-reception guarantee; only actual full later frame receipt is data evidence.','Stack observations cover executed model cases, not a universal bound. Hardware CPU/cache/timing/ordering remain unmodelled.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,image:report.image,ELF_sha256:elf.sha256,extent,boot_cases:boots.length,leaf_cases:leaves.length,assertions,hardware_access:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceSHA,commands},null,2)+'\n',{flag:'wx'});throw e;}
