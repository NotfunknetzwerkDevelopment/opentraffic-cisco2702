/* Reiner begrenzter353-Datenframe-Auswerter. Kein Datei-/COM-/Netzzugriff,
 * keine Uhr, kein Installer und kein Nachweis eines echten AP-Boots. */
import {isUint8Array,isSharedArrayBuffer} from 'node:util/types';

export const DIAG353_CONTRACT=Object.freeze({
 prefix:'NFALL353:',frame_bytes:75,expected_counts:Object.freeze([52,69,97,23]),
 max_input_bytes:65536,
 reference_report:'evidence/pipeline-diag-abi-final.3.353.json',
 reference_report_sha256:'a2265d99ba1bc5abdeb6fa77ac05492e722710ce0ad11a037581a00e010a0df8'
});
const PREFIX=Buffer.from(DIAG353_CONTRACT.prefix,'ascii'),N=75;
const typed=Object.getPrototypeOf(Uint8Array.prototype);
const typedLength=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(typed,'length').get);
const typedBacking=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(typed,'buffer').get);
const setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const charCode=Function.prototype.call.bind(String.prototype.charCodeAt);
const frozenArray=a=>Object.freeze([...a]);
const hex=b=>b>=48&&b<=57||b>=65&&b<=70;
const alnum=b=>b>=48&&b<=57||b>=65&&b<=90||b>=97&&b<=122;
const equal=(a,b)=>a.every((v,i)=>v===b[i]);
const prefixAt=(b,p,end)=>p+PREFIX.length<=end&&PREFIX.every((v,i)=>b[p+i]===v);
const PRIORITY=['conflicting_frames','duplicate_identical','malformed_frame',
 'overlong_frame','partial_frame','foreign_prefix','status_nonzero','count_mismatch','no_frame'];

function importChunk(input,remaining){
 if(typeof input==='string'){
  if(input.length>remaining)return{error:'input_limit'};
  for(let i=0;i<input.length;i++)if(charCode(input,i)>127)return{error:'non_ascii_text'};
  const b=Buffer.alloc(input.length);for(let i=0;i<input.length;i++)b[i]=charCode(input,i);
  return{bytes:b};
 }
 if(!isUint8Array(input)||(Object.getPrototypeOf(input)!==Buffer.prototype&&
    Object.getPrototypeOf(input)!==Uint8Array.prototype))return{error:'input_type'};
 try{
  if(isSharedArrayBuffer(typedBacking(input)))return{error:'shared_input'};
  const length=typedLength(input);if(length>remaining)return{error:'input_limit'};
  const b=Buffer.alloc(length);setBytes(b,input);return{bytes:b};
 }catch{return{error:'detached_input'};}
}

function analyze(bytes,limit){
 const count={complete_frames:0,identical_duplicates:0,conflicting_frames:0,
  malformed_candidates:0,overlong_candidates:0,partial_candidates:0,foreign_candidates:0,
  status_failure_frames:0,count_failure_frames:0,noise_bytes:0};
 let fields=null,conflict=null,firstOffset=null,firstForeign=null;
 const problems=[];
 const note=(kind,offset,reason)=>{if(problems.length<8)problems.push(Object.freeze({kind,offset,reason}));};
 const record=offset=>{
  const words=[];for(let i=0;i<8;i++){
   let v=0;for(let k=0;k<8;k++){const c=bytes[offset+9+i*8+k];v=v*16+(c<=57?c-48:c-55);}
   words.push(v);
  }
  count.complete_frames++;
  if(fields===null){fields=words;firstOffset=offset;}
  else if(equal(fields,words))count.identical_duplicates++;
  else{count.conflicting_frames++;if(conflict===null)conflict=words;}
  if([0,2,4,6].some(i=>words[i]!==0))count.status_failure_frames++;
  if(DIAG353_CONTRACT.expected_counts.some((v,i)=>words[2*i+1]!==v))count.count_failure_frames++;
 };
 const line=(start,end,hasLF)=>{
  const length=end-start;
  if(prefixAt(bytes,start,end)){
   if(length>N){count.overlong_candidates++;note('overlong_frame',start,'line_exceeds75');return;}
   let validHex=true;for(let p=start+9;p<Math.min(start+73,end);p++)if(!hex(bytes[p])){validHex=false;break;}
   if(!validHex){count.malformed_candidates++;note('malformed_frame',start,'non_uppercase_hex');return;}
   if(length<73||length===73||length===74&&bytes[start+73]===13){
    count.partial_candidates++;note('partial_frame',start,'incomplete75byte_frame');return;
   }
   if(length===N&&bytes[start+73]===13&&bytes[start+74]===10){record(start);return;}
   count.malformed_candidates++;note('malformed_frame',start,'exact_CRLF_required');return;
  }
  let logicalEnd=end;if(hasLF){logicalEnd--;if(logicalEnd>start&&bytes[logicalEnd-1]===13)logicalEnd--;}
  const logicalLength=logicalEnd-start;
  if(logicalLength>0&&logicalLength<PREFIX.length&&
     Array.from({length:logicalLength},(_,i)=>bytes[start+i]===PREFIX[i]).every(Boolean)){
   count.partial_candidates++;note('partial_frame',start,'incomplete_prefix');return;
  }
  for(let p=start+1;p+PREFIX.length<=end;p++)if(prefixAt(bytes,p,end)){
   count.malformed_candidates++;note('malformed_frame',p,'prefix_not_at_line_start');return;
  }
  let tagLength=0;while(start+tagLength<logicalEnd&&alnum(bytes[start+tagLength]))tagLength++;
  const tag=tagLength>=2&&start+tagLength<logicalEnd&&bytes[start+tagLength]===58;
  const NFfamily=tag&&bytes[start]===78&&bytes[start+1]===70;
  const otherExact=tag&&tagLength===8&&length===N&&bytes[start+73]===13&&bytes[start+74]===10&&
   Array.from({length:64},(_,i)=>hex(bytes[start+9+i])).every(Boolean);
  if(NFfamily||otherExact){
   count.foreign_candidates++;if(firstForeign===null)firstForeign=tagLength<=16?bytes.toString('ascii',start,start+tagLength+1):'<long diagnostic tag>';
   note('foreign_prefix',start,'different_diagnostic_tag');return;
  }
  count.noise_bytes+=length;
 };
 let start=0;for(let p=0;p<bytes.length;p++)if(bytes[p]===10){line(start,p+1,true);start=p+1;}
 if(start<bytes.length)line(start,bytes.length,false);
 const issues=[];
 if(count.conflicting_frames)issues.push('conflicting_frames');
 if(count.identical_duplicates)issues.push('duplicate_identical');
 if(count.malformed_candidates)issues.push('malformed_frame');
 if(count.overlong_candidates)issues.push('overlong_frame');
 if(count.partial_candidates)issues.push('partial_frame');
 if(count.foreign_candidates)issues.push('foreign_prefix');
 if(count.status_failure_frames)issues.push('status_nonzero');
 if(count.count_failure_frames)issues.push('count_mismatch');
 if(!count.complete_frames&&!issues.length)issues.push('no_frame');
 const outcome=PRIORITY.find(p=>issues.includes(p))??'pass';
 const ok=outcome==='pass'&&count.complete_frames===1;
 return Object.freeze({state:'finished',ok,outcome,issues:frozenArray(issues),
  bytes_received:bytes.length,byte_limit:limit,frame_bytes:N,...count,
  fields:fields===null?null:frozenArray(fields),
  statuses:fields===null?null:frozenArray([fields[0],fields[2],fields[4],fields[6]]),
  counts:fields===null?null:frozenArray([fields[1],fields[3],fields[5],fields[7]]),
  expected_counts:DIAG353_CONTRACT.expected_counts,
  first_frame_offset:firstOffset,first_foreign_prefix:firstForeign,
  first_conflicting_fields:conflict===null?null:frozenArray(conflict),
  candidate_problems:frozenArray(problems),native_execution_proven:false});
}

/* Ein Evaluator pro begrenztem Capturefenster. push nimmt primitive ASCIItexte
 * oder direkte Buffer/Uint8Array dieser Realm als owned Snapshot an; keine
 * Shared-/Proxy-/Subklassen-/Arraylike-Imports, keine Zeichen-/EOLnormalisierung.
 * Bytebudget begrenzt Daten/Retentionsspeicher, nicht Zeit oder Zahl leererPushes.
 * Erst finish wertet aus und gibt einen eingefrorenen Endbefund; vorher NIEok.
 * maxBytes ist ein Integer1..65536. Inputfehler bleiben sticky und verwerfen
 * den ganzen Befund, auch nach vorher empfangenem gutem Frame. Nach finish
 * sind weiterePushes ein Statefehler; finish selbst bleibt idempotent.
 *
 * Frame nur beiOffset0 oder nachLF. Normale fremdeConsolezeilen sind Noise;
 * eingebettetes vollesNFALL353-Tag, erkennbarefremdeDiagTags und jede teilweise,
 * malformed oder ueberlange erwarteteZeile blockieren den gesamtenBefund.
 * Exakt1 Vollframe: uppercase64Hexzeichen+CRLF,8uint32 BEHexwoerter. Rawwerte
 * bleiben unsigned (FFFFFFFF=4294967295). Alle4Status0/count52,69,97,23 sind
 * fuer pass erforderlich. Auch identischeDuplikate FAIL; Konflikte separat.
 * Ergebnis.outcome hat die oben definierte PRIORITY, issues enthaelt alle
 * festgestellten Kategorien. Max8Problempositionen, keine Rohlog-Retention
 * nachfinish. BeiInputfehlern sind Frames mangelsAnalyse ausdruecklichnull.
 *
 * pass belegt AUSSCHLIESSLICH diesen Datenframe, weder echte nativeAusfuehrung,
 * Quelle/Frische/Imageidentitaet noch Monitorreturn oderOriginalrecovery.
 * native_execution_proven bleibt IMMERfalse. Das bindet spaeter der Caller.
 */
export class Diag353Stream{
 #buffer;#used=0;#limit;#result=null;
 constructor(maxBytes=DIAG353_CONTRACT.max_input_bytes){
  if(typeof maxBytes!=='number'||!Number.isInteger(maxBytes)||maxBytes<1||maxBytes>65536)
   throw new RangeError('maxBytes must be an integer1..65536');
  this.#limit=maxBytes;this.#buffer=Buffer.alloc(maxBytes);
 }
 push(input){
  if(this.#result){if(this.#result.state==='failed')return this.#result;const e=new Error('stream_finished');e.code='stream_finished';throw e;}
  const imported=importChunk(input,this.#limit-this.#used);
  if(imported.error){
   this.#buffer=null;this.#result=Object.freeze({state:'failed',ok:false,outcome:imported.error,
    issues:frozenArray([imported.error]),bytes_received:this.#used,byte_limit:this.#limit,
    complete_frames:null,fields:null,statuses:null,counts:null,native_execution_proven:false});
   return this.#result;
  }
  setBytes(this.#buffer,imported.bytes,this.#used);this.#used+=imported.bytes.length;
  return Object.freeze({state:'collecting',ok:false,outcome:'collecting',bytes_received:this.#used,
   byte_limit:this.#limit,native_execution_proven:false});
 }
 finish(){
  if(this.#result)return this.#result;
  this.#result=analyze(this.#buffer.subarray(0,this.#used),this.#limit);this.#buffer=null;
  return this.#result;
 }
}
export function evaluateDiag353(input,maxBytes=DIAG353_CONTRACT.max_input_bytes){
 const stream=new Diag353Stream(maxBytes);stream.push(input);return stream.finish();
}
