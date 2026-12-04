/* Offline Produktions-CLI: explizite regulaerePCAPNG-Datei+boundedCallerpolicy
 * ->tatsaechliche352C-JSONbytes alsNDJSON. Kein Serial/Netz/Zielendpunkt.
 * Policy ist kanonischesJSON (JSON.stringify, optional1LF), keine stillen
 * Duplicatekey-/Zahlen-/Unicodeescape-Normalisierungen. Max4MiB/4096Zeilen.
 * schema='notfunk-otv2-policy-v1',inputSha256 undframes=[{frameIndex,
 * mpduSha256,policy:{sourceUUID,unixSeconds,accuracyMetres,knownMask}|null}].
 * JedeZeile ist0basiert an Index+SHA gebunden; fehlende/extraRows oder falscher
 * ganzerInputSHA sind Fehler. stdout enthaelt NURPoints, Status/Errorsstderr.
 * Outputprefix kann bei spaetemFehler bereits geschrieben sein; Exit1 bedeutet
 * keine vollstaendig bestaetigteKonversion. Keine Ruecknahme/Zustellzusage.
 */
import fs from'node:fs';import path from'node:path';
import{pcapngToOtv2Points}from'../bridge/pcapng_otv2_points.mjs';
import{ownDataRecord}from'../bridge/otv2_wasm_point.mjs';
const MAX_POLICY_BYTES=4194304,MAX_ROWS=4096;
const error=code=>{const e=new Error(code);e.code=code;throw e;};
function localPath(value){
 if(typeof value!=='string'||!value||value.includes('\0')||/^[\\/]{2}/.test(value)||(value.includes(':')&&(!/^[a-z]:[\\/]/i.test(value)||value.slice(2).includes(':'))))error('local_file_required');
 const p=path.resolve(value);if([value,p].some(v=>v.split(/[\\/]/).some(s=>/^(?:CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[0-9¹²³]+|LPT[0-9¹²³]+)(?:\.|:|$)/i.test(s.replace(/[ .]+$/,'')))))error('device_path');return p;
}
function openRegular(value,limit=Number.MAX_SAFE_INTEGER){
 const p=localPath(value),l=fs.lstatSync(p);if(!l.isFile()||l.isSymbolicLink()||l.size>limit)error('regular_bounded_file_required');
 const fd=fs.openSync(p,'r'),stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>limit){fs.closeSync(fd);error('regular_bounded_file_required');}return{fd,stat};
}
function readPolicy(value){
 const {fd,stat}=openRegular(value,MAX_POLICY_BYTES);let b;
 try{b=Buffer.alloc(stat.size);let n=0;while(n<b.length){const got=fs.readSync(fd,b,n,b.length-n,null);if(!got)error('policy_file_changed');n+=got;}const last=fs.fstatSync(fd);if(fs.readSync(fd,Buffer.alloc(1),0,1,null)||last.size!==stat.size||last.mtimeMs!==stat.mtimeMs||last.ctimeMs!==stat.ctimeMs)error('policy_file_changed');}finally{fs.closeSync(fd);}
 const text=b.toString('utf8');if(!Buffer.from(text,'utf8').equals(b))error('policy_UTF8');let parsed;try{parsed=JSON.parse(text);}catch{error('policy_JSON');}
 const canonical=JSON.stringify(parsed);if(text!==canonical&&text!==canonical+'\n')error('policy_canonical_JSON_required');
 const doc=ownDataRecord(parsed,['schema','inputSha256','frames'],'policy_document');
 if(doc.schema!=='notfunk-otv2-policy-v1'||typeof doc.inputSha256!=='string'||!/^[a-f0-9]{64}$/.test(doc.inputSha256)||!Array.isArray(doc.frames)||doc.frames.length>MAX_ROWS)error('policy_document');
 const integer=v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=4294967295;
 const rows=doc.frames.map((value,i)=>{const r=ownDataRecord(value,['frameIndex','mpduSha256','policy'],'policy_row');if(r.frameIndex!==i||typeof r.mpduSha256!=='string'||!/^[a-f0-9]{64}$/.test(r.mpduSha256))error('policy_row_binding');
  if(r.policy===null)return Object.freeze({frameIndex:i,mpduSha256:r.mpduSha256,policy:null});
  const p=ownDataRecord(r.policy,['sourceUUID','unixSeconds','accuracyMetres','knownMask'],'policy_values');
  if(typeof p.sourceUUID!=='string'||p.sourceUUID.length>128||[...p.sourceUUID].some(c=>c.charCodeAt(0)>127)||!integer(p.unixSeconds)||!integer(p.accuracyMetres)||!integer(p.knownMask))error('policy_value_representation');
  return Object.freeze({frameIndex:i,mpduSha256:r.mpduSha256,policy:Object.freeze({...p,frameIndex:i,mpduSha256:r.mpduSha256})});
 });return Object.freeze({inputSha256:doc.inputSha256,rows:Object.freeze(rows)});
}

let inputFD,outputFD,progress=null,controller,onInterrupt;
try{
 const opt={};for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--input','--policy','--output'].includes(k)||!v||Object.hasOwn(opt,k))error('arguments');opt[k]=v;}
 if(!opt['--input']||!opt['--policy'])error('explicit_input_and_policy_required');
 const ledger=readPolicy(opt['--policy']),input=openRegular(opt['--input']);inputFD=input.fd;
 if(opt['--output']!==undefined&&opt['--output']!=='-'){outputFD=fs.openSync(localPath(opt['--output']),'wx',0o600);if(!fs.fstatSync(outputFD).isFile())error('regular_output_required');}
 controller=new AbortController();onInterrupt=()=>controller.abort();process.once('SIGINT',onInterrupt);let used=0;
 async function* source(){const b=Buffer.alloc(65536);while(true){const n=await new Promise((resolve,reject)=>fs.read(inputFD,b,0,b.length,null,(e,n)=>e?reject(e):resolve(n)));if(!n)break;yield b.subarray(0,n);}const last=fs.fstatSync(inputFD);if(last.size!==input.stat.size||last.mtimeMs!==input.stat.mtimeMs||last.ctimeMs!==input.stat.ctimeMs)error('input_file_changed');}
 progress=await pcapngToOtv2Points(source(),{
  signal:controller.signal,
  policyForFrame(meta){const row=ledger.rows[used];if(!row)error('missing_policy_row');if(row.frameIndex!==meta.frameIndex||row.mpduSha256!==meta.mpduSha256)error('policy_row_binding');used++;return row.policy;},
  async onPoint(bytes){if(outputFD===undefined){await new Promise((resolve,reject)=>process.stdout.write(bytes,e=>e?reject(e):resolve()));return;}let at=0;while(at<bytes.length){const n=await new Promise((resolve,reject)=>fs.write(outputFD,bytes,at,bytes.length-at,null,(e,n)=>e?reject(e):resolve(n)));if(!n)error('output_zero_write');at+=n;}}
 });
 if(used!==ledger.rows.length)error('extra_policy_rows');if(progress.input_sha256!==ledger.inputSha256)error('input_SHA256_binding');
 console.error(JSON.stringify({ok:true,profile:'notfunk-otv2-policy-v1',...progress}));
}catch(e){console.error(JSON.stringify({ok:false,error:e.code??'conversion_failed',progress:e.progress??progress,output_prefix_may_exist:true}));process.exitCode=1;}
finally{if(onInterrupt)process.removeListener('SIGINT',onInterrupt);if(inputFD!==undefined)fs.closeSync(inputFD);if(outputFD!==undefined)fs.closeSync(outputFD);}
