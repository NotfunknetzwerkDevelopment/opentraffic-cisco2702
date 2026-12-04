/* Projektlokaler eigener DIAGNOSEimage-Build. Keine alten Builderimporte,
 * keine Installation, Originalbytes, Hardware oder Netzwerkoperationen. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {Memory} from './ppc32_integer_model.mjs';
import {PPCBootDiag349} from './ppc_boot_diag_model_3_349.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),opt={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--zig','--out'].includes(k)||!v||opt[k])throw Error('--zig PFAD --out NEUER_ORDNER');opt[k]=v;}
if(process.platform!=='win32'||!opt['--zig']||!opt['--out'])throw Error('Windows und beide Optionen erforderlich');
const sha=b=>createHash('sha256').update(b).digest('hex'),fileSHA=p=>sha(fs.readFileSync(p));
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const zig=fs.realpathSync(opt['--zig']),out=path.resolve(opt['--out']);
if(!within(path.join(ROOT,'build/mpdu-rx-pdu-diag-3.349'),out)||fs.existsSync(out))throw Error('Neuer Ordner unter build/mpdu-rx-pdu-diag-3.349 erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(fs.realpathSync(ROOT),fs.realpathSync(parent)))throw Error('Ausgabevorfahr ausserhalbProjekt');
if(fileSHA(zig)!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('Zig0.13.0 Pin');
const startup='src/host/notfunk_rx_combined.S',ld='src/host/notfunk_rx_combined.ld',main='src/host/notfunk_mpdu_rx_pdu_diag_3_349.c',test='src/rx/test_mpdu_rx_pdu_ingress.c';
if(fileSHA(path.join(ROOT,startup))!=='88441af6d7db8ce41c069dd489b4a95edf5e3b55a6328e013775a2be2519036d'||fileSHA(path.join(ROOT,ld))!=='55e8fea4db99016acaa926a7f8a4c0028787001504744275407c55af3b4c1fea')throw Error('Bewaehrtes Startup/LD veraendert');
const production=['src/rx/notfunk_mpdu_rx_pdu_ingress.c','src/its/notfunk_gn_rx_pdu.c','src/its/notfunk_gn_shb_rx.c','src/its/notfunk_its_pdu_header.c','src/rx/notfunk_mpdu_ingress.c','src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb.c','src/export/notfunk_pcapng.c','src/export/notfunk_stream_sink.c'];
const prior='evidence/mpdu-rx-pdu-ingress-final.3.348.json';
if(fileSHA(path.join(ROOT,prior))!=='4c6c637aff5c67f561fb9db4426bfb63ceb4c725be36c65342e6718a650d40e4')throw Error('Frozen348 report pin');
const priorReport=JSON.parse(fs.readFileSync(path.join(ROOT,prior)));
for(const p of [...production,test])if(fileSHA(path.join(ROOT,p))!==priorReport.source_sha256[p])throw Error('348Quelle nicht gebunden '+p);
const headers=['src/rx/notfunk_mpdu_rx_pdu_ingress.h','src/rx/notfunk_mpdu_ingress.h','src/its/notfunk_gn_rx_pdu.h','src/its/notfunk_gn_shb_rx.h','src/its/notfunk_its_pdu_header.h','src/its/notfunk_gn_shb.h','src/its/notfunk_its_g5.h','src/export/notfunk_pcapng.h','src/export/notfunk_stream_sink.h'];
for(const p of headers)if(fileSHA(path.join(ROOT,p))!==priorReport.source_sha256[p])throw Error('348Header nicht gebunden '+p);
const sources=[startup,main,...production,test],tracked=[...sources,...headers,ld,prior,'evidence/boot-build-3.277.json','evidence/combined-native-C-and-recovery-3.300.json','src/analysis/build_mpdu_rx_pdu_diag_3_349.mjs','src/analysis/ppc_boot_diag_model_3_349.mjs','src/analysis/read_ppc_build_3_310.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
const sourceHashes=Object.fromEntries(tracked.map(p=>[p,fileSHA(path.join(ROOT,p))]));
fs.mkdirSync(out,{recursive:true});
const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp'),PYTHONDONTWRITEBYTECODE:'1'};fs.mkdirSync(env.TEMP,{recursive:true});
for(const p of [startup,ld,main,'src/analysis/build_mpdu_rx_pdu_diag_3_349.mjs','src/analysis/ppc_boot_diag_model_3_349.mjs'])fs.writeFileSync(path.join(out,path.basename(p)+'.snapshot'),fs.readFileSync(path.join(ROOT,p)),{flag:'wx'});
const rel=p=>path.relative(ROOT,p).replaceAll(path.sep,'/'),commands=[];
function run(exe,args){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',timeout:120000,windowsHide:true});commands.push({executable:exe===zig?'zig':exe,arguments:args.map(a=>a.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),exit_code:r.status,stdout:r.stdout,stderr:r.stderr});if(r.error||r.status!==0)throw Error('Offlinebuild '+JSON.stringify(commands.at(-1))+' '+(r.error??''));return r.stdout.trim();}
let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
function crc16(bytes,previous=0){let v=previous^65535;for(const b of bytes){v^=b<<8;for(let bit=0;bit<8;bit++)v=((v<<1)^((v&0x8000)?0x1021:0))&65535;}return v^65535;}
function crc32(bytes){let v=0xffffffff;for(const b of bytes){v^=b;for(let bit=0;bit<8;bit++)v=((v>>>1)^((v&1)?0xedb88320:0))>>>0;}return (~v)>>>0;}
function zip(payload){
 const compressed=deflateRawSync(payload,{level:9}),local=Buffer.alloc(31),central=Buffer.alloc(47),end=Buffer.alloc(22),crc=crc32(payload);
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(payload.length,22);local.writeUInt16LE(1,26);local[30]=45;
 central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(8,10);central.writeUInt16LE(33,14);central.writeUInt32LE(crc,16);central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(payload.length,24);central.writeUInt16LE(1,28);central[46]=45;
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(local.length+compressed.length,16);
 const padding=(128-((112+local.length+compressed.length+central.length+end.length)%128))%128;end.writeUInt16LE(padding,20);
 check(inflateRawSync(compressed).equals(payload),'Node ZIP inflate exact');
 return Buffer.concat([local,compressed,central,end,Buffer.alloc(padding)]);
}
function allowedWord(w){
 const op=w>>>26,xo=(w>>>1)&1023,spr=((w>>>16)&31)|(((w>>>11)&31)<<5);
 if((op===10||op===11||op===31&&(xo===0||xo===32))&&(w&0x00200000))return false;
 if([7,8,10,11,12,13,14,15,16,18,20,21,23,24,25,26,27,28,29,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47].includes(op))return true;
 if(op===19)return [0,16,33,129,150,193,225,257,289,417,449,528].includes(xo);
 if(op!==31)return false;
 if(xo===339)return (w&1)===0&&[1,8,9,287].includes(spr);
 if(xo===467)return (w&1)===0&&[8,9].includes(spr);
 if(xo===83)return (w&0x001fffff)===0xa6;
 return [0,8,10,11,19,23,24,26,28,32,40,55,60,75,87,104,119,124,136,138,144,151,183,200,202,215,232,234,235,247,266,279,284,311,316,343,375,407,412,439,444,459,476,491,512,534,536,598,792,824,922,954].includes(xo);
}
try{
 check(run(zig,['version'])==='0.13.0','Compiler version');
 const flags=['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx','-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone','-O2','-g0','-ffreestanding','-fno-builtin','-fno-stack-protector','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections','-Wall','-Wextra','-Werror','-I',path.join(ROOT,'src/rx'),'-I',path.join(ROOT,'src/its'),'-I',path.join(ROOT,'src/export')];
 const objects=[];for(let i=0;i<sources.length;i++){const obj=path.join(out,'unit-'+i+'.o');run(zig,['cc',...flags,...(sources[i].endsWith('.c')?['-std=c11']:[]),'-c',path.join(ROOT,sources[i]),'-o',obj]);objects.push(obj);}
 const elfPath=path.join(out,'notfunk-mpdu-rx-pdu-diag-3.349.elf');run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt','--gc-sections','-fentry=nf_notfunk_c_entry','-T',path.join(ROOT,ld),'-femit-bin='+elfPath]);
 const elf=readPPCBuild(elfPath,fileSHA(elfPath)),elfBytes=fs.readFileSync(elfPath),at=elfBytes.readUInt32BE(32),stride=elfBytes.readUInt16BE(46),nameIndex=elfBytes.readUInt16BE(50),namePos=at+stride*nameIndex,nameBytes=elfBytes.subarray(elfBytes.readUInt32BE(namePos+16),elfBytes.readUInt32BE(namePos+16)+elfBytes.readUInt32BE(namePos+20));
 const sections=elf.sections.map(s=>{let name=null;for(let i=0;i<elfBytes.readUInt16BE(48);i++){const p=at+i*stride;if(elfBytes.readUInt32BE(p+12)===s.base&&elfBytes.readUInt32BE(p+16)===s.offset&&elfBytes.readUInt32BE(p+20)===s.size){const n=elfBytes.readUInt32BE(p);name=nameBytes.toString('ascii',n,nameBytes.indexOf(0,n));break;}}return{...s,name};});
 check(elf.entry===0x02003000&&sections.every(s=>['.text','.rodata','.data','.bss','.stack'].includes(s.name)),'Known boot link/section profile');
 const start=elf.entry,initialized=sections.filter(s=>s.type!==8),end=Math.max(...initialized.map(s=>s.base+s.size)),extent=Math.ceil((Math.max(...sections.map(s=>s.base+s.size))-start)/4096)*4096,payload=Buffer.alloc(Math.ceil((end-start)/4)*4);
 check(extent<=0x20000&&sections.find(s=>s.name==='.stack')?.size===65536,'Private extent<=128KiB with64KiB stack');
 for(const s of initialized){check(s.base>=start&&s.base+s.size<=start+payload.length,'Initialized section within payload');s.data.copy(payload,s.base-start);}
 const saved=elf.symbols.get('nf_boot_saved'),bssStart=elf.symbols.get('nf_bss_start'),bssEnd=elf.symbols.get('nf_bss_end'),stackTop=elf.symbols.get('nf_stack_top'),stack=sections.find(s=>s.name==='.stack');
 check(saved>=sections.find(s=>s.name==='.data').base&&saved+8<=bssStart&&bssStart<=bssEnd&&bssEnd<=stack.base&&stackTop===stack.base+65536,'Saved SP/LR outside BSS and private stack');
 const words=sections.filter(s=>s.flags&4).flatMap(s=>Array.from({length:s.size/4},(_,i)=>({PC:s.base+i*4,word:s.data.readUInt32BE(i*4)})));
 check(words.every(r=>allowedWord(r.word)),'Narrow scalar/entry opcode scope, no FP/SPE/TLB or MSR write');
 const SPRwrites=[...new Set(words.filter(r=>r.word>>>26===31&&((r.word>>>1)&1023)===467).map(r=>((r.word>>>16)&31)|(((r.word>>>11)&31)<<5)))].sort((a,b)=>a-b);
 check(JSON.stringify(SPRwrites)===JSON.stringify([8,9]),'Only LR/CTR SPR writes');
 check(crc32(Buffer.from('123456789'))===0xcbf43926,'ZIP CRC32 reference');
 const zipped=zip(payload),header=Buffer.alloc(112);header.write('MZIP');[1,start,1,1].forEach((v,i)=>header.writeUInt32BE(v,4+4*i));[112,start,1,zipped.length,payload.length,extent].forEach((v,i)=>header.writeUInt32BE(v,56+4*i));
 header.writeUInt16BE(crc16(zipped,crc16(header.subarray(56))),52);const prefixCRC=crc16(header.subarray(0,54)),suffix=Buffer.alloc(2);let matched=false;
 for(let v=0;v<65536;v++){suffix.writeUInt16BE(v);if(crc16(suffix,prefixCRC)===0xe2f0){suffix.copy(header,54);matched=true;break;}}
 check(matched&&crc16(header.subarray(0,56))===0xe2f0,'MZIP header CRC residue');
 const image=Buffer.concat([header,zipped]),imagePath=path.join(out,'notfunk-mpdu-rx-pdu-diag-3.349.mzip'),payloadPath=path.join(out,'diag-3.349.ppc-fixture');
 check(image.length%128===0&&112+header.readUInt32BE(68)===image.length,'Exact one-segment MZIP and128byte transfer alignment');
 fs.writeFileSync(imagePath,image,{flag:'wx'});fs.writeFileSync(payloadPath,payload,{flag:'wx'});
 const verifier=path.join(out,'verify_container.ps1');fs.writeFileSync(verifier,"param([string]$Image,[string]$ExpectedPayloadSHA)\n$ErrorActionPreference='Stop'\nSet-StrictMode -Version Latest\nAdd-Type -AssemblyName System.IO.Compression\n[byte[]]$b=[System.IO.File]::ReadAllBytes($Image)\nfunction BE32([int]$offset) { return [uint32](([uint64]$b[$offset]*16777216)+([uint64]$b[$offset+1]*65536)+([uint64]$b[$offset+2]*256)+$b[$offset+3]) }\nfunction CRC16([byte[]]$data,[int]$previous=0) {\n [int]$v=$previous -bxor 65535\n foreach($item in $data){$v=$v -bxor ([int]$item -shl 8);for($bit=0;$bit -lt 8;$bit++){if($v -band 32768){$poly=4129}else{$poly=0};$v=(($v -shl 1) -bxor $poly) -band 65535}}\n return ($v -bxor 65535)\n}\nif($b.Length -lt 112 -or [Text.Encoding]::ASCII.GetString($b,0,4) -ne 'MZIP' -or (BE32 4) -ne 1 -or (BE32 8) -ne 0x02003000 -or (BE32 12) -ne 1 -or (BE32 16) -ne 1){throw 'MZIP header'}\n$a=BE32 56;$address=BE32 60;$kind=BE32 64;$n=BE32 68;$output=BE32 72;$extent=BE32 76\nif($a -ne 112 -or $address -ne 0x02003000 -or $kind -ne 1 -or $a+$n -ne $b.Length -or $b.Length%128 -ne 0 -or $output -gt $extent -or $extent -gt 131072){throw 'MZIP span'}\n[byte[]]$header=$b[0..55];[byte[]]$table=$b[56..111];[byte[]]$zip=$b[112..($b.Length-1)]\nif((CRC16 $header) -ne 58096 -or (([int]$b[52] -shl 8)+$b[53]) -ne (CRC16 $zip (CRC16 $table))){throw 'MZIP CRC'}\nif($zip[8] -ne 8 -or $zip[9] -ne 0){throw 'ZIP method'}\n$zipStream=[System.IO.MemoryStream]::new($zip,$false)\n$archive=[System.IO.Compression.ZipArchive]::new($zipStream,[System.IO.Compression.ZipArchiveMode]::Read)\nif($archive.Entries.Count -ne 1 -or $archive.Entries[0].FullName -ne '-' -or $archive.Entries[0].Length -ne $output){throw 'ZIP profile'}\n$memory=[System.IO.MemoryStream]::new();$entryStream=$archive.Entries[0].Open();$entryStream.CopyTo($memory);[byte[]]$data=$memory.ToArray()\n$hash=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($data)).Replace('-','').ToLowerInvariant()\nif($data.Length -ne $output -or $hash -ne $ExpectedPayloadSHA){throw 'ZIP readback differs'}\n$entryStream.Dispose();$archive.Dispose();$zipStream.Dispose();$memory.Dispose()\n[pscustomobject]@{ok=$true;image_bytes=$b.Length;payload_bytes=$data.Length;extent=$extent;ZIP_members=1;payload_sha256=$hash;PowerShell=$PSVersionTable.PSVersion.ToString();CLR=[Environment]::Version.ToString()} | ConvertTo-Json -Compress\n",{flag:'wx'});
 const powershell=path.join(process.env.SystemRoot||'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
 const independentContainer=JSON.parse(run(powershell,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',verifier,'-Image',imagePath,'-ExpectedPayloadSHA',sha(payload)]));check(independentContainer.ok,'Independent .NET ZIP/MZIP/CRC readback');
 const expectedFields=[0,52,140,40,0x34900348,0,0,0],expectedFrame='NFMPD349:'+expectedFields.map(v=>v.toString(16).toUpperCase().padStart(8,'0')).join('')+'\r\n';
 function modelCase(name,{msr=0x02001200,pvr=0x80212151,dlab=false,ready=true}={}){
  const m=new Memory();for(const s of sections)m.map(s.name,s.base,s.size,s.flags&4?'rx':s.flags&1?'rw':'r',s.data);
  m.map('monitor-stack',0x0a7a0000,65536,'rw');const monitorSP=0x0a7aff20,returnPC=0x0a0025b4,c=new PPCBootDiag349(m,{msr,pvr}),kept=[2,...Array.from({length:19},(_,i)=>i+13)];
  kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const keptValues=kept.map(r=>c.r[r]);c.r[1]=monitorSP;c.lr=returnPC;c.pc=start;c.minimumSP=monitorSP;c.cr=0x5a5a5a5a;
  let UART='',UARTreads=0,privateWrites=0,lowestStackStore=stackTop,highestStackStoreEnd=stack.base,minimumPrivateSP=stackTop,stackSPsamples=0,stackActive=false;
  const methods={};for(const method of ['read8','write8','write16','write32'])methods[method]=m[method];
  m.read8=function(a){if(a===0xe0004503){UARTreads++;return dlab?0x83:3;}if(a===0xe0004505){UARTreads++;return ready?0x60:0;}return methods.read8.call(this,a);};
  for(const[method,width]of [['write8',1],['write16',2],['write32',4]])m[method]=function(a,v){if(method==='write8'&&a===0xe0004500){UART+=String.fromCharCode(v&255);return;}privateWrites++;if(a>=stack.base&&a<stackTop){lowestStackStore=Math.min(lowestStackStore,a);highestStackStoreEnd=Math.max(highestStackStoreEnd,a+width);}if(!(a>=start&&a+width<=start+extent))throw Error('Unexpected store outside private image');return methods[method].call(this,a,v);};
  while(c.pc!==returnPC){if(c.steps>=30000000)throw Error('Whole bootmodel budget');if(c.pc===elf.symbols.get('nf_notfunk_c_main'))stackActive=true;c.step();if(stackActive&&c.r[1]>=stack.base&&c.r[1]<=stackTop){minimumPrivateSP=Math.min(minimumPrivateSP,c.r[1]);stackSPsamples++;}}
  const result=c.r[3]|0;check(c.r[1]===monitorSP&&c.lr===returnPC&&kept.every((r,i)=>c.r[r]===keptValues[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000)&&m.misalignedCount===0,'Monitor SP/LR/nonvolatileGPR/CR/unaligned invariants '+name);
  if(name==='normal')check(result===0&&UART===expectedFrame&&UART.length===75&&highestStackStoreEnd<=stackTop,'52 synthetic C CHECKs/frame and valid monitor return');
  else if(name==='UART-DLAB')check(result===-388&&UART===''&&UARTreads===1,'DLAB return without THRwrite');
  else if(name==='UART-timeout')check(result===-387&&UART===''&&UARTreads===1048577,'Bounded UARTpolling return');
  else check(result===-381&&UART===''&&UARTreads===0&&privateWrites===0,'Context refusal before private/UARTstores '+name);
  return{name,result,instruction_steps:c.steps,MSR_reads:c.MSR_reads,PVR_reads:c.PVR_reads,monitor_SP_restored:true,preserved_GPRs:kept,preserved_CR_fields:[2,3,4],UART_frame:UART,UART_reads:UARTreads,own_private_write_operations:privateWrites,observed_private_stack_SP_drop:stackSPsamples?stackTop-minimumPrivateSP:0,observed_private_stack_store_interval:highestStackStoreEnd>stack.base?{begin:lowestStackStore,end_exclusive:highestStackStoreEnd}:null,stack_SP_samples:stackSPsamples,SP_sampling_starts_at_main_entry:true,misaligned_accesses:m.misalignedCount,hardware_execution:false};
 }
 const modelCases=[modelCase('normal'),modelCase('MSR-LE',{msr:0x02001201}),modelCase('MSR-EE',{msr:0x02009200}),modelCase('MSR-IR',{msr:0x02001220}),modelCase('MSR-DR',{msr:0x02001210}),modelCase('MSR-PR',{msr:0x02005200}),modelCase('PVR-other',{pvr:0x80200000}),modelCase('UART-DLAB',{dlab:true}),modelCase('UART-timeout',{ready:false})];
 const adapterControls=[];for(const [name,w,accept]of [['PVR-canonical',0x7d1f42a6,true],['PVR-Rc1',0x7d1f42a7,false],['unlisted-SPR286',0x7d1e42a6,false],['MFMSR-canonical',0x7d0000a6,true],['MFMSR-reserved-bit',0x7d0100a6,false]]){
  const m=new Memory(),b=Buffer.alloc(4);b.writeUInt32BE(w);m.map('own-form-control',0x1000,4,'rx',b);const c=new PPCBootDiag349(m);c.pc=0x1000;let error=null;try{c.step();}catch(e){error=e.message;}check((error===null)===accept,'Narrow adapter form '+name);adapterControls.push({name,word:w,accepted:error===null,error});
 }
 for(const[p,h]of Object.entries(sourceHashes))check(fileSHA(path.join(ROOT,p))===h,'Source unchanged '+p);
 const report={ok:true,work_milestone:'3.349',created_utc:new Date().toISOString(),component:'own installable-format software DIAGNOSE image, no RF receiver',source_sha256:sourceHashes,compiler_sha256:fileSHA(zig),compiler_version:'0.13.0',node_version:process.version,zlib_version:process.versions.zlib,assertions,expected_C_checks:52,expected_native_fields:expectedFields,expected_native_UART_frame:expectedFrame,image:{path:rel(imagePath),sha256:sha(image),MD5:createHash('md5').update(image).digest('hex'),bytes:image.length,transfer_blocks_128:image.length/128},production_diag_ELF:{path:rel(elfPath),sha256:elf.sha256,bytes:elf.bytes,entry:start,symbols:Object.fromEntries(elf.symbols),undefined_symbols:elf.undefinedSymbols},payload:{path:rel(payloadPath),sha256:sha(payload),bytes:payload.length},memory_extent:extent,sections:sections.map(({data,...s})=>s),SPR_write_destinations:SPRwrites,instructions:words.length,container:{magic:'MZIP',header_bytes:112,entry:start,segment_count:1,compression_kind:1,compressed_bytes:zipped.length,output_bytes:payload.length,memory_extent:extent,header_CRC_residue:0xe2f0,segment_CRC16:header.readUInt16BE(52),trailing_bytes:0},independent_container_readback:independentContainer,whole_image_model_cases:modelCases,narrow_adapter_controls:adapterControls,known_UART_base:0xe0004500,callback_is_real_relinked_RAM_function:true,callback_address:elf.symbols.get('nf_mpdu_rx_pdu_capture_byte'),synthetic_inputs_only:true,embedded_vendor_or_original_bytes:false,hardware_access:false,install_or_transfer_executed:false,radio_or_PCI_or_ARM_or_DMA_start:false,network_access:false,commands,limits:['Only synthetic software selftests are linked, with a real typed RAMsink; UART only emits the own diagnostic summary.','Whole-image model uses synthetic MSR/PVR/UART states and unchanged integer engine, no physical CPU/cache/IRQ/DMA proof.','Stack figures cover observed execution paths only; valid SP samples are separated from transient LIS address construction.','Old3.298 native success and3.299b recovery are historical; Root alone performs any newly authorized hardware operation and fresh recovery.','This is a DIAGNOSEimage in the known boot format, not installable receiver firmware or an OpenTraffic backend contract.']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,image:report.image,expected_native_UART_frame:expectedFrame,model_cases:modelCases.length,normal_steps:modelCases[0].instruction_steps,observed_stack_SP_drop:modelCases[0].observed_private_stack_SP_drop,assertions,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sourceHashes,commands},null,2)+'\n',{flag:'wx'});throw e;}
