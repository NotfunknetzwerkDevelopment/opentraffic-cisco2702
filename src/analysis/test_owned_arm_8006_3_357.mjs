/* Kleine eigene ELF-/CRC-/Chunktests und echte C-Coreplan-Aufrufe.
 * usage: node THIS GOLDEN_OWN_ELF REVIEWED_CORE_ELF NEW_PROJECT_REPORT|-
 * Kein ARM/Adapter/IO/Boot, keine alten230Tests, keine Originaleingabe. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {packOwnedArmElf357,crcOwned8006} from './owned_arm_8006_3_357.mjs';
import {readPPCBuild} from './read_ppc_build_3_310.mjs';
import {ownModelMemory,invokeOwn} from './offline_ppc_calls_3_308.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const sha=b=>createHash('sha256').update(b).digest('hex');
let checks=0,rejections=0;const check=(v,m)=>{checks++;if(!v)throw Error(m)};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
function reject(fn,code){let e;try{fn()}catch(x){e=x}check(!!e&&(!code||e.code===code),'reject '+code+' actual '+e?.code);rejections++}
function crcOracle(bytes){let r=0n;for(const x of bytes){r=(r<<8n)^BigInt(x);for(let i=39;i>=32;i--)if(r&(1n<<BigInt(i)))r^=0x104c11db7n<<BigInt(i-32)}
 r<<=32n;for(let i=63;i>=32;i--)if(r&(1n<<BigInt(i)))r^=0x104c11db7n<<BigInt(i-32);return Number(r)}
function elfFixture(lengths=[8],targets=lengths.map((_,i)=>i*0x1000)){
 const phnum=lengths.length,starts=[];let cursor=Math.max(256,52+32*phnum);cursor=(cursor+3)&~3;
 for(const n of lengths){starts.push(cursor);cursor+=n}
 const strOff=(cursor+3)&~3,symOff=strOff+8,shoff=symOff+32,b=Buffer.alloc(shoff+40*(phnum+3));
 b.set([127,69,76,70,1,1,1]);b.writeUInt16LE(2,16);b.writeUInt16LE(40,18);b.writeUInt32LE(1,20);b.writeUInt32LE(52,28);b.writeUInt32LE(shoff,32);b.writeUInt32LE(0x05000200,36);b.writeUInt16LE(52,40);b.writeUInt16LE(32,42);b.writeUInt16LE(phnum,44);b.writeUInt16LE(40,46);b.writeUInt16LE(phnum+3,48);
 for(let i=0;i<phnum;i++){
  const p=52+32*i,s=shoff+40*(i+1),n=lengths[i];
  [1,starts[i],targets[i],targets[i],n,n,5,4].forEach((x,j)=>b.writeUInt32LE(x,p+4*j));
  b.writeUInt32LE(1,s+4);b.writeUInt32LE(6,s+8);b.writeUInt32LE(targets[i],s+12);b.writeUInt32LE(starts[i],s+16);b.writeUInt32LE(n,s+20);
  for(let j=0;j<n;j++)b[starts[i]+j]=(i*31+j*7+3)&255;
 }
 b.write('\0_start\0',strOff,'ascii');const strSec=shoff+40*(phnum+1),symSec=strSec+40;
 b.writeUInt32LE(3,strSec+4);b.writeUInt32LE(strOff,strSec+16);b.writeUInt32LE(8,strSec+20);
 b.writeUInt32LE(2,symSec+4);b.writeUInt32LE(symOff,symSec+16);b.writeUInt32LE(32,symSec+20);b.writeUInt32LE(phnum+1,symSec+24);b.writeUInt32LE(16,symSec+36);
 b.writeUInt32LE(1,symOff+16);b.writeUInt32LE(lengths[0],symOff+24);b[symOff+28]=0x12;b.writeUInt16LE(1,symOff+30);
 return{b,starts,lengths,targets};
}
function audit(f,p){
 const b=Buffer.from(p.container),expected=Buffer.alloc(256);expected.write('Aironet Wireless');expected.writeUInt32LE(0x8006,0x8c);check(same(b.subarray(0,256),expected),'whole file header');
 let at=256,load=0,offset=0,dataRecords=0;
 while(at<b.length-16){
  const tag=b.readUInt32LE(at),a=b.readUInt32LE(at+4),n=b.readUInt32LE(at+8),data=n-4;
  check(tag===1&&n>=4&&n<=512&&n%2===0&&n!==16,'body profile');
  check(a===f.targets[load]+offset,'target progression');check(same(b.subarray(at+16,at+16+data),f.b.subarray(f.starts[load]+offset,f.starts[load]+offset+data)),'whole payloadcopy');
  check(b.readUInt32BE(at+12)===crcOracle(b.subarray(at,at+12)),'independent header CRC');
  check(b.readUInt32BE(at+12+n)===crcOracle(b.subarray(at+16,at+12+n)),'independent body CRC');
  offset+=data;if(offset===f.lengths[load]){load++;offset=0}at+=16+n;dataRecords++;
 }
 check(load===f.lengths.length&&offset===0,'all data covered once');check(b.readUInt32LE(at)===4&&b.readUInt32LE(at+4)===0&&b.readUInt32LE(at+8)===0&&b.readUInt32BE(at+12)===crcOracle(b.subarray(at,at+12))&&at+16===b.length,'exact terminal');
 check(dataRecords+1===p.metadata.selected_records,'recordcount');
 const numbers=p.cSource.match(/\[\]=\{([\s\d,]+)\};/)[1].split(',').map(x=>Number(x.trim()));
 check(same(numbers,b),'entire generatedC data bytes');check(p.cSource.includes('const uint32_t nf_owned_arm_8006_357_bytes='+b.length+'u;'),'data-only length');
}
const [goldenFile,coreFile,output]=process.argv.slice(2);if(!goldenFile||!coreFile||!output)throw Error('GOLDEN_OWN_ELF CORE_ELF NEW_PROJECT_REPORT|-');
const realRoot=fs.realpathSync(ROOT),inside=p=>{const r=path.relative(realRoot,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)};
for(const file of [goldenFile,coreFile]){
 const p=path.resolve(file);if(!inside(p)||/\0|^\\\\|^\/\//.test(file)||p.split(/[\\/]/).some(x=>/^(CON|PRN|AUX|NUL|COM\d+|LPT\d+)(\.|$)/i.test(x.replace(/[ .]+$/,''))))throw Error('project local input required');
 const s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.size>4*1024*1024||!inside(fs.realpathSync(file)))throw Error('project regular input required');
}
let out;if(output!=='-'){out=path.resolve(output);if(!inside(out)||fs.existsSync(out))throw Error('new project report required');let d=path.dirname(out);while(!fs.existsSync(d))d=path.dirname(d);if(fs.realpathSync(d)!==realRoot&&!inside(fs.realpathSync(d)))throw Error('physical output ancestor')}
check(crcOwned8006(Buffer.from('123456789'))===crcOracle(Buffer.from('123456789')),'CRC checkvector independent polynomial');
const positives=[];
for(const [n,chunk]of [[4,252],[8,252],[12,252],[16,252],[248,252],[252,252],[264,252],[508,508],[520,508]]){
 const f=elfFixture([n]),before=sha(f.b),p=packOwnedArmElf357(f.b,{ownInput:true,dataBytesPerRecord:chunk});audit(f,p);check(sha(f.b)===before,'input preserved');positives.push({name:'data'+n+'chunk'+chunk,container:p.container});
}
const multi=elfFixture([12,20],[0,0x1000]);audit(multi,packOwnedArmElf357(multi.b,{ownInput:true}));
const mutations=[['class',b=>b[4]=2],['endian',b=>b[5]=2],['machine',b=>b.writeUInt16LE(20,18)],['entry',b=>b.writeUInt32LE(4,24)],['flags',b=>b.writeUInt32LE(0x05000400,36)],['phspan',b=>b.writeUInt32LE(0xfffffff0,28)],['shspan',b=>b.writeUInt32LE(0xfffffff0,32)],['BSS',b=>b.writeUInt32LE(12,72)],['paddr',b=>b.writeUInt32LE(4,64)],['WX',b=>b.writeUInt32LE(7,76)],['odd',b=>{b.writeUInt32LE(7,68);b.writeUInt32LE(7,72)}],['dynamic',b=>b.writeUInt32LE(2,52)],['filespan',b=>b.writeUInt32LE(0xfffffff0,56)],['targetend',b=>{b.writeUInt32LE(0x3fffc,60);b.writeUInt32LE(0x3fffc,64)}]];
for(const [name,change]of mutations){const f=elfFixture();change(f.b);reject(()=>packOwnedArmElf357(f.b,{ownInput:true}));}
const overlap=elfFixture([8,8],[0,4]);reject(()=>packOwnedArmElf357(overlap.b,{ownInput:true}),'load_target_overlap');
const noSymbols=elfFixture();noSymbols.b.writeUInt32LE(1,noSymbols.b.readUInt32LE(32)+3*40+4);reject(()=>packOwnedArmElf357(noSymbols.b,{ownInput:true}),'defined_symbol_audit_required');
const onlyNull=elfFixture();onlyNull.b.writeUInt32LE(16,onlyNull.b.readUInt32LE(32)+3*40+20);reject(()=>packOwnedArmElf357(onlyNull.b,{ownInput:true}),'defined_symbol_audit_required');
const noAlloc=elfFixture();noAlloc.b.writeUInt32LE(4,noAlloc.b.readUInt32LE(32)+40+8);reject(()=>packOwnedArmElf357(noAlloc.b,{ownInput:true}),'entry_exec_section_required');
for(const idx of [20,0xffff]){const f=elfFixture(),sym=f.b.readUInt32LE(f.b.readUInt32LE(32)+120+16);f.b.writeUInt16LE(idx,sym+30);reject(()=>packOwnedArmElf357(f.b,{ownInput:true}));}
const thumb=elfFixture(),ts=thumb.b.readUInt32LE(thumb.b.readUInt32LE(32)+120+16);thumb.b[ts+28]=0x1d;reject(()=>packOwnedArmElf357(thumb.b,{ownInput:true}),'thumb_function_profile');
reject(()=>packOwnedArmElf357(elfFixture([0]).b,{ownInput:true}),'file_backed_load_required');
reject(()=>packOwnedArmElf357(elfFixture([15752]).b,{ownInput:true,dataBytesPerRecord:508}),'load_profile');
reject(()=>packOwnedArmElf357(elfFixture([8000]).b,{ownInput:true}),'record_budget');
reject(()=>packOwnedArmElf357(elfFixture().b,{ownInput:false}),'explicit_own_input_required');
reject(()=>packOwnedArmElf357(elfFixture().b,{ownInput:true,dataBytesPerRecord:16}),'chunk_profile');
let hooks=0;const opts={ownInput:true};Object.defineProperty(opts,'dataBytesPerRecord',{get(){hooks++;return252}});reject(()=>packOwnedArmElf357(elfFixture().b,opts),'options');check(hooks===0,'options getter notcalled');
const proxy=new Proxy(new Uint8Array(52),{get(){hooks++;throw Error('proxy hook')}});reject(()=>packOwnedArmElf357(proxy,{ownInput:true}),'real_uint8_required');check(hooks===0,'proxy nottrapped');
reject(()=>packOwnedArmElf357(new Uint8Array(new SharedArrayBuffer(52)),{ownInput:true}),'shared_input');
const golden=fs.readFileSync(goldenFile),g=packOwnedArmElf357(golden,{ownInput:true});check(g.metadata.container_sha256==='be3968503dd67267c9772c200a31aa3cc974c69b3927ae402893e8c1d69b3272'&&g.metadata.payload_sha256==='aa10f62f151bfd503f1fcaf7334633daeb6ff21ace6994e5ac62360ec9821ed7'&&g.metadata.container_bytes===1624,'actual own golden byte reproduction');
const coreSHA=sha(fs.readFileSync(coreFile));check(coreSHA==='cae9361a63b464869a761d5c1f401af36a2426249e80f39a351899e712c79fa8','reviewed pure Core ELF');const core=readPPCBuild(coreFile,coreSHA),calls=[];
for(const row of [positives[2],positives[6],{name:'multisegment',container:packOwnedArmElf357(multi.b,{ownInput:true}).container},{name:'GoldenContext',container:g.container}]){
 const m=ownModelMemory(core),I=0x45000001,A=0x46000020,N=18272,guard=Buffer.alloc(N+64,0xa5);guard.fill(0,32,32+N);m.map('own-container',I,row.container.length,'r',row.container);m.map('own-context-guards',A-32,guard.length,'rw',guard);
 const a=invokeOwn(m,core.symbols.get('nf_bootrom_owned_357_plan'),[A,I,row.container.length],10000000);check(a.result===0,'actual C plan '+row.name);check(m.readBytes(A,16896).every(x=>x===0),'no arena writes during plan');
 const s=invokeOwn(m,core.symbols.get('nf_bootrom_owned_357_stage'),[A],1000000);check(s.result===0,'actual C stage '+row.name);
 check(same(m.readBytes(A-32,32),Buffer.alloc(32,0xa5))&&same(m.readBytes(A+N,32),Buffer.alloc(32,0xa5)),'whole context guards');check(same(m.readBytes(I,row.container.length),row.container),'C input preserved');calls.push({name:row.name,plan:a,stage:s});
}
const corrupt=Buffer.from(g.container);corrupt[272]^=1;const cm=ownModelMemory(core),CI=0x45000001,CA=0x46000000;cm.map('own-corrupt',CI,corrupt.length,'r',corrupt);cm.map('own-context',CA,18272,'rw');const badCRC=invokeOwn(cm,core.symbols.get('nf_bootrom_owned_357_plan'),[CA,CI,corrupt.length],1000000);check(badCRC.result===-603&&cm.readBytes(CA,16896).every(x=>x===0),'actual frozen C CRC failure before stage');
const report={ok:true,schema:'notfunk.owned-arm-8006-tests.3.357',checks,expected_rejects:rejections,own_ELF_fixtures:true,positive_cases:positives.length+1,golden:g.metadata,actual_C_calls:calls.length*2+1,C_calls:calls,C_CRC_failure:badCRC,PPC_steps:calls.reduce((n,r)=>n+r.plan.steps+r.stage.steps,0)+badCRC.steps,core_ELF_sha256:coreSHA,source_pins:Object.fromEntries(['src/analysis/owned_arm_8006_3_357.mjs','src/analysis/pack_owned_arm_8006_3_357.mjs','src/analysis/test_owned_arm_8006_3_357.mjs','src/analysis/owned_arm_context_golden_3_357.json'].map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))])),old_230_tests_repeated:false,ARM_or_adapter_calls:0,hardware:false,COM:false,network:false,MZIP:false,limits:['CallerOWNdeclaration is not authentication or RF safety.','ELF/data/container packing and actual C plan/stage ONLY, no ARM start or real ACK.','Own golden diagnostic has MMIO/CP15/mailbox effects and is NOT executed.']};
if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'})}console.log(JSON.stringify(output==='-'?report:{ok:true,checks,rejections,actual_C_calls:report.actual_C_calls,PPC_steps:report.PPC_steps,hardware:false}));
