/* Begrenzter Hostbereichscheck vor Slotclear, nur synthetisches RAM.
 * node check_ppc_done_range_3_304.mjs ORIGINAL_PPC NEUER_BELEG
 * Ausgabe '-' bleibt rein lesend. D/P werden nicht gemappt.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Memory,PPC32} from './ppc32_integer_model.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork303} from './verify_preservation_3_304.mjs';
const [inputPath,outputPath]=process.argv.slice(2);
if(process.argv.length!==4||!inputPath||!outputPath)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
if(outputPath!=='-'&&fs.existsSync(outputPath))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork303(root);
const bytes=fs.readFileSync(inputPath),expected='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if(sha256(bytes)!==expected)throw Error('Unbekanntes Original-PPC');
const begin=0x929c18,end=0x929c98,rangeHash='66273f0bda88aa8d8a6bf55337b5a5f84a9584668bc5b5b535a5dae2db371729';
if(sha256(bytes.subarray(begin,end))!==rangeHash)throw Error('PPC-Bereichshash');
const CB=0x01003000,H=0x63000000,B=0x64000000,L=0x02010000,U=0x02020000;
const first=B+0x357c,limit=B+0x397c,stops=[CB+0x929fbc,CB+0x929ffc,CB+end];
let assertions=0,totalSteps=0;
function check(v,msg){assertions++;if(!v)throw Error(msg);}
function run(name,D,last=false,empty=false) {
 const m=new Memory();m.map('bound-original-code',CB+begin,end-begin,'rx',bytes.subarray(begin,end));
 m.map('synthetic-H',H,0x5000,'rw');m.map('synthetic-B',B,0x4000,'rw');
 m.map('synthetic-stack',0x62000000,0x2000,'rw');m.map('synthetic-globals',0x0563f000,0x1000,'rw');
 const slot=last?limit-4:first,token=empty?0:(D+0x20000000)>>>0,wire=Buffer.alloc(4);wire.writeUInt32LE(token);
 m.write32(H+0x4bf0,slot);m.write32(H+0x4bf4,limit);m.write32(H+0x1054,B);
 m.write32(0x0563f040,L);m.write32(0x0563f028,U);m.writeBytes(slot,wire);
 const cpu=new PPC32(m);cpu.pc=CB+begin;cpu.r[1]=0x62001800;cpu.r[28]=H;
 while(!stops.includes(cpu.pc)){if(cpu.steps>=100)throw Error('PPC-Budget');cpu.step();}
 totalSteps+=cpu.steps;
 const accepted=!empty&&D>=L&&D<U,wanted=empty?CB+0x929fbc:accepted?CB+end:CB+0x929ffc;
 check(cpu.pc===wanted,'PPC-Haltegrenze');
 check(m.read32le(slot)===(accepted?0:token),'Slotclear nur nach Bereichserfolg');
 check(m.read32(H+0x4bf0)===(accepted?(last?first:slot+4):slot),'Ringcursor');
 check(m.misalignedCount===0,'Ungerader Modellzugriff');
 return {name,D,slot,token_LE32:token,last_slot:last,empty,accepted_by_numeric_range:accepted,
  stop_FILE:cpu.pc-CB,instruction_steps:cpu.steps,slot_cleared:accepted,
  cursor_after:m.read32(H+0x4bf0),D_or_P_dereferenced:false};
}
const cases=[];
for(const last of [false,true]) {
 cases.push(run('empty',0,last,true));
 for(const [name,D] of [['below-word',L-4],['below-byte',L-1],['lower',L],['odd',L+1],['near-upper',U-4],['last-byte',U-1],['upper',U]])
  cases.push(run(name,D,last));
}
if(cases.length!==16||assertions!==64)throw Error('Fest gebundener PPC-Pruefumfang');
if(sha256(fs.readFileSync(inputPath))!==expected)throw Error('Original geaendert');
const after=verifyWork303(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geaendert');
const sources=['src/analysis/check_ppc_done_range_3_304.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_304.mjs'];
const report={ok:true,work_milestone:'3.304',created_utc:new Date().toISOString(),hardware_access:false,
 original_PPC_sha256:expected,FILE_begin:begin,FILE_end_exclusive:end,range_sha256:rangeHash,
 synthetic_lower:L,synthetic_upper_exclusive:U,lower_global:0x0563f040,upper_global:0x0563f028,
 cases,assertions,original_instruction_steps:totalSteps,real_DMA_or_RF_execution:false,D_or_P_dereferenced:false,
 source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),preservation:after,
 limits:['Der Originalblock prueft nur einen geladenen numerischen Bereich, keine volle Pufferspanne oder Ausrichtung.',
  'Ungerades D und U-1 koennen diesen Guard bestehen; D/P werden hier bewusst nicht dereferenziert.',
  'Spaetere Paket-/Trackingpruefungen liegen nach Slotclear und werden nicht ausgefuehrt.',
  'Bereichserfolg beweist weder Generation noch Besitz, Koharenz, MPDU-Identitaet oder RF.']};
if(outputPath!=='-')fs.writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,cases:cases.length,assertions,PPC_steps:totalSteps,hardware:false}));
