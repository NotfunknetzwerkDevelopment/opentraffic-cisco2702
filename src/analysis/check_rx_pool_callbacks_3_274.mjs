/* Begrenzte Originalpfade im eigenen PPC-Modell, ausschliesslich offline.
 * node check_rx_pool_callbacks_3_274.mjs ORIGINAL_PPC OUTPUT_JSON
 * Konstruktorfragmente werden durch einen synthetischen Allokationserfolg
 * verbunden. Das ist kein vollstaendiger Poolkonstruktor oder Live-RX-Test.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Memory, PPC32} from './ppc32_integer_model.mjs';

const [originalPath, outputPath] = process.argv.slice(2);
if (!originalPath || !outputPath || process.argv.length !== 4) throw Error('ORIGINAL_PPC OUTPUT_JSON erforderlich');
if (fs.existsSync(outputPath)) throw Error('Bestehenden Beleg erhalten');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const original = fs.readFileSync(originalPath);
const expected = 'ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if (sha(original) !== expected) throw Error('Original-SHA256 abweichend');
const CODE_BIAS = 0x01003000, DATA_BIAS = 0x021177a0, tableVA = 0x04733d74;
const va = FILE => FILE + CODE_BIAS;
const expectedTable = [0x01303130,0x01302100,0x01301eb4,0x013037d4,0x01300268,
  0x01300278,0x01302f38,0x01300288,0x01301908];
const tableBytes = original.subarray(tableVA - DATA_BIAS, tableVA - DATA_BIAS + 36);
if (expectedTable.some((v,i) => tableBytes.readUInt32BE(4*i) !== v)) throw Error('Standardtabelle abweichend');
const anchors = new Map([
  [0x2fee14,0x3d200473],[0x2fee18,0x39293d60],[0x2fee1c,0x39290014],[0x2fee20,0x48096bad],
  [0x3959e8,0x7d394b78],[0x395a70,0x7c7f1b78],
  [0x395ad0,0x7f23cb78],[0x395ad4,0x389f0008],[0x395ad8,0x38a00024],[0x395adc,0x48072605],
  [0x4080e0,0x2c05001f],[0x408100,0x84c30004],[0x408110,0x94c40004],
  [0x408164,0x8c030001],[0x40816c,0x9c040001],
  [0x2fd268,0xa123001c],[0x2fd270,0xb123001c],[0x2fd280,0xb123001c],[0x2fd288,0xa863001c],
  [0x61e178,0x801e0018],[0x61e184,0x7feb502e],[0x61e18c,0x4e800421],
  [0x61d2ec,0x839c0014],[0x61d2f0,0x7fe4fb78],[0x61d2f8,0x4e800421],
  [0x3007e8,0x7c7d1b78],[0x3007f4,0x7c9f2378],[0x300810,0x4e800421],
  [0x300940,0x83bd000c],[0x30094c,0x4e800421],[0x30096c,0x4e800421],
  [0x300ac0,0xb3df001c],[0x300b20,0x480a2011],[0x300b30,0x480a2001],
  [0x300150,0x7c7e1b78],[0x3006b8,0x93df00b0],
]);
for (const [at,w] of anchors) if (original.readUInt32BE(at) !== w) throw Error('Anker abweichend '+at.toString(16));
const blocks = {
  caller_table_argument:[0x2fee14,0x2fee20],
  constructor_save_arguments:[0x3959cc,0x395a18],
  constructor_copy_call:[0x395ad0,0x395ae0],
  aligned_copy_function:[0x4080e0,0x408178],
  refcount_increment:[0x2fd268,0x2fd278],
  refcount_decrement:[0x2fd278,0x2fd288],
  refcount_signed_read:[0x2fd288,0x2fd290],
  cache_push:[0x61d264,0x61d2b0],
  cache_pop_through_callback:[0x61e160,0x61e190],
};
const pool=0x61000000,packet=0x60000000,array=0x62000000,stack=0x63000000;
let assertions=0,totalSteps=0;
function check(ok,message) { assertions++; if (!ok) throw Error(message); }
function execute(cpu,start,stop,limit=1000) {
  cpu.pc=start;
  const before=cpu.steps;
  while(cpu.pc!==stop) {
    if (cpu.steps-before>=limit) throw Error('Block endet nicht');
    cpu.step();
  }
  const steps=cpu.steps-before; totalSteps+=steps; return steps;
}
function baseFixture() {
  const m=new Memory();
  for (const [name,[begin,end]] of Object.entries(blocks))
    m.map(name,va(begin),end-begin,'rx',original.subarray(begin,end));
  m.map('pinned-original-default-table',tableVA,36,'r',tableBytes);
  m.map('synthetic-pool',pool,0x200,'rw');m.map('synthetic-packet',packet,0x500,'rw');
  m.map('synthetic-array',array,1024,'rw');m.map('own-stack',stack,0x1000,'rw');
  m.write32(pool+0x134,array);m.write32(pool+0x138,256);
  m.write32(packet+0x20,0x53001000);m.write32(packet+0x24,0x53001080);m.write32(packet+0xb0,pool);
  const cpu=new PPC32(m);cpu.r[1]=stack+0x800;
  return {m,cpu};
}
function initializeDefaultTable(f) {
  const {m,cpu}=f;
  const sourceSteps=execute(cpu,va(0x2fee14),va(0x2fee20));
  check(cpu.r[9]===tableVA,'Tabellenargument');
  cpu.r[3]=0x64000000;cpu.r[4]=1;cpu.r[5]=2500;cpu.r[6]=6;cpu.r[7]=0;cpu.r[8]=0;
  const entrySteps=execute(cpu,va(0x3959cc),va(0x395a18));
  check(cpu.r[25]===tableVA,'Konstruktor bewahrt Tabellenargument nicht');
  // Die Allokation und ihre Guards werden nicht emuliert: synthetischer
  // erfolgreicher Allokationsrueckgabewert im originalen r31 vor dem Copyblock.
  cpu.r[31]=pool;
  const copySteps=execute(cpu,va(0x395ad0),va(0x395ae0));
  check(Buffer.from(m.readBytes(pool+8,36)).equals(tableBytes),'Originalcopy mit falscher Richtung/Laenge');
  check(m.read32(pool+0x18)===va(0x2fd268),'Standard-Entnahmecallback');
  check(m.read32(pool+0x14)===va(0x3007d4),'Standard-Rueckgabecallback');
  check(m.read32(pool+0x1c)===va(0x2fd278)&&m.read32(pool+0x24)===va(0x2fd288),'Weitere Referenzcallbacks');
  check(!m.misalignedCount,'Ungerader Konstruktor-Modellzugriff');
  return {source_steps:sourceSteps,entry_steps:entrySteps,copy_steps:copySteps};
}
const constructorFixture=baseFixture(),constructorTrace=initializeDefaultTable(constructorFixture);
const roundtrips=[];
for(const count of [0,1,127,255]) {
  const f=baseFixture(),init=initializeDefaultTable(f),{m,cpu}=f;
  for(let i=0;i<count;i++)m.write32(array+4*i,0x50000000+4*i);
  m.write32(pool+0x140,count);m.write16(packet+0x1c,1);
  cpu.r[31]=packet;cpu.r[28]=pool;
  const pushSteps=execute(cpu,va(0x61d264),va(0x61d2b0));
  check(m.read16(packet+0x1c)===0&&m.read32(pool+0x140)===count+1,'Push-Zustand');
  const before=Buffer.from(m.readBytes(packet,0x500));
  cpu.r[30]=pool;cpu.r[11]=m.read32(pool+0x140);
  const popSteps=execute(cpu,va(0x61e160),va(0x61e190));
  check(cpu.r[3]===packet&&cpu.ctr===va(0x2fd268),'Tatsaechlich gebundenes Modellcallback');
  check(m.read16(packet+0x1c)===1&&m.read32(pool+0x140)===count,'Referenz/Count nach Callback');
  before.writeUInt16BE(1,0x1c);
  check(Buffer.from(m.readBytes(packet,0x500)).equals(before),'Callback veraendert weitere Paketbytes');
  check(m.read32(array+count*4)===packet&&!m.misalignedCount,'Array/Ausrichtung');
  roundtrips.push({initial_count:count,reference_before_release:1,reference_in_cache:0,
    reference_after_default_callback:1,push_steps:pushSteps,pop_and_callback_steps:popSteps,
    constructor_steps:init,callback_executed_in_offline_model:true,other_packet_bytes_unchanged:true});
}
const arithmetic=[];
for(const value of [0,1,2,0x7ffe,0x7fff,0x8000,0xfffe,0xffff]) {
  const f=baseFixture(),{m,cpu}=f;
  m.write16(packet+0x1c,value);cpu.r[3]=packet;cpu.lr=0x70000000;
  const before=Buffer.from(m.readBytes(packet,0x500));
  const incSteps=execute(cpu,va(0x2fd268),cpu.lr);
  const incremented=(value+1)&0xffff;
  check(m.read16(packet+0x1c)===incremented,'16Bit-Inkrement');
  before.writeUInt16BE(incremented,0x1c);
  check(Buffer.from(m.readBytes(packet,0x500)).equals(before),'Inkrement-Seiteneffekt');
  const readSteps=execute(cpu,va(0x2fd288),cpu.lr);
  const signedExpected=((incremented<<16)>>16)>>>0;
  check(cpu.r[3]===signedExpected,'Signierter Referenzleser');
  cpu.r[3]=packet;
  const decSteps=execute(cpu,va(0x2fd278),cpu.lr);
  check(m.read16(packet+0x1c)===value&&!m.misalignedCount,'Dekrement/Ausrichtung');
  arithmetic.push({input_bits:value,incremented_bits:incremented,signed_read_result_u32:signedExpected,
    restored_bits:m.read16(packet+0x1c),instruction_steps:incSteps+readSteps+decSteps});
}
// Negativkontrolle: Ein Pool kann ein anderes Callback enthalten. Nur die
// Abweichung feststellen, das fremde Ziel weder mappen noch ausfuehren.
const changed=baseFixture();initializeDefaultTable(changed);
changed.m.write32(pool+0x18,0x65000000);
check(changed.m.read32(pool+0x18)!==va(0x2fd268),'Abweichendes Callback nicht erkannt');
const result={ok:true,created_utc:new Date().toISOString(),milestone:'3.274-Arbeitsbefund',
  evidence_kind:'Standardkonstruktorfragmente und begrenzte Originalcallbacks im eigenen PPC-Ganzzahlmodell',
  original_host_sha256:expected,CODE_BIAS,DATA_BIAS,original_bytes_exported:false,
  anchors:[...anchors].map(([FILE,word])=>({FILE:'0x'+FILE.toString(16),word:word.toString(16).padStart(8,'0')})),
  default_table:{VA:tableVA,FILE:tableVA-DATA_BIAS,bytes:36,sha256:sha(tableBytes),values:expectedTable},
  blocks:Object.fromEntries(Object.entries(blocks).map(([name,[begin,end]])=>[name,{FILE_begin:begin,FILE_end_exclusive:end,sha256:sha(original.subarray(begin,end))}])),
  assertions,instruction_steps:totalSteps,constructor_trace:constructorTrace,roundtrips,reference_arithmetic:arithmetic,
  modified_callback_negative_control:{detected:true,foreign_target_executed:false},
  default_callback_FILE:{allocate:0x300130,return_packet:0x3007d4,increment_reference:0x2fd268,decrement_reference:0x2fd278,signed_reference_read:0x2fd288},
  packet_owner_construction:{pool_register:'r30 copied from incoming r3 at300150',packet_register:'r31',owner_store_FILE:0x3006b8,owner_offset:0xb0,full_allocator_modeled:false},
  default_increment_changes_packet_data_base:false,
  model_source_sha256:sha(fs.readFileSync(fileURLToPath(import.meta.url))),
  integer_engine_sha256:sha(fs.readFileSync(new URL('./ppc32_integer_model.mjs',import.meta.url))),
  hardware_access:false,new_AP_execution:false,full_constructor_executed:false,
  real_RX_pool_callback_values_measured:false,all_live_pools_use_default_table_proven:false,
  return_callback_transitively_audited:false,independent_review_completed:false,safe_live_copy_proven:false,
  limits:[
    'Nur der Standardkonstruktorpfad: getrennte Caller-/Entry-/Copyfragmente mit synthetischem Allokationserfolg; keine vollstaendige Initialisierung.',
    'Das echte Copy-Unterprogramm wird im Modell fuer ausgerichtete36Bytes ausgefuehrt; andere Copygroessen sind nicht Gegenstand dieses Befunds.',
    'Die Cachepaare beginnen nach den vorgelagerten Flags-/Pool-/Kapazitaetspruefungen mit Referenz1 und gueltigen synthetischen Cacheobjekten.',
    'Pool+18 ist nach Standardcopy gebunden; spaetere Aenderungen, alternative Tabellen und tatsaechliche Live-Poolwerte sind nicht ausgeschlossen.',
    'Pool+14 ist statisch auf3007d4 gebunden. Diese Routine enthaelt weitere indirekte Aufrufe; deren Verhalten ist nicht vollstaendig gebunden.',
    '16Bit-Wrap und signiertes Lesen sind Instruktionssemantik; kein erlaubter Referenz-/Kopiervertrag und keine atomare Halteoperation.',
    'P+B0 wird im untersuchten Konstruktor auf dessen Poolargument gesetzt; das beweist nicht jeden Fallbackpfad oder die Poolgleichheit im laufenden RX.',
    'Eigene sequenzielle Modellengine ohne IRQ-/Cache-/DMA-/RF-Wirkungen; keinerlei Originalcallback auf Hardware aufgerufen.',
  ]};
fs.writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,anchors:anchors.size,table_entries:expectedTable.length,assertions,
  PPC_steps:totalSteps,roundtrips:roundtrips.length,default_ref_after_pop:1,hardware:false}));
