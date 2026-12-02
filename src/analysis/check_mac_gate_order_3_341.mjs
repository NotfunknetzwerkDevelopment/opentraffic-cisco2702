/* Statischer Original-Aufruf-/Registeraudit. Keine CPU-/I/O-Ausführung,
 * keine neue ISA-Semantik, kein dauerhafter RX-/TX-Zustandsbeweis. */
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
import{loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256}from'./arm_records_3_304.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const RANGES={follow_handler_prefix:[0x4e58,0x4edc,'15c728475199d2b406a8a9400ad0153e08051f092571f132a5c3c5fe436d4c82'],
 selector_tail:[0x1ac18,0x1ac5c,'e51eb5551fdc0d008ddbc7b1e5b33da59a68e1f26fd601a65ff9bc6eb8e4093c'],
 gate_body:[0x1a430,0x1a550,'4ea94b5453c2a0b2be8dcc086f0a1c4c27a89930d25b0fa552cf717b7128cfd4'],
 timer_leaf:[0x3444,0x346c,'a6014398d0c7297c2d5e04b951c07b9803324225dfa41236bdd4a7052fc6a87c'],
 cursor_leaf:[0x19398,0x19418,'a2d31b98a9497c3ad0fe31817aa26b7fc031c42a17a12ac2ac5b2fbc0e0d71fb'],
 outer_enable:[0x51d4,0x52b0,'a31aaab6ed5c25620b6b36e135819d7ced5fbe3d84b9834aecd4a63aa70df4ff'],
 dispatcher:[0x29e8,0x2a04,'d9bc694e3d15bfbee01a276b49daa3ee1b77dfd9cae8a22426996634c544b533'],
 default_dispatch:[0x27158,0x2715c,'8fa5d872d973929936232474405214ed14427e8753753efb74d50ddf01be0ae4'],
 follow_high:[0x5194,0x51a0,'a991da5e93a99aa7a1f8a0264bc915625a8baa93c2375fb750dcd83207080b58'],
 high_gate:[0xd302c9fc,0xd302ca1c,'d6580756b92734548b1b982e4981f0ba81d0025f50fa19cc150f2c2ad4be5825'],
 high_IO:[0xd302c69c,0xd302c6b8,'e0d16d99ebc4ccd7637bd3026ab86c55e153f93d034c4db11d9b5854964bd287']};
const imm16=w=>((w>>>4)&0xf000)|(w&0xfff),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Nur Zielregister extrahieren, keine Operanden auswerten oder CPU ausführen.
// Die benutzten Originalbereiche sind zusätzlich vollständig hashgebunden.
function possibleWrites(w){
 const rd=w>>>12&15,rn=w>>>16&15;
 if((w&0x0ffffff0)===0x012fff10)return[];
 if((w&0x0ffffff0)===0x012fff30)return[14];
 if((w&0x0e000000)===0x0a000000)return w&0x01000000?[14]:[];
 if([0x03000000,0x03400000].includes(w&0x0ff00000))return[rd];
 if((w&0x0c000000)===0x04000000)return[...(w&0x00100000?[rd]:[]),...((w&0x00200000)||!(w&0x01000000)?[rn]:[])];
 if((w&0x0e000000)===0x08000000)return[...(w&0x00100000?Array.from({length:16},(_,i)=>i).filter(i=>w&(1<<i)):[]),...(w&0x00200000?[rn]:[])];
 if((w&0x0c000000)===0&&((w&0x02000000)||(w&0x90)!==0x90))return[8,9,10,11].includes(w>>>21&15)?[]:[rd];
 throw Error('Nicht gebundene statische Registerform '+w.toString(16));
}
function branchTarget(p,w){let d=w&0xffffff;if(d&0x800000)d-=0x1000000;return(p+8+d*4)>>>0;}
export function checkMacGateOrder(file){
 const o=loadOriginalARM(file);let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(o.read(a,z-a))===h,'Originalbereich '+n);
 const anchors=[[0x1ac20,0xe5832000],[0x1ac2c,0xe5832000],[0x1ac38,0xe5832000],[0x1ac54,0xe28dd008],[0x1ac58,0xe8bd81f0],
  [0x1a46c,0xe593a300],[0x1a470,0xe3ca2008],[0x1a474,0xe5832300],[0x1a528,0xe583a300],
  [0x51ec,0xe3500000],[0x51f0,0x0a00001d],[0x526c,0xe3a00000],[0x527c,0xe3a00000],
  [0x1ac68,0xe3a03a0a],[0x1ac70,0xe3012b66],[0x1ac74,0xe34c2022],[0x1ac78,0xe5832300],
  [0x4ed8,0xe5933300],[0xd302ca08,0xe5933054],[0xd302ca0c,0xe3530000],[0xd302ca10,0x08bd8008],
  [0xd302c6ac,0xe3a02a0a],[0xd302c6b0,0xe3482000],[0xd302c6b4,0xe5920d7c]];
 for(const[p,w]of anchors)check(o.word(p)===w,'Originalanker '+p.toString(16));
 const directCalls=[];for(const[p,target]of[[0x1ac50,0x1a430],[0x1a4f0,0x19398],[0x1a4fc,0x19398],[0x1a514,0x19398],[0x5224,0x4e58],[0xd302ca14,0xd302c69c]]){
  const w=o.word(p);check((w&0x0f000000)===0x0b000000&&branchTarget(p,w)===target,'tatsaechlicher BL '+p.toString(16));directCalls.push({PC:p,target,executed:false});}
 const fixedCalls=[];for(const[a,b,p,target]of[[0x1a47c,0x1a480,0x1a484,0x3444],[0x1a498,0x1a49c,0x1a4a8,0x3444],
  [0x5218,0x521c,0x5220,0x1a7e8],[0x528c,0x5290,0x5294,0x1ac68],[0x5194,0x5198,0x519c,0xd302c9fc]]){
  const lo=o.word(a),hi=o.word(b),call=o.word(p),reg=lo>>>12&15,value=((imm16(hi)<<16)|imm16(lo))>>>0;
  check((lo&0x0ff00000)===0x03000000&&(hi&0x0ff00000)===0x03400000&&(hi>>>12&15)===reg&&(call&0x0fffffff)===(0x012fff30|reg)&&value===target,'MOVW/T-BLX-Ziel '+p.toString(16));
  fixedCalls.push({MOVW:a,MOVT:b,PC:p,register:reg,target,executed:false});}
 check(branchTarget(0x51f0,o.word(0x51f0))===0x526c,'Zerozweig trennt RX-Default von Enable');
 check(o.word(0x27158)===0xd10041dc&&(0x27158-0x270f4)/4===0x19,'separate Command19h-Registrierung des340-Defaultwriters');
 const registerAudits=[];for(const[name,a,z,want]of[['gate-inner',0x1a46c,0x1a52c,[0x1a46c]],['timer-leaf',0x3444,0x346c,[]],['cursor-leaf',0x19398,0x19418,[]]]){
  const writes10=[],calls=[];let words=0;for(let p=a;p<z;p+=4){const w=o.word(p);if(possibleWrites(w).includes(10))writes10.push(p);words++;
   if((w&0x0f000000)===0x0b000000||(w&0x0ffffff0)===0x012fff30)calls.push(p);}
  check(eq(writes10,want),'gebundene r10-Schreibstellen '+name);if(name!=='gate-inner')check(calls.length===0,'keine weiteren Calls im Blatt '+name);
  else check(eq(calls,[0x1a484,0x1a4a8,0x1a4f0,0x1a4fc,0x1a514]),'alle Calls zwischen A300-Read und Restore bekannt');
  registerAudits.push({name,begin:a,end_exclusive:z,original_words_checked:words,possible_r10_writers:writes10,call_PCs:calls,CPU_execution:false});
 }
 const sourceFiles=['src/analysis/check_mac_gate_order_3_341.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/verify_preservation_3_301.mjs'];
 return{ok:true,work_milestone:'3.341',component:'static Sniffer-table / RX-gate / default-writer call order',created_utc:new Date().toISOString(),original_ARM_SHA256:ORIGINAL_ARM_RECORD_SHA256,
  source_sha256:Object.fromEntries(sourceFiles.map(f=>[f,sha256(fs.readFileSync(path.join(ROOT,f)))])),ranges:RANGES,anchors,direct_calls:directCalls,fixed_register_calls:fixedCalls,register_audits:registerAudits,
  counts:{assertions,original_CPU_steps:0,MMIO_completed:0,register_audit_words:registerAudits.reduce((n,r)=>n+r.original_words_checked,0)},
  order:{table_stores:[0x1ac20,0x1ac2c,0x1ac38],next_call:{PC:0x1ac50,target:0x1a430},gate:{read_into_r10:0x1a46c,temporary_bit3_clear:0x1a474,restore_r10:0x1a528},
   selector_return:[0x1ac54,0x1ac58],outer_next_call:{PC:0x5224,target:0x4e58,first_active_IO_PC:0x4ed8,address:0x8000a300},
   independent_disable_branch:{entry:0x51d4,compare:0x51ec,zero_branch:0x51f0,zero_target:0x526c,default_call:0x5294,default_target:0x1ac68},
   independent_command_default:{table_entry:0x27158,command:0x19,target:0xd10041dc,store_from_340:0xd100444c,relative_live_order_unproven:true}},
  limits:['Static source/branch/register bindings only: no CPU instruction, MMIO, timer, IRQ operation, callee return or live request stream is executed.',
   'The read/temporary-clear/restore shape preserves the read register value in the inspected original call subtree, conditional on normal return and poll completion. It does not prove MMIOreadback equals the prior table store.',
   'The known fixed default1AC68 belongs to the zero/disable branch of51D4; it is not shown as the immediate next call after the Sniffer-table branch.',
   'Command19h is independently dispatched. Its actual order relative to enable, subsequent requests and pending work is not established.',
   'The subsequent4E58 path already encounters IO. Its later519C call can reachD302C69C with first new IO8000AD7C; a durable Bit29 state is not inferred.',
   'No new ISA or changes to333-340. Bit29 semantics, RX/TX/ACK/CTS/Beacon/Probe, RF/5900MHz/10MHz/clock remain unproven. No hardware/private access/network/push.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out='-']=process.argv.slice(2);if(!file)throw Error('Usage: node check_mac_gate_order_3_341.mjs ARM-records [new-project-evidence|-]');const r=checkMacGateOrder(file),json=JSON.stringify(r,null,2)+'\n';
 if(out==='-')process.stdout.write(json);else{const dest=path.resolve(out),rel=path.relative(ROOT,dest);if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Beleg muss neu im Projekt liegen');
  fs.writeFileSync(dest,json,{flag:'wx'});process.stdout.write(JSON.stringify({ok:true,counts:r.counts,out:rel,sha256:sha256(Buffer.from(json))})+'\n');}
}
