/* Eigenes Offline-Replay mit ausdruecklichem PDU-Profil. Kein Capturezugang. */
import{sha256}from'./verify_preservation_3_301.mjs';
import{isSharedArrayBuffer,isUint8Array}from'node:util/types';
import{ReplayError,HEADER_BYTES,MAX_RECORD_BYTES,MAX_MODEL_STEPS,readBoundedLocal,parseRecord,replayRecord}from'./snapshot_record_3_311.mjs';
import{ownModelMemory,invokeOwn}from'./offline_ppc_calls_3_308.mjs';
export const PDU_PROFILE='cdd-1.3.1-uper',PDU_ELF_BYTES=79092,PDU_ELF_SHA256='8925214a376f3e6341723e84a015c723f5582fdb8fc1c91c93db1edb8e8b6266',MAX_PDU_MODEL_STEPS=10000;
const VERIFIED_PDUS=new WeakMap();
const backingBufferOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype),'buffer').get);
const lengthOf=Function.prototype.call.bind(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype),'length').get);
const setBytes=Function.prototype.call.bind(Uint8Array.prototype.set);
export function loadPduELF(file) {
 const b=readBoundedLocal(file,PDU_ELF_BYTES);
 if(b.length!==PDU_ELF_BYTES||sha256(b)!==PDU_ELF_SHA256)throw new ReplayError('artifact','PDU_ELF_hash');
 if(b.toString('hex',0,6)!=='7f454c460102'||b.readUInt16BE(18)!==20)throw new ReplayError('artifact','PDU_ELF_arch');
 const at=b.readUInt32BE(32),stride=b.readUInt16BE(46),count=b.readUInt16BE(48),sections=[],symbols=new Map();
 for(let i=0;i<count;i++){const p=at+i*stride;sections.push({type:b.readUInt32BE(p+4),flags:b.readUInt32BE(p+8),base:b.readUInt32BE(p+12),offset:b.readUInt32BE(p+16),size:b.readUInt32BE(p+20),link:b.readUInt32BE(p+24),stride:b.readUInt32BE(p+36)});}
 for(const s of sections.filter(s=>s.type===2)){const str=sections[s.link],names=b.subarray(str.offset,str.offset+str.size);
  for(let p=s.offset;p<s.offset+s.size;p+=s.stride){const start=b.readUInt32BE(p),end=names.indexOf(0,start);symbols.set(names.toString('utf8',start,end),b.readUInt32BE(p+4));}}
 if(symbols.get('nf_its_pdu_header_decode')!==0x40001458)throw new ReplayError('artifact','PDU_ELF_symbol');
 const handle=Object.freeze({sha256:PDU_ELF_SHA256,bytes:PDU_ELF_BYTES});
 VERIFIED_PDUS.set(handle,{symbols,sections:sections.filter(s=>(s.flags&2)&&s.size).map(s=>({...s,data:s.type===8?null:b.subarray(s.offset,s.offset+s.size)}))});return handle;
}
export function replayPduRecord(input,snapshotElf,pduElf,profile,options={}) {
 if(profile!==PDU_PROFILE)throw new ReplayError('usage','explicit_pdu_profile_required');
 const verified=VERIFIED_PDUS.get(pduElf);if(!verified)throw new ReplayError('artifact','unverified_PDU_ELF');
 // Direkter Standardprototyp: instanceof koennte fremde Prototyptraps ausfuehren.
 if(!isUint8Array(input)||Object.getPrototypeOf(input)!==Buffer.prototype)throw new ReplayError('record','buffer_required');
 const inputLength=lengthOf(input);
 if(inputLength<HEADER_BYTES)throw new ReplayError('record','short_header');
 if(inputLength>MAX_RECORD_BYTES)throw new ReplayError('record','record_limit_exceeded');
 if(isSharedArrayBuffer(backingBufferOf(input)))throw new ReplayError('record','shared_input_rejected');
 // Intrinsische TypedArray-Kopie: keine valueOf-/Iterator-/length-Hooks.
 // Vor Optionsgettern privat sichern; diese koennen die Quelle veraendern.
 const local=Buffer.alloc(inputLength);setBytes(local,input);
 if(!options||typeof options!=='object'||Array.isArray(options))throw new ReplayError('model','budget_limit');
 const snapshotBudget=options.snapshotStepBudget??MAX_MODEL_STEPS,pduBudget=options.pduStepBudget??MAX_PDU_MODEL_STEPS;
 if(!Number.isInteger(snapshotBudget)||snapshotBudget<1||snapshotBudget>MAX_MODEL_STEPS||!Number.isInteger(pduBudget)||pduBudget<1||pduBudget>MAX_PDU_MODEL_STEPS)throw new ReplayError('model','budget_limit');
 const baseline=replayRecord(local,snapshotElf,{stepBudget:snapshotBudget}),record=parseRecord(local),a=baseline.application.offset_snapshot,n=baseline.application.bytes;
 if(record.record_sha256!==baseline.record_sha256||!Number.isSafeInteger(a)||!Number.isSafeInteger(n)||a<0||n<0||a>record.snapshot.length||n>record.snapshot.length-a)throw new ReplayError('model','application_bounds');
 // Zweite exklusive Appkopie aus demselben privaten Record; alte Scratchbytes
 // bleiben im alten Replay verborgen. Ihr frischer Digest wird abgeglichen.
 const app=Buffer.from(record.snapshot.subarray(a,a+n));if(sha256(app)!==baseline.application.sha256)throw new ReplayError('model','application_digest');
 const m=ownModelMemory(verified),APP=0x46000001,OUT=0x47000000;if(n)m.map('exclusive-app-copy',APP,n,'r',app);m.map('fresh-pdu-result',OUT,24,'rw',Buffer.alloc(24,0xa5));
 let invoked;try{invoked=invokeOwn(m,verified.symbols.get('nf_its_pdu_header_decode'),[1,APP,n,OUT],pduBudget);}
 catch(e){throw new ReplayError('model',e.message==='Eigenes PPC-Aufrufbudget'?'pdu_step_budget_exceeded':'pdu_execution_failed');}
 if(invoked.result!==0)throw new ReplayError('its_pdu','C_rejected',invoked.result);
 const w=Array.from({length:6},(_,i)=>m.read32(OUT+4*i));if(n<6||w[0]!==1||w[1]>255||w[2]>255||w[4]!==6||w[5]!==n-6)throw new ReplayError('model','pdu_result_bounds');
 return {ok:true,tool_milestone:'3.329',snapshot_replay:baseline,its_pdu_header:{input_profile_declared:profile,decoder_milestone:'3.325',decoder_ELF_sha256:PDU_ELF_SHA256,
  protocol_version:w[1],message_id:w[2],station_id:w[3],body_offset_application:w[4],body_bytes:w[5],model_instruction_steps:invoked.steps,model_step_limit:pduBudget}};
}
