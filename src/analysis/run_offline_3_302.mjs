/* Frischer Offline-Build: keine AP-Schnittstelle und kein Diagnoseimage.
 * Aufruf: node src/analysis/run_offline_3_302.mjs --zig PFAD --out NEUER_ORDNER
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {crc32} from 'node:zlib';
import {Memory, PPC32} from './ppc32_integer_model.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork301} from './verify_preservation_3_302.mjs';
import {guardGN} from './guard_gn_inputs_3_302.mjs';
import {auditNominalProvenance} from './check_nominal_provenance_3_302.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), options = {};
for (let i = 0; i < args.length; i += 2) {
    if (!['--zig','--out'].includes(args[i]) || !args[i+1] || options[args[i]])
        throw Error('Erwartet: --zig PFAD --out NEUER_ORDNER');
    options[args[i]] = args[i+1];
}
if (!options['--zig'] || !options['--out']) throw Error('--zig und --out sind erforderlich');
if (process.platform !== 'win32') throw Error('Dieser Runner prueft Windows-nativ und PPC-Modell');
const zig = fs.realpathSync(options['--zig']), output = path.resolve(options['--out']);
const outputRelative = path.relative(root, output);
if (!outputRelative || outputRelative.startsWith('..') || path.isAbsolute(outputRelative))
    throw Error('Neuen Ausgabeordner innerhalb Repository waehlen');
if (fs.existsSync(output)) throw Error('Vorhandene Ausgaben werden nicht ueberschrieben');
let parent=path.dirname(output);
while(!fs.existsSync(parent))parent=path.dirname(parent);
const physicalRelative=path.relative(fs.realpathSync(root),fs.realpathSync(parent));
if(physicalRelative==='..'||physicalRelative.startsWith('..'+path.sep)||path.isAbsolute(physicalRelative))
    throw Error('Ausgabevorfahr verweist ausserhalb Repository');
const compilerHash = sha256(fs.readFileSync(zig));
if (compilerHash !== '2e44af5bbf7a72ef8cbdae370284687c95d65a19affa469d2ad0364d905b8e84')
    throw Error('Erwartet verifizierten Zig0.13.0-Compiler');
const preservation = verifyWork301(root);
fs.mkdirSync(output, {recursive:true});
const env = {...process.env, ZIG_LOCAL_CACHE_DIR:path.join(output,'zig-local-cache'),
    ZIG_GLOBAL_CACHE_DIR:path.join(output,'zig-global-cache')};
const commands = [];
function run(exe, argv, expected = 0) {
    const r = spawnSync(exe, argv, {cwd:root, env, encoding:'utf8', timeout:120000, windowsHide:true});
    const status = r.status === null ? null : r.status >>> 0;
    commands.push({executable:exe === zig ? 'zig' : path.relative(output,exe).replaceAll('\\','/'),
        arguments:argv.map(a=>a.replaceAll(output,'$OUT').replaceAll(root,'$REPO')),
        expected_exit:expected, actual_exit:status, stdout:r.stdout, stderr:r.stderr});
    if (r.error || status !== expected)
        throw Error('Offline-Aufruf fehlgeschlagen: '+JSON.stringify(commands.at(-1))+' '+(r.error||''));
    return r.stdout.trim();
}
const version = run(zig,['version']);
if (version !== '0.13.0') throw Error('Compiler-Version abweichend');
const common = ['-O2','-fno-builtin','-fno-stack-protector','-fno-unwind-tables',
    '-fno-asynchronous-unwind-tables','-Wall','-Wextra','-Werror',
    '-I',path.join(root,'src/rx'),'-I',path.join(root,'src/its')];
const ppcFlags = ['-target','powerpc-freestanding-none','-mcpu=generic-hard_float-fpu-spe-altivec-vsx',
    '-Xclang','-msoft-float','-Xclang','-mfloat-abi','-Xclang','soft','-mno-red-zone',
    '-g0','-ffreestanding','-fno-vectorize','-fno-slp-vectorize','-ffunction-sections','-fdata-sections'];
const suites = [
    {name:'snapshot',entry:'nf_rx_snapshot_selftest',expected:14132,
        sources:['src/rx/notfunk_rx_snapshot.c','src/rx/test_rx_snapshot.c']},
    {name:'layout',entry:'nf_rx_layout_selftest',expected:2085,
        sources:['src/rx/notfunk_rx_snapshot.c','src/rx/notfunk_rx_layout.c','src/rx/test_rx_layout.c']},
    {name:'its-g5',entry:'nf_its_g5_selftest',expected:1019,
        sources:['src/rx/notfunk_rx_snapshot.c','src/its/notfunk_its_g5.c','src/its/test_its_g5.c']},
    {name:'gn-shb',entry:'nf_gn_shb_selftest',expected:2247,
        sources:['src/its/notfunk_its_g5.c','src/its/notfunk_gn_shb.c','src/its/test_gn_shb.c']}
];
const sourcePaths = [...new Set(suites.flatMap(s=>s.sources).concat([
    'src/rx/notfunk_rx_snapshot.h','src/rx/notfunk_rx_layout.h','src/its/notfunk_its_g5.h',
    'src/analysis/native_offline_entry.c','src/analysis/ppc32_integer_model.mjs',
    'src/its/notfunk_gn_shb.h','src/analysis/verify_preservation_3_301.mjs',
    'src/analysis/verify_preservation_3_302.mjs','src/analysis/guard_gn_inputs_3_302.mjs',
    'src/analysis/check_nominal_provenance_3_302.mjs',
    'src/analysis/run_offline_3_302.mjs']))];
const sourceHashes = Object.fromEntries(sourcePaths.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]));

function loadELF(file) {
    const bytes = fs.readFileSync(file);
    if (bytes.toString('hex',0,6) !== '7f454c460102' || bytes.readUInt16BE(18) !== 20)
        throw Error('Erwartet ELF32-BE fuer PowerPC');
    const at=bytes.readUInt32BE(32), stride=bytes.readUInt16BE(46), count=bytes.readUInt16BE(48);
    const sections=[];
    for(let i=0;i<count;i++) {
        const p=at+i*stride;
        sections.push({type:bytes.readUInt32BE(p+4),flags:bytes.readUInt32BE(p+8),
            base:bytes.readUInt32BE(p+12),offset:bytes.readUInt32BE(p+16),size:bytes.readUInt32BE(p+20),
            link:bytes.readUInt32BE(p+24),stride:bytes.readUInt32BE(p+36)});
    }
    const symbols = new Map();
    for(const s of sections.filter(s=>s.type===2)) {
        const str=sections[s.link], names=bytes.subarray(str.offset,str.offset+str.size);
        for(let p=s.offset;p<s.offset+s.size;p+=s.stride) {
            const start=bytes.readUInt32BE(p), end=names.indexOf(0,start);
            symbols.set(names.toString('utf8',start,end),bytes.readUInt32BE(p+4));
        }
    }
    return {entry:bytes.readUInt32BE(24),symbols,
        sections:sections.filter(s=>(s.flags&2)&&s.size).map(s=>({...s,
            data:s.type===8?null:bytes.subarray(s.offset,s.offset+s.size)}))};
}
function modelMemory(elf,resultBytes=0x1000) {
    const m = new Memory();
    elf.sections.forEach((s,i)=>m.map('ELF'+i,s.base,s.size,'r'+(s.flags&1?'w':'')+(s.flags&4?'x':''),s.data));
    m.map('stack',0x44000000,0x10000,'rw');
    m.map('result',0x45000000,resultBytes,'rw');
    return m;
}
function invoke(m, address, args) {
    const cpu=new PPC32(m), sp=0x4400ff00, ret=0x0a0025b4;
    const preserved=[2,...Array.from({length:19},(_,i)=>i+13)];
    preserved.forEach(r=>cpu.r[r]=(0xa5000000+r*0x10001)>>>0);
    const sentinels=preserved.map(r=>cpu.r[r]);
    cpu.r[1]=sp; args.forEach((v,i)=>cpu.r[3+i]=v);
    cpu.cr=0x5a5a5a5a; cpu.pc=address; cpu.lr=ret; cpu.minimumSP=sp;
    while(cpu.pc!==ret) {
        if(cpu.steps>=30000000) throw Error('PPC-Modellbudget ueberschritten');
        try { cpu.step(); } catch(e) { throw Error(e.message+' '+JSON.stringify(cpu.trace())); }
    }
    if(cpu.r[1]!==sp || preserved.some((r,i)=>cpu.r[r]!==sentinels[i]) ||
        (cpu.cr&0x00fff000)!==(0x5a5a5a5a&0x00fff000) || m.misalignedCount)
        throw Error('PPC-Register-/CR-/Alignmentkontrolle fehlgeschlagen '+JSON.stringify({
            SP:cpu.r[1],CR:cpu.cr,changed_registers:preserved.filter((r,i)=>cpu.r[r]!==sentinels[i]),
            misaligned_accesses:m.misalignedCount,samples:m.misalignedSamples}));
    return {result:cpu.r[3]|0,instruction_steps:cpu.steps,misaligned_accesses:m.misalignedCount,
        preserved_registers:preserved,preserved_CR_fields:[2,3,4],SP_restored:true};
}
function guardedInputs(elf) {
    const entry=elf.symbols.get('nf_its_g5_classify');
    if(!entry) throw Error('Classifier-Symbol fehlt');
    let cases=0,steps=0;
    for(const qos of [false,true]) for(const format of [1,2]) {
        const h=qos?26:24, data=Buffer.alloc(h+14+4);
        data[0]=qos?0x88:8; if(qos)data[24]=5;
        data.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);
        data.set([1,2,3,4,5,6],h+8);
        data.writeUInt32LE(crc32(data.subarray(0,-4)),data.length-4);
        const full=format===1?data.length:data.length-4;
        for(let n=0;n<=full;n++) {
            const m=modelMemory(elf), input=0x46000001, out=0x45000020;
            if(n)m.map('exact-input',input,n,'r',data.subarray(0,n));
            m.writeBytes(out,new Uint8Array(32).fill(0xa5));
            const r=invoke(m,entry,[format,input,n,out]);
            const success=format===1?n===full:n>=h+8;
            if((r.result===0)!==success || (!success&&m.readBytes(out,32).some(v=>v!==0xa5)))
                throw Error('Abgeschnittener bewachter MPDU-Fall abweichend');
            steps+=r.instruction_steps; cases++;
        }
    }
    return {cases,instruction_steps:steps,exact_input_extents:true,zero_length_input_unmapped:true,
        out_of_bounds_reads:0,misaligned_accesses:0};
}
const results=[];
try {
    // Golden-FCS wird unabhaengig von der eigenen C-Bitrechnung gebunden.
    const golden=Buffer.alloc(38);golden[0]=8;
    golden.set([0xaa,0xaa,3,0,0,0,0x89,0x47,1,2,3,4,5,6],24);
    if(crc32(golden)!==0x1081f531)throw Error('Golden-FCS abweichend');
    for(const suite of suites) {
        const sources=suite.sources.map(p=>path.join(root,p)), entry=path.join(root,'src/analysis/native_offline_entry.c');
        const nativeBase=['cc','-target','x86_64-windows-gnu','-nostdlib',...common,
            '-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST='+suite.entry,...sources,entry];
        const exe=path.join(output,suite.name+'.exe'), countExe=path.join(output,suite.name+'-count.exe');
        run(zig,[...nativeBase,'-o',exe]);run(exe,[]);
        run(zig,[...nativeBase,'-DNF_OFFLINE_COUNT','-o',countExe]);
        // Zaehlung zuerst im PPC-Modell, dann als nativen Exitcode gegenpruefen.
        const objects=[];
        for(let i=0;i<sources.length;i++) {
            const obj=path.join(output,suite.name+'-'+i+'.o');
            run(zig,['cc',...ppcFlags,...common,'-c',sources[i],'-o',obj]);objects.push(obj);
        }
        const ld=path.join(output,suite.name+'.ld'), elfPath=path.join(output,suite.name+'.elf');
        fs.writeFileSync(ld,'SECTIONS { . = 0x40000000; .text : { *(.text*) } . = ALIGN(4096); .rodata : { *(.rodata*) } . = ALIGN(4096); .data : { *(.data*) } .bss : { *(.bss*) *(COMMON) } }\n',{flag:'wx'});
        run(zig,['build-exe',...objects,'-target','powerpc-freestanding-none','-flld','-fno-compiler-rt',
            '--gc-sections','-fentry='+suite.entry,'-T',ld,'-femit-bin='+elfPath]);
        const elf=loadELF(elfPath), m=modelMemory(elf), model=invoke(m,elf.entry,[0x45000000]);
        const count=m.read32(0x45000000);
        if(model.result!==0||count===0||(suite.expected!==null&&count!==suite.expected))
            throw Error('C-Selbsttest oder CHECK-Zaehler abweichend: '+suite.name+' '+JSON.stringify({model,count}));
        run(countExe,[],count);
        results.push({suite:suite.name,C_checks:count,native_Windows_result:0,native_count_exit:count,
            model,guarded_inputs:suite.name==='its-g5'?guardedInputs(elf):
                suite.name==='gn-shb'?guardGN(elf,modelMemory,invoke):null,
            native_exe_sha256:sha256(fs.readFileSync(exe)),ELF_sha256:sha256(fs.readFileSync(elfPath))});
        console.log(JSON.stringify({suite:suite.name,checks:count,PPC_steps:model.instruction_steps,ok:true}));
    }
    const control=path.join(output,'exit-control.exe');
    run(zig,['cc','-target','x86_64-windows-gnu','-nostdlib',...common,
        '-Wl,--entry=nf_offline_entry','-Wl,--subsystem,console','-DNF_OFFLINE_TEST=unused',
        '-DNF_OFFLINE_EXIT_CONTROL',path.join(root,'src/analysis/native_offline_entry.c'),'-o',control]);
    run(control,[],17);
    for(const [p,h] of Object.entries(sourceHashes))
        if(sha256(fs.readFileSync(path.join(root,p)))!==h)throw Error('Quelle waehrend Pruefung geaendert: '+p);
    const finalPreservation=verifyWork301(root);
    if(JSON.stringify(finalPreservation)!==JSON.stringify(preservation))throw Error('Basis waehrend Lauf geaendert');
    const report={ok:true,work_milestone:'3.302',created_utc:new Date().toISOString(),
        hardware_access:false,new_AP_execution:false,real_RF_reception_proven:false,
        functional_OpenTraffic_receiver:false,new_full_checkpoint:false,
        node_version:process.version,platform:process.platform,arch:process.arch,
        compiler_version:version,compiler_sha256:compilerHash,source_sha256:sourceHashes,
        golden_FCS:{independent_implementation:'node:zlib.crc32',body_bytes:38,CRC32:'1081f531'},
        results,total_C_checks:results.reduce((n,r)=>n+r.C_checks,0),
        exit_control:17,preservation,nominal_provenance_audit:auditNominalProvenance(),commands,
        limits:['C-Tests synthetisch; PPC32 ist ein eigenes begrenztes Ganzzahlmodell.',
            'Kein Livebesitz, Cache/DMA, RF, physischer Takt oder Cisco-MPDU-ABI bewiesen.',
            'GN/BTP nur enges ungesichertes SHB-Profil; keine Positions-, DCC-, Frische-, CAM-/DENM- oder Sicherheitsvalidierung.']};
    fs.writeFileSync(path.join(output,'offline-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({ok:true,total_C_checks:report.total_C_checks,report:path.join(output,'offline-report.json')}));
} catch(e) {
    fs.writeFileSync(path.join(output,'failure.json'),JSON.stringify({ok:false,error:e.message,
        source_sha256:sourceHashes,completed_results:results,commands},null,2)+'\n',{flag:'wx'});
    throw e;
}
