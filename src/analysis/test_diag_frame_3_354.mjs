import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import{fileURLToPath}from'node:url';import{createHash}from'node:crypto';
import{Diag353Stream,evaluateDiag353,DIAG353_CONTRACT}from'./diag_frame_3_354.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..');
const modulePath='src/analysis/diag_frame_3_354.mjs',reference='evidence/pipeline-diag-abi-final.3.353.json';
const read=p=>fs.readFileSync(path.join(ROOT,p)),sha=b=>createHash('sha256').update(b).digest('hex');
const parserSHA=sha(read(modulePath)),referenceSHA=sha(read(reference));
if(referenceSHA!=='a2265d99ba1bc5abdeb6fa77ac05492e722710ce0ad11a037581a00e010a0df8')throw Error('353 canonical report pin');

const contract=JSON.parse(read(reference)),frame=contract.expected_native_UART_frame,bytes=Buffer.from(frame,'ascii');
let assertions=0;const check=(v,s)=>{assertions++;assert.ok(v,s);},cases=[];
const build=fields=>'NFALL353:'+fields.map(v=>v.toString(16).toUpperCase().padStart(8,'0')).join('')+'\r\n';
const field=(at,v)=>{const a=[...contract.expected_native_fields];a[at]=v;return build(a);};
const caseOf=(name,input,outcome)=>{const r=evaluateDiag353(input);check(r.outcome===outcome,name+' outcome '+r.outcome);check(r.ok===(outcome==='pass'),name+' exact pass condition');check(r.native_execution_proven===false,name+' no native proof');check(Object.isFrozen(r),name+' frozen');cases.push({name,outcome:r.outcome,ok:r.ok,complete_frames:r.complete_frames,issues:r.issues,fields:r.fields});return r;};
/* Default: reads only public source/provenance, writes no files. Optional
 * --out creates one NEW project build subdirectory for own test evidence. */
let output=null;if(process.argv.length!==2){if(process.argv.length!==4||process.argv[2]!=='--out')throw Error('--out NEUER_BUILDORDNER oder keineOption');output=path.resolve(process.argv[3]);}
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
if(output){if(!within(path.join(ROOT,'build/diag-frame-3.354'),output)||fs.existsSync(output))throw Error('Neuer Unterordner in build/diag-frame-3.354 erforderlich');let ancestor=path.dirname(output);while(!fs.existsSync(ancestor))ancestor=path.dirname(ancestor);const r=path.relative(fs.realpathSync(ROOT),fs.realpathSync(ancestor));if(r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r))throw Error('Ausgabevorfahr ausserhalbProjekt');fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'parser-source.snapshot'),read(modulePath),{flag:'wx'});}
const target=output?path.join(output,'report.json'):null;
try{
 check(bytes.length===75&&DIAG353_CONTRACT.frame_bytes===75,'353 exact bytes');
 assert.deepEqual(DIAG353_CONTRACT.expected_counts,[52,69,97,23]);assertions++;
 check(DIAG353_CONTRACT.reference_report_sha256===referenceSHA,'module contract pin');
 const exact=caseOf('canonical-public-model-frame',bytes,'pass');assert.deepEqual(exact.fields,[0,52,0,69,0,97,0,23]);assertions++;
 caseOf('primitive-ASCIItext',frame,'pass');caseOf('direct-Uint8Array',Uint8Array.from(bytes),'pass');
 caseOf('bounded-console-lines',Buffer.from('boot started\r\n'+frame+'ap:','ascii'),'pass');
 caseOf('empty','', 'no_frame');caseOf('ordinary-console-no-frame','ap: boot returned\r\n','no_frame');
 for(let split=0;split<=75;split++){
  const p=new Diag353Stream();check(p.push(bytes.subarray(0,split)).ok===false,'no provisional pass '+split);check(p.push(bytes.subarray(split)).ok===false,'no pass before finish '+split);
  const r=p.finish();check(r.ok,'every split '+split);check(p.finish()===r,'idempotent finish '+split);
 }
 const one=new Diag353Stream();for(const b of bytes)check(!one.push(Buffer.from([b])).ok,'one-byte pending');check(one.finish().ok,'all single-byte chunks');
 for(let n=1;n<75;n++)caseOf('partial-prefix-'+n,bytes.subarray(0,n),'partial_frame');
 for(let at=0;at<8;at++){const r=caseOf('field-FFFFFFFF-'+at,field(at,0xffffffff),at%2?'count_mismatch':'status_nonzero');check(r.fields[at]===4294967295,'raw unsigned word '+at);}
 const signed=caseOf('raw-status-high-bit',field(0,0x80000000),'status_nonzero');check(signed.statuses[0]===2147483648,'no signed conversion');
 for(const word of ['+0000000','0x000000','0000G000','ffffffff'])caseOf('strict-eight-hex-'+word,'NFALL353:'+word+frame.slice(17),'malformed_frame');
 caseOf('LF-without-CR',frame.slice(0,-2)+'\n','malformed_frame');caseOf('missing-final-LF',frame.slice(0,-1),'partial_frame');
 caseOf('extra-hex-before-CRLF',frame.slice(0,-2)+'0\r\n','overlong_frame');caseOf('CRCRLF',frame.slice(0,-2)+'\r\r\n','overlong_frame');
 caseOf('embedded-expected-tag','echo '+frame,'malformed_frame');caseOf('leading-space-not-trimmed',' '+frame,'malformed_frame');
 caseOf('foreign-old349-tag','NFMPD349:'+frame.slice(9),'foreign_prefix');caseOf('foreign-version','NFALL354:'+frame.slice(9),'foreign_prefix');
 caseOf('foreign-nonNF-shaped-frame','XFALL353:'+frame.slice(9),'foreign_prefix');caseOf('lowercase-prefix-not-normalized','nfall353:'+frame.slice(9),'foreign_prefix');
 caseOf('long-NF-tag','NF'+'A'.repeat(100)+':'+frame.slice(9),'foreign_prefix');
 caseOf('identical-double',frame+frame,'duplicate_identical');caseOf('contradictory-status-double',frame+field(0,1),'conflicting_frames');
 caseOf('contradictory-count-double',frame+field(1,53),'conflicting_frames');caseOf('mixed-three-frames',frame+field(0,1)+frame,'conflicting_frames');
 caseOf('good-plus-foreign',frame+'NFMPD349:'+frame.slice(9),'foreign_prefix');
 caseOf('good-plus-partial',frame+frame.slice(0,20),'partial_frame');
 caseOf('good-plus-malformed',frame+'NFALL353:0000G000\r\n','malformed_frame');
 caseOf('good-plus-overlong',frame+frame.slice(0,-2)+'0\r\n','overlong_frame');
 caseOf('Unicode-prefix-lowbyte-alias','\u014e'+frame.slice(1),'non_ascii_text');
 caseOf('Unicode-hex-lowbyte-alias',frame.slice(0,9)+'\u0130'+frame.slice(10),'non_ascii_text');
 for(const value of [[],{},Object(frame),new DataView(new ArrayBuffer(75)),new Proxy(Uint8Array.from(bytes),{})])caseOf('unsupported-input-'+Object.prototype.toString.call(value),value,'input_type');
 let touched=0;const fake={get length(){touched++;return 75;},get buffer(){touched++;return new ArrayBuffer(75);}};
 caseOf('fake-getters-not-used',fake,'input_type');check(touched===0,'no arraylike coercion');
 const shared=new Uint8Array(new SharedArrayBuffer(75));shared.set(bytes);caseOf('shared-backed-view',shared,'shared_input');
 class Other extends Uint8Array{}caseOf('typed-subclass-not-imported',new Other(bytes),'input_type');
 const shadow=Buffer.from(bytes);Object.defineProperty(shadow,'length',{get(){throw Error('own length must not run');}});Object.defineProperty(shadow,'buffer',{get(){throw Error('own buffer must not run');}});caseOf('intrinsic-byteview-metadata',shadow,'pass');
 const detached=new Uint8Array(new ArrayBuffer(75));detached.set(bytes);structuredClone(detached.buffer,{transfer:[detached.buffer]});caseOf('detached-view','', 'no_frame');caseOf('actual-detached-view',detached,'detached_input');
 const owned=Buffer.from(bytes),snap=new Diag353Stream();snap.push(owned);owned.fill(0);check(snap.finish().ok,'owned snapshot survives caller mutation');
 const sticky=new Diag353Stream(75);check(!sticky.push(bytes).ok,'not yet final before overflow');const limited=sticky.push(Buffer.from('x'));check(limited.outcome==='input_limit'&&limited.bytes_received===75,'whole oversized chunk rejected');check(sticky.push(bytes)===limited&&sticky.finish()===limited,'fatal sticky even after good frame');
 const malformedInput=new Diag353Stream();malformedInput.push({});check(malformedInput.push(bytes).outcome==='input_type'&&!malformedInput.finish().ok,'input error sticky');
 const tiny=new Diag353Stream(74);check(tiny.push(bytes).outcome==='input_limit'&&!tiny.finish().ok,'limit shorter than frame');
 const maxNoise=Buffer.alloc(65536-75,46);maxNoise[maxNoise.length-1]=10;caseOf('exact-max-input-with-noise',Buffer.concat([maxNoise,bytes]),'pass');
 caseOf('one-byte-beyond-max',Buffer.alloc(65537),'input_limit');
 for(const invalid of [0,-1,65537,NaN,Infinity,'75',{}]){assert.throws(()=>new Diag353Stream(invalid),RangeError);assertions++;}
 const done=new Diag353Stream();done.push(bytes);const frozen=done.finish();assert.throws(()=>done.push(bytes),e=>e.code==='stream_finished');assertions++;
 assert.throws(()=>{frozen.fields[0]=99;},TypeError);assertions++;check(done.finish().fields[0]===0&&Object.isFrozen(frozen.fields)&&Object.isFrozen(frozen.candidate_problems),'results do not mutate parser state');
 check(sha(read(modulePath))===parserSHA&&sha(read(reference))===referenceSHA,'parser/reference preserved');
 const old353={'src/host/notfunk_pipeline_diag_3_353.c':'d2d47e0979d69b62a444004e5c1eb66172cfc78933ab5bfd8f0a3f8272a83198','src/analysis/build_pipeline_diag_3_353.mjs':'fcba3088344ab75a9f1d3fedca603aef2ea2617ac976150a6e33a8fe403bfdd5','firmware/notfunk-pipeline-diag-3.353.mzip':'dcce8cd98821f7a98ebf4454f18d5b4d0224f625286fd85b7a006b65c2c81975'};
 for(const[p,h]of Object.entries(old353))check(sha(read(p))===h,'frozen353 '+p);
 const report={ok:true,work_milestone:'3.354',created_utc:new Date().toISOString(),author_scope:'pure parser; synthetic own inputs and public353model reference only',source_sha256:{[modulePath]:parserSHA,[path.relative(ROOT,fileURLToPath(import.meta.url)).replaceAll(path.sep,'/')]:sha(fs.readFileSync(fileURLToPath(import.meta.url)))},reference_report:{path:reference,sha256:referenceSHA},preserved353:old353,assertions,named_cases:cases.length,stream_split_points:76,proper_partial_lengths:74,single_byte_chunks:75,cases,hardware_access:false,COM_access:false,network_access:false,private_console_logs_read:false,native_execution_proven:false,limits:['pass means exact one complete data frame, statuses0 and expected counts. No boot/image/source/freshness/return/recovery proof.','LF line boundaries, no normalization. Identical or conflicting duplicates and partial/foreign/malformed/overlong diagnostic candidates block pass.','Primitive ASCII strings or direct local Buffer/Uint8Array snapshots; max65536 input bytes. Time/caller activity is not bounded.']};
 if(target)fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,assertions,cases:cases.length,stream_split_points:76,proper_partial_lengths:74,max_input_bytes:65536,source_sha256:parserSHA,report_sha256:target?sha(fs.readFileSync(target)):null,files_written:target?2:0,hardware:false,native_execution_proven:false}));
}catch(e){if(output)fs.writeFileSync(path.join(output,'failure.json'),JSON.stringify({ok:false,error:e.message,parser_sha256:parserSHA,reference_sha256:referenceSHA,assertions,cases},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:false,assertions,completed_cases:cases.length,error:e.message,hardware:false,native_execution_proven:false}));process.exitCode=1;}
