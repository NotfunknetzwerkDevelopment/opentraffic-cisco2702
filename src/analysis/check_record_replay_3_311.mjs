/* Eigene synthetische Dateifixtures und gezielte Import-/CLI-/Modellgrenzen.
 * node check_record_replay_3_311.mjs EIGENES_3.310_ELF NEUER_REPO_ORDNER
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';import {crc32} from 'node:zlib';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork310} from './verify_preservation_3_311.mjs';
import {parseRecord,replayRecord,loadReplayELF,readBoundedLocal,localPath,MAX_RECORD_BYTES,MAX_MODEL_STEPS,ReplayError} from './snapshot_record_3_311.mjs';
const [elfFile,destination]=process.argv.slice(2),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
if(process.argv.length!==4||!elfFile||!destination)throw Error('EIGENES_ELF NEUER_ORDNER erforderlich');
const out=path.resolve(destination),relative=path.relative(root,out);
if(!relative||relative.startsWith('..')||path.isAbsolute(relative)||fs.existsSync(out))throw Error('Neuer Ausgabeordner im Repository erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);
const physical=path.relative(fs.realpathSync(root),fs.realpathSync(parent));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabepfad außerhalb Repository');
const before=verifyWork310(root),elf=loadReplayELF(elfFile);fs.mkdirSync(out,{recursive:true});
let assertions=0,modelSteps=0;const positives=[],cRejects=[],recordRejects=[],artifactRejects=[],modelRejects=[],fileRejects=[],cliCases=[];
const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
function fixture(o={}) {
 const qos=!!o.qos,fcs=o.fcs??true,t=o.t??2,offset=o.offset??0,app=Buffer.alloc(o.appBytes??6);
 for(let i=0;i<app.length;i++)app[i]=(0xa1+17*i)&255;
 const g=Buffer.alloc(44+app.length);g.set([0x11,0,0x0d,1,t<<4,0x50,0xa5,0x80,0,0,1,0]);g.writeUInt16BE(app.length+4,8);
 for(let i=12;i<36;i++)g[i]=(3*i+7)&255;g.writeUInt32BE(0x12345678,36);g.writeUInt16BE(0x1234,40);g.writeUInt16BE(0x5678,42);g.set(app,44);
 if(o.secured)g[0]=0x12;
 const h=qos?26:24,p=Buffer.alloc(h+8+g.length+(fcs?4:0));p[0]=qos?0x88:8;if(qos)p[24]=7;
 p.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);p.set(g,h+8);if(fcs)p.writeUInt32LE(crc32(p.subarray(0,-4)),p.length-4);if(o.badFCS)p[p.length-1]^=1;
 const raw=Buffer.alloc(offset+128+p.length);raw.writeUInt16LE(o.wire??128+p.length,offset+0x60);p.copy(raw,offset+128);if(o.marker)raw.writeUInt32BE(o.marker,offset+0x40);
 const data=o.truncated?raw.subarray(0,-1):raw,b=Buffer.alloc(48+data.length);b.write('OTSH',0,'ascii');b.writeUInt16LE(1,4);b.writeUInt16LE(48,6);
 b.writeUInt32LE(0x8006,8);b.writeUInt32LE(1,12);b.writeUInt32LE(o.format??(fcs?1:2),16);b.writeUInt32LE(0x02010000,20);
 b.writeUInt32LE(o.empty?0:0x22010000+offset,24);b.writeUInt32LE(o.empty?0:0x22010000+offset,28);if(o.unstable)b[28]^=4;
 b.writeUInt32LE(data.length,32);b.writeUInt32LE(o.source??1,36);data.copy(b,48);
 return {b,app,p,qos,fcs,t,offset,source:o.source??1};
}
function save(name,b){const file=path.join(out,name);fs.writeFileSync(file,b,{flag:'wx'});return file;}
function good(name,f) {
 const r=replayRecord(f.b,elf);modelSteps+=r.model_instruction_steps;
 check(r.ok===true&&r.record_sha256===sha256(f.b),name+' Recordhash');
 check(r.source_kind_declared===(f.source===1?'synthetic':'unverified')&&r.source_kind_verified===false,name+' Label nicht aufgewertet');
 check(!r.hardware_provenance_verified&&!r.live_ownership_verified,name+' keine Hardware-/Leasebehauptung');
 check(r.MPDU_format_declared===(f.fcs?'with_fcs':'without_fcs')&&r.software_fcs_verified===f.fcs,name+' FCS-Vertrag');
 check(r.application.sha256===sha256(f.app)&&r.application.bytes===f.app.length,name+' tatsächlicher Appdigest');
 check(r.application.offset_mpdu===(f.qos?78:76)&&r.application.offset_snapshot===f.offset+128+r.application.offset_mpdu,name+' Offsetbezüge');
 check(r.gn.destination_port===0x1234&&r.gn.source_port===(f.t===1?0x5678:null)&&r.gn.destination_port_info===(f.t===2?0x5678:null),name+' Portsemantik');
 check(r.model_instruction_steps<=MAX_MODEL_STEPS,name+' Budget');
 positives.push({name,record_sha256:r.record_sha256,source_kind_declared:r.source_kind_declared,app_sha256:r.application.sha256,
  app_bytes:r.application.bytes,model_steps:r.model_instruction_steps,snapshot_bytes:r.snapshot.bytes});return r;
}
try {
 let firstFixture,firstResult,firstFile;
 for(const qos of [false,true])for(const fcs of [false,true])for(const t of [1,2])for(const source of [1,2]) {
  const f=fixture({qos,fcs,t,source,offset:qos?7:0}),name=`positive-${Number(qos)}-${Number(fcs)}-${t}-${source}`;
  const file=save(name+'.otsh',f.b),r=good(name,f);check(Buffer.from(readBoundedLocal(file,MAX_RECORD_BYTES)).equals(f.b),name+' begrenzte Dateilektüre');
  if(!firstFixture){firstFixture=f;firstResult=r;firstFile=file;}
 }
 good('empty-application',fixture({appBytes:0}));
 const max=fixture({appBytes:65327,offset:1,source:2});check(max.b.length===MAX_RECORD_BYTES,'Maximaler eigener Record');save('maximum-synthetic.otsh',max.b);good('maximum-numeric-format',max);
 const valid=fixture(),malformed=[
  ['short-header',Buffer.alloc(47),'short_header'],['oversize-record',Buffer.alloc(MAX_RECORD_BYTES+1),'record_limit_exceeded']
 ];
 const mutable=Buffer.from(valid.b),parsed=parseRecord(mutable),ownedSnapshot=Buffer.from(parsed.snapshot),ownedBefore=Buffer.from(parsed.before),ownedAfter=Buffer.from(parsed.after);
 mutable.fill(0);check(parsed.snapshot.equals(ownedSnapshot)&&parsed.before.equals(ownedBefore)&&parsed.after.equals(ownedAfter),'Parser besitzt getrennte Kopien statt Quellviews');
 check(Object.isFrozen(elf)&&elf.symbols===undefined&&elf.sections===undefined,'ELF-Handle verbirgt veränderliche Artefaktbytes und Symbole');
 for(const [name,unbound]of [['missing',undefined],['copied-handle',{...elf}],['forged-ELF',{sha256:elf.sha256,symbols:new Map(),sections:[]}]]) {
  let error;try{replayRecord(valid.b,unbound);}catch(e){error=e;}
  check(error instanceof ReplayError&&error.stage==='artifact'&&error.code==='unverified_ELF',name+' ungeprüftes ELF nicht übernommen');artifactRejects.push({name,code:error.code});
 }
 for(const [name,change,code]of [
  ['magic',b=>b[0]^=1,'magic'],['magic-high-bit',b=>b[0]|=0x80,'magic'],['version',b=>b.writeUInt16LE(2,4),'version'],
  ['header-size',b=>b.writeUInt16LE(49,6),'header_bytes'],['profile',b=>b.writeUInt32LE(0x8007,8),'profile'],
  ['kind',b=>b.writeUInt32LE(0,12),'payload_kind'],['format',b=>b.writeUInt32LE(0,16),'input_format'],
  ['size-zero',b=>b.writeUInt32LE(0,32),'snapshot_limit'],['size-overflow',b=>b.writeUInt32LE(0xffffffff,32),'snapshot_limit'],
  ['size-mismatch',b=>b.writeUInt32LE(1,32),'exact_length'],['source-kind',b=>b.writeUInt32LE(0,36),'source_kind'],
  ['reserved-40',b=>b[40]=1,'reserved'],['reserved-44',b=>b[47]=1,'reserved'],
  ['BE-version',b=>b.writeUInt16BE(1,4),'version'],['BE-profile',b=>b.writeUInt32BE(0x8006,8),'profile']
 ]){const b=Buffer.from(valid.b);change(b);malformed.push([name,b,code]);}
 malformed.push(['trailing-byte',Buffer.concat([valid.b,Buffer.from([0])]),'exact_length']);
 malformed.push(['truncated-record',valid.b.subarray(0,-1),'exact_length']);
 for(const[name,b,code]of malformed){let error;try{parseRecord(b);}catch(e){error=e;}
  check(error instanceof ReplayError&&error.stage==='record'&&error.code===code,name+' Schemaablehnung');recordRejects.push({name,code});save('bad-'+name+'.otsh',b);}
 const cCases=[
  ['empty-slot',{empty:true},1],['unstable',{unstable:true},-3],['marker1',{marker:0x0000ecec},-7],['marker2',{marker:0xecececec},-7],
  ['truncated-wire',{truncated:true},-5],['short-wire',{wire:127},-6],['bad-FCS',{badFCS:true},-206],
  ['secured-valid-FCS',{secured:true},-303],['present-FCS-declared-absent',{format:2},-307],['absent-FCS-declared-present',{fcs:false,format:1},-206]
 ];
 let rejectedFile;
 for(const[name,o,status]of cCases){const f=fixture(o),file=save('reject-'+name+'.otsh',f.b);let error;
  try{replayRecord(f.b,elf);}catch(e){error=e;}
  check(error instanceof ReplayError&&error.stage==='decode'&&error.c_status===status&&!Object.hasOwn(error,'application'),name+' C-Status ohne altes Ergebnis');
  cRejects.push({name,status});if(!rejectedFile)rejectedFile=file;}
 for(const[name,at,value]of [['BE-token',24,0x22010000],['BE-cpu-base',20,0x02010000]]) {
  const b=Buffer.from(valid.b);b.writeUInt32BE(value,at);if(at===24)b.writeUInt32BE(value,28);let error;
  try{replayRecord(b,elf);}catch(e){error=e;}check(error instanceof ReplayError&&error.stage==='decode'&&error.c_status===(at===24?-4:-5),name+' keine Endian-Autodetektion');cRejects.push({name,status:error.c_status});
 }
 // Mehrere Aufrufe im selben Prozess: Fehler hat keine vorherige Appausgabe.
 const other=fixture({appBytes:7,source:2}),later=good('fresh-after-rejection',other);check(later.application.sha256!==firstResult.application.sha256,'Frischer Appdigest nach Fehler');
 for(const budget of [0,MAX_MODEL_STEPS+1,1]){let error;try{replayRecord(valid.b,elf,{stepBudget:budget});}catch(e){error=e;}
  check(error instanceof ReplayError&&error.stage==='model'&&error.c_status===null&&error.code===(budget===1?'step_budget_exceeded':'budget_limit'),'Budgetfehler getrennt');modelRejects.push({name:'budget-'+budget,code:error.code});}
 let error;try{parseRecord('not-a-buffer');}catch(e){error=e;}
 check(error instanceof ReplayError&&error.code==='buffer_required','Nur eigene Bytebuffer');recordRejects.push({name:'non-buffer',code:error.code});
 if(typeof SharedArrayBuffer!=='undefined'){const shared=Buffer.from(new SharedArrayBuffer(valid.b.length));valid.b.copy(shared);let error;
  try{parseRecord(shared);}catch(e){error=e;}check(error instanceof ReplayError&&error.code==='shared_input_rejected','Keine konkurrierend geteilten Eingaben');recordRejects.push({name:'shared-buffer',code:error.code});}
 const hugeFile=save('oversize-file.otsh',Buffer.alloc(MAX_RECORD_BYTES+1));
 for(const[name,file,limit,expected]of [['oversize',hugeFile,MAX_RECORD_BYTES,'file_limit_exceeded'],['directory',out,MAX_RECORD_BYTES,'regular_file_required'],
  ['missing',path.join(out,'missing.otsh'),MAX_RECORD_BYTES,'file_read_failed'],['invalid-read-limit',firstFile,Infinity,'read_limit']]) {
  let error;try{readBoundedLocal(file,limit);}catch(e){error=e;}check(error instanceof ReplayError&&error.stage==='io'&&error.code===expected,name+' Dateiablehnung');fileRejects.push({name,code:expected});
 }
 for(const value of ['COM99','COM¹','LPT².txt','CONIN$','CONOUT$','\\\\.\\COM99','\\\\server\\share\\input.otsh','file.otsh:stream','1:qa-output.json','C:COM99','C:ordinary.otsh']){let error;try{localPath(value);}catch(e){error=e;}
  check(error instanceof ReplayError&&error.stage==='io','Geräte-/Netz-/Streamname vor I/O abgewiesen');fileRejects.push({name:'unsafe-path',code:error.code});}
 const cli=path.join(root,'src/analysis/replay_snapshot_3_311.mjs');
 function runCLI(name,args,expected){const r=spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',windowsHide:true,timeout:120000});
  check(!r.error&&r.status===expected,name+' CLIexit');cliCases.push({name,exit:r.status,stdout_bytes:r.stdout.length,stderr:r.stderr.trim()});return r;}
 const standard=['--elf',path.resolve(elfFile),'--input',firstFile],jsonFile=path.join(out,'decoded.json');
 let r=runCLI('success-file',[...standard,'--out',jsonFile],0);check(r.stdout===''&&r.stderr===''&&JSON.parse(fs.readFileSync(jsonFile)).application.sha256===firstResult.application.sha256,'CLI schreibt nur vollständiges Resultat');
 r=runCLI('success-stdout',[...standard,'--out','-'],0);check(r.stderr===''&&JSON.parse(r.stdout).record_sha256===sha256(firstFixture.b),'JSON nur bei Erfolg');
 const old=fs.readFileSync(jsonFile);r=runCLI('existing-output',[...standard,'--out',jsonFile],2);check(r.stdout===''&&fs.readFileSync(jsonFile).equals(old),'Bestehendes Resultat nicht überschrieben');
 const failOut=path.join(out,'must-not-exist.json');
 r=runCLI('C-rejection',['--elf',path.resolve(elfFile),'--input',rejectedFile,'--out',failOut],1);check(r.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(r.stderr).c_status===1,'C-Fehler ohne Resultat');
 r=runCLI('schema-rejection',['--elf',path.resolve(elfFile),'--input',path.join(out,'bad-magic.otsh'),'--out',failOut],2);check(r.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(r.stderr).stage==='record','Schemafehler ohne Resultat');
 r=runCLI('oversize-file',['--elf',path.resolve(elfFile),'--input',hugeFile,'--out',failOut],2);check(r.stdout===''&&!fs.existsSync(failOut),'Dateilimit ohne Resultat');
 const wrongELF=save('wrong.elf',Buffer.alloc(83060));r=runCLI('ELF-binding',['--elf',wrongELF,'--input',firstFile,'--out',failOut],3);check(r.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(r.stderr).stage==='artifact','Artefaktfehler getrennt');
 r=runCLI('usage',[],2);check(r.stdout===''&&JSON.parse(r.stderr).stage==='usage','Aufruffehler');r=runCLI('help',['--help'],0);check(r.stdout.includes('OTSH')&&r.stderr==='','Hilfe ohne Decoder');
 const after=verifyWork310(root);if(JSON.stringify(after)!==JSON.stringify(before))throw Error('Basis geändert');
 if(positives.length!==19||cRejects.length!==12||recordRejects.length!==21||artifactRejects.length!==3||modelRejects.length!==3||fileRejects.length!==15||cliCases.length!==9||assertions!==244||modelSteps!==3007896)
  throw Error('Fester Testumfang 3.311 abweichend');
 const sources=['src/analysis/check_record_replay_3_311.mjs','src/analysis/snapshot_record_3_311.mjs','src/analysis/replay_snapshot_3_311.mjs',
  'src/analysis/verify_preservation_3_311.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'];
 const report={ok:true,work_milestone:'3.311',created_utc:new Date().toISOString(),hardware_access:false,
  positives,cRejects,recordRejects,artifactRejects,modelRejects,fileRejects,cliCases,assertions,positive_model_instruction_steps:modelSteps,
  limits:{header_bytes:48,max_record_bytes:MAX_RECORD_BYTES,max_snapshot_bytes:65536,max_model_steps:MAX_MODEL_STEPS,records_per_input:1},
  C_sources_changed:false,ELF_sha256:elf.sha256,native_execution:false,historical_C_selftests_reexecuted:false,
  source_kind_is_declaration_only:true,raw_application_bytes_exported:false,RF_or_capture_provenance_verified:false,
  preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]))};
 fs.writeFileSync(path.join(out,'replay-tests.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,positives:positives.length,C_rejects:cRejects.length,record_rejects:recordRejects.length,artifact_rejects:artifactRejects.length,model_rejects:modelRejects.length,file_rejects:fileRejects.length,
  CLI_cases:cliCases.length,assertions,positive_model_steps:modelSteps,hardware:false}));
} catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,error:e.message},null,2)+'\n',{flag:'wx'});throw e;}
