/* Reproduzierbare eigene OTSH-Fixtures, Import-, Handle-, Budget- und CLIgrenzen.
 * node check_pdu_record_replay_3_329.mjs SNAPSHOT_ELF PDU_ELF NEUER_REPO_ORDNER
 */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';import{spawnSync}from'node:child_process';import{crc32}from'node:zlib';import{runInNewContext}from'node:vm';
import{sha256}from'./verify_preservation_3_301.mjs';import{verifyWork328}from'./verify_preservation_3_329.mjs';
import{ReplayError,MAX_MODEL_STEPS,MAX_RECORD_BYTES,loadReplayELF,replayRecord}from'./snapshot_record_3_311.mjs';
import{PDU_PROFILE,PDU_ELF_BYTES,PDU_ELF_SHA256,MAX_PDU_MODEL_STEPS,loadPduELF,replayPduRecord}from'./pdu_record_replay_3_329.mjs';
import{loadPduELF as loadOldPdu,replayPduRecord as oldReplay}from'./pdu_record_replay_3_327.mjs';
const[snapshotFile,pduFile,destination]=process.argv.slice(2),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
if(process.argv.length!==5||!snapshotFile||!pduFile||!destination)throw Error('SNAPSHOT_ELF PDU_ELF NEUER_ORDNER erforderlich');
const out=path.resolve(destination),relative=path.relative(root,out);if(!relative||relative.startsWith('..')||path.isAbsolute(relative)||fs.existsSync(out))throw Error('Neuer Ausgabeordner im Repository erforderlich');
let parent=path.dirname(out);while(!fs.existsSync(parent))parent=path.dirname(parent);const physical=path.relative(fs.realpathSync(root),fs.realpathSync(parent));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Ausgabe ausserhalb Repository');
const before=verifyWork328(root),snapshot=loadReplayELF(snapshotFile),pdu=loadPduELF(pduFile);fs.mkdirSync(out,{recursive:true});
const sources=['src/analysis/pdu_record_replay_3_329.mjs','src/analysis/replay_snapshot_pdu_3_329.mjs','src/analysis/check_pdu_record_replay_3_329.mjs','src/analysis/verify_preservation_3_329.mjs','src/analysis/snapshot_record_3_311.mjs','src/analysis/replay_snapshot_3_311.mjs','src/analysis/offline_ppc_calls_3_308.mjs','src/analysis/ppc32_integer_model.mjs'];
const sourceHashes=Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))]));let assertions=0,snapshotSteps=0,pduSteps=0;const positives=[],rejections=[],cliCases=[];
const importCases=[];let historicalReproduction;
const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
function fixture(o={}) {
 const qos=!!o.qos,fcs=o.fcs??true,t=o.t??2,offset=o.offset??0,n=o.appBytes??6,app=Buffer.alloc(n);for(let i=0;i<n;i++)app[i]=(0xc0+i)&255;
 if(n>0)app[0]=o.version??2;if(n>1)app[1]=o.id??2;if(n>=6)app.writeUInt32BE(o.station??0x0180abff,2);
 const gn=Buffer.alloc(44+n);gn.set([0x11,0,0x0d,1,t<<4,0x50,0xa5,0x80,0,0,1,0]);gn.writeUInt16BE(n+4,8);gn.writeUInt16BE(0x1234,40);gn.writeUInt16BE(0x5678,42);gn.set(app,44);if(o.secured)gn[0]=0x12;
 const h=qos?26:24,mpdu=Buffer.alloc(h+8+gn.length+(fcs?4:0));mpdu[0]=qos?0x88:8;if(qos)mpdu[24]=7;mpdu.set([0xaa,0xaa,3,0,0,0,0x89,0x47],h);mpdu.set(gn,h+8);
 if(fcs)mpdu.writeUInt32LE(crc32(mpdu.subarray(0,-4)),mpdu.length-4);if(o.badFCS)mpdu[mpdu.length-1]^=1;
 const raw=Buffer.alloc(offset+128+mpdu.length);raw.writeUInt16LE(128+mpdu.length,offset+0x60);mpdu.copy(raw,offset+128);
 const b=Buffer.alloc(48+raw.length);b.write('OTSH',0,'ascii');b.writeUInt16LE(1,4);b.writeUInt16LE(48,6);b.writeUInt32LE(0x8006,8);b.writeUInt32LE(1,12);b.writeUInt32LE(fcs?1:2,16);b.writeUInt32LE(0x02010000,20);b.writeUInt32LE(0x22010000+offset,24);b.writeUInt32LE(0x22010000+offset,28);b.writeUInt32LE(raw.length,32);b.writeUInt32LE(o.source??1,36);raw.copy(b,48);return{b,app,qos,fcs,t,offset};
}
function save(name,bytes){const file=path.join(out,name);fs.writeFileSync(file,bytes,{flag:'wx'});return file;}
function rejects(name,fn,stage,code,status=null){let e;try{fn();}catch(x){e=x;}check(e instanceof ReplayError&&e.stage===stage&&e.code===code&&e.c_status===status,name+' Fehlerstufe/Status');rejections.push({name,stage,code,c_status:status});return e;}
function good(name,f){const initial=Buffer.from(f.b),old=replayRecord(f.b,snapshot),r=replayPduRecord(f.b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
 check(JSON.stringify(r.snapshot_replay)===JSON.stringify(old),name+' altes Ergebnis exakt erhalten');check(f.b.equals(initial),name+' Eingabe erhalten');
 check(r.ok&&r.tool_milestone==='3.329'&&r.its_pdu_header.input_profile_declared===PDU_PROFILE&&r.its_pdu_header.decoder_ELF_sha256===PDU_ELF_SHA256,name+' explizites Profil/Artefakt');
 check(r.its_pdu_header.protocol_version===f.app[0]&&r.its_pdu_header.message_id===f.app[1]&&r.its_pdu_header.station_id===f.app.readUInt32BE(2),name+' rohe Kopffelder');
 check(r.its_pdu_header.body_offset_application===6&&r.its_pdu_header.body_bytes===f.app.length-6&&old.application.sha256===sha256(f.app),name+' Bodybezug und echte Appbytes');
 check(old.source_kind_verified===false&&old.hardware_provenance_verified===false&&old.live_ownership_verified===false,name+' keine Herkunftsaufwertung');
 positives.push({name,record_sha256:sha256(f.b),app_sha256:old.application.sha256,app_bytes:f.app.length,snapshot_steps:r.snapshot_replay.model_instruction_steps,pdu_steps:r.its_pdu_header.model_instruction_steps});return r;}
try {
 let first,firstResult,firstFile;
 for(const qos of[false,true])for(const fcs of[false,true])for(const t of[1,2])for(const appBytes of[6,9]){const f=fixture({qos,fcs,t,appBytes,offset:qos?7:0,source:t}),name='positive-'+Number(qos)+'-'+Number(fcs)+'-'+t+'-'+appBytes,r=good(name,f);if(!first){first=f;firstResult=r;firstFile=save('first.otsh',f.b);}}
 good('unknown-raw-values',fixture({version:255,id:128,station:0xffffffff,appBytes:9,source:2}));
 const mutable=fixture(),result=good('source-mutation-after-return',mutable),serialized=JSON.stringify(result);mutable.b.fill(0);check(JSON.stringify(result)===serialized,'Ergebnis nach Quellenwiederverwendung selbststaendig');
 for(let n=0;n<6;n++){const f=fixture({appBytes:n}),old=replayRecord(f.b,snapshot),bytes=Buffer.from(f.b);check(old.ok&&old.application.bytes===n,'GN bleibt bei App'+n+' erfolgreich');rejects('short-app-'+n,()=>replayPduRecord(f.b,snapshot,pdu,PDU_PROFILE),'its_pdu','C_rejected',-502);check(f.b.equals(bytes),'Headerfehler erhaelt Record');}
 for(const[name,o,status]of[['FCS',{badFCS:true},-206],['secured-GN',{secured:true},-303]]){const f=fixture(o);rejects(name,()=>replayPduRecord(f.b,snapshot,pdu,PDU_PROFILE),'decode','C_rejected',status);}
 for(const profile of[undefined,null,'','auto',1])rejects('profile-'+String(profile),()=>replayPduRecord(Buffer.alloc(48),snapshot,pdu,profile),'usage','explicit_pdu_profile_required');
 check(Object.isFrozen(pdu)&&pdu.symbols===undefined&&pdu.sections===undefined,'Privater PDUhandle');
 for(const[name,h]of[['missing',undefined],['copied',{...pdu}],['forged',{sha256:pdu.sha256,bytes:pdu.bytes}],['proxied',new Proxy(pdu,{})],['swapped',snapshot]])rejects('PDUhandle-'+name,()=>replayPduRecord(first.b,snapshot,h,PDU_PROFILE),'artifact','unverified_PDU_ELF');
 for(const[name,h]of[['missing',undefined],['copied',{...snapshot}],['swapped',pdu]])rejects('snapshot-handle-'+name,()=>replayPduRecord(first.b,h,pdu,PDU_PROFILE),'artifact','unverified_ELF');
 rejects('non-buffer',()=>replayPduRecord('not-a-buffer',snapshot,pdu,PDU_PROFILE),'record','buffer_required');rejects('short-record',()=>replayPduRecord(Buffer.alloc(47),snapshot,pdu,PDU_PROFILE),'record','short_header');rejects('oversize-record',()=>replayPduRecord(Buffer.alloc(MAX_RECORD_BYTES+1),snapshot,pdu,PDU_PROFILE),'record','record_limit_exceeded');
 for(const[realm,buffer]of[['same',new SharedArrayBuffer(first.b.length)],['foreign',runInNewContext('new SharedArrayBuffer('+first.b.length+')')]]){const b=Buffer.from(buffer);first.b.copy(b);if(realm==='foreign')check(!(b.buffer instanceof SharedArrayBuffer),'Fremder Realm-Gegenfall tatsaechlich abweichend');rejects('shared-'+realm,()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','shared_input_rejected');}
 {const b=Buffer.from(new SharedArrayBuffer(first.b.length));first.b.copy(b);Object.defineProperty(b,'buffer',{value:new ArrayBuffer(b.length)});rejects('shared-shadowed-buffer-property',()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','shared_input_rejected');}
 {const b=Buffer.from(first.b);let reads=0;Object.defineProperty(b,'buffer',{get(){reads++;throw Error('shadow getter must not run');}});const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(reads===0&&JSON.stringify(r.snapshot_replay)===JSON.stringify(firstResult.snapshot_replay),'Intrinsischer Backingstore statt eigener Getter');check(r.its_pdu_header.station_id===firstResult.its_pdu_header.station_id,'Gewoehnlicher Buffer mit verschattetem Getter bleibt dekodierbar');positives.push({name:'nonshared-shadowed-buffer-getter',record_sha256:sha256(b),app_sha256:r.snapshot_replay.application.sha256,app_bytes:r.snapshot_replay.application.bytes,snapshot_steps:r.snapshot_replay.model_instruction_steps,pdu_steps:r.its_pdu_header.model_instruction_steps});}
 // Der alte Gegenfall bleibt reproduzierbar; neue Quellen aendern ihn nicht.
 {const a=Buffer.from(first.b);a[0]=0;const aHash=sha256(a),bHash=sha256(first.b);let calls=0;
  Object.defineProperty(a,'valueOf',{value(){calls++;return first.b;}});
  const old=oldReplay(a,snapshot,loadOldPdu(pduFile),PDU_PROFILE);
  check(calls===1&&old.ok&&old.snapshot_replay.record_sha256===bHash&&sha256(a)===aHash&&aHash!==bHash,'Historischer valueOf-Fehler wirklich reproduziert');
  calls=0;rejects('invalid-magic-with-valueOf-substitute',()=>replayPduRecord(a,snapshot,pdu,PDU_PROFILE),'record','magic');check(calls===0&&sha256(a)===aHash,'Neuer Import ignoriert Ersatzrecord');
  historicalReproduction={old_milestone:'3.327',source_record_sha256:aHash,substituted_record_sha256:bHash,old_valueOf_calls:1,new_valueOf_calls:calls,new_error:'record/magic'};}
 const hooks=['valueOf','length','byteLength','byteOffset','buffer','constructor','subarray','copy',Symbol.iterator,Symbol.toPrimitive];
 for(const names of[...hooks.map(k=>[k]),hooks]){const b=Buffer.from(first.b);let calls=0;
  for(const k of names)Object.defineProperty(b,k,{get(){calls++;throw Error('Eigener Importgetter darf nicht laufen');}});
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(calls===0&&JSON.stringify(r.snapshot_replay)===JSON.stringify(firstResult.snapshot_replay),'Intrinsischer Import ohne eigene Properties');
  check(r.its_pdu_header.station_id===firstResult.its_pdu_header.station_id,'Echte Bytes statt Hooks');importCases.push({name:'throwing-'+names.map(String).join(','),calls,accepted:true});}
 {const b=Buffer.from(first.b);let calls=0;Object.defineProperty(b,'valueOf',{value(){calls++;return Buffer.alloc(0);}});
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(calls===0&&r.snapshot_replay.record_sha256===sha256(first.b),'Gueltige Quelle nicht durch valueOf ersetzt');importCases.push({name:'valid-valueOf-invalid-substitute',calls,accepted:true});}
 for(const [name,b,n,code]of[['short-shadowed-length',Buffer.alloc(47),MAX_RECORD_BYTES,'short_header'],['oversize-shadowed-length',Buffer.alloc(MAX_RECORD_BYTES+1),48,'record_limit_exceeded']]){
  let calls=0;Object.defineProperty(b,'length',{get(){calls++;return n;}});rejects(name,()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record',code);check(calls===0,'Intrinsische Laengenabweisung');importCases.push({name,calls,accepted:false});}
 for(const[name,b]of[['proxy-buffer',new Proxy(first.b,{get(){throw Error('Proxygetter darf nicht laufen');}})],['prototype-only',Object.create(Buffer.prototype)]]){
  rejects(name,()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','buffer_required');importCases.push({name,accepted:false});}
 {const b=Buffer.from(first.b);let traps=0;Object.setPrototypeOf(b,new Proxy(Buffer.prototype,{getPrototypeOf(){traps++;throw Error('Prototyptrap');}}));
  rejects('proxy-in-prototype-chain',()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','buffer_required');check(traps===0,'Direkter Prototypcheck ohne fremde Traps');importCases.push({name:'proxy-in-prototype-chain',traps,accepted:false});}
 {const b=Buffer.from(first.b);Object.setPrototypeOf(b,Object.create(Buffer.prototype));rejects('custom-buffer-prototype',()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','buffer_required');importCases.push({name:'custom-buffer-prototype',accepted:false});}
 {const parent=Buffer.alloc(first.b.length+31,0xa5);first.b.copy(parent,17);const b=parent.subarray(17,17+first.b.length);let calls=0;
  for(const k of hooks)Object.defineProperty(b,k,{get(){calls++;throw Error('Subview-Hook');}});
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(calls===0&&r.snapshot_replay.record_sha256===sha256(first.b),'Subview kopiert genau internen Offset und Laenge');check(parent.subarray(0,17).every(x=>x===0xa5)&&parent.subarray(17+first.b.length).every(x=>x===0xa5),'Subview-Nachbarn erhalten');importCases.push({name:'subview-all-hooks',calls,accepted:true});}
 {const ab=runInNewContext('new ArrayBuffer('+first.b.length+')'),b=Buffer.from(ab);first.b.copy(b);
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(r.snapshot_replay.record_sha256===sha256(first.b),'Fremder ArrayBuffer bleibt dekodierbar');importCases.push({name:'foreign-array-buffer',accepted:true});}
 for(const realm of['same','foreign']){const ab=realm==='same'?new SharedArrayBuffer(first.b.length):runInNewContext('new SharedArrayBuffer('+first.b.length+')'),b=Buffer.from(ab);first.b.copy(b);let calls=0;
  for(const k of hooks)Object.defineProperty(b,k,{get(){calls++;throw Error('Shared-Hook');}});
  rejects('shared-all-hooks-'+realm,()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','shared_input_rejected');check(calls===0,'Shared-Abweisung ohne Hooks');importCases.push({name:'shared-all-hooks-'+realm,calls,accepted:false});}
 {const b=Buffer.from(first.b);let calls=0;const options={get snapshotStepBudget(){calls++;b.fill(0);return MAX_MODEL_STEPS;}};
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE,options);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;
  check(calls===1&&b.every(x=>x===0)&&r.snapshot_replay.record_sha256===sha256(first.b),'Privatkopie liegt vor Optionsgetter');importCases.push({name:'options-mutates-source-after-copy',calls,accepted:true});}
 {const ab=new ArrayBuffer(first.b.length),b=Buffer.from(ab);first.b.copy(b);structuredClone(ab,{transfer:[ab]});
  rejects('detached-buffer',()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','short_header');importCases.push({name:'detached-buffer',accepted:false});}
 {const ab=new ArrayBuffer(first.b.length,{maxByteLength:2*first.b.length}),b=Buffer.from(ab);first.b.copy(b);
  const r=replayPduRecord(b,snapshot,pdu,PDU_PROFILE);snapshotSteps+=r.snapshot_replay.model_instruction_steps;pduSteps+=r.its_pdu_header.model_instruction_steps;const saved=JSON.stringify(r);ab.resize(0);
  check(r.snapshot_replay.record_sha256===sha256(first.b)&&JSON.stringify(r)===saved,'Resizable-Quelle erst nach Rueckkehr verkleinert');
  rejects('resized-out-of-bounds',()=>replayPduRecord(b,snapshot,pdu,PDU_PROFILE),'record','short_header');importCases.push({name:'resizable-then-out-of-bounds',accepted:true,second_call_accepted:false});}
 for(const[budgetKey,max]of[['snapshotStepBudget',MAX_MODEL_STEPS],['pduStepBudget',MAX_PDU_MODEL_STEPS]])for(const value of[0,max+1,NaN,Infinity])rejects(budgetKey+'-'+String(value),()=>replayPduRecord(first.b,snapshot,pdu,PDU_PROFILE,{[budgetKey]:value}),'model','budget_limit');
 rejects('snapshot-budget-exhausted',()=>replayPduRecord(first.b,snapshot,pdu,PDU_PROFILE,{snapshotStepBudget:1}),'model','step_budget_exceeded');rejects('PDU-budget-exhausted',()=>replayPduRecord(first.b,snapshot,pdu,PDU_PROFILE,{pduStepBudget:1}),'model','pdu_step_budget_exceeded');
 const budgeted=replayPduRecord(first.b,snapshot,pdu,PDU_PROFILE,{snapshotStepBudget:100000,pduStepBudget:100});check(budgeted.snapshot_replay.model_step_limit===100000&&budgeted.its_pdu_header.model_step_limit===100,'Unabhaengige Metadatenbudgets');
 for(const[name,b,stage,code]of[['empty',Buffer.alloc(0),'artifact','PDU_ELF_hash'],['short',Buffer.alloc(7),'artifact','PDU_ELF_hash'],['wrong-hash',Buffer.alloc(PDU_ELF_BYTES),'artifact','PDU_ELF_hash'],['too-long',Buffer.alloc(PDU_ELF_BYTES+1),'io','file_limit_exceeded']]){const file=save(name+'.elf',b);rejects('PDU-file-'+name,()=>loadPduELF(file),stage,code);}
 rejects('snapshot-file-as-PDU',()=>loadPduELF(snapshotFile),'io','file_limit_exceeded');rejects('PDU-file-as-snapshot',()=>loadReplayELF(pduFile),'artifact','ELF_hash');
 const cli=path.join(root,'src/analysis/replay_snapshot_pdu_3_329.mjs'),standard=['--elf',path.resolve(snapshotFile),'--pdu-elf',path.resolve(pduFile),'--pdu-profile',PDU_PROFILE,'--input',firstFile];
 function cliRun(name,args,exit){const r=spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',windowsHide:true,timeout:120000});check(!r.error&&r.status===exit,name+' CLIexit');cliCases.push({name,exit:r.status,stdout_bytes:r.stdout.length,stderr:r.stderr.trim()});return r;}
 const json=path.join(out,'success.json');let c=cliRun('success-file',[...standard,'--out',json],0);check(c.stdout===''&&c.stderr===''&&JSON.stringify(JSON.parse(fs.readFileSync(json,'utf8')))===JSON.stringify(firstResult),'CLI nur vollstaendiges Ergebnis');
 c=cliRun('success-stdout',[...standard,'--out','-'],0);check(c.stderr===''&&JSON.stringify(JSON.parse(c.stdout))===JSON.stringify(firstResult),'CLI stdout exakt');
 const saved=fs.readFileSync(json);c=cliRun('existing-output',[...standard,'--out',json],2);check(c.stdout===''&&fs.readFileSync(json).equals(saved),'Vorhandene Ausgabe unveraendert');
 const failOut=path.join(out,'must-not-exist.json'),shortFile=save('short-app.otsh',fixture({appBytes:0}).b),badFile=save('bad-FCS.otsh',fixture({badFCS:true}).b);
 for(const[name,input,stage,status]of[['header-rejection',shortFile,'its_pdu',-502],['snapshot-rejection',badFile,'decode',-206]]){const a=[...standard];a[a.indexOf('--input')+1]=input;c=cliRun(name,[...a,'--out',failOut],1);const error=JSON.parse(c.stderr);check(c.stdout===''&&!fs.existsSync(failOut)&&error.stage===stage&&error.c_status===status,'CLI Originalstatus ohne Teilausgabe');}
 const missingProfile=standard.filter((_,i)=>i!==4&&i!==5);c=cliRun('missing-profile',[...missingProfile,'--out',failOut],2);check(c.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(c.stderr).stage==='usage','CLI Profilpflicht');
 const unknown=[...standard];unknown[5]='auto';c=cliRun('unknown-profile',[...unknown,'--out',failOut],2);check(c.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(c.stderr).error==='explicit_pdu_profile_required','CLI keine Profilheuristik');
 const wrong=[...standard];wrong[3]=path.join(out,'wrong-hash.elf');c=cliRun('wrong-PDU-hash',[...wrong,'--out',failOut],3);check(c.stdout===''&&!fs.existsSync(failOut)&&JSON.parse(c.stderr).stage==='artifact','CLI Artefaktgrenze');
 c=cliRun('help',['--help'],0);check(c.stderr===''&&c.stdout.includes('--pdu-profile'),'CLI Hilfe');
 for(const[p,h]of Object.entries(sourceHashes))check(sha256(fs.readFileSync(path.join(root,p)))===h,'Quelle waehrend Test unveraendert');const after=verifyWork328(root);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltung unveraendert');
 const report={ok:true,work_milestone:'3.329',created_utc:new Date().toISOString(),node_version:process.version,hardware_access:false,network_access:false,source_sha256:sourceHashes,snapshot_ELF_sha256:snapshot.sha256,PDU_ELF_sha256:pdu.sha256,
  positives,rejections,import_cases:importCases,historical_reproduction:historicalReproduction,cli_cases:cliCases,assertions,
  successful_counted_chain_calls:positives.length+importCases.filter(x=>x.accepted).length,counted_success_snapshot_steps:snapshotSteps,counted_success_PDU_steps:pduSteps,
  step_count_scope:'19 positives[] plus 16 successful import_cases[]; excludes legacy comparisons, old-bug reproduction, custom-budget call, rejections and CLI. Rejected import cases overlap rejections[].',
  legacy_replay_results_unchanged:true,exclusive_app_copy_digest_checked:true,cross_realm_shared_buffer_rejected:true,
  old_C_or_Replay_or_engine_sources_changed:false,RF_reception_proven:false,preservation:after};
 fs.writeFileSync(path.join(out,'offline-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,positives:positives.length,rejections:rejections.length,cli_cases:cliCases.length,assertions,snapshot_steps:snapshotSteps,pdu_steps:pduSteps,hardware:false}));
}catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({ok:false,work_milestone:'3.329',created_utc:new Date().toISOString(),error:e.message,stack:e.stack,source_sha256:sourceHashes,assertions,positives,rejections,cli_cases:cliCases},null,2)+'\n',{flag:'wx'});throw e;}
