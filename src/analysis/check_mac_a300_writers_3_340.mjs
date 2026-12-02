/* Hashgebundene A300-Writer-Präfixe und getrennte synthetische Postreadstarts.
 * Kein MMIO-Wert, Hardwarezugriff oder vollständiger TX-/RX-Vertrag. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),IO=0x8000a300,BASE=0x8000a000,BIT29=0x20000000;
const RANGES={guard_field_source:[0xd10041e8,0xd10041f4,'8e9c2fbeb852a788fec47cf0dea7476a3bf1050dd39f93b251906a8ecd50235f'],
 fixed_default:[0x1ac68,0x1ac80,'e0447ef92d90a0cc41932cdc4cc09adb9a396447285ff39c22ee1aac5953989b'],
 bit3_gate:[0xd10086e4,0xd1008704,'a5c1b82cdc16fddc0bb9544befd44e0ab0e544ab166f008b8c4dbe685a69fb3c'],
 conditional_default:[0xd1004424,0xd1004450,'4e9b748c0e92a8ccfc5e267fc5470f4bdb843dfde6d7da0eb3dde735316189a7'],
 init_OR:[0xd1008958,0xd1008964,'1d5c60adf7e173fae5be093208b3219da69d0567d17ca8f6d2e8e47b10d343e0'],
 init_clear:[0xd1008968,0xd1008970,'3ab737c135cf59c8f89999ee1b01d87ab5f4e53bf5e65e2686fa87a6a07965de'],
 mode_OR:[0x1acec,0x1acf4,'abc49eb7a7c126d01711f0e2c1729da7c248462195f8c4c1297bed653917a7d8'],
 mode_clear:[0x1ad54,0x1ad5c,'8a52c9bed6d71caf6c0743b12b3ee07049eace70fac015a4f52ff406cf66e59b'],
 tables:[0x2c814,0x2c88c,'10f0784d8585265cdfc81fadcc0a2d42e178b2d1af6a1247a4c423a7e5be47f8']};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),bit29=w=>!!(w&BIT29),flags=c=>[c.N,c.Z,c.C,c.V];
export function checkMacA300Writers(file){
 const original=loadOriginalARM(file);let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(original.read(a,z-a))===h,'Originalbereich '+n);
 const anchors=[[0xd10041e8,0xe30135f8],[0xd10041ec,0xe34d3103],[0xd10041f0,0xe5936264],
  [0xd1004424,0xe3160004],[0xd1004434,0xe5933300],[0xd1004438,0xe3130008],
  [0xd1004444,0x13012b6e],[0xd1004448,0x134c2022],[0xd100444c,0x15832300],
  [0xd10086f0,0xe5932300],[0xd10086f4,0x13822008],[0xd10086f8,0x03c22008],[0xd10086fc,0xe5832300],
  [0xd1008958,0xe3833d99],[0xd100895c,0xe383310a],[0xd1008968,0xe3c33502]];
 for(const[p,w]of anchors)check(original.word(p)===w,'Originalanker '+p.toString(16));
 function fixture(){const m=new A32Memory();for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,a,z-a,n==='tables'?'r':'rx',original.read(a,z-a));
  const c=new A32Subset(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;c.r[13]=0x60000100;c.r[14]=0x70000000;c.N=true;c.C=true;c.V=true;return{m,c};}
 function run(c,stops){while(!stops.includes(c.pc)){if(c.steps>=16)throw Error('Writerbudget');c.step();}steps+=c.steps;}
 function ioRefusal(m,c,kind){const before={r:Array.from(c.r),pc:c.pc,steps:c.steps,flags:flags(c)},tables=m.readBytes(0x2c814,0x78);let error=null;
  try{c.step();}catch(e){error=e.message;}check(error===`Unmapped/forbidden ${kind}4 at 0x8000a300`,'I/O genau an A300 blockiert');
  check(same(before,{r:Array.from(c.r),pc:c.pc,steps:c.steps,flags:flags(c)})&&Buffer.from(m.readBytes(0x2c814,0x78)).equals(Buffer.from(tables)),'fehlgeschlagener I/O ohne Register-/Tabellenaenderung');
  check(!m.regions.some(r=>r.base<=IO&&r.end>IO),'A300 niemals als Daten-RAM gemappt');}
 const rows=[],inputWords=[0,8,0x20000000,0x20000008,0x40000000,0x80000000,0xe0223bff,0xc0223bff,0xffffffff];
 // Vollständiger reiner Adress-/Wertpräfix, vor seinem einzigen STR.
 {const{m,c}=fixture();c.pc=0x1ac68;run(c,[0x1ac78]);check(c.steps===4&&c.r[3]===BASE&&c.r[2]===0xc0221b66,'fester Defaultoperand');ioRefusal(m,c,'w');
  rows.push({kind:'fixed-default-prefix',entry:0x1ac68,stop_PC:c.pc,address:IO,operand:c.r[2],bit29:false,steps:c.steps});}
 // Reales CMP/Adresspräfix bis vor MMIO-LDR; dessen Rückgabewert fehlt.
 for(const enable of[0,1,0x80000000]){
  const{m,c}=fixture();c.pc=0xd10086e4;c.r[0]=enable;run(c,[0xd10086f0]);check(c.steps===3&&c.r[3]===BASE&&c.Z===(enable===0),'Bit3-Gate vor erstem MMIOread');ioRefusal(m,c,'r');
  rows.push({kind:'bit3-gate-read-prefix',synthetic_enable:enable,entry:0xd10086e4,stop_PC:c.pc,address:IO,steps:c.steps});
  for(const word of inputWords){const f=fixture(),d=f.c;d.pc=0xd10086f4;d.r[2]=word;d.r[3]=BASE;[d.N,d.Z,d.C,d.V]=flags(c);const preservedFlags=flags(d);
   run(d,[0xd10086fc]);const want=enable?(word|8)>>>0:(word&0xfffffff7)>>>0;
   check(d.steps===2&&d.r[2]===want&&d.r[3]===BASE&&same(flags(d),preservedFlags),'getrennter Postreadstart aendert genau Bit3');
   check(bit29(d.r[2])===bit29(word),'Bit3-Gate erhaelt Bit29');ioRefusal(f.m,d,'w');
   rows.push({kind:'separate-bit3-gate-postread',synthetic_enable:enable,synthetic_read_word:word,entry:0xd10086f4,stop_PC:d.pc,address:IO,operand:d.r[2],bit29_preserved:true,steps:d.steps});
  }
 }
 // Eigener r6-Eingang; vorgeschaltete größere Routine bleibt unbetreten.
 for(const gate of[0,2,4,6,0xffffffff]){const{m,c}=fixture();c.pc=0xd1004424;c.r[6]=gate;run(c,[0xd1004434,0xd1004554]);const active=!!(gate&4);
  check(c.pc===(active?0xd1004434:0xd1004554)&&c.steps===(active?4:2)&&c.r[6]===gate,'r6&4 vor bedingtem Defaultread');if(active){check(c.r[3]===BASE,'Defaultreadadresse');ioRefusal(m,c,'r');}
  rows.push({kind:'conditional-default-read-prefix',synthetic_r6:gate,guard4:active,entry:0xd1004424,stop_PC:c.pc,address:active?IO:null,steps:c.steps});}
 for(const word of inputWords){const{m,c}=fixture();c.pc=0xd1004438;c.r[3]=word;run(c,[0xd100444c]);
  if(!c.condition(original.word(c.pc)>>>28)){c.step();steps++;}const active=!!(word&8);
  check(c.pc===(active?0xd100444c:0xd1004450)&&c.steps===(active?5:6),'bedingter Defaultstore nur bei synthetischem Bit3');
  check(!active||c.r[3]===BASE&&c.r[2]===0xc0221b6e&&!bit29(c.r[2]),'bedingter Defaultoperand loescht Bit29');if(active)ioRefusal(m,c,'w');
  rows.push({kind:'separate-conditional-default-postread',synthetic_read_word:word,entry:0xd1004438,stop_PC:c.pc,address:active?IO:null,operand:active?c.r[2]:null,bit29_in_input:bit29(word),bit29_after_operand:active?false:null,steps:c.steps});}
 // Vier weitere RMW-Numerikpräfixe beginnen jeweils hinter einem unbetretenen
 // ursprünglichen MMIOread; ihre Registereingänge sind ausdrücklich synthetisch.
 for(const[kind,entry,stop,reg,baseReg,op]of[
  ['init-OR',0xd1008958,0xd1008960,3,4,w=>(w|0x80002642)>>>0],
  ['init-clear23',0xd1008968,0xd100896c,3,4,w=>(w&0xff7fffff)>>>0],
  ['mode-OR20-22',0x1acec,0x1acf0,2,3,w=>(w|0x00500000)>>>0],
  ['mode-clear20-22',0x1ad54,0x1ad58,2,3,w=>(w&0xffafffff)>>>0]])for(const word of inputWords){const{m,c}=fixture();c.pc=entry;c.r[reg]=word;c.r[baseReg]=BASE;const f=flags(c);run(c,[stop]);
   check(c.r[reg]===op(word)&&c.r[baseReg]===BASE&&same(flags(c),f),'urspruenglicher RMW-Numerikoperand '+kind);
   check(bit29(c.r[reg])===bit29(word),'weiterer Writer erhaelt Bit29 '+kind);ioRefusal(m,c,'w');
   rows.push({kind:'separate-'+kind+'-postread',synthetic_read_word:word,entry,stop_PC:c.pc,address:IO,operand:c.r[reg],bit29_preserved:true,steps:c.steps});
 }
 const tableRows=[0x2c814,0x2c82c,0x2c844,0x2c85c,0x2c874].map((a,i)=>{const target=original.word(a+16),value=original.word(a+20),want=[0xc0221b6e,0xc0221b6e,0xc0721b6e,0xe0223bff,0xc0223bff][i];
  check(target===IO&&value===want,'fuenf statische A300-Tabellenoperanden');return{table:a,address:target,value,bit29:bit29(value),executed:false};});
 check(tableRows.filter(r=>r.bit29).length===1,'nur Sniffer-Zusatztabelle mit Bit29 in diesen fuenf Tabellen');
 const sourceFiles=['src/analysis/check_mac_a300_writers_3_340.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs',
  'evidence/mac-a300-writers-initial-source.3.340.txt','evidence/mac-a300-writers-correction.3.340.json'];
 return{ok:true,work_milestone:'3.340',component:'bounded original A300 writer/guard numerics, no bit29 hardware semantics',created_utc:new Date().toISOString(),original_ARM_SHA256:ORIGINAL_ARM_RECORD_SHA256,
  ranges:RANGES,anchors,source_sha256:Object.fromEntries(sourceFiles.map(f=>[f,sha256(fs.readFileSync(path.join(ROOT,f)))])),counts:{cases:rows.length,assertions,original_steps:steps},cases:rows,static_table_operands:tableRows,
  static_guard_origin:{entry:0xd10041dc,field:0xd103185c,base:0xd10315f8,offset:0x264,register:6,source_executed:false,earlier_timer_and_helper_paths_not_executed:true},
  limits:['Every prefix and postread suffix is a distinct CPU entry. Synthetic read words are input registers after an IO instruction that is not executed; no MMIO response or callee return is supplied.',
   'Postread conditional flags for the Bit3 gate come from its actual CMP-only prefix. This does not execute the intervening MMIOread or join the two into a continuous run.',
   'Every IO target remains unmapped. Explicit attempts fail before any read/write completes. Larger caller initialization, CPSR/IRQ, live state and ordering are not modeled.',
   'This is a named finite writer inventory, not a whole-firmware alias or reachability proof. An original constant writer can numerically clear Bit29; its live scheduling remains open.',
   'Bit3,20,22,23,29 numeric transformations do not establish register semantics or RX-on/TX-off. No ACK/CTS/Beacon/Probe/host-TX/5900MHz/10MHz/physical clock claim.',
   'No hardware, COM15, private access, firmware, restart, RF, network, push, or edits to frozen338/339 files.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out='-']=process.argv.slice(2);if(!file)throw Error('Usage: node check_mac_a300_writers_3_340.mjs ARM-records [new-project-evidence|-]');const r=checkMacA300Writers(file),json=JSON.stringify(r,null,2)+'\n';
 if(out==='-')process.stdout.write(json);else{const dest=path.resolve(out),rel=path.relative(ROOT,dest);if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Beleg muss neu im Projekt liegen');
  fs.writeFileSync(dest,json,{flag:'wx'});process.stdout.write(JSON.stringify({ok:true,counts:r.counts,out:rel,sha256:sha256(Buffer.from(json))})+'\n');}
}
