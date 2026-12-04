/* Originale Ring-RAM-Stores mit ausdruecklich getrennten Post-MMIO-Starts.
 * Keine Allokation, Peripherie, DMA, Framekopie oder durchgehende HW-Schleife. */
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
import{loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256}from'./arm_records_3_304.mjs';import{A32Memory}from'./a32_subset_3_304.mjs';
import{A32RingStore}from'./a32_ring_store_3_339.mjs';import{ringStoreControls}from'./a32_ring_store_controls_3_339.mjs';
import{A32DivideOps}from'./a32_divide_ops_3_326.mjs';import{A32WithRSB}from'./a32_rsb_3_305.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const STATE=0x2e9cc,TABLE=0x2b734,STACK=0x62000000,SP=STACK+0x100,MMIO=0x8000a390,START=0xd10221b4;
const RANGES={loop:[START,0xd1022220,'1151a9c081774312c31e6c5a3653cbba6cbb2a63fdc8c5e21c27e3fc1f225a48'],
 records:[0x2b784,0x2b7ac,'3d7b4bd40897891665aea2bf471a0ce645664d9edc8bc65e3d3d3c829729d21d'],
 allocation_request:[0xd10220b0,0xd102211c,'d3ddc6397592f35c6c83b56a54a189e62291c4c06dc4e4a5108ed1ba1c47ab85']};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),bytesSame=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends A32Memory{
 constructor(){super();this.active=false;this.writes=[];this.reads=[];}
 write32(a,v){super.write32(a,v);if(this.active)this.writes.push({PC:this.currentPC,a:a>>>0,n:4,v:v>>>0});}
 read32(a){const v=super.read32(a);if(this.active)this.reads.push({PC:this.currentPC,a:a>>>0,n:4,v});return v;}
}
// Nur Wiederverwendung bestehender RSB-/MUL-Semantik fuer diesen Originalprefix.
class AllocationPrefix extends A32DivideOps{step(){if(this.memory.fetch32(this.pc)===0xe2613000)return A32WithRSB.prototype.step.call(this);return super.step();}}
export function checkRxRingInit(file){
 const image=loadOriginalARM(file),controls=ringStoreControls();let assertions=0,totalSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(image.read(a,z-a))===h,'Originalhash '+n);
 const ringRecord=Array.from({length:5},(_,i)=>image.word(0x2b784+4*i)),frameRecord=Array.from({length:5},(_,i)=>image.word(0x2b798+4*i));
 check(same(ringRecord,[STATE+0xa0,0,8,0x101,8])&&same(frameRecord,[STATE+0x9c,1,0x200000,1,0x20]),'Zwei Originalrecords fuer Ring und Framepool');
 check(image.word(0xd10221d8)===0xe4830008,'Exakt benoetigter Postindexstore');
 const allocationCases=[],chains=[],extraCases=[];
 function memory(){const m=new Trace();for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,a,z-a,n==='records'?'r':'rx',image.read(a,z-a));m.map('own-stack',STACK,0x200,'rw',Buffer.alloc(0x200,0x6d));return m;}
 function cpu(m,pc,Class=A32RingStore){const c=new Class(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.pc=pc;c.r[13]=SP;c.r[14]=0x70000000;c.C=true;c.V=true;return c;}
 function run(c,stops){const before=c.steps,m=c.memory;m.active=true;try{while(!stops.includes(c.pc)){if(c.steps-before>=80)throw Error('Ringsegmentbudget');c.step();}}finally{m.active=false;totalSteps+=c.steps-before;}return c.steps-before;}
 // Keine Rueckkehr aus einem Allocator wird ausgefuehrt oder erfunden.
 for(const[index,record,stop]of[[4,ringRecord,0x32f4],[5,frameRecord,0x3270]]){
  const m=memory(),c=cpu(m,0xd10220b0,AllocationPrefix);c.r[4]=index;c.r[6]=TABLE;run(c,[0x32f4,0x3270]);
  const requested=Number(((BigInt(record[2])+BigInt(record[4])-1n)&(-BigInt(record[4])))*BigInt(record[3]));
  check(c.pc===stop&&c.r[0]===requested&&c.r[1]===record[4]&&c.r[10]===record[0],'echte Allokatorargumente/Tabellenziel und Calleegrenze');
  check(c.r[14]===(stop===0x32f4?0xd10220fc:0xd1022118)&&!c.trace.some(t=>t.PC===stop),'echter BLX-Link und Callee unbetreten');
  check(same(m.reads.map(({a,v})=>({a,v})),record.map((v,i)=>({a:TABLE+index*20+4*i,v})))&&m.writes.length===0,'genau fuenf Tabellenreads, keine Allokationsresultatstores');
  check(bytesSame(m.readBytes(STACK,0x200),Buffer.alloc(0x200,0x6d)),'Allokationsrequest laesst ganzen Stack erhalten');
  allocationCases.push({record_index:index,record,requested_bytes:requested,requested_alignment:c.r[1],output_pointer_slot:c.r[10],original_callee:stop,steps:c.steps,allocation_executed:false});
 }
 function setup(ringBase,frameBase){const m=memory(),ring=Buffer.alloc(0x828,0xa5),state=Buffer.alloc(0x100,0x7a);m.map('own-257-slot-ring-with-guards',ringBase-16,ring.length,'rw',ring);m.map('own-state',STATE,state.length,'rw',state);return{m,ring,state,ringBase,frameBase};}
 function prefixBoundary(c){run(c,[0xd10221e0]);if(!c.condition(9))run(c,[0xd10221ec]);return c.pc;}
 function postMMIO(c,iteration,hi=false){const n=cpu(c.memory,0xd10221fc);n.r.set(c.r);[n.N,n.Z,n.C,n.V]=[c.N,c.Z,c.C,c.V];n.r[5]=(0xface0000+iteration)>>>0;if(hi)n.r[3]=0xface1234;return n;}
 for(const[ringBase,frameBase]of[[0x60000000,0x64000000],[0x60010000,0x66000000]]){
  const f=setup(ringBase,frameBase),{m,ring,state}=f,wantRing=Buffer.from(ring),wantState=Buffer.from(state),expectedWrites=[],iterations=[];
  let c=cpu(m,START),contexts=1;c.r[7]=ringBase;c.r[2]=frameBase;c.r[4]=ringBase+0x7f8;c.r[1]=0;prefixBoundary(c);
  while(true){
   const i=iterations.length;if(i>=300)throw Error('Bedingte Ringiterationsgrenze');
   wantRing.writeUInt32LE(frameBase+i*0x2000,16+i*8+4);wantRing.writeUInt32LE(0x80020000,16+i*8);
   expectedWrites.push({PC:0xd10221d4,a:ringBase+i*8+4,n:4,v:frameBase+i*0x2000},{PC:0xd10221d8,a:ringBase+i*8,n:4,v:0x80020000});
   check(c.pc===0xd10221e0&&c.condition(9)&&!c.condition(8),'nominale erste MMIOgrenze und LS/HI aus OriginalCMP');
   check(c.r[3]===ringBase+(i+1)*8&&c.r[2]===frameBase+i*0x2000&&c.r[12]===frameBase+0x1fe000,'tatsaechliche Slotwritebacks/Framecursor/Limit');
   check(bytesSame(m.readBytes(ringBase-16,ring.length),wantRing)&&bytesSame(m.readBytes(STATE,state.length),state),'ganzer kumulativer Ring/State vor MMIO');
   check(same(m.writes,expectedWrites)&&m.reads.length===0,'genaue kumulative Originalstorefolge, null Datenreads');
   check(c.r[13]===SP&&c.r[14]===0x70000000&&bytesSame(m.readBytes(STACK,0x200),Buffer.alloc(0x200,0x6d)),'aktiver Stack/LR erhalten');
   const beforePointer=c.r[2],afterSlot=c.r[3],post=postMMIO(c,i);contexts++;run(post,[0xd10221d4,0xd1022220]);
   const last=post.pc===0xd1022220;
   check(last?post.Z&&beforePointer+0x2000===c.r[12]:!post.Z&&post.r[2]===beforePointer+0x2000&&post.r[3]===afterSlot,'Originalincrement/CMP-Gleichheit und echte BNE-Rueckkante');
   check(!post.trace.some(t=>t.PC>=0xd10221e0&&t.PC<0xd10221fc),'eigener Post-MMIO-Start ohne MMIO-PC-Skip im CPU-Trace');
   iterations.push({frame_index:i,frame_pointer:beforePointer,slot_address:ringBase+i*8,slot_pointer_after_store:afterSlot,
    stop_before_MMIO:0xd10221e0,post_MMIO_stop:post.pc,last_by_original_equality:last,MMIO_gap_executed:false});
   if(last){
    wantState.writeUInt32LE(afterSlot,0x80);wantRing.writeUInt32LE(0x60000000,16+0x800);
    expectedWrites.push({PC:0xd1022214,a:STATE+0x80,n:4,v:afterSlot},{PC:0xd102221c,a:ringBase+0x800,n:4,v:0x60000000});c=post;break;
   }
   c=post;prefixBoundary(c);
  }
  check(iterations.length===255&&contexts===256,'Anzahl folgt Originalincrement/CMP/BNE, nicht Hostfor255');
  check(bytesSame(m.readBytes(ringBase-16,ring.length),wantRing)&&bytesSame(m.readBytes(STATE,state.length),wantState),'ganzer finaler Ring/State einschliesslich Guards und Sentinelrest');
  check(same(m.writes,expectedWrites)&&m.writes.length===512&&m.reads.length===0,'510 Slotstores plus Statecursor und ein Sentinelwort');
  check(bytesSame(m.readBytes(ringBase+0x7f8,8),Buffer.alloc(8,0xa5))&&m.read32(ringBase+0x800)===0x60000000&&m.read32(ringBase+0x804)===0xa5a5a5a5,'Slot255 unbeschrieben; nur erstes Wort des257.Sentinelrecords geschrieben');
  check(c.r[2]===STATE&&c.r[3]===0x60000000&&c.pc===0xd1022220&&!c.trace.some(t=>t.PC===0xd1022220),'echte Abschlussstores, Stopp vor folgender MMIOadressbildung');
  check(!m.regions.some(r=>r.base<frameBase+0x200000&&frameBase<r.end||r.base<=MMIO&&r.end>MMIO),'Framepool und Peripherie ungemappt');
  chains.push({ring_base:ringBase,own_ring_capacity:0x808,nominal_slots:256,sentinel_record_index:256,frame_pool_base:frameBase,requested_frame_pool_bytes:0x200000,
   prepared_frame_addresses:iterations.length,first_frame_pointer:iterations[0].frame_pointer,last_frame_pointer:iterations.at(-1).frame_pointer,
   unreferenced_final_nominal_frame:frameBase+0x1fe000,final_state80:ringBase+0x7f8,sentinel_word:0x60000000,sentinel_word4_untouched:true,
   CPU_contexts:contexts,separate_post_MMIO_starts:contexts-1,continuous_single_CPU_loop:false,unexecuted_MMIO_gaps:iterations.length,
   Original_RAM_stores:m.writes.length,iterations,host_RAM_writes_after_initialization:0,allocation_or_frame54_or_live_lease_proven:false});
 }
 // Nicht durch die nominale vorige BNE erreichter Extra-Slot: reine Kontrolle.
 {
  const ringBase=0x60000000,frameBase=0x64000000,f=setup(ringBase,frameBase),{m,ring}=f,c=cpu(m,0xd10221d4);
  c.r[0]=0x80020000;c.r[1]=0x8000a000;c.r[2]=frameBase+0x1fe000;c.r[3]=ringBase+0x7f8;c.r[4]=ringBase+0x7f8;c.r[6]=ringBase;c.r[7]=ringBase;c.r[12]=frameBase+0x1fe000;prefixBoundary(c);
  check(c.pc===0xd10221ec&&c.condition(8)&&c.r[3]===ringBase+0x800,'Extra-Slot nimmt echte HI-MMIOreadgrenze');
  check(c.trace.filter(t=>[0xd10221e0,0xd10221e4,0xd10221e8].includes(t.PC)).every(t=>t.executed===false),'vorherige LS-MMIOinstruktionen tatsaechlich uebersprungen');
  const post=postMMIO(c,255,true);run(post,[0xd10221d4,0xd1022220]);
  check(post.pc===0xd10221d4&&post.r[3]===ringBase&&post.r[2]===frameBase+0x200000,'HI stellt Slotcursor wieder her; Gleichheitsende bei korrumpiertem Einstieg verfehlt');
  const want=Buffer.from(ring);want.writeUInt32LE(0x80020000,16+0x7f8);want.writeUInt32LE(frameBase+0x1fe000,16+0x7fc);
  check(bytesSame(m.readBytes(ringBase-16,ring.length),want)&&m.writes.length===2&&m.reads.length===0,'nur zwei Extra-Slotstores, kein Sentinel oder MMIOread');
  extraCases.push({synthetic_slot_index:255,entry_frame_pointer_equals_nominal_limit:true,first_MMIO_boundary:c.pc,post_MMIO_stop:post.pc,next_frame_pointer:post.r[2],slot_cursor_restored:post.r[3],not_reachable_by_nominal_previous_BNE:true,original_live_bug_claim:false});
 }
 check(chains.length===2&&allocationCases.length===2&&extraCases.length===1,'Fester Ringinitialisierungsumfang');check(sha256(fs.readFileSync(file))===ORIGINAL_ARM_RECORD_SHA256,'Originalstream erhalten');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_rx_ring_init_3_339.mjs','src/analysis/a32_ring_store_3_339.mjs','src/analysis/a32_ring_store_controls_3_339.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/a32_divide_ops_3_326.mjs','src/analysis/a32_apply_ops_3_321.mjs','src/analysis/a32_rsb_3_305.mjs','src/analysis/ppc32_integer_model.mjs'];
 const preserved338={'src/analysis/check_rx_status_source_3_338.mjs':'b4d5fb489868c63d8240e9cc97dae8e948e4a41fc3258fbad6430cb68c624183',
  'src/analysis/a32_ubfx_3_338.mjs':'07a69ca5e3abc3efe90b320c7d1b246793cd761d1ecbc28a8127c509ae20d2c9',
  'src/analysis/a32_ubfx_controls_3_338.mjs':'d74f4b794bfc55f96289abd98b75dd7556a11aa33043236a567cc7942c6bd844',
  'evidence/rx-status-source-final.3.338.json':'bc201d4335f0c49f40ff1936383c974f48a16c336f158329c3827a86aa910e1f',
  'evidence/rx-address-correction.3.338.json':'0281ea6a0e775a9c5a20613358ea529c54020e14306fb8a3233a26c11453f22c',
  'docs/RX-STATUS-SOURCE-3.338.md':'097d03cd35467f4af554042e1f480004169c13bc07c3e1319efd5011aed140c6'};
 for(const[p,h]of Object.entries(preserved338))check(sha256(fs.readFileSync(path.join(root,p)))===h,'338-Datei erhalten '+p);
 if(assertions!==3607||totalSteps!==3646||controls.cases!==270||controls.assertions!==787)throw Error('Gebundener Ringinitialisierungsumfang abweichend');
 return{ok:true,work_milestone:'3.339',created_utc:new Date().toISOString(),original_ARM_sha256:ORIGINAL_ARM_RECORD_SHA256,record_validation:image.summary,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),preserved_338_sha256:preserved338,ranges:RANGES,controls,allocation_request_cases:allocationCases,
  conditional_RAM_chains:chains,extra_slot_controls:extraCases,assertions,original_steps:totalSteps,hardware_access:false,network_access:false,
  limits:['Allokationsrequestprefixe bis32F4/3270 laufen echt; Callees und Rueckgaben bleiben unbetreten. Die eigenen Ring-/Framebasen und RAMkapazitaeten sind separate Postallocatorvorgaben.',
   'Originalslotstores enden vorMMIOread21E0/21EC an8000A390. Jeder Nachlauf beginnt in frischem eigenem CPU-Kontext bei21FC; vorherige MMIOausfuehrung und Rueckkehr werden nicht behauptet.',
   'Gleicher eigener Ring-RAM und nur Originalstores ueber die bedingten Segmente. Uebergebene benoetigte Register/Flags sind eigene Post-MMIO-Vorgaben; toteR5-Werte synthetisch variiert. Keine durchgehende CPU-/MMIO-/Hardwareloop.',
   '255 vorbereiteteFrameadressen entstehen aus ausgefuehrtem Increment/CMP/BNE unter diesen Vorgaben. 256.Slot bleibt unbeschrieben; einziges Sentinelwort liegt beiR+800 im257.Record. Keine reale DMApublikation oder urspruenglich nullige Leerslotbytes angenommen.',
   'Ein Extra-Slot ist explizit korrumpierter Einstieg jenseits des nominalen vorherigen Gleichheitsendes, kein gueltiger Livezustand oder Originalfehlernachweis.',
   'Framepool komplett ungemappt, kein Frame54-/Flag80-Writer oder Payloadread. Allokations-/Backing-/Cache-/DMA-/IRQ-/TXsafe-/RF-/FCS-/MPDU-/Live-Leasegrenzen bleiben offen. Alte338Dateien und Engines unveraendert.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkRxRingInit(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,allocation_requests:r.allocation_request_cases.length,conditional_RAM_chains:r.conditional_RAM_chains.length,extra_controls:r.extra_slot_controls.length,assertions:r.assertions,steps:r.original_steps,controls:r.controls,hardware:false}));
}
