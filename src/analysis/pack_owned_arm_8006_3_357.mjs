/* Projektlokaler OWN-ELF-Packer. Kein MZIP/Boot/Upload/IOprovider.
 * --declare-own --input ELF --out NEWDIR [--chunk-data 252|508]
 * --declare-own --golden-context --zig LOCAL_ZIG --out NEWDIR
 * Nur explizite neue Outputs in build/owned-arm-8006-3.357, keine Downloads.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {packOwnedArmElf357,MAX_OWN_ELF_BYTES} from './owned_arm_8006_3_357.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const sha=b=>createHash('sha256').update(b).digest('hex');
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)};
function safePath(p){
 if(typeof p!=='string'||!p||/\0|^\\\\|^\/\/|^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(p)||/^[A-Za-z]:[^\\/]/.test(p)||p.replace(/^[A-Za-z]:/,'').includes(':'))throw Error('local_path_required');
 if(p.split(/[\\/]/).some(s=>/^(CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[0-9¹²³]+|LPT[0-9¹²³]+)(\.|$)/i.test(s.replace(/[ .]+$/,''))))throw Error('device_path');return path.resolve(p);
}
function localBytes(p,maximum,project=true){
 p=safePath(p);const info=fs.lstatSync(p),real=fs.realpathSync(p),root=fs.realpathSync(ROOT);
 if(info.isSymbolicLink()||!info.isFile()||(project&&!within(root,real)))throw Error('project_regular_file_required');
 if(info.size>maximum)throw Error('input_budget');
 const fd=fs.openSync(p,'r');try{
  const a=fs.fstatSync(fd);if(!a.isFile()||a.size>maximum||a.size!==info.size||a.ino!==info.ino||a.dev!==info.dev)throw Error('input_changed');
  const bytes=Buffer.alloc(a.size);let at=0;while(at<bytes.length){let n=fs.readSync(fd,bytes,at,bytes.length-at,null);if(!n)throw Error('input_changed');at+=n}
  const end=fs.fstatSync(fd),extra=Buffer.alloc(1);
  if(fs.readSync(fd,extra,0,1,null)||a.size!==end.size||a.mtimeMs!==end.mtimeMs||a.ctimeMs!==end.ctimeMs)throw Error('input_changed');return bytes;
 }finally{fs.closeSync(fd)}
}
function output(p){
 p=safePath(p);if(!within(path.join(ROOT,'build/owned-arm-8006-3.357'),p)||fs.existsSync(p))throw Error('new_project_build_directory_required');
 let a=path.dirname(p);while(!fs.existsSync(a))a=path.dirname(a);const r=fs.realpathSync(a),root=fs.realpathSync(ROOT);
 if(r!==root&&!within(root,r))throw Error('physical_output_ancestor');return p;
}
function parse(args){const o={};for(let i=0;i<args.length;i++){
 const k=args[i];if(!['--declare-own','--golden-context','--input','--out','--zig','--chunk-data'].includes(k)||Object.hasOwn(o,k))throw Error('arguments');
 if(['--declare-own','--golden-context'].includes(k))o[k]=true;else{const v=args[++i];if(!v||v.startsWith('--'))throw Error('arguments');o[k]=v}
 }if(o['--declare-own']!==true||!o['--out']||!!o['--input']===!!o['--golden-context'])throw Error('explicit_own_input_mode_and_output_required');
 if(o['--chunk-data']&&!['252','508'].includes(o['--chunk-data']))throw Error('chunk_profile');
 if(o['--golden-context']?(!o['--zig']||(o['--chunk-data']&&o['--chunk-data']!=='252')):!!o['--zig'])throw Error('golden_arguments');return o;}
export function runOwnedArm8006CLI(args){
 const o=parse(args),out=output(o['--out']),commands=[];
 let outCreated=false;
 const reserve=()=>{fs.mkdirSync(path.dirname(out),{recursive:true});fs.mkdirSync(out);outCreated=true;};
 const tracked=['src/analysis/owned_arm_8006_3_357.mjs','src/analysis/pack_owned_arm_8006_3_357.mjs'];
 const pins=Object.fromEntries(tracked.map(f=>[f,sha(localBytes(path.join(ROOT,f),MAX_OWN_ELF_BYTES))]));
 let input,binding=null,compiler=null;
 if(o['--golden-context']){
  if(process.platform!=='win32')throw Error('golden_requires_pinned_windows_zig');
  const gpath='src/analysis/owned_arm_context_golden_3_357.json',gb=localBytes(path.join(ROOT,gpath),16384),g=JSON.parse(gb);
  for(const [file,h]of [[g.source,g.source_sha256],[g.linker,g.linker_sha256]]){const b=localBytes(path.join(ROOT,file),MAX_OWN_ELF_BYTES);if(sha(b)!==h)throw Error('golden_source_pin');pins[file]=h}
  pins[gpath]=sha(gb);
  const zig=safePath(o['--zig']),zb=localBytes(zig,300*1024*1024,false);
  if(sha(zb)!=='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')throw Error('compiler_pin');
  compiler={version:'0.13.0',sha256:sha(zb),target:'arm-freestanding-eabi',CPU:'cortex_a9'};
  reserve();const env={...process.env,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache'),TMP:path.join(out,'temp'),TEMP:path.join(out,'temp')};fs.mkdirSync(env.TEMP);
  const run=a=>{const r=spawnSync(zig,a,{cwd:ROOT,env,encoding:'utf8',windowsHide:true,timeout:120000});commands.push({args:a.map(x=>x.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')),status:r.status,stderr:r.stderr?.replaceAll(out,'$OUT').replaceAll(ROOT,'$REPO')});if(r.error||r.status!==0){fs.writeFileSync(path.join(out,'build-failure.json'),JSON.stringify({ok:false,commands},null,2)+'\n',{flag:'wx'});throw Error('golden_compile_failed')}};
  const obj=path.join(out,'own-context.o'),elf=path.join(out,'own-context.elf');
  run(['cc','-target','arm-freestanding-eabi','-mcpu=cortex_a9','-g0','-c',path.join(ROOT,g.source),'-o',obj]);
  run(['build-exe',obj,'-target','arm-freestanding-eabi','-fno-compiler-rt','-flld','-fentry=nf_radio_entry','-T',path.join(ROOT,g.linker),'-femit-bin='+elf]);
  input=localBytes(elf,MAX_OWN_ELF_BYTES);binding=g;
  if(sha(input)!==g.ELF_sha256)throw Error('golden_ELF_mismatch');
 }else input=localBytes(o['--input'],MAX_OWN_ELF_BYTES);
 const packed=packOwnedArmElf357(input,{ownInput:true,dataBytesPerRecord:Number(o['--chunk-data']??252)});
 if(binding&&(packed.metadata.payload_sha256!==binding.payload_sha256||packed.metadata.container_sha256!==binding.container_sha256||packed.metadata.container_bytes!==binding.container_bytes))throw Error('golden_container_mismatch');
 if(!outCreated)reserve();
 const files=[['owned_arm_8006_357.bin',packed.container],['owned_arm_8006_357.c',packed.cSource],['owned_arm_8006_357.h',packed.hSource]],outputs=[];
 for(const [name,bytes]of files){fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});outputs.push({file:name,bytes:typeof bytes==='string'?Buffer.byteLength(bytes):bytes.length,sha256:sha(bytes)})}
 for(const [file,h]of Object.entries(pins))if(sha(localBytes(path.join(ROOT,file),MAX_OWN_ELF_BYTES))!==h)throw Error('source_changed');
 const manifest={ok:true,createdUtc:new Date().toISOString(),own_input_declared:true,input_kind:binding?'existing_OWN_Context_source_golden':'caller_declared_OWN_ELF',source_pins:pins,compiler,metadata:packed.metadata,outputs,commands,ARM_executed:false,adapter_calls:0,hardware:false,COM:false,network:false,new_MZIP:false,limits:['Declaration/hashes/CRCs do not prove ownership, bootability, firmwareexecution or RF safety.','Existing golden diagnostic readsMMIO/changesCP15/waitsforACKs; it is NOT started. No A5 or action permission.','Only declared file-backedLOADbytes are packed; no stack/BSS/gap bytes are invented.','Output C/H are immutable data definitions ONLY, no old hostmain or cookiepump dependency.']};
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 return{ok:true,container_bytes:packed.metadata.container_bytes,container_sha256:packed.metadata.container_sha256,selected_records:packed.metadata.selected_records,golden:!!binding,hardware:false};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){try{console.log(JSON.stringify(runOwnedArm8006CLI(process.argv.slice(2))))}catch(e){console.error(JSON.stringify({ok:false,error:e.code??e.message,hardware:false}));process.exitCode=1}}
