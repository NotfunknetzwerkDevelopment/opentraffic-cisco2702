/* Unabhaengige Kontrollen des einzigen neuen Builder-Storeworts.
 * Nur eigene RAM- und Opcodefixtures; kein Originalstream/Hardwarezugriff.
 */
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {A32Memory} from './a32_subset_3_304.mjs';
import {A32BuilderStore} from './a32_builder_store_3_333.mjs';

const WORD=0xe4cc4001,PC=0x10000,U32=0x100000000;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function checkBuilderStore() {
 let cases=0,assertions=0;
 const groups={values_addresses_flags:0,PC_wrap:0,denied_stores:0,denied_fetches:0,neighbour_forms:0,predicated_neighbours:0,delegation:0};
 const check=(ok,message)=>{assertions++;if(!ok)throw Error('Builderstore-Kontrolle: '+message);};
 function fixture({word=WORD,address=0x2000,value=0x89abcdef,flags=0,pc=PC,codePermission='rx',dataPermission='rw',mapped=true}={}) {
  const memory=new A32Memory(),code=Buffer.alloc(4);code.writeUInt32LE(word);
  memory.map('own-code',pc,4,codePermission,code);
  if(mapped){const start=Math.max(0,address-2),end=Math.min(U32,address+3);memory.map('own-destination-with-neighbours',start,end-start,dataPermission,Buffer.alloc(end-start,0x77));}
  const cpu=new A32BuilderStore(memory);
  for(let i=0;i<16;i++)cpu.r[i]=(0x81000000+0x10203*i)>>>0;
  cpu.r[4]=value;cpu.r[12]=address;cpu.pc=pc;cpu.steps=7;
  [cpu.N,cpu.Z,cpu.C,cpu.V]=[8,4,2,1].map(bit=>!!(flags&bit));
  cpu.trace.push({PC:0x8000,word:0xe1a00000,executed:true});
  return {cpu,memory};
 }
 const state=cpu=>({registers:Array.from(cpu.r),flags:[cpu.N,cpu.Z,cpu.C,cpu.V],pc:cpu.pc,steps:cpu.steps,trace:cpu.trace.map(x=>({...x}))});
 const ram=memory=>memory.regions.map(r=>({base:r.base,bytes:Array.from(r.bytes)}));
 function success(options,group) {
  const {cpu,memory}=fixture(options),before=state(cpu),wantRAM=ram(memory),address=options.address??0x2000;
  const region=wantRAM.find(r=>address>=r.base&&address<r.base+r.bytes.length);
  region.bytes[address-region.base]=(options.value??0x89abcdef)%256;
  const wantRegisters=before.registers.slice();wantRegisters[12]=Number((BigInt(address)+1n)%0x100000000n);
  cpu.step();
  check(equal(ram(memory),wantRAM),'nur genau ein altes Zielbyte veraendert');
  check(equal(Array.from(cpu.r),wantRegisters),'Writeback modulo32, alle anderen Register erhalten');
  check(equal([cpu.N,cpu.Z,cpu.C,cpu.V],before.flags),'alle NZCV-Kombinationen erhalten');
  check(cpu.pc===Number((BigInt(before.pc)+4n)%0x100000000n)&&cpu.steps===before.steps+1,'PC modulo32 und genau ein Schritt');
  check(equal(cpu.trace,[...before.trace,{PC:before.pc,word:WORD,executed:true}])&&memory.currentPC===before.pc,'exakter angehaengter Trace und Store-PC');
  groups[group]++;cases++;
 }
 for(const value of[0,1,127,128,255,256,257,0x7fffffff,0x80000000,0x89abcdef,0xffffffff])
  for(const address of[0,1,0x2000,0x7fffffff,0xfffffffe,0xffffffff])
   for(let flags=0;flags<16;flags++)success({value,address,flags},'values_addresses_flags');
 success({pc:0xfffffffc,address:0x2000,value:0xffffffff,flags:15},'PC_wrap');
 function rejection(options,expected,group) {
  const {cpu,memory}=fixture(options),before=state(cpu),beforeRAM=ram(memory);let error=null;
  try{cpu.step();}catch(e){error=e.message;}
  check(error===expected,'exakte Abweisung '+expected);
  check(equal(state(cpu),before),'Fehler erhaelt Register/NZCV/PC/Schritte/Trace');
  check(equal(ram(memory),beforeRAM),'Fehler erhaelt alle RAMbytes');
  groups[group]++;cases++;
 }
 for(const dataPermission of['r','rx','x',''])rejection({dataPermission},'Unmapped/forbidden w1 at 0x00002000','denied_stores');
 rejection({mapped:false},'Unmapped/forbidden w1 at 0x00002000','denied_stores');
 for(const codePermission of['r','rw','w',''])rejection({codePermission},'Unmapped/forbidden x4 at 0x00010000','denied_fetches');
 const neighbours=[0xe4cc4000,0xe4cc4002,0xe44c4001,0xe4ec4001,0xe4dc4001,0xe48c4001,0xe4cc5001,0xe4c14001,0xe4cf4001,0xe4ccf001,0xe6cc4001];
 for(const word of neighbours)rejection({word},'A32 Load/Store-Form','neighbour_forms');
 // Die nahe EQ-Form wird weiterhin von der alten Engine entschieden.
 rejection({word:0x04cc4001,flags:4},'A32 Load/Store-Form','predicated_neighbours');
 {
  const {cpu,memory}=fixture({word:0x04cc4001,flags:0}),before=state(cpu),beforeRAM=ram(memory);cpu.step();
  check(equal(Array.from(cpu.r),before.registers)&&equal([cpu.N,cpu.Z,cpu.C,cpu.V],before.flags)&&equal(ram(memory),beforeRAM),'falsch predizierter Nachbar ohne Store/Writeback');
  check(cpu.pc===PC+4&&cpu.steps===8&&equal(cpu.trace,[...before.trace,{PC,word:0x04cc4001,executed:false}]),'delegierter Predikationsskip und Trace');
  groups.predicated_neighbours++;cases++;
 }
 // Vorhandene MOV-, Preindex-Byte- und Original-RSB-Semantik bleibt erreichbar.
 for(const word of[0xe1a00004,0xe5cc4000,0xe0632002]) {
  const {cpu,memory}=fixture({word}),before=state(cpu),beforeRAM=ram(memory),want=before.registers.slice();
  if(word===0xe1a00004)want[0]=before.registers[4];
  if(word===0xe0632002)want[2]=Number(BigInt.asUintN(32,BigInt(before.registers[2])-BigInt(before.registers[3])));
  if(word===0xe5cc4000){const region=beforeRAM.find(r=>r.base<=0x2000&&0x2000<r.base+r.bytes.length);region.bytes[0x2000-region.base]=before.registers[4]%256;}
  cpu.step();
  check(equal(Array.from(cpu.r),want)&&equal(ram(memory),beforeRAM),'vorhandene Opcodewirkung delegiert');
  check(cpu.pc===PC+4&&cpu.steps===8&&equal([cpu.N,cpu.Z,cpu.C,cpu.V],before.flags)&&equal(cpu.trace,[...before.trace,{PC,word,executed:true}]),'delegierte Flags/PC/Schritte/Trace');
  groups.delegation++;cases++;
 }
 check(cases===Object.values(groups).reduce((a,b)=>a+b,0),'Gruppensumme');
 return {ok:true,work_milestone:'3.333',own_opcode:WORD,cases,assertions,groups,hardware_access:false,network_access:false};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(checkBuilderStore()));
