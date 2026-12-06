/* Originale Rueckgabepfade nur offline in synthetischem RAM pruefen.
 * node check_rx_return_paths_3_275.mjs ORIGINAL_PPC OUTPUT_JSON
 * Speicherfreigaben und Listen-/fremdeCallbacks werden nicht ausgefuehrt.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32Isel} from './ppc32_isel_3_275.mjs';
const [originalPath,outputPath]=process.argv.slice(2);
if(!originalPath||!outputPath||process.argv.length!==4)throw Error('ORIGINAL_PPC OUTPUT_JSON erforderlich');
if(fs.existsSync(outputPath))throw Error('Beleg erhalten');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const original=fs.readFileSync(originalPath),expected='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if(sha(original)!==expected)throw Error('Original-SHA256 abweichend');
const CODE_BIAS=0x01003000,DATA_BIAS=0x021177a0,va=p=>p+CODE_BIAS;
const words=new Map([
 [0x300808,0x81293d60],[0x300818,0x8009a358],[0x300830,0x7fcb489e],
 [0x30091c,0x71402000],[0x300924,0x813d0094],[0x30092c,0x801d00e0],
 [0x300940,0x83bd000c],[0x30094c,0x4e800421],[0x300958,0x80093df0],[0x30096c,0x4e800421],
 [0x3009cc,0x4984de79],[0x300a88,0x48005dd9],[0x300a9c,0x48005d35],
 [0x300ac0,0xb3df001c],[0x300b20,0x480a2011],[0x300b30,0x480a2001],
 [0x2ff128,0x4e800421],[0x2ff12c,0x48108559],[0x2ff14c,0x74090004],
 [0x2ff140,0x48096625],[0x2ff188,0x801f0020],[0x2ff194,0x807e0080],
 [0x2ff19c,0x4810b1b5],[0x2ff1a0,0x807f0020],[0x2ff1a4,0x3863fffc],[0x2ff1a8,0x49afc89d],
 [0x2ff1bc,0x900904b8],[0x2ff1d4,0x901e0110],[0x2ff1e8,0x900904bc],
 [0x2ff200,0x901e0114],[0x2ff204,0x7fe3fb78],[0x2ff208,0x49afc83d],
 [0x1dfba6c,0x4a5848b1],[0x3803d8,0x815fffd0],[0x3803dc,0x3c00ab12],
]);
for(const [p,w] of words)if(original.readUInt32BE(p)!==w)throw Error('Anker abweichend '+p.toString(16));
const globals=[0x04733d60,0x04733df0,0x04bdfce0,0x04bdfce4].map(VA=>({VA,value:original.readUInt32BE(VA-DATA_BIAS)}));
if(globals[0].value!==va(0x1ae238)||globals[1].value!==0)throw Error('Originale Initialwerte abweichend');
const blocks={return_dispatch:[0x3007d4,0x300b6c],initial_noop:[0x1ae238,0x1ae23c],
 timestamp:[0x1b4e844,0x1b4e88c],metadata_halfword:[0x3067d0,0x3067ec],metadata_tags:[0x306860,0x306894],
 data_release_argument:[0x2ff17c,0x2ff1ac],allocation_accounting:[0x40a350,0x40a3b4],
 packet_unlink_argument:[0x2ff1ac,0x2ff20c]};
const packet=0x60000000,previous=packet+0x1000,next=packet+0x2000,pool=0x61000000,stack=0x62000000;
const stampVA=globals[2].value,context=0x66000000,processState=0x67000000,foreignHook=0x68000000;
let assertions=0,steps=0,iselUnitAssertions=0,iselUnitSteps=0;
function check(ok,msg){assertions++;if(!ok)throw Error(msg);}
function run(cpu,start,stops,budget=3000){
 cpu.pc=start;const before=cpu.steps;
 while(!stops.includes(cpu.pc)){if(cpu.steps-before>=budget)throw Error('Blockbudget');cpu.step();}
 const used=cpu.steps-before;steps+=used;return used;
}
function seedVA(m,address,value){m.map('synthetic-global-'+address.toString(16),address,4,'rw');m.write32(address,value);}
function fixture(){
 const m=new Memory();for(const [name,[a,b]] of Object.entries(blocks))m.map(name,va(a),b-a,'rx',original.subarray(a,b));
 m.map('synthetic-packets',packet,0x3000,'rw');m.map('synthetic-pool',pool,0x200,'rw');m.map('own-stack',stack,0x2000,'rw');
 m.writeBytes(packet,Buffer.alloc(0x500,0xa5));m.write32(packet,0);m.write16(packet+0x1c,1);
 m.write32(packet+0x20,0x65001000);m.write32(packet+0x24,0x65001080);m.write32(packet+0xb0,pool);
 m.write32(packet+0x2e4,0);m.write32(pool+0xc,va(0x2ff100));m.write32(pool+0x80,2048);
 for(const g of globals)seedVA(m,g.VA,g.value);
 seedVA(m,stampVA,0x12345678);
 seedVA(m,0x0563a358,0); // Synthetisch: nicht als Original-/Livewert ausgeben.
 const cpu=new PPC32Isel(m);cpu.r[1]=stack+0x1800;cpu.lr=0x70000000;
 return{m,cpu};
}
// Kleine eigene ISEL-Instruktionen pruefen CR-Bitnummerierung, RA=0,
// Zielalias und unveraenderte CR/XER. Keine fremden Originalbytes exportieren.
const iselCases=[];
for(const bc of [0,2,31])for(const bit of [0,1])for(const ra of [0,11]){
 const m=new Memory(),word=(0x7c00001e|(30<<21)|(ra<<16)|(9<<11)|(bc<<6))>>>0;
 const b=Buffer.alloc(4);b.writeUInt32BE(word);m.map('own-isel',0x40000000,4,'rx',b);
 const cpu=new PPC32Isel(m);cpu.r[0]=0xeeeeeeee;cpu.r[11]=0x12345678;cpu.r[9]=0xf0000001;cpu.xer=0x20000000;
 cpu.cr=0xa5a5a5a5;cpu.setBit(bc,bit);const cr=cpu.cr,regs=Array.from(cpu.r),want=bit?(ra?0x12345678:0):0xf0000001;
 cpu.pc=0x40000000;cpu.step();
 check(cpu.r[30]===want,'ISEL-Auswahl');check(cpu.cr===cr&&cpu.xer===0x20000000&&cpu.steps===1&&cpu.pc===0x40000004,'ISEL-Steuerzustand');
 check(regs.every((v,i)=>i===30||cpu.r[i]===v),'ISEL veraendert weiteres Register');
 iselCases.push({bc,bit,ra,selected:want});iselUnitSteps++;
}
for(const rd of [11,9])for(const bit of [0,1]){
 const m=new Memory(),b=Buffer.alloc(4);b.writeUInt32BE((0x7c00001e|(rd<<21)|(11<<16)|(9<<11)|(2<<6))>>>0);m.map('own-alias-isel',0x40000000,4,'rx',b);
 const cpu=new PPC32Isel(m);cpu.r[11]=0x11111111;cpu.r[9]=0x99999999;cpu.setBit(2,bit);cpu.pc=0x40000000;cpu.step();
 check(cpu.r[rd]===(bit?0x11111111:0x99999999),'ISEL-Zielalias');iselUnitSteps++;
}
iselUnitAssertions=assertions;
const decisions=[];
const configs=[
 {flags:0,count:0,limit:1,outcome:'pool_list'},
 {flags:0,count:1,limit:1,outcome:'destroy_boundary'},
 {flags:0,count:2,limit:1,outcome:'destroy_boundary'},
 {flags:1,count:2,limit:1,outcome:'pool_list'},
 {flags:0x2000,count:0,limit:10,outcome:'destroy_boundary'},
 {flags:0x2001,count:0,limit:10,outcome:'destroy_boundary'},
 {flags:0,count:0,limit:1,tagFlags:0x03000000,outcome:'pool_list'},
 {flags:0,count:0,limit:1,hook:foreignHook,outcome:'foreign_hook_boundary'},
];
for(const c of configs){
 const f=fixture(),{m,cpu}=f;m.write32(packet+0xa8,c.flags);m.write32(packet+0x2e4,c.tagFlags||0);
 m.write32(pool+0x94,c.count);m.write32(pool+0xe0,c.limit);m.write32(0x04733df0,c.hook||0);cpu.r[3]=pool;cpu.r[4]=packet;
 const used=run(cpu,va(0x3007d4),[va(0x2ff100),va(0x3a2b30),foreignHook]);
 const outcome=cpu.pc===va(0x2ff100)?'destroy_boundary':cpu.pc===foreignHook?'foreign_hook_boundary':'pool_list';
 check(outcome===c.outcome,'Falsche Rueckgabeentscheidung');check(!m.misalignedCount,'Ungerader Rueckgabezugriff');
 check(m.read32(packet+0x20)===0x65001000&&m.read32(packet+0x24)===0x65001080,'Datenbasis/-cursor im untersuchten Pfad veraendert');
 if(outcome==='pool_list'){
  check(cpu.r[3]===pool+((c.flags&1)?0x2c:0x3c)&&cpu.r[4]===packet,'Listenargument');
  check(m.read16(packet+0x1c)===0&&m.read16(packet+0x26c)===0xffff,'Reset der Metadaten');
  check(m.read32(packet+0x130)===0x12345678&&m.read32(packet+0x134)===0x12345678,'Zeitstempelhelper');
  if(c.tagFlags)check([0x25c,0x260,0x264,0x268].every(o=>m.read32(packet+o)===0xffffffff),'Taghelper');
 }else if(outcome==='destroy_boundary')check(cpu.r[3]===pool&&cpu.r[4]===packet,'Destruktionsargument');
 else check(cpu.r[3]===packet&&m.read16(packet+0x1c)===1,'Fremdhook-Grenze');
 decisions.push({...c,outcome,instruction_steps:used,stopped_before_target_instruction:true,reference:m.read16(packet+0x1c),P20:m.read32(packet+0x20)});
}
const dataRelease=[];
for(const selector of [-1,0,1,2]){
 const f=fixture(),{m,cpu}=f,base=selector===-1?0:0x65001000;
 m.write32(packet+0x20,base);m.write32(pool+0x90,10);cpu.r[30]=pool;cpu.r[31]=packet;
 seedVA(m,0x04740a78,context);m.map('synthetic-account-context',context,8,'rw');m.write32(context+4,selector>0?1:0);
 seedVA(m,0x0563e598,100);seedVA(m,0x0563e5d0,selector===1?1:0);seedVA(m,0x0563e714,200);
 seedVA(m,0x04740948,processState);m.map('synthetic-process-state',processState,0xc0,'rw');m.write32(processState+0xb4,300);
 const before=[m.read32(0x0563e598),m.read32(0x0563e714),m.read32(processState+0xb4)];
 const used=run(cpu,va(0x2ff17c),[va(0x2ff1ac),va(0x1dfba44)]);
 check(m.read32(pool+0x90)===9,'Destruktoranzahl');
 if(base){
  check(cpu.pc===va(0x1dfba44)&&cpu.r[3]===base-4,'Datenbasis-Freigabeargument');
  const after=[m.read32(0x0563e598),m.read32(0x0563e714),m.read32(processState+0xb4)];
  check(after.every((v,i)=>v===before[i]+(i===selector?2252:0)),'Allokationszaehlerhelper');
 }else check(cpu.pc===va(0x2ff1ac),'Nullbasis ueberspringt Datenfreigabe');
 check(m.read32(packet+0x20)===base&&!m.misalignedCount,'Basis/Ausrichtung am Freigabepunkt');
 dataRelease.push({synthetic_accounting_branch:selector,packet_data_base:base,free_argument:base?cpu.r[3]:null,instruction_steps:used,actual_free_executed:false});
}
const unlinks=[];
for(const [prev,nxt] of [[0,0],[previous,0],[0,next],[previous,next]]){
 const f=fixture(),{m,cpu}=f;m.write32(packet+0x4bc,prev);m.write32(packet+0x4b8,nxt);
 m.write32(pool+0x110,prev||packet);m.write32(pool+0x114,nxt||packet);
 if(prev)m.write32(prev+0x4b8,packet);if(nxt)m.write32(nxt+0x4bc,packet);cpu.r[30]=pool;cpu.r[31]=packet;
 const used=run(cpu,va(0x2ff1ac),[va(0x1dfba44)]);
 check(cpu.r[3]===packet,'Paket-Freigabeargument');
 check(prev?m.read32(prev+0x4b8)===nxt:m.read32(pool+0x110)===nxt,'Vorheriger Link/Kopf');
 check(nxt?m.read32(nxt+0x4bc)===prev:m.read32(pool+0x114)===prev,'Folgender Link/Ende');
 check(!m.misalignedCount,'Ungerader Unlinkzugriff');
 unlinks.push({previous:prev,next:nxt,instruction_steps:used,free_argument:cpu.r[3],actual_free_executed:false});
}
const result={ok:true,created_utc:new Date().toISOString(),milestone:'3.275-Arbeitsbefund',original_host_sha256:expected,
 original_bytes_exported:false,anchors:[...words].map(([FILE,w])=>({FILE:'0x'+FILE.toString(16),word:w.toString(16).padStart(8,'0')})),
 file_initial_globals:globals,synthetic_debug_switch_VA:0x0563a358,synthetic_debug_switch_value:0,
 live_global_values_measured:false,blocks:Object.fromEntries(Object.entries(blocks).map(([name,[a,b]])=>[name,{FILE_begin:a,FILE_end_exclusive:b,sha256:sha(original.subarray(a,b))}])),
 assertions,ISEL_unit_assertions:iselUnitAssertions,ISEL_unit_cases:iselCases.length+4,ISEL_unit_steps:iselUnitSteps,
 original_PPC_model_steps:steps,decision_cases:decisions,data_release_cases:dataRelease,packet_unlink_cases:unlinks,
 own_ISEL_extension_source_sha256:sha(fs.readFileSync(new URL('./ppc32_isel_3_275.mjs',import.meta.url))),
 integer_engine_sha256:sha(fs.readFileSync(new URL('./ppc32_integer_model.mjs',import.meta.url))),
 model_source_sha256:sha(fs.readFileSync(fileURLToPath(import.meta.url))),
 ISEL_reference:{publisher:'Freescale Semiconductor / NXP',document:'EREF 2.0, Rev0, 09/2011',PDF_page:435,
 url:'https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/mpc5xxx/3777/1/EREFRM.pdf'},
 free_wrapper_FILE:0x1dfba44,free_implementation_call_FILE:0x38031c,
 allocator_free_executed:false,foreign_callback_executed:false,list_enqueue_executed:false,
 hardware_access:false,new_AP_execution:false,independent_review_completed:false,safe_live_copy_proven:false,
 limits:[
 'Eigene sequenzielle Modellengine mit neuer ISEL-Ergaenzung; keine unabhaengige CPU-/IRQ-/Cache-/DMA-Emulation.',
 'Rueckgaberoutine beginnt mit synthetischen Pool-/Paketdaten, Standard-Destruktorzeiger und Dateianfangswerten zweier Globalcallbacks; reale Laufzeitbelegung nicht gemessen.',
 'Der Debugschalter ausserhalb der Dateidaten ist im Modell explizit0; das ist kein Original- oder Livewert.',
 'Rueckgabe endet vor Listenaufruf, Destruktoreinstieg oder fremdem Callback; kein vollstaendiger Funktionsabschluss.',
 'Datenfreigabe- und Unlinkbloecke sind separat nach den vorgelagerten IRQ-/Flags-/Hookpruefungen modelliert; ihre gemeinsame Erreichbarkeit im Livebetrieb ist nicht gemessen.',
 'Die Freigabeargumente P+20-4 und P sind belegt; Speicherverwaltung, Freigabeerfolg und spaetere Wiederverwendung werden nicht ausgefuehrt oder simuliert.',
 'Unveraenderte P+20/P+24 an den untersuchten Grenzen beweisen keine weitere Gueltigkeit des referenzierten Puffers.',
 'Eine nichtnullige globale Callbackadresse wird als Grenze erreicht und nicht ausgefuehrt; ihr Effekt bleibt offen.',
 'Zeit- und Allokationszaehler verwenden synthetische RAM-Zustaende; keine echten IOS-Zaehler oder Funkdaten.',
 ]};
fs.writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,anchors:words.size,assertions,ISEL_unit_assertions:iselUnitAssertions,ISEL_unit_steps:iselUnitSteps,
 original_PPC_model_steps:steps,decisions:decisions.length,data_release_cases:dataRelease.length,unlink_cases:unlinks.length,hardware:false}));
