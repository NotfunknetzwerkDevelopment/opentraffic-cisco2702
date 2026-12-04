/* Vollstaendiges eigenes Diagnoseimage im fokussierten E500-Modell.
 * Keine AP-Ausfuehrung und keine unabhaengige CPU-Emulation.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Memory,E500StateModel} from '../firmware-draft-3.25/e500_native_state_model.mjs';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url))),read=p=>fs.readFileSync(path.join(ROOT,p));
const hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
const build=JSON.parse(read('firmware-draft-3.277/boot-build-3.277.json'));
const binding=JSON.parse(read('firmware-draft-3.278/combined-build-binding-3.278.json'));
const fixture='firmware-draft-3.277/notfunk_rx_combined.ppc-fixture';
if(hash(fixture)!==build.payload_sha256||hash('firmware-draft-3.277/'+build.image_name)!==build.image_sha256||binding.image_sha256!==build.image_sha256)throw Error('Imagebindung abweichend');
for(const [p,h] of Object.entries({...binding.previous_source_sha256,...binding.previous_object_sha256}))if(hash(p)!==h)throw Error('Unveraenderte Quelle/Objekt abweichend '+p);
const initialSP=0x0a7aff20,returnPC=0x0a0025b4;
function run(name,{msr=0x02001200,pvr=0x80212151,dlab=false,uartReady=true}={}){
 const m=new Memory(),bytes=read(fixture);let uart='',uartReads=0,privateWrites=0;
 for(const s of build.sections)m.map(s.name,s.base,s.bytes,s.name==='.text'?'rx':s.name==='.rodata'?'r':'rw',s.initialized?bytes.subarray(s.base-build.entry,s.base-build.entry+s.bytes):null);
 m.map('monitor-stack',0x0a7a0000,0x10000,'rw');
 const r8=m.read8.bind(m),w8=m.write8.bind(m),w16=m.write16.bind(m),w32=m.write32.bind(m);
 m.read8=a=>{if(a===0xe0004503){uartReads++;return dlab?0x83:3;}if(a===0xe0004505){uartReads++;return uartReady?0x60:0;}return r8(a);};
 m.write8=(a,v)=>{if(a===0xe0004500){uart+=String.fromCharCode(v&255);return;}privateWrites++;return w8(a,v);};
 m.write16=(a,v)=>{privateWrites++;return w16(a,v);};m.write32=(a,v)=>{privateWrites++;return w32(a,v);};
 const cpu=new E500StateModel(m);cpu.msr=msr;cpu.sprs.set(287,pvr);cpu.r[1]=initialSP;cpu.lr=returnPC;cpu.pc=build.entry;cpu.minimumSP=initialSP;
 const preserved=Array.from({length:18},(_,i)=>(0xa5000000+(i+14)*0x10001)>>>0);
 for(let i=14;i<32;i++)cpu.r[i]=preserved[i-14];
 while(cpu.pc!==returnPC){if(cpu.steps>=30000000)throw Error('Imagebudget');cpu.step();}
 const result=cpu.r[3]|0;
 if(cpu.r[1]!==initialSP||preserved.some((v,i)=>cpu.r[i+14]!==v)||m.misalignedCount||cpu.writes||cpu.reads||cpu.sprWrites.size)throw Error('Stack/Register/SPR/TLB-Schutz verletzt '+name);
 const match=uart.match(/^NFRXALL1:([0-9A-F]{64})\r\n$/);
 const fields=match?match[1].match(/.{8}/g).map(v=>parseInt(v,16)):null;
 if(name==='normal'){
  const expected=[0,14132,0,2085,0x8006,44,0,0];
  if(result||!fields||fields.some((v,i)=>v!==expected[i])||uart.length!==75)throw Error('Kombinierter C-Test/Frame abweichend');
 }else if(name==='UART-DLAB'){
  if(result!==-388||uart)throw Error('DLAB-Schutz');
 }else if(name==='UART-timeout'){
  if(result!==-387||uart||uartReads!==1048577)throw Error('UART-Timeoutschutz '+uartReads);
 }else if(result!==-381||uart||privateWrites||uartReads)throw Error('Entry-Schutz '+name);
 return{name,result,instruction_steps:cpu.steps,monitor_SP_restored:true,nonvolatile_registers_seeded_and_preserved:18,
  raw_private_SP_low_water_distance:privateWrites?build.symbols.nf_stack_top-cpu.minimumSP:0,
  UART_frame:uart,selftest_fields:fields,UART_reads:uartReads,own_private_write_operations:privateWrites,
  misaligned_accesses:m.misalignedCount,protected_SPR_writes:[...cpu.sprWrites],TLB_reads:cpu.reads,TLB_writes:cpu.writes};
}
const cases=[run('normal'),run('MSR-LE',{msr:0x02001201}),run('MSR-EE',{msr:0x02009200}),
 run('MSR-IR',{msr:0x02001220}),run('MSR-DR',{msr:0x02001210}),run('MSR-PR',{msr:0x02005200}),
 run('PVR-fremd',{pvr:0x80200000}),run('UART-DLAB',{dlab:true}),run('UART-timeout',{uartReady:false})];
const out={ok:true,created_utc:new Date().toISOString(),hardware_access:false,new_AP_execution:false,
 image_name:build.image_name,image_sha256:build.image_sha256,payload_sha256:build.payload_sha256,
 snapshot_C_checks:14132,layout_C_checks:2085,combined_C_checks:16217,cases,
 model_source_sha256:hash('firmware-draft-3.278/check_rx_combined_3_278.mjs'),
 build_binding_sha256:hash('firmware-draft-3.278/combined-build-binding-3.278.json'),
 own_model_dependencies_sha256:Object.fromEntries(['firmware-draft-2.69/ppc32_integer_model.mjs','firmware-draft-3.25/e500_native_state_model.mjs'].map(p=>[p,hash(p)])),
 actual_RF_or_DMA_implemented:false,independent_review_completed:false,
 limits:['Neun vollstaendige eigene Image-Modelllaeufe, keine neue native AP-Ausfuehrung.',
 'Die 16217 CHECKs sind synthetische C-Selbsttests, kein echter Empfang.',
 'Die Engine bildet keine reale Cache-/IRQ-/DMA-/RF-Hardware nach.',
 'Bekannte Konsolen-UART wird modelliert; keine PCI-,Radio-,ARM- oder TLB-Konfiguration.',
 'Der rohe minimale SP-Abstand umfasst LIS-Zwischenwerte und ist kein gemessener nativer C-Stackbedarf.']};
fs.writeFileSync(path.join(ROOT,'firmware-draft-3.278/rx-combined-image-model-3.278.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,combined_C_checks:16217,cases:cases.length,normal_PPC_steps:cases[0].instruction_steps,image_bytes:build.image_bytes,all_nonvolatile_registers_preserved:true,hardware:false}));
