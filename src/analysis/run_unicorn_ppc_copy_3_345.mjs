/* Nur lokaler Nachbau eines engen PPC-Instruktionsorakels.
 * Originalseite, erzeugter Assembler, Objekt/EXE, Logs und Caches bleiben im
 * ignorierten Projektbereich private/work. Der Dateibeleg enthaelt Zahlen/Hashes.
 */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
const ROOT=path.resolve(import.meta.dirname,'../..'),sha=b=>createHash('sha256').update(b).digest('hex');
const ORIGINAL_SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',ZIG_SHA='2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84',DLL_SHA='010d85dce84b8f6ffaec3d5420f1b5f7768f859eb831be574c7da23e656ee8f1',PAGE_SHA='14db623cafccc141b80520b6fde887534cbb16345c77bd0c815ba9acf59e47ea';
const headerPins={
 'arm.h':'7746a8a6714ddfce7036a3d41c4d26c59b3edaf532458f8a8a35127eb61b0381',
 'arm64.h':'a0f19ff95563eb45ec1b78dfd759e1b23ac19ee562ee8554a5270bb53144621c',
 'm68k.h':'1647203eb80ee34891ff7ec217e3d2b6b1b14532df32d33e75a5738b546050b1',
 'mips.h':'e3aa91f7c2aeda746abfe1fb44e4de3cbe866517a478f1acc7739b7e6474754d',
 'platform.h':'a1b9ae7e9384ad18942b7abaaaf62d51d604e3722753d7e20dd1b82b1eb00b9f',
 'ppc.h':'402f7db37c4a4f8b90c5e2f80b85dee031d814b37aed7c5a671a601f4a42a80c',
 'riscv.h':'313cf8db927aa8501496ff5c89fffc2a690837fe394a25d7dcbd7d4caafa7e64',
 's390x.h':'591db40b7c93b1584da3b93a98ccc01ef2df89c9be3c3d348721b8cccff187c8',
 'sparc.h':'4f4ffd28c02be0fe1f18695f755b8a5964d07d563c5f32156c716acf69e96bc5',
 'tricore.h':'4a6baa756c91c2ef74813d95800d556e89b133a860ea6970160332f32aaa3fab',
 'unicorn.h':'0414b3948a8bdd3f28451f7f2ae03b5c790d08ea93e6e02b2e4db19a0de49507',
 'x86.h':'dd75a7680a5552717a4abe559c10f5b805f7c68ae6f2be9729387f2300860c0f'
};
const opt={};for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--original','--zig','--unicorn-dir','--out','--report'].includes(k)||!v||opt[k])throw Error('--original PFAD --zig PFAD [--unicorn-dir PRIVATE_STAGE] --out NEUER_BUILDORDNER --report NEUE_JSON');opt[k]=v;}
if(process.platform!=='win32'||!['--original','--zig','--out','--report'].every(k=>opt[k]))throw Error('Windows und --original/--zig/--out/--report erforderlich');
const within=(base,p)=>{const r=path.relative(base,p);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
function projectPath(p){const target=path.resolve(ROOT,p);if(!within(ROOT,target))throw Error('Pfad ausserhalbProjekt');let ancestor=target;while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);if(!within(fs.realpathSync(ROOT),fs.realpathSync(ancestor)))throw Error('Pfadvorfahr ausserhalbProjekt');return target;}
const out=projectPath(opt['--out']),buildBase=path.join(ROOT,'private/work/unicorn-ppc-copy-3.345'),reportPath=projectPath(opt['--report']);
if(!within(buildBase,out)||out===buildBase||fs.existsSync(out))throw Error('Neuer Unterordner unter private/work/unicorn-ppc-copy-3.345 erforderlich');
let outputAncestor=out;while(!fs.existsSync(outputAncestor))outputAncestor=path.dirname(outputAncestor);
if(!within(fs.realpathSync(path.join(ROOT,'private')),fs.realpathSync(outputAncestor)))throw Error('Physischer Outputvorfahr ausserhalbProjekt/private');
if(fs.existsSync(reportPath)||!['evidence','private/work'].some(p=>within(path.join(ROOT,p),reportPath))||path.extname(reportPath)!=='.json')throw Error('Neuer JSON-Beleg unter evidence/private/work erforderlich');
const raw=fs.readFileSync(fs.realpathSync(opt['--original']));if(raw.length!==44866296||sha(raw)!==ORIGINAL_SHA)throw Error('Originalpin');
const zig=fs.realpathSync(opt['--zig']);if(sha(fs.readFileSync(zig))!==ZIG_SHA)throw Error('Zig0.13-Pin');
const vendor=fs.realpathSync(projectPath(opt['--unicorn-dir']??'private/tools/unicorn-2.1.4'));
if(!within(path.join(fs.realpathSync(ROOT),'private'),vendor))throw Error('Unicorn muss privat im Projekt bleiben');
const include=path.join(vendor,'core/include'),dll=fs.realpathSync(path.join(vendor,'core/unicorn.dll'));
if(!within(vendor,dll)||fs.statSync(dll).size!==9598976||sha(fs.readFileSync(dll))!==DLL_SHA)throw Error('Unicorn-DLL-Pin');
for(const [name,pin] of Object.entries(headerPins)){const p=fs.realpathSync(path.join(include,'unicorn',name));if(!within(vendor,p)||sha(fs.readFileSync(p))!==pin)throw Error('Unicorn-Header-Pin '+name);}
const sources=['src/analysis/unicorn_ppc_copy_3_345.c','src/analysis/run_unicorn_ppc_copy_3_345.mjs'],source_sha256=Object.fromEntries(sources.map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));
fs.mkdirSync(out,{recursive:true});const temp=path.join(out,'temp');fs.mkdirSync(temp);
const env={...process.env,TMP:temp,TEMP:temp,TMPDIR:temp,ZIG_LOCAL_CACHE_DIR:path.join(out,'local-cache'),ZIG_GLOBAL_CACHE_DIR:path.join(out,'global-cache')},commands=[];
function run(exe,args){const r=spawnSync(exe,args,{cwd:ROOT,env,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:4*1024*1024});commands.push({program:exe,args,status:r.status,stderr:r.stderr,stdout:r.stdout,error:r.error?.message});fs.writeFileSync(path.join(out,'private-command-log.json'),JSON.stringify(commands,null,2)+'\n');if(r.error||r.status!==0)throw Error('Lokaler Aufruf fehlgeschlagen; Details im privaten Buildlog: '+(r.error?.message??r.status));return r.stdout;}

/* Enger eigener Feldddecoder. Jede ausgegebene Hypothese wird anschliessend
 * durch den unabhaengigen LLVM-Assembler EXAKT gegen das Originalwort geprueft.
 * Keine .long-Ausweichform und keine Veroeffentlichung des Mnemonikdumps. */
const s16=w=>(w<<16)>>16;
function mnemonic(w){const op=w>>>26,d=w>>>21&31,a=w>>>16&31,b=w>>>11&31,x=w>>>1&1023,dot=w&1?'.':'';
 if(op===31&&(w&0x3e)===0x1e&&!(w&1))return `isel ${d},${a},${b},${w>>>6&31}`;
 if(op===31&&(x===0||x===32)&&!(w&0x00600001))return `${x===0?'cmpw':'cmplw'} ${w>>>23&7},${a},${b}`;
 if(op===10||op===11)return `${op===10?'cmplwi':'cmpwi'} ${w>>>23&7},${a},${op===10?w&65535:s16(w)}`;
 if(op===16){const delta=s16(w&0xfffc);return `bc${w&1?'l':''}${w&2?'a':''} ${w>>>21&31},${w>>>16&31},${w&2?delta:'. + '+delta}`;}
 if(op===18){let delta=w&0x3fffffc;if(delta&0x2000000)delta-=0x4000000;return `b${w&1?'l':''}${w&2?'a':''} ${w&2?delta:'. + '+delta}`;}
 if(op===14||op===15)return `${op===14?'addi':'addis'} ${d},${a},${s16(w)}`;
 if([24,25,26,27,28,29].includes(op))return `${{24:'ori',25:'oris',26:'xori',27:'xoris',28:'andi.',29:'andis.'}[op]} ${a},${d},${w&65535}`;
 if(op===20||op===21)return `${op===20?'rlwimi':'rlwinm'}${dot} ${a},${d},${b},${w>>>6&31},${w>>>1&31}`;
 if(op>=32&&op<=45)return `${['lwz','lwzu','lbz','lbzu','stw','stwu','stb','stbu','lhz','lhzu','lha','lhau','sth','sthu'][op-32]} ${d},${s16(w)}(${a})`;
 if(op===31&&[28,60,124,284,316,412,444,476].includes(x))return `${{28:'and',60:'andc',124:'nor',284:'eqv',316:'xor',412:'orc',444:'or',476:'nand'}[x]}${dot} ${a},${d},${b}`;
 if(op===31&&[8,10,40,136,138,200,202,232,234,266].includes(x))return `${{8:'subfc',10:'addc',40:'subf',136:'subfe',138:'adde',200:'subfze',202:'addze',232:'subfme',234:'addme',266:'add'}[x]}${dot} ${d},${a}${[200,202,232,234].includes(x)?'':','+b}`;
 if(op===31&&[339,467].includes(x)){const spr=(w>>>16&31)|((w>>>11&31)<<5);return x===339?`mfspr ${d},${spr}`:`mtspr ${spr},${d}`;}
 if(op===31&&[19,144].includes(x))return x===19?`mfcr ${d}`:`mtcrf ${w>>>12&255},${d}`;
 if(op===19&&[16,528].includes(x))return `${x===16?'bclr':'bcctr'}${dot?'l':''} ${w>>>21&31},${w>>>16&31},${w>>>11&3}`;
 throw Error('Nicht abgedeckte Form im festgepinnnten Originalfenster');
}
function objectText(bytes){
 if(bytes.toString('hex',0,6)!=='7f454c460102'||bytes.readUInt16BE(16)!==1||bytes.readUInt16BE(18)!==20)throw Error('LLVM ELF32-BE/PPC-Objekt erforderlich');
 const off=bytes.readUInt32BE(32),stride=bytes.readUInt16BE(46),count=bytes.readUInt16BE(48),stridx=bytes.readUInt16BE(50);
 if(stride!==40||!count||count>32||stridx>=count||off+stride*count>bytes.length)throw Error('LLVM Abschnittstabelle');
 const stringsAt=off+stridx*stride,ss=bytes.readUInt32BE(stringsAt+16),sn=bytes.readUInt32BE(stringsAt+20);if(ss+sn>bytes.length)throw Error('LLVM Abschnittsnamen');const strings=bytes.subarray(ss,ss+sn),texts=[];
 for(let i=0;i<count;i++){const p=off+i*stride,n=bytes.readUInt32BE(p),end=strings.indexOf(0,n);if(n>=strings.length||end<n)throw Error('LLVM Abschnittsname');if(strings.toString('ascii',n,end)!=='.text')continue;const start=bytes.readUInt32BE(p+16),size=bytes.readUInt32BE(p+20);if(start+size>bytes.length)throw Error('LLVM Textgrenze');texts.push(bytes.subarray(start,start+size));}
 if(texts.length!==1)return null;return texts[0];
}
const ranges=[[0x301314,0x301394],[0x303dac,0x303e2c],[0x304508,0x304588],[0x30560c,0x30588c]],words=[],mnemonics=[];
for(const [start,end] of ranges)for(let p=start;p<end;p+=4){const w=raw.readUInt32BE(p);words.push(w);mnemonics.push(mnemonic(w));}
if(words.length!==256)throw Error('256 ausgewaehlte Originalwoerter');
const assembly='.text\n.globl ppc_word_probe\nppc_word_probe:\n'+mnemonics.map(s=>'\t'+s).join('\n')+'\n',asmPath=path.join(out,'private-selected-words.s'),objPath=path.join(out,'private-selected-words.o');
fs.writeFileSync(asmPath,assembly,{flag:'wx'});run(zig,['cc','-target','powerpc-freestanding-none','-mcpu=e500mc','-c','-x','assembler',asmPath,'-o',objPath]);
const object=fs.readFileSync(objPath),text=objectText(object),expectedText=Buffer.alloc(1024);words.forEach((w,i)=>expectedText.writeUInt32BE(w,4*i));
if(!text||!text.equals(expectedText))throw Error('LLVM Hypothese weicht vom Original ab');
const page=Buffer.alloc(4096);raw.copy(page,0x6e4,0x3056e4,0x3056e8);raw.copy(page,0x750,0x305750,0x305780);raw.copy(page,0x780,0x305780,0x30588c);if(sha(page)!==PAGE_SHA)throw Error('Private Teilseite');
const pagePath=path.join(out,'private-original-page.bin'),exe=path.join(out,'unicorn-ppc-copy.exe');fs.writeFileSync(pagePath,page,{flag:'wx'});
run(zig,['cc','-target','x86_64-windows-gnu','-std=c11','-O2','-Wall','-Wextra','-Werror','-I',include,path.join(ROOT,sources[0]),'-lbcrypt','-o',exe]);
const result=JSON.parse(run(exe,[dll,pagePath]));
if(result.api_version!==0x020104ff||result.CPU_enum!==92||result.MSR!==0||result.assertions!==80||result.branch_cases.length!==3||result.pointer_cases.length!==3||result.register_API_32bit!==true||result.hardware!==false||result.copy_helpers_executed!==false)throw Error('Unicorn Ergebnisprofil');
const pcs=[[0x305750,0x305754,0x305758,0x30575c,0x305760,0x305764,0x305768],[0x305750,0x305754,0x305758,0x305770,0x305774,0x305778,0x30577c],[0x305750,0x305770,0x305774,0x305778,0x30577c]];
for(let i=0;i<3;i++){const b=result.branch_cases[i],p=result.pointer_cases[i];if(b.case!==i||b.same_packet!==(i!==2)||b.source_lt_dest!==(i!==1)||b.stop_FILE!==(i===0?0x305768:0x30577c)||b.CR4_nibble!==(i===2?8:2)||JSON.stringify(b.PCs_FILE)!==JSON.stringify(pcs[i]))throw Error('Unicorn Branchkontrolle');if(p.case!==i||p.steps!==67||p.read_bytes!==40||p.write_bytes!==40||p.pointer_fields!==10||p.whole_RAM_oracle!==true)throw Error('Unicorn Pointerkontrolle');}
for(const p of sources)if(sha(fs.readFileSync(path.join(ROOT,p)))!==source_sha256[p])throw Error('Eigene Quelle waehrendLauf geaendert');
const report={work_milestone:'3.345',ok:true,kind:'bounded_independent_PPC_instruction_oracle',source_sha256,original:{bytes:raw.length,sha256:ORIGINAL_SHA,FILE_to_code_VA_addend:0x01003000},dependencies:{Zig_0_13_sha256:ZIG_SHA,Unicorn_2_1_4_DLL:{bytes:9598976,sha256:DLL_SHA},private_headers_sha256:headerPins,download_or_install:false},
 llvm_roundtrip:{method:'Eigene Feldhypothesen, unabhaengig durch gepinnten LLVM-Assembler bytegleich geprueft; kein allgemeiner Disassembler.',ranges:ranges.map(([start,end])=>({FILE_start:start,FILE_end:end,sha256:sha(raw.subarray(start,end))})),selected_words:256,exact_matches:256,mismatches:0,assembled_text_sha256:sha(text),expected_original_words_sha256:sha(expectedText),private_generated_assembly_sha256:sha(Buffer.from(assembly)),private_object_sha256:sha(object)},
 independent_execution:{...result,private_page_sha256:PAGE_SHA,own_Windows_host_EXE_sha256:sha(fs.readFileSync(exe))},
 limits:['Original cmpw FILE3056E4 und Auswahl ab305750 sind getrennte Phasen; Helfer dazwischen bleiben unausgefuehrt.','Vor BL305768 und BL30577C angehalten: Hook-PCs enthalten die nicht ausgefuehrte Aufrufinstruktion. Keine Copyhelper- oder Vollfunktions-/Allocator-Ausfuehrung.','Pointerphase305780..30588C: je67 tatsaechliche Instruktionen,10Loads/10Stores und ganze synthetische4KiB-Quell-/Zielorakel.','Unicorn-E500V2_V22/MSR0 ist ein Software-Testprofil. Kein Live-IOS-/MMU-/IRQ-/Cache-/DMA-/Hardware-/RF-Vertrag.','Dieser eigene Windows-Pruefhost ist kein AP-Bootimage und kein Ersatz fuer eine exklusive native RX-Kopie.'],
 reproduction:{runner:sources[1],arguments:['--original','LOCAL_PINNED_ORIGINAL','--zig','LOCAL_PINNED_ZIG','--unicorn-dir','PRIVATE_PINNED_UNICORN_STAGE','--out','private/work/unicorn-ppc-copy-3.345/NEW_ATTEMPT','--report','evidence/NEW_REPORT.3.345.json'],private_dependency_staging:'src/analysis/stage_unicorn_3_343.mjs',native_execution:'nur eigener Windows-Pruefhost und Unicorn-Gastabschnitte',private_generated_files:true,output_boundary:'Neue Unterordner unter Projekt/private/work/unicorn-ppc-copy-3.345; physischer Vorfahr unter Projekt/private. In der versionierten.gitignore ist /private/ ausgeschlossen.'},public_original_or_vendor_bytes:false};
if(fs.existsSync(reportPath))throw Error('Beleg waehrendLauf angelegt');fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,assertions:80,cases:6,LLVM_exact_words:256,report:path.relative(ROOT,reportPath).replaceAll(path.sep,'/'),report_sha256:sha(fs.readFileSync(reportPath)),source_sha256}));
