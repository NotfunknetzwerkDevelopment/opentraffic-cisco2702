/* Original-PPC nur lokal lesen. Alle folgenden Aufrufe bleiben im Modell.
 * node src/analysis/check_rx_release_entry_3_303.mjs ORIGINAL_PPC NEUER_BELEG
 * Ausgabe '-' prueft ausschliesslich lesend und schreibt nur die Kurzmeldung.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork302} from './verify_preservation_3_303.mjs';
const [originalPath,outputPath]=process.argv.slice(2);
if(process.argv.length!==4||!originalPath||!outputPath)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
if(outputPath!=='-'&&fs.existsSync(outputPath))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const beforePreservation=verifyWork302(root);
const original=fs.readFileSync(originalPath),expected='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if(sha256(original)!==expected)throw Error('Unbekanntes Original-PPC');
const CB=0x01003000,va=x=>(x+CB)>>>0,hex=x=>'0x'+(x>>>0).toString(16);
const blocks={post_callback:[0x8ee048,0x8ee050],release_entry:[0x61d37c,0x61d54c]};
const expectedRanges={post_callback:'ebd13873cd42d5489cb9817390a245d34fc47ad09152a918140a859c0ea43f46',
    release_entry:'6f5f4b6bd4c75013ddc9776c53cae298b320a1e0cf30ebf37597e467b451511d'};
for(const [name,[a,b]] of Object.entries(blocks))
    if(sha256(original.subarray(a,b))!==expectedRanges[name])throw Error('Originalbereich abweichend: '+name);
const anchors=new Map([
 [0x8ee038,0x7f03c378],[0x8ee044,0x4e800421],[0x8ee048,0x7f03c378],[0x8ee04c,0x4bd2f331],
 [0x61d37c,0x9421ffe8],[0x61d39c,0x4182008c],[0x61d3a0,0x881f009d],
 [0x61d3ac,0x7fa000a6],[0x61d3b0,0x57a0045e],[0x61d3b4,0x7c000124],
 [0x61d3b8,0x7c0004ac],[0x61d3bc,0x4c00012c],[0x61d3c0,0xa93f001c],
 [0x61d3c8,0x419e00a8],[0x61d3cc,0x807f0304],[0x61d3e8,0x419e010c],
 [0x61d3ec,0x4bce4bed],[0x61d3f4,0x901f0304],[0x61d404,0x419e0118],
 [0x61d40c,0x7fa00124],[0x61d424,0x4bce4bb5],[0x61d44c,0x981f009d],
 [0x61d450,0x7fa000a6],[0x61d458,0x7c000124],[0x61d46c,0x409eff60],
 [0x61d470,0x801f01a8],[0x61d478,0x5400001e],[0x61d480,0x409eff4c],
 [0x61d490,0x9169f59c],[0x61d494,0x4bf1336d],[0x61d4f4,0xa803001c],
 [0x61d500,0x4bfffc15],[0x61d514,0x912bf5c0],[0x61d51c,0xa81f001c],
 [0x61d524,0x409efee8],[0x61d52c,0x4bfffbe9],[0x61d530,0x7fa00124],
 [0x302030,0x48106b41],[0x302050,0x4e800421],[0x30205c,0x48239c85]
]);
for(const [p,w] of anchors)if(original.readUInt32BE(p)!==w)throw Error('Instruktionsanker abweichend: '+hex(p));
let assertions=0,totalSteps=0;
function check(v,message){assertions++;if(!v)throw Error(message);}
function controlTests() {
 let cases=0;
 for(let register=0;register<32;register++)for(const seed of [0,0x8000,0x02001200,0x02009200,0xffffffff]) {
  const m=new Memory(),code=Buffer.alloc(8);code.writeUInt32BE((0x7c0000a6|(register<<21))>>>0,0);
  code.writeUInt32BE((0x7c000124|(register<<21))>>>0,4);m.map('own-MSR-controls',0x1000,8,'rx',code);
  const cpu=new PPC32ScalarMSR(m,seed);cpu.pc=0x1000;cpu.cr=0xa5a55a5a;cpu.xer=0x12345678;
  cpu.r.fill(0x2468ace0);const keep=Array.from(cpu.r);cpu.step();
  check(cpu.r[register]===seed&&cpu.scalarMSR===seed,'MFMSR-Werttransfer');
  check(cpu.r.every((v,i)=>i===register||v===keep[i])&&cpu.cr===0xa5a55a5a&&cpu.xer===0x12345678,'MFMSR-Erhalt');
  const target=(seed^0x8000)>>>0;cpu.r[register]=target;cpu.step();
  check(cpu.scalarMSR===target&&cpu.r[register]===target,'MTMSR-Werttransfer');
  check(cpu.pc===0x1008&&cpu.steps===2&&cpu.msrTransfers.length===2&&cpu.cr===0xa5a55a5a,'MSR-PC/Zaehler/CR');cases++;
 }
 for(const word of [0x7c0000a7,0x7c0100a6,0x7c000125,0x7c010124]) {
  const m=new Memory(),code=Buffer.alloc(4);code.writeUInt32BE(word);m.map('reserved-controls',0x1000,4,'rx',code);
  const cpu=new PPC32ScalarMSR(m,0x8000);cpu.pc=0x1000;let rejected=false;
  try{cpu.step();}catch{rejected=true;}
  check(rejected&&cpu.steps===0&&cpu.scalarMSR===0x8000&&cpu.pc===0x1000,'Reservierte Form abweisen');cases++;
 }
 const m=new Memory(),code=Buffer.from('7c0004ac4c00012c','hex');m.map('barrier-controls',0x1000,8,'rx',code);
 const cpu=new PPC32ScalarMSR(m,0x8000);cpu.pc=0x1000;cpu.step();cpu.step();
 check(cpu.barrierObservations.length===2&&cpu.scalarMSR===0x8000&&cpu.steps===2,'Sequentielle Barrierenkontrolle');cases++;
 return {cases,assertions,hardware_semantics:false};
}
const controls=controlTests(),P=0x60000000,Q=0x60000800,pool=0x61000000,otherPool=0x61001000;
const globalPool=0x0563f4d8,counterTag=0x0563f59c,counterRef=0x0563f5c0;
const SP=0x62003f00,ret=va(0x8ee050),destinations={normal_release:va(0x301fd8),pool_return:va(0x61d114),tag_helper:va(0x530800)};
function run(c) {
 const m=new Memory();for(const [name,[a,b]] of Object.entries(blocks))m.map(name,va(a),b-a,'rx',original.subarray(a,b));
 m.map('own-stack',0x62000000,0x4000,'rw');m.map('synthetic-packets',P,0x1000,'rw');
 m.map('synthetic-globals',0x0563f000,0x1000,'rw');
 m.write32(globalPool,pool);m.write32(counterTag,c.counter??0);m.write32(counterRef,c.counter??0);
 m.write16(P+0x1c,c.reference);m.write32(P+0x20,0x65001000);m.write32(P+0x24,0x65001080);
 m.write32(P+0xb0,c.samePool?pool:otherPool);m.write8(P+0x9d,c.byte9d);m.write32(P+0x1a8,c.marker);
 const companion=c.companion==='none'?0:Q;m.write32(P+0x304,companion);
 m.write16(Q+0x1c,c.companion==='same_ref1'?1:2);m.write32(Q+0xb0,c.companion==='same_ref1'?pool:otherPool);
 const parentBefore=Buffer.from(m.readBytes(P,0x500)),childBefore=Buffer.from(m.readBytes(Q,0x500));
 const cpu=new PPC32ScalarMSR(m,c.msr);cpu.r[1]=SP;cpu.r[24]=c.nullPacket?0:P;
 for(let i=28;i<32;i++)cpu.r[i]=(0xa5000000+i*0x10001)>>>0;
 const preserved=Array.from(cpu.r.slice(28)),stores=[];
 for(const name of ['write8','write16','write32']) {
  const originalWrite=m[name].bind(m);
  m[name]=(address,value)=>{stores.push({address:address>>>0,width:Number(name.slice(5))/8,value:value>>>0,PC:cpu.pc});return originalWrite(address,value);};
 }
 cpu.pc=va(0x8ee048);cpu.lr=0x70000000;
 const stops=new Set([ret,...Object.values(destinations)]);
 while(!stops.has(cpu.pc)){if(cpu.steps>=300)throw Error('Einstiegsbudget');cpu.step();}
 totalSteps+=cpu.steps;
 const tag=!c.nullPacket&&c.reference===1&&((c.marker>>>16)===0xfacd);
 let target,argument,expectedMSR;
 if(c.nullPacket){target=ret;argument=0;expectedMSR=c.msr;}
 else if(tag){target=destinations.tag_helper;argument=P;expectedMSR=c.msr&~0x8000;}
 else if(companion){target=c.companion==='same_ref1'?destinations.pool_return:destinations.normal_release;argument=Q;expectedMSR=c.msr&~0x8000;}
 else if(c.samePool&&c.reference===1){target=destinations.pool_return;argument=P;expectedMSR=c.msr&~0x8000;}
 else{target=destinations.normal_release;argument=P;expectedMSR=c.msr;}
 check(cpu.pc===target&&cpu.r[3]===argument,'Ziel/Argument abweichend '+JSON.stringify(c));
 check(cpu.scalarMSR===(expectedMSR>>>0),'Skalarer MSR an Grenze');
 const expectedParent=Buffer.from(parentBefore);if(!c.nullPacket)expectedParent[0x9d]=0;
 check(Buffer.from(m.readBytes(P,0x500)).equals(expectedParent),'Unerwartete Elternpaketmutation');
 check(Buffer.from(m.readBytes(Q,0x500)).equals(childBefore),'Verknuepftes Paket veraendert');
 const signedRef=(c.reference<<16)>>16;
 const refDiagnostic=!c.nullPacket&&!tag&&!companion&&signedRef<=0;
 check(m.read32(counterTag)===(((c.counter??0)+(tag?1:0))>>>0),'Tagzaehler');
 check(m.read32(counterRef)===(((c.counter??0)+(refDiagnostic?1:0))>>>0),'Referenzzaehler');
 check(m.read32(globalPool)===pool,'Globaler synthetischer Pool erhalten');
 check(m.misalignedCount===0,'Ungerader Modellzugriff');
 check(stores.every(s=>(s.address>=0x62000000&&s.address+s.width<=0x62004000)||
  (s.address===P+0x9d&&s.width===1)||s.address===counterTag||s.address===counterRef),'Store ausserhalb benannter Modellbereiche');
 if(c.nullPacket)check(cpu.r[1]===SP&&preserved.every((v,i)=>cpu.r[i+28]===v)&&cpu.msrTransfers.length===0,'Null-Ruecklauf/ABI');
 else check(cpu.r[1]===SP-24&&cpu.msrTransfers[0].operation==='MFMSR','Begrenzter Prolog/MSR');
 return {...c,stop_FILE:hex(cpu.pc-CB),argument:hex(argument),scalar_MSR_at_stop:hex(cpu.scalarMSR),
  instruction_steps:cpu.steps,reference_unchanged:true,data_pointers_unchanged:true,byte_9d_after:m.read8(P+0x9d),
  tag_counter_after:m.read32(counterTag),reference_counter_after:m.read32(counterRef),
  MSR_transfer_PCs:cpu.msrTransfers.map(t=>hex(t.PC-CB)),
  barrier_instruction_PCs:cpu.barrierObservations.map(t=>hex(t.PC-CB)),
  unknown_callee_executed:false,returned_to_caller:Boolean(c.nullPacket)};
}
const cases=[];
for(const reference of [0,1,2,0x7fff,0x8000,0xffff])for(const samePool of [true,false])
 for(const byte9d of [0,1])for(const msr of [0x02001200,0x02009200])for(const marker of [0,0xfacd1010])
  for(const companion of ['none','same_ref1','foreign_ref2'])
   cases.push(run({reference,samePool,byte9d,msr,marker,companion}));
for(const msr of [0x02001200,0x02009200])cases.push(run({reference:1,samePool:true,byte9d:1,msr,marker:0,companion:'none',nullPacket:true}));
for(const marker of [0xfacd0000,0xfacdffff,0xfacc1010])
 cases.push(run({reference:1,samePool:true,byte9d:0,msr:0x02009200,marker,companion:'none',counter:0xffffffff}));
cases.push(run({reference:0,samePool:true,byte9d:0,msr:0x02009200,marker:0,companion:'none',counter:0xffffffff}));
if(cases.length!==294||controls.cases!==165||controls.assertions!==645||assertions!==3585)
 throw Error('Fest gebundener Modellpruefumfang abweichend');
if(sha256(fs.readFileSync(originalPath))!==expected)throw Error('Original waehrend Lauf geaendert');
const afterPreservation=verifyWork302(root);
if(JSON.stringify(afterPreservation)!==JSON.stringify(beforePreservation))throw Error('Exportbasis waehrend Lauf geaendert');
const sources=['src/analysis/check_rx_release_entry_3_303.mjs','src/analysis/ppc32_scalar_msr_3_303.mjs',
 'src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_integer_model.mjs',
 'src/analysis/verify_preservation_3_303.mjs','src/analysis/verify_preservation_3_302.mjs','src/analysis/verify_preservation_3_301.mjs'];
const report={ok:true,work_milestone:'3.303',created_utc:new Date().toISOString(),hardware_access:false,new_AP_execution:false,
 original_PPC_sha256:expected,original_bytes_exported:false,code_bias:hex(CB),
 anchors:[...anchors].map(([FILE,word])=>({FILE:hex(FILE),word:word.toString(16).padStart(8,'0')})),
 ranges:Object.fromEntries(Object.entries(blocks).map(([name,[a,b]])=>[name,{FILE_begin:hex(a),FILE_end_exclusive:hex(b),sha256:expectedRanges[name]}])),
 scalar_MSR_controls:controls,path_cases:cases.length,path_assertions:assertions-controls.assertions,
 assertions,instruction_steps:totalSteps,cases,preservation:afterPreservation,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 original_processing_callback_executed:false,original_release_callees_executed:false,
 actual_reference_decrement_executed:false,safe_live_capture_proven:false,real_RF_reception_proven:false,
 limits:['Beginn nach nur angenommener normaler Rueckkehr des unbekannten Verarbeitungsaufrufs8EE044.',
  'Alle Paket-/Pool-/MSR-Werte sind synthetisch; Stops vor der ersten Instruktion benannter Hilfsfunktionen.',
  'MFMSR/MTMSR sind nur skalare Transfers; IRQ-, Privileg-, Cache-, MMU- und DMA-Wirkungen fehlen.',
  'Unveraenderte Referenz/Zeiger bis zum Halt beweisen keine spaetere Gueltigkeit oder Lease.',
  '301FD8 enthaelt vor einem moeglichen Dekrement weitere unaufgeloeste Aufrufe und wird hier nicht ausgefuehrt.']};
if(outputPath!=='-')fs.writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,path_cases:cases.length,assertions,PPC_steps:totalSteps,MSR_control_cases:controls.cases,hardware:false}));
