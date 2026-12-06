/* Getrennte Originalstarts: RAM-Geometrie, Cursor nach unbetretenem MMIO-Read
 * und Statusslot->Frame-Laengenvergleich. Keine MMIO-/DMA-/IRQ-/Leaseausfuehrung. */
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
import{loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256}from'./arm_records_3_304.mjs';import{A32Memory}from'./a32_subset_3_304.mjs';
import{A32Ubfx}from'./a32_ubfx_3_338.mjs';import{ubfxControls}from'./a32_ubfx_controls_3_338.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const STATE=0x2e9cc,RING=0x60000000,FRAME=0x61000000,STACK=0x62000000,SP=STACK+0x100;
const HASHES={prefix:[0x1b110,0x1b188,'81c49866d2a6a1a67ace3224aab9294f4cb1db2e659df823f7d74efd0271299f'],geometry:[0xd1022174,0xd1022198,'9f035857b00ac724298636ce33dc5b0bcc8209334b240371104aa4718bd7e595']};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),bytesSame=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends A32Memory{
 constructor(){super();this.active=false;this.events=[];this.writes=[];}
 event(a,n,v){if(this.active)this.events.push({PC:this.currentPC,a:a>>>0,n,v:v>>>0});}
 read16(a){const v=super.read16(a);this.event(a,2,v);return v;}read32(a){const v=super.read32(a);this.event(a,4,v);return v;}
 write32(a,v){super.write32(a,v);if(this.active)this.writes.push({PC:this.currentPC,a:a>>>0,n:4,v:v>>>0});}
}
export function checkRxStatusSource(file){
 const image=loadOriginalARM(file),controls=ubfxControls();let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(HASHES))check(sha256(image.read(a,z-a))===h,'Bereichshash '+n);
 const addressWords=[0x1b110,0x1b114,0x1b118,0x1b140,0x1b144].map(PC=>({PC,word:image.word(PC)}));
 check(same(addressWords.map(x=>x.word),[0xe3a02a0a,0xe3482000,0xe59213f0,0xe3a0b000,0xe348b002]),'MOV/MOVT-/Read-/Rueckgabewortanker');
 const imm16=w=>((w>>>4)&0xf000)|(w&0xfff),movt=imm16(addressWords[1].word),lower=Number((10n>>20n)|((10n<<(32n-20n))&0xffffffffn));
 const mmioBase=Number((BigInt(movt)<<16n)|BigInt(lower)),mmioRead=mmioBase+(addressWords[2].word&4095),returnWord=Number(BigInt(imm16(addressWords[4].word))<<16n);
 check(lower===0xa000&&movt===0x8000&&mmioBase===0x8000a000&&mmioRead===0x8000a3f0&&returnWord===0x80020000,'Direkte unabhaengige numerische Adresskorrektur');
 const prefixBytes=image.read(0x1b110,0x78),geometryCases=[],cursorCases=[],slotCases=[],refusalCases=[];
 function fixture(){const m=new Trace();m.map('original-prefix',0x1b110,prefixBytes.length,'rx',prefixBytes);m.map('original-geometry',0xd1022174,0x24,'rx',image.read(0xd1022174,0x24));m.map('own-active-stack',STACK,0x200,'rw',Buffer.alloc(0x200,0x6d));const c=new A32Ubfx(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.r[13]=SP;c.r[14]=0x70000000;c.C=true;c.V=true;return{m,c};}
 function run(f,stops){f.m.active=true;try{while(!stops.includes(f.c.pc)){if(f.c.steps>=60)throw Error('Statusprefixbudget');f.c.step();}}finally{f.m.active=false;steps+=f.c.steps;}}
 // Reale RAM-Geometriestores; Start hinter unbetretenen Allokationen,
 // Stopp vor der folgenden MMIO-Adressbildung und allen Peripheriestores.
 for(const ringBase of[RING,0x64000000,0xfffff000]){
  const f=fixture(),{m,c}=f,state=Buffer.alloc(0x100,0x7a),want=Buffer.from(state);m.map('own-state',STATE,state.length,'rw',state);
  const values=[[0x74,ringBase],[0x78,ringBase+0x7f8],[0x84,ringBase+0x800],[0x7c,ringBase]];for(const[o,v]of values)want.writeUInt32LE(v,o);
  c.pc=0xd1022174;c.r[7]=ringBase;run(f,[0xd1022198]);
  check(c.r[4]===ringBase+0x7f8&&c.r[1]===ringBase+0x800&&c.r[7]===ringBase,'Originalgeometrie letzter/exklusiver Slot');
  check(bytesSame(m.readBytes(STATE,state.length),want)&&bytesSame(m.readBytes(STACK,0x200),Buffer.alloc(0x200,0x6d)),'ganze Geometrie-State-/Stackbytes');
  check(same(m.writes,values.map(([o,v],i)=>({PC:[0xd102217c,0xd1022188,0xd1022190,0xd1022194][i],a:STATE+o,n:4,v}))), 'exakte vier urspruengliche Geometriestores');
  check(c.steps===9&&m.events.length===0&&!c.trace.some(t=>t.PC===0xd1022198),'keine Datenreads/MMIO, Originalgrenze unbetreten');
  geometryCases.push({synthetic_ring_base:ringBase,last_slot:ringBase+0x7f8,exclusive_end:ringBase+0x800,nominal_eight_byte_slots:256,steps:c.steps,allocations_and_MMIO_not_executed:true});
 }
 // Der MMIO-Wert ist hier ausschliesslich ein synthetischer Registereingang.
 for(const index of[0,1,255,256,511])for(const consumer of[0,255,256])for(const unrelated of[0,0xf007ffff]){
  const f=fixture(),{m,c}=f,state=Buffer.alloc(0x100,0x7a),stack=Buffer.alloc(0x200,0x6d),raw=((index<<19)|unrelated)>>>0;
  state.writeUInt32LE(RING,0x74);state.writeUInt32LE(RING+consumer*8,0x7c);m.map('own-state',STATE,state.length,'r',state);
  c.pc=0x1b11c;c.r[1]=raw;c.r[3]=STATE;run(f,[0x1b15c,0x1c4e8]);const equalCursor=index===consumer;
  if(!equalCursor)stack.writeUInt32LE(STATE+0x524,SP-STACK+0x10);
  check(c.r[1]===index&&c.r[8]===RING+index*8&&c.r[4]===RING+consumer*8&&c.pc===(equalCursor?0x1c4e8:0x1b15c),'Cursor UBFX/Adressrechnung/Vergleich');
  check(bytesSame(m.readBytes(STACK,stack.length),stack)&&bytesSame(m.readBytes(STATE,state.length),state),'ganzer Cursorstack/State');
  check(equalCursor||c.r[5]===0x8000a000&&c.r[11]===0x80020000&&c.r[10]===STATE,'tatsaechliche MMIO-Basis/Deskriptorkonstante nach Setup');
  check(same(m.events,[{PC:0x1b120,a:STATE+0x74,n:4,v:RING},{PC:0x1b128,a:STATE+0x7c,n:4,v:RING+consumer*8}]),'genau zwei Cursor-RAM-Reads, kein MMIOread');
  check(same(m.writes,equalCursor?[]:[{PC:0x1b158,a:SP+0x10,n:4,v:STATE+0x524}]),'genau ein bedingter Stackstore, keine weiteren Stores');
  check(!c.trace.some(t=>[0x1b118,0x1b15c,0x1c4e8].includes(t.PC)),'synthetischer Post-MMIO-Start und Stopp vor Slotread');
  cursorCases.push({synthetic_MMIO_value:raw,producer_index:index,consumer_index:consumer,producer_pointer:c.r[8],outside_nominal_producer_range:index>=256,outside_nominal_consumer_range:consumer>=256,stop_PC:c.pc,steps:c.steps,actual_MMIO_read:false});
 }
 function slot({index=0,ready=true,descriptorLength=128,frameLength=128,alignment=0,outside=false}={}){
  const f=fixture(),{m,c}=f,slotAddress=RING+index*8,frame=FRAME+alignment,status=((ready?0x100000:0)|(descriptorLength<<4)|0xa0000005)>>>0,b=Buffer.alloc(8),len=Buffer.alloc(2),stack=Buffer.alloc(0x200,0x6d);
  b.writeUInt32LE(status);b.writeUInt32LE(frame,4);len.writeUInt16LE(frameLength);m.map('own-statusslot',slotAddress,8,'r',b);m.map('own-exact-frame-length',frame+0x60,2,'r',len);
  c.pc=0x1b15c;c.r[4]=slotAddress;c.r[5]=0x8000a000;run(f,[0x1c610,0x1c524,0x1c4f8]);
  const stop=!ready?0x1c610:descriptorLength!==frameLength||descriptorLength>0x2000?0x1c524:0x1c4f8;
  const reads=[{PC:0x1b15c,a:slotAddress,n:4,v:status}];if(ready)reads.push({PC:0x1b16c,a:slotAddress+4,n:4,v:frame},{PC:0x1b170,a:frame+0x60,n:2,v:frameLength});
  check(c.pc===stop&&(!ready||c.r[2]===descriptorLength&&c.r[6]===frame),'Status->Framepointer/Laenge und echte Stopbedingung');
  check(same(m.events,reads),'exakte Readfolge nur Statusslot/+4/Frame60');
  check(bytesSame(m.readBytes(slotAddress,8),b)&&bytesSame(m.readBytes(frame+0x60,2),len)&&bytesSame(m.readBytes(STACK,stack.length),stack),'alle Quell-/Stackbytes erhalten');
  check(c.r[13]===SP&&c.r[14]===0x70000000&&!c.trace.some(t=>[0x1c610,0x1c524,0x1c4f8].includes(t.PC)),'Callerframe und unbetretene Nachfolger');
  check(!m.regions.some(r=>r.base<=frame+0x54&&r.end>frame+0x54||r.base<=frame+0x80&&r.end>frame+0x80||r.base<=0x8000a600&&r.end>0x8000a600),'Frame54/Body/MMIO ungemappt');
  check(m.writes.length===0,'keine Slot-/Frame-/Stackstores im Statusreader');
  slotCases.push({slot_index:index,outside_nominal_slot_control:outside,ready,descriptor_length:descriptorLength,frame_length:frameLength,frame_pointer:frame,stop_PC:c.pc,steps:c.steps,only_two_frame_bytes_mapped:true,original_validity_or_live_lease_proven:false});
 }
 for(const index of[0,255])for(const ready of[false,true])for(const descriptorLength of[0,1,8192,8193,65535])for(const match of[false,true])for(const alignment of[0,2])slot({index,ready,descriptorLength,frameLength:match?descriptorLength:(descriptorLength+1)&65535,alignment});
 for(const index of[256,511])slot({index,outside:true});
 for(const pointer of[0,FRAME+1]){
  const f=fixture(),{m,c}=f,b=Buffer.alloc(8);b.writeUInt32LE(0x100800);b.writeUInt32LE(pointer,4);m.map('own-statusslot',RING,8,'r',b);c.pc=0x1b15c;c.r[4]=RING;
  let error;try{run(f,[0x1c4f8,0x1c524,0x1c610]);}catch(e){error=e;}
  check(!!error&&/Unmapped\/forbidden r2|Unaligned r2/.test(error.message)&&c.pc===0x1b170,'fehlender/ungerader Frame60-Read stoppt im Modell');
  check(c.r[6]===pointer&&c.r[2]===128&&bytesSame(m.readBytes(RING,8),b),'vorangegangene echte Registerreads bleiben, Slot unveraendert');
  check(m.writes.length===0,'auch bei Readabweisung keine RAMstores');
  refusalCases.push({frame_pointer:pointer,error:error.message,stop_PC:c.pc,steps:c.steps,model_refusal_not_original_frame_rejection:true});
 }
 check(geometryCases.length===3&&cursorCases.length===30&&slotCases.length===82&&refusalCases.length===2,'Fester Statussourceumfang');
 check(sha256(fs.readFileSync(file))===ORIGINAL_ARM_RECORD_SHA256,'Originalstream erhalten');
 if(assertions!==696||steps!==965||controls.cases!==6975||controls.assertions!==20146)throw Error('Gebundener Statussource-/ISAumfang abweichend');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_rx_status_source_3_338.mjs','src/analysis/a32_ubfx_3_338.mjs','src/analysis/a32_ubfx_controls_3_338.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/ppc32_integer_model.mjs'];
 return{ok:true,work_milestone:'3.338',created_utc:new Date().toISOString(),original_ARM_sha256:ORIGINAL_ARM_RECORD_SHA256,record_validation:image.summary,controls,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:HASHES,address_correction:{original_instruction_words:addressWords,lower_immediate:lower,MOVT_immediate:movt,actual_MMIO_base:mmioBase,actual_cursor_read_address:mmioRead,previous_own_wrong_address:0xa00003f0,descriptor_return_word:returnWord,
   preserved_337_doc:'evidence/rx-status-route-doc-before-address-correction.3.338.md.snapshot',preserved_337_doc_sha256:sha256(fs.readFileSync(path.join(root,'evidence/rx-status-route-doc-before-address-correction.3.338.md.snapshot'))),
   independent_root_dynamic_check:'Root fuehrte Original1B110+1B114 mit A32RegisterHalfword aus: r2=8000A000; Read1B118 stoppt Unmapped/forbidden r4 at0x8000a3f0. Private eigeneProbe private/work/probe_rx_address338.mjs; keine Hardware.'},
  geometry_cases:geometryCases,cursor_cases:cursorCases,slot_cases:slotCases,refusal_cases:refusalCases,assertions,original_steps:steps,hardware_access:false,network_access:false,
  limits:['Getrennte StartsD1022174/1B11C/1B15C; Allokationsergebnis/Ringbasis, MMIO-Wert nachRead1B118 beziehungsweise RAMslot/r4 sind eigene Eingaben. Keine durchgehende MMIO-/Producer-/DMAkette.',
   'UBFX1B11C extrahiert9Bit19..27, ergibt0..511 undRingBase+8*Index. Die statische Geometrie beschreibt256Slots; der Prefix hat keinen Index<256-Guard. Gemaess eigener Callerwerte ausserhalb liegende Faelle sind nur numerische Modellkontrollen.',
   'Status r2 stammt bei1B15C aus RAM[Slot], ReadyMaske100000. UBFX1B168 extrahiert16Bit4..19; Framepointer kommt ausRAM[Slot+4], LE16Frame60 wird mit Statuslaenge und2000 verglichen.',
   'Erfolg stoppt vor1C4F8 und dessen MMIOread8000A600. Mismatch/>2000 stoppt vor1C524, nicht als komplette Originalframeabweisung. Nichtready stoppt vor1C610.',
   'Nur zwei Framebytes bei+60 gemappt. Keine Frame54-Flag80-Producerherkunft, Header-/Body-/FCS-/RawMAC-/MPDU-/Vollkopie- oder Live-Leasevalidierung.',
   'Fehlende oder ungerade Frame60-Reads sind Modellabweisungen; vorherige Registerreads bleiben. Keine IRQ-/Cache-/DMA-/Peripherie-/TXsafe-/RFausfuehrung und alte Engines bytegleich.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkRxStatusSource(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cursor_cases:r.cursor_cases.length,slot_cases:r.slot_cases.length,refusal_cases:r.refusal_cases.length,assertions:r.assertions,controls:r.controls,steps:r.original_steps,hardware:false}));
}
