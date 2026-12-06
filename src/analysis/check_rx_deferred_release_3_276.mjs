/* Begrenzte Originalpfade im eigenen sequenziellen Modell, nur offline.
 * node check_rx_deferred_release_3_276.mjs ORIGINAL_PPC OUTPUT_JSON
 * Keine echte Speicherfreigabe, Sperre, Warteschlange oder fremde Funktion.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32Isel} from './ppc32_isel_3_275.mjs';
const [originalPath,outputPath]=process.argv.slice(2);
if(!originalPath||!outputPath||process.argv.length!==4)throw Error('ORIGINAL_PPC OUTPUT_JSON erforderlich');
if(fs.existsSync(outputPath))throw Error('Bestehenden Beleg erhalten');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const original=fs.readFileSync(originalPath),expected='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if(sha(original)!==expected)throw Error('Unbekanntes Original');
const CB=0x01003000,DB=0x021177a0,va=FILE=>FILE+CB;
const descriptor=0x04740740,lowVA=descriptor+0x120,highVA=descriptor+0x124;
const originalInitials=[0x047409a0,0x04733d60,lowVA,highVA,0x04bdfda4].map(VA=>({VA,value:original.readUInt32BE(VA-DB)}));
if(originalInitials[0].value!==va(0x4075d8)||originalInitials[1].value!==va(0x1ae238)||originalInitials[2].value||originalInitials[3].value)throw Error('Initialwerte abweichend');
const labelVA=0x041f2fbc,labelBytes=Buffer.from('Interrupt Stack\0');
if(!original.subarray(labelVA-DB,labelVA-DB+labelBytes.length).equals(labelBytes))throw Error('Bereichsname abweichend');
const anchors=new Map([
 [0x4075d8,0x9421ffe8],[0x4075e8,0x80090120],[0x4075ec,0x39610008],
 [0x4075f4,0x419c0018],[0x4075f8,0x80090124],[0x4075fc,0x7c005810],
 [0x407604,0x7c000114],[0x407608,0x68030001],
 [0x407694,0x812909a0],[0x40769c,0x4e800421],
 [0x407b98,0x7c7c1b78],[0x407bac,0x38842fbc],[0x407bb8,0x939d0120],
 [0x407bc0,0x801d012c],[0x407bcc,0x7c69189e],[0x407bd0,0x7c6301d6],[0x407be4,0x907d0124],
 [0x2ff12c,0x48108559],[0x2ff134,0x41be0014],[0x2ff140,0x48096625],
 [0x2ff14c,0x74090004],[0x2ff154,0x64000008],[0x2ff158,0x901f00a8],
 [0x2ff168,0x913e00d4],[0x2ff178,0x913e00bc],[0x2ff184,0x913e0090],
 [0x2ff1a8,0x49afc89d],[0x2ff208,0x49afc83d],
 [0x39578c,0x6c092152],[0x3957c0,0x481a6521],[0x3957cc,0x387f004c],[0x3957d0,0x4800d361],
 [0x395c44,0x801f000c],[0x395c4c,0x4e800421],[0x395c58,0x3bdf004c],
 [0x395c60,0x4800c645],[0x395c64,0x7c641b79],[0x395c6c,0x4082ffd8],
 [0x61b568,0x801cf4d8],[0x61b588,0x419e0050],[0x61b59c,0x813cf4d8],
 [0x61b5a0,0x913f016c],[0x91eb10,0x7c7b1b78],[0x91ebd0,0x937e1058],
]);
for(const [p,w] of anchors)if(original.readUInt32BE(p)!==w)throw Error('Anker abweichend '+p.toString(16));
const blocks={stack_predicate:[0x4075d8,0x407614],predicate_wrapper:[0x407684,0x4076b0],
 destructor:[0x2ff100,0x2ff234],initial_noop:[0x1ae238,0x1ae23c],accounting:[0x40a350,0x40a3b4],
 deferred_admission:[0x395764,0x395844],worker_retry:[0x395c44,0x395c70],
 range_low_store:[0x407bb8,0x407bbc],range_high_after_query:[0x407bc0,0x407bf4],
 existing_pool_assignment:[0x61b554,0x61b5d8]};
const packet=0x60000000,pool=0x61000000,stack=0x62000000,SP=stack+0x3000,ret=0x70000000;
const object=0x64000000,dataBase=0x65001000,accountContext=0x66000000,foreign=0x69000000;
let assertions=0,totalSteps=0;
function check(ok,msg){assertions++;if(!ok)throw Error(msg);}
function global(m,addr,value){m.map('synthetic-global-'+addr.toString(16),addr,4,'rw');m.write32(addr,value);}
function fixture(){
 const m=new Memory();for(const [name,[a,b]] of Object.entries(blocks))m.map(name,va(a),b-a,'rx',original.subarray(a,b));
 m.map('own-stack',stack,0x4000,'rw');m.map('synthetic-packet',packet,0x500,'rw');m.map('synthetic-pool',pool,0x200,'rw');
 m.map('synthetic-object',object,0x500,'rw');m.map('synthetic-stack-descriptor',descriptor,0x130,'rw');
 for(const g of originalInitials)if(g.VA!==lowVA&&g.VA!==highVA)global(m,g.VA,g.value);
 global(m,0x04740a78,accountContext);m.map('synthetic-account-context',accountContext,8,'rw');global(m,0x0563e598,10);
 global(m,0x0563f4d8,pool);m.map('synthetic-object-parameters',0x04c46950,8,'rw');
 m.write32(0x04c46950,777);m.write32(0x04c46954,123);
 m.write32(pool+4,0xdeadb10b);m.write32(pool+0xc,va(0x2ff100));m.write32(pool+0x80,2048);
 m.write32(pool+0x90,3);m.write32(pool+0xbc,1);m.write32(pool+0xd4,2);
 m.write32(pool+0x110,packet);m.write32(pool+0x114,packet);
 m.write16(packet+0x1c,1);m.write32(packet+0x20,dataBase);m.write32(packet+0x24,dataBase+128);m.write32(packet+0xb0,pool);
 const cpu=new PPC32Isel(m);cpu.r[1]=SP;cpu.lr=ret;return{m,cpu};
}
function run(cpu,start,stops,budget=3000){cpu.pc=start;const before=cpu.steps;
 while(!stops.includes(cpu.pc)){if(cpu.steps-before>=budget)throw Error('Modellbudget');cpu.step();}
 const n=cpu.steps-before;totalSteps+=n;return n;}
function bounds(m,lo,hi){m.write32(lowVA,lo>>>0);m.write32(highVA,hi>>>0);}
const marker=SP-16;
const rangeCases=[];
for(const [name,lo,hi] of [
 ['below',marker+4,marker+8],['lower_inclusive',marker,marker+4],['inside',marker-4,marker+4],
 ['upper_exclusive',marker-4,marker],['above',marker-8,marker-4],['empty_initial',0,0],
 ['inverted',marker+4,marker-4],['broad_unsigned',0,0xffffffff],['high_lower',0x80000000,0xffffffff],['high_upper',0,0x80000000],
]){
 const {m,cpu}=fixture();bounds(m,lo,hi);cpu.r[3]=0xdeadbeef;
 const used=run(cpu,va(0x4075d8),[ret]);const wanted=marker>=lo&&marker<hi?1:0;
 check(cpu.r[3]===wanted,'Stackbereichspraedikat '+name);check(cpu.r[11]===marker,'Lokaler Stackmarker');
 check(cpu.r[1]===SP&&!m.misalignedCount,'Praedikat stellt Stack wieder her');
 rangeCases.push({name,lower:lo,upper:hi,local_stack_marker:marker,result:cpu.r[3],instruction_steps:used});
}
const wf=fixture(),wrapperMarker=SP-24;bounds(wf.m,wrapperMarker,wrapperMarker+4);
const wrapperSteps=run(wf.cpu,va(0x407684),[ret]);check(wf.cpu.r[3]===1&&wf.cpu.r[11]===wrapperMarker&&wf.cpu.r[1]===SP,'Wrapper/Marker');
const constructorCases=[];
for(const queryResult of [0,2048]){
 const {m,cpu}=fixture(),rangeBase=0x63000000,stride=4;cpu.r[28]=rangeBase;cpu.r[29]=descriptor;
 const lowSteps=run(cpu,va(0x407bb8),[va(0x407bbc)]);check(m.read32(lowVA)===rangeBase,'Bereichsbeginn');
 cpu.r[1]=SP-24;m.write32(cpu.r[1]+0x1c,ret);m.write32(cpu.r[1]+8,0x11111111);m.write32(cpu.r[1]+12,0x22222222);
 m.write32(descriptor+0x12c,stride);cpu.r[3]=queryResult;
 const highSteps=run(cpu,va(0x407bc0),[ret]);const count=queryResult||9000,wanted=(rangeBase+count*stride)>>>0;
 check(m.read32(highVA)===wanted&&cpu.r[1]===SP,'Bereichsende nach synthetischer Abfrage');
 constructorCases.push({synthetic_query_result:queryResult,synthetic_stride:stride,lower:rangeBase,upper:wanted,
  fallback_count:queryResult===0?9000:null,instruction_steps:lowSteps+highSteps,full_initializer_executed:false});
}
const destructorCases=[];
const configurations=[
 {name:'interrupt_stack',inside:true,flags:0,want:'deferred'},
 {name:'range_precedes_packet_flag',inside:true,flags:0x40000,want:'deferred'},
 {name:'marked_packet',flags:0x40000,want:'marked_return'},
 {name:'marked_packet_bit0',flags:0x40001,want:'marked_return'},
 {name:'ordinary_data',flags:0,want:'free_data'},
 {name:'bit0_data',flags:1,want:'free_data'},
 {name:'ordinary_null_data',flags:0,nullData:true,want:'free_packet'},
 {name:'changed_predicate',flags:0,foreignPredicate:true,want:'foreign_predicate'},
];
for(const c of configurations){
 const {m,cpu}=fixture(),destructorMarker=SP-40;if(c.inside)bounds(m,destructorMarker,destructorMarker+4);
 m.write32(packet+0xa8,c.flags);if(c.nullData)m.write32(packet+0x20,0);
 if(c.foreignPredicate)m.write32(0x047409a0,foreign);cpu.r[3]=pool;cpu.r[4]=packet;
 const before=Buffer.from(m.readBytes(packet,0x500));
 const used=run(cpu,va(0x2ff100),[va(0x395764),va(0x1dfba44),ret,foreign]);
 const outcome=cpu.pc===va(0x395764)?'deferred':cpu.pc===foreign?'foreign_predicate':cpu.pc===ret?'marked_return':c.nullData?'free_packet':'free_data';
 check(outcome===c.want,'Destruktorroute '+c.name);check(!m.misalignedCount,'Destruktorausrichtung');
 if(c.inside){
  check(cpu.r[3]===pool&&cpu.r[4]===packet&&cpu.r[11]===destructorMarker,'Aufschubargument/Marker');
  check(Buffer.from(m.readBytes(packet,0x500)).equals(before)&&m.read32(pool+0x90)===3,'Aufschub veraendert Paket/Anzahl vor Eintritt');
  const admissionSteps=run(cpu,cpu.pc,[va(0x53bce0)]);
  check(cpu.r[3]===m.read32(0x04bdfda4),'Sperrhelferargument');
  check(Buffer.from(m.readBytes(packet,0x500)).equals(before),'Paket bis Sperrhelfer veraendert');
  destructorCases.push({...c,outcome,instruction_steps:used,deferred_admission_steps:admissionSteps,
   stopped_before_lock_helper:true,reference:m.read16(packet+0x1c)});
 }else if(outcome==='marked_return'){
  check(m.read32(packet+0xa8)===(c.flags|0x80000)&&m.read16(packet+0x1c)===1,'Markierter Ruecklauf');
  check(m.read32(pool+0x90)===3&&cpu.r[1]===SP,'Ruecklauf ohne Freigabe');
  destructorCases.push({...c,outcome,instruction_steps:used,final_flags:m.read32(packet+0xa8)});
 }else if(outcome==='foreign_predicate'){
  check(Buffer.from(m.readBytes(packet,0x500)).equals(before),'Fremdpraedikat-Paket');
  destructorCases.push({...c,outcome,instruction_steps:used,foreign_target_executed:false});
 }else{
  check(cpu.r[3]===(c.nullData?packet:dataBase-4),'Freigabeargument aus vollem Destruktoreinstieg');
  check(m.read32(pool+0x90)===2,'Besitzeranzahl');
  check(m.read32(pool+0xbc)===(c.flags&1?1:2)&&m.read32(pool+0xd4)===(c.flags&1?1:2),'Klassifikationszaehler');
  check(m.read32(0x0563e598)===(c.nullData?10:2262),'Buchhaltung');
  if(c.nullData)check(m.read32(pool+0x110)===0&&m.read32(pool+0x114)===0,'Einziges Paket aus Besitzerliste geloest');
  destructorCases.push({...c,outcome,instruction_steps:used,free_argument:cpu.r[3],actual_free_executed:false});
 }
}
// Separater Abschnitt NACH normaler Rueckkehr des undurchsichtigen
// Sperrhelfers: nur die originalen Enqueueargumente nachrechnen.
const q=fixture();q.cpu.r[30]=packet;q.cpu.r[31]=pool;q.cpu.r[3]=0x12345000;
const enqueueArgSteps=run(q.cpu,va(0x3957c4),[va(0x3a2b30)]);
check(q.cpu.r[3]===pool+0x4c&&q.cpu.r[4]===packet&&q.cpu.r[29]===0x12345000,'Aufschublistenargument');
const dequeue=fixture();dequeue.cpu.r[31]=pool;
const dequeueArgSteps=run(dequeue.cpu,va(0x395c58),[va(0x3a22a4)]);check(dequeue.cpu.r[3]===pool+0x4c,'Worker-Dequeueargument');
const workerCases=[];
for(const returnedPacket of [0,packet]){
 const f=fixture();f.cpu.r[31]=pool;f.cpu.r[3]=returnedPacket;
 const used=run(f.cpu,va(0x395c64),[va(0x395c70),va(0x2ff100)]);
 check(returnedPacket?f.cpu.pc===va(0x2ff100)&&f.cpu.r[3]===pool&&f.cpu.r[4]===packet:f.cpu.pc===va(0x395c70),'Worker-Wiederaufruf');
 workerCases.push({synthetic_dequeue_result:returnedPacket,instruction_steps:used,retries_destructor:!!returnedPacket,queue_executed:false});
}
const binding=fixture();binding.cpu.r[3]=object;
const bindingSteps=run(binding.cpu,va(0x61b554),[ret]);
check(binding.m.read32(object+0x16c)===pool&&binding.m.read32(object+0x168)===777,'Generische Poolzuweisung');
check(binding.m.read32(object+0x400)===123&&binding.m.read32(object+0x404)===123,'Kopierte Objektparameter');
check(binding.cpu.r[1]===SP&&!binding.m.misalignedCount,'Poolzuweisung Stack/Ausrichtung');
const result={ok:true,created_utc:new Date().toISOString(),milestone:'3.276-Arbeitsbefund',original_host_sha256:expected,original_bytes_exported:false,
 anchors:[...anchors].map(([FILE,w])=>({FILE:'0x'+FILE.toString(16),word:w.toString(16).padStart(8,'0')})),
 range_registration_label:{VA:labelVA,text:'Interrupt Stack',sha256:sha(labelBytes)},file_initial_globals:originalInitials,
 blocks:Object.fromEntries(Object.entries(blocks).map(([name,[a,b]])=>[name,{FILE_begin:a,FILE_end_exclusive:b,sha256:sha(original.subarray(a,b))}])),
 assertions,original_PPC_model_steps:totalSteps,range_cases:rangeCases,wrapper_case:{local_stack_marker:wrapperMarker,result:wf.cpu.r[3],instruction_steps:wrapperSteps},
 range_initializer_fragments:constructorCases,destructor_cases:destructorCases,
 deferred_queue_arguments:{list_offset:0x4c,enqueue_argument_steps:enqueueArgSteps,dequeue_argument_steps:dequeueArgSteps,critical_helper_return_synthetic:true},
 worker_retry_cases:workerCases,generic_existing_pool_assignment:{object_pool_offset:0x16c,global_pool_VA:0x0563f4d8,
  synthetic_global_pool:pool,assigned_pool:binding.m.read32(object+0x16c),instruction_steps:bindingSteps,new_pool_construction_executed:false},
 real_RX_object_pool_identity_measured:false,stack_predicate_reads_MSR:false,live_stack_range_or_callback_measured:false,
 own_model_source_sha256:sha(fs.readFileSync(fileURLToPath(import.meta.url))),
 integer_engine_sha256:sha(fs.readFileSync(new URL('./ppc32_integer_model.mjs',import.meta.url))),
 ISEL_extension_sha256:sha(fs.readFileSync(new URL('./ppc32_isel_3_275.mjs',import.meta.url))),
 actual_free_executed:false,lock_helper_executed:false,queue_operations_executed:false,foreign_callback_executed:false,
 hardware_access:false,new_AP_execution:false,independent_review_completed:false,safe_live_copy_proven:false,
 limits:[
 'Dateianfangswerte und Bereichsname binden den Standardcode, keine aktuellen IRQ-/Stack-/Funktionszeigerwerte.',
 'Das Praedikat prueft eine lokale Stackadresse im halboffenen unsigned32-Bereich; es misst kein MSR- oder generelles Interruptmaskenbit.',
 'Bereichsinitialisierung ist aus zwei Fragmenten mit synthetischem Plattformabfrageergebnis und Multiplikator verbunden; keine komplette Registrierung.',
 'Destruktorlaeufe verwenden synthetische Grenzen und Pool-/Paketdaten; Freigabegrenze wird vor deren erster Instruktion erreicht.',
 'Aufschub bis zum Sperrhelfereinstieg ist verbunden. Enqueueargumente nach dessen Rueckkehr sind ein separater Abschnitt mit synthetischem Rueckgabewert.',
 'Workerargumente vor und nach dem Dequeue sind getrennt; kein tatsaechliches Einreihen, Entnehmen, Scheduling oder Freigeben.',
 'Die Objektzuweisung prueft den generischen Pfad mit bereits vorhandenem nichtnulligem globalem Pool; neue Poolallokation und konkreter RX-Startupzusammenhang bleiben offen.',
 'Unveraenderte Paketzeiger oder aufgeschobene Freigabe sind keine Leseberechtigung und kein DMA-/Cache-Kohaerenzvertrag.',
 'Eigene sequenzielle Ganzzahlengine, keine unabhaengige CPU-/IRQ-/Cache-/DMA-/RF-Emulation oder Hardwaremessung.',
 ]};
fs.writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,anchors:anchors.size,assertions,original_PPC_model_steps:totalSteps,range_cases:rangeCases.length,
 destructor_cases:destructorCases.length,worker_cases:workerCases.length,object_pool_assignment:true,hardware:false}));
