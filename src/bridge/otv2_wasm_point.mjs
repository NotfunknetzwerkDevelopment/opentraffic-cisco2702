/* Echte unveraenderte352C-Routine unter importfreierWASM-Laufzeit. Kein C-
 * wrapper/CPUmodell/RFprovider. Eine private fixed256KiB-Instanz pro Decoder.
 * Keine Memory/Exportviews nachaussen; jeder Erfolg liefert kopierte C-Bytes.
 * Position/UUID/Unixzeit/Accuracy/knownMask sind ausschliesslich Callerpolicy.
 */
import fs from'node:fs';import{createHash}from'node:crypto';import{types}from'node:util';
export const OTV2_WASM_SHA256='8dea166115fd8e14c35b9e03c907dc5fa3fd2a3e34388ae7d0082ec4a53f6295';
export const OTV2_MAX_MPDU_BYTES=65535,OTV2_JSON_MAX_BYTES=216;
const wasmURL=new URL('../../artifacts/offline/its-g5-otv2-json-3.356.wasm',import.meta.url),slots=Object.getPrototypeOf(Uint8Array.prototype),lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'length').get),backingOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(slots,'buffer').get),setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
const hash=b=>createHash('sha256').update(b).digest('hex');
export class Otv2WasmError extends Error{constructor(code,cause){super(code,cause===undefined?undefined:{cause});this.name='Otv2WasmError';this.code=code;}}
function bad(code){throw new Otv2WasmError(code);}
export function ownDataRecord(value,keys,code='data_record'){
 if(!value||typeof value!=='object'||types.isProxy(value))bad(code);
 const p=Object.getPrototypeOf(value);if(p!==Object.prototype&&p!==null)bad(code);
 const d=Object.getOwnPropertyDescriptors(value),out=Object.create(null);
 for(const k of Reflect.ownKeys(d)){if(typeof k!=='string'||!keys.includes(k)||!Object.hasOwn(d[k],'value'))bad(code);out[k]=d[k].value;}return out;
}
function u32(v){return typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=4294967295;}
function ownBytes(value){
 if(!types.isUint8Array(value))bad('frame_bytes');
 if(types.isSharedArrayBuffer(backingOf(value)))bad('shared_frame');
 const n=lengthOf(value);if(n>OTV2_MAX_MPDU_BYTES)bad('frame_size');
 const b=Buffer.alloc(n);try{setBytes(b,value);}catch(e){throw new Otv2WasmError('detached_frame',e);}return b;
}
function policySnapshot(value,index,digest){
 const p=ownDataRecord(value,['frameIndex','mpduSha256','sourceUUID','unixSeconds','accuracyMetres','knownMask'],'policy_record');
 if(p.frameIndex!==index||p.mpduSha256!==digest)bad('policy_binding');
 if(typeof p.sourceUUID!=='string'||p.sourceUUID.length>128)bad('policy_UUID_representation');
 const uuid=Buffer.alloc(p.sourceUUID.length);for(let i=0;i<uuid.length;i++){const c=p.sourceUUID.charCodeAt(i);if(c>127)bad('policy_UUID_representation');uuid[i]=c;}
 if(!u32(p.unixSeconds)||!u32(p.accuracyMetres)||!u32(p.knownMask))bad('policy_integer_representation');
 return{uuid,unixSeconds:p.unixSeconds,accuracyMetres:p.accuracyMetres,knownMask:p.knownMask};
}

/* frame={mpdu,fcs_bits_declared,frameIndex}; policy={frameIndex,mpduSha256,
 * sourceUUID,unixSeconds,accuracyMetres,knownMask}. Index ist0-basiert.
 * Keine Defaults, String-/Zeit-/Identitynormalisierung. 32FCSbits->Cformat1,
 * 0->format2, ohne Strip. Hostdarstellungs-/Bindungsfehler werfen Hosterrors;
 * tatsaechliche Cfehler liefern {code,jsonBytes:null,written:0}. Ein Trap oder
 * defekter C-Speicher-/Stackvertrag macht den Decoder unwiderruflich unbrauchbar.
 * decode ist synchron/exklusiv; returned Buffer ist callerowned und ohneLF.
 * Sourcebytes/Policy muessen waehrend des synchronen Calls stabil bleiben;
 * Instanz und lineareMemory werden niemals exponiert. close loescht die private
 * Memory. Vollstaendige Besitzer-/Thread-/Sandboxgarantien folgen daraus nicht.
 */
export async function createOtv2WasmDecoder(){
 const bytes=fs.readFileSync(wasmURL);if(bytes.length!==5212||hash(bytes)!==OTV2_WASM_SHA256)bad('wasm_artifact_pin');
 const module=await WebAssembly.compile(bytes),imports=WebAssembly.Module.imports(module),exports=WebAssembly.Module.exports(module);
 const names={memory:'memory',nf_its_g5_otv2_json:'function',__heap_base:'global',__data_end:'global',__stack_pointer:'global'};
 if(imports.length||exports.length!==5||exports.some(e=>names[e.name]!==e.kind))bad('wasm_exports');
 const instance=await WebAssembly.instantiate(module,{}),e=instance.exports,memory=e.memory,heap=e.__heap_base.value,stack=e.__stack_pointer.value;
 if(memory.buffer.byteLength!==262144||stack!==65536||e.__data_end.value!==65576||heap!==65584)bad('wasm_layout');
 let growth=false;try{memory.grow(1);growth=true;}catch{}if(growth)bad('wasm_memory_unbounded');
 const S=heap+16,P=(S+OTV2_MAX_MPDU_BYTES+3)&~3,U=P+20,O=U+128,W=O+256,END=W+4;
 if(P%4||W%4||END+16>memory.buffer.byteLength)bad('wasm_arena_layout');
 let closed=false,busy=false,calls=0;const raw=new Uint8Array(memory.buffer),view=new DataView(memory.buffer);
 const close=()=>{if(!closed){closed=true;raw.fill(0);}};
 const status=()=>Object.freeze({closed,calls,memory_bytes:262144,arena_bytes:END+16-heap,maximum_MPDU_bytes:65535,wasm_sha256:OTV2_WASM_SHA256});
 function decode(frame,policy){
  if(closed)bad('decoder_closed');if(busy){close();bad('decoder_reentrant');}busy=true;
  try{
   const f=ownDataRecord(frame,['mpdu','fcs_bits_declared','frameIndex'],'frame_record');
   if(!Number.isSafeInteger(f.frameIndex)||f.frameIndex<0)bad('frame_index');
   if(f.fcs_bits_declared!==0&&f.fcs_bits_declared!==32)bad('FCS_declaration');
   const owned=ownBytes(f.mpdu),digest=hash(owned),p=policySnapshot(policy,f.frameIndex,digest);
   raw.fill(0xa5,S-16,END+16);setBytes(raw,owned,S);setBytes(raw,p.uuid,U);
   [U,p.uuid.length,p.unixSeconds,p.accuracyMetres,p.knownMask].forEach((v,i)=>view.setUint32(P+4*i,v,true));
   const before=stack;let code;
   try{calls++;code=e.nf_its_g5_otv2_json(f.fcs_bits_declared===32?1:2,S,owned.length,P,O,256,W);}
   catch(error){close();throw new Otv2WasmError('wasm_trap',error);}
   if(closed||memory.buffer.byteLength!==262144||e.__stack_pointer.value!==before||
      raw.subarray(S-16,S).some(x=>x!==0xa5)||raw.subarray(END,END+16).some(x=>x!==0xa5)){
    close();bad('wasm_memory_contract');
   }
   if(code!==0){if(view.getUint32(W,true)!==0xa5a5a5a5||raw.subarray(O,W).some(x=>x!==0xa5)){close();bad('C_error_output_contract');}return Object.freeze({code,written:0,jsonBytes:null,mpduSha256:digest});}
   const n=view.getUint32(W,true);if(n<1||n>OTV2_JSON_MAX_BYTES||raw.subarray(O+n,W).some(x=>x!==0xa5)){close();bad('C_success_output_contract');}
   const json=Buffer.alloc(n);setBytes(json,raw.subarray(O,O+n));
   return Object.freeze({code:0,written:n,jsonBytes:json,mpduSha256:digest});
  }finally{if(!closed)raw.fill(0,heap,END+16);busy=false;}
 }
 return Object.freeze({decode,close,status});
}
