/* Getrennte, hashgebundene Originalfragmente. Alle I/O-Instruktionen bleiben
 * unbetreten; kein Gesamt-TX-off-Vertrag und keine durchgehende Host/ARM-Kette. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {loadOriginalARM,ORIGINAL_ARM_RECORD_SHA256} from './arm_records_3_304.mjs';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {A32Memory} from './a32_subset_3_304.mjs';import {A32RegisterHalfword} from './a32_register_halfword_3_317.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const PPC_SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),PPC_BASE=0x01003000,DS=0x60000000,OUT=0x61000000;
const FLAGS=0x303d8,MODE=0x2ee80,STACK=0x62000000,SP=STACK+0x100,RETURN=0x70000000;
const HASHES={
 selector:[0x1a930,0x1aa64,'4c11d11fb73db522e13d25a62ab190ff64720d07b82cac95df9647fac7cca0bc'],
 register_mask_prefix:[0x43b4,0x43d0,'a3fde2c7c585b249888ff0d5603586e1e62d31fc044e92efbc3f7920ec61a472'],
 register_read:[0x1f894,0x1f8a4,'aefa2fbea0a4738aa51217261b546b01a0d822a8cec9121e4ffb5f8f8c78d595'],
 table_consumer:[0x1ac18,0x1ac3c,'e1c56c676ae2bcbaab8a679498ed28a7199ed8a4781119554fffd9b73544c180'],
 literal:[0x1ac5c,0x1ac60,'1f1b53034009f831714d60e498b400cebef3c91fb06bde77b28d3e0aecd7d3f1'],
 tables:[0x2c85c,0x2c88c,'1198ede6d90fbd610754fa000e62a8241956ecaa7f2757a1dcc9b97a89ca11eb']
};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),bytes=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends A32Memory {
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,PC:this.currentPC});}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferMacControl(armFile,ppcFile){
 const image=loadOriginalARM(armFile),ppc=fs.readFileSync(ppcFile);let assertions=0,steps=0;
 const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 check(ppc.length===44866296&&sha256(ppc)===PPC_SHA,'PPC-Gesamtquelle');
 check(sha256(ppc.subarray(0x89da84,0x89da9c))==='ef088c314783d54429c7f0458cb1a541323954f88bdb2d2a302b3e9a0b9f331c','PPC-Maskenfragment');
 for(const[n,[a,z,h]]of Object.entries(HASHES))check(sha256(image.read(a,z-a))===h,'ARM-Bereich '+n);
 const anchors=[[0x1a938,0xe1d336b8],[0x1a93c,0xe2030004],[0x1a95c,0xe18200b1],[0x1a960,0xe2033010],
  [0x1a970,0xe2434018],[0x1a974,0x01a04003],[0x1aa60,0xe12fff33],[0x1f8a0,0xe5930000],
  [0x1ac20,0xe5832000],[0x1ac2c,0xe5832000],[0x1ac38,0xe5832000]];
 for(const[a,w]of anchors)check(image.word(a)===w,'Originalanker '+a.toString(16));
 const flagValues=[...new Set([0,4,0x10,0x14,0x40,0x44,0x54,0x80,0x84,0x94,0xffff,0xffef,
  ...Array.from({length:16},(_,i)=>1<<i),...Array.from({length:16},(_,i)=>(1<<i)|4),
  ...Array.from({length:16},(_,i)=>(1<<i)|0x14)])];
 const ppcRows=[];
 for(const status of[0,0x100,0x200,0x300,0x900,0xb00,0xffff])for(const oldFlags of[0,4,0x80,0x80000000,0xffffffff]){
  const m=new Memory(),state=Buffer.alloc(2),out=Buffer.alloc(12,0xa5);state.writeUInt16BE(status);out.writeUInt32BE(oldFlags>>>0,4);
  m.map('original-PPC-fragment',PPC_BASE+0x89da84,0x18,'rx',ppc.subarray(0x89da84,0x89da9c));
  m.map('own-current-state',DS+0xa9d58,2,'r',state);m.map('own-output-with-guards',OUT-4,12,'rw',out);
  const c=new PPC32Isel(m);c.pc=PPC_BASE+0x89da84;c.r[29]=DS+0xb0000;c.r[28]=OUT;
  while(c.pc!==PPC_BASE+0x89da9c){if(c.steps>6)throw Error('PPC-Budget');c.step();}steps+=c.steps;
  const expected=(oldFlags|(status&0x200?0x10:0))>>>0,want=Buffer.from(out);want.writeUInt32BE(expected,4);
  check(bytes(m.readBytes(OUT-4,12),want)&&bytes(m.readBytes(DS+0xa9d58,2),state),'ganze PPC-Ausgabe/Guards/State');
  check(c.steps===(status&0x200?6:3)&&c.r[28]===OUT&&c.r[29]===DS+0xb0000,'PPC-Zweig/Pointer');
  ppcRows.push({current_status:status,input_flags:oldFlags>>>0,output_flags:expected,steps:c.steps});
 }
 function fixture(){const m=new Trace();for(const[n,[a,z]]of Object.entries(HASHES))m.map(n,a,z-a,['literal','tables'].includes(n)?'r':'rx',image.read(a,z-a));
  const c=new A32RegisterHalfword(m);for(let i=0;i<16;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.r[13]=SP;c.r[14]=RETURN;c.N=true;c.C=true;c.V=true;return{m,c};}
 function run(m,c,stops){m.active=true;try{while(!stops.includes(c.pc)){if(c.steps>=80)throw Error('ARM-Budget');c.step();}}finally{m.active=false;steps+=c.steps;}}
 const selectors=[];
 for(const flags of flagValues)for(const initialMode of[0,0x100,0x5aa5]){
  const{m,c}=fixture(),f=Buffer.alloc(2),mode=Buffer.alloc(6,0x7a),stack=Buffer.alloc(0x200,0x6d);f.writeUInt16LE(flags);mode.writeUInt16LE(initialMode,2);
  m.map('own-flags',FLAGS,2,'r',f);m.map('own-mode-with-guards',MODE-2,6,'rw',mode);m.map('own-active-stack',STACK,stack.length,'rw',stack);
  c.pc=0x1a930;let selected=null;m.active=true;
  try{while(![0x1a97c,0x1f8a0].includes(c.pc)){if(c.steps>=50)throw Error('Selectorbudget');if(c.pc===0x1aa60)selected=c.r[4];c.step();}}finally{m.active=false;steps+=c.steps;}
  const active=!!(flags&4),wantMode=Buffer.from(mode),wantStack=Buffer.from(stack),table=flags&0x10?0x2c85c:0x2c874;
  if(active){wantMode.writeUInt16LE(0x100,2);for(const[o,v]of[[0xf0,table],[0xf4,0xa5050505],[0xf8,0xa5060606],[0xfc,0x1aa64]])wantStack.writeUInt32LE(v,o);}
  check(c.pc===(active?0x1f8a0:0x1a97c)&&selected===(active?table:null),'Guard4 und echte Tabellenauswahl');
  check(bytes(m.readBytes(MODE-2,6),wantMode)&&bytes(m.readBytes(FLAGS,2),f)&&bytes(m.readBytes(STACK,stack.length),wantStack),'ganze Mode-/Flag-/Stackbytes');
  check(c.steps===(active?35:7)&&c.r[13]===(active?SP-16:SP)&&c.r[14]===(active?0x43d0:RETURN),'echter Call/aktiver Frame/Schrittzahl');
  check(!active||c.r[0]===0x28000080&&c.r[3]===0xa0004200&&c.r[4]===0x1a&&c.r[5]===0x80&&c.r[6]===0x1f,'urspruengliche Maskenhelperargumente/erste I/O-Adresse');
  check(equal(m.events.filter(e=>e.op==='r'),active?[{op:'r',a:FLAGS,n:2,v:flags,PC:0x1a938},{op:'r',a:0x1ac5c,n:4,v:0x2c874,PC:0x1a96c}]:[{op:'r',a:FLAGS,n:2,v:flags,PC:0x1a938}]),'nur echte Flag-/Literalreads vor I/O');
  check(equal(m.events.filter(e=>e.op==='w'),active?[{op:'w',a:MODE,n:2,v:0x100,PC:0x1a95c},
   ...[[SP-16,table],[SP-12,0xa5050505],[SP-8,0xa5060606],[SP-4,0x1aa64]].map(([a,v])=>({op:'w',a,n:4,v,PC:0x43b4}))]:[]),'exakte Mode-/Stackstores');
  check(!m.events.some(e=>e.a>=0x80000000)&&!c.trace.some(t=>[0x1a97c,0x1f8a0].includes(t.PC)),'Grenzen und Peripherie unbetreten');
  if(active){const before=Buffer.from(m.readBytes(STACK,stack.length));let error=null;try{c.step();}catch(e){error=e.message;}
   check(error==='Unmapped/forbidden r4 at 0xa0004200'&&c.pc===0x1f8a0&&bytes(m.readBytes(STACK,stack.length),before),'erste I/O-Readinstruktion wird abgewiesen');}
  selectors.push({flags,initial_mode:initialMode,guard4:active,table:selected,final_mode:active?0x100:initialMode,stop_PC:c.pc,steps:c.steps,first_IO_address:active?0xa0004200:null});
 }
 const operands=[];
 for(const table of[0x2c85c,0x2c874])for(let i=0;i<3;i++){
  const{m,c}=fixture(),entry=0x1ac18+i*12,stop=entry+8,address=[0x8000a46c,0x8000a470,0x8000a300][i],value=i===2?(table===0x2c85c?0xe0223bff:0xc0223bff):0;
  c.pc=entry;c.r[4]=table;run(m,c,[stop]);
  check(c.steps===2&&c.r[3]===address&&c.r[2]===value&&c.r[4]===table&&c.r[13]===SP&&c.r[14]===RETURN,'zwei echte Tabellenloads vor Einzelstore');
  check(equal(m.events,[{op:'r',a:table+i*8,n:4,v:address,PC:entry},{op:'r',a:table+i*8+4,n:4,v:value,PC:entry+4}]),'exakte Adress-/Wertquelle');
  check(bytes(m.readBytes(0x2c85c,48),image.read(0x2c85c,48))&&!m.events.some(e=>e.op==='w'),'Tabellen unveraendert, keine Stores');
  let error=null;try{c.step();}catch(e){error=e.message;}check(error===`Unmapped/forbidden w4 at 0x${address.toString(16)}`&&c.pc===stop,'Einzel-MMIOstore wird abgewiesen');
  operands.push({separate_entry:entry,table,index:i,stop_PC:stop,address,value,steps:2,store_executed:false});
 }
 check((image.word(0x2c870)^image.word(0x2c888))===0x20000000,'Tabellenunterschied genau Bit29');
 const sourceFiles=['src/analysis/check_sniffer_mac_control_3_338.mjs','src/analysis/arm_records_3_304.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/a32_register_halfword_3_317.mjs','src/analysis/verify_preservation_3_301.mjs',
  'evidence/sniffer-mac-initial-source.3.338.txt','evidence/sniffer-mac-correction.3.338.json'];
 return {ok:true,work_milestone:'3.338',component:'Sniffer flag to original MAC table operands with every IO blocked',created_utc:new Date().toISOString(),
  original_sources:{ARM_RECORD_SHA256:ORIGINAL_ARM_RECORD_SHA256,PPC_SHA256:PPC_SHA,ARM_summary:image.summary},
  source_sha256:Object.fromEntries(sourceFiles.map(f=>[f,sha256(fs.readFileSync(path.join(ROOT,f)))])),ranges:HASHES,anchors,
  counts:{cases:ppcRows.length+selectors.length+operands.length,assertions,original_steps:steps,PPC_cases:ppcRows.length,selector_cases:selectors.length,operand_cases:operands.length},
  ppc_flag_cases:ppcRows,ARM_selector_cases:selectors,separate_table_operand_cases:operands,
  limits:['PPC fragment, ARM selector and each of three table prefixes are distinct entries. No continuous Cisco host-to-ARM execution or transport is claimed.',
   'No wrapper/helper return is inserted. Selector really calls43B4 and1F894 and stops before its first IO read.',
   'Table prefixes start separately with a table selected by the original RAM selector. Earlier IO/callee execution is not presumed to have completed.',
   'PPC currentstate0200, request flag0010, ARM flag0004 prerequisite, routing field100 and MMIO bit29 are distinct numeric facts.',
   'MMIO addresses are never mapped. No MMIO read/write completes. Table operands do not prove RX-on or any TX/ACK/CTS/Beacon/Probe gate.',
   'No RF, 5900MHz, 10MHz, physical sampling, IRQ/cache/DMA, live state, installation, hardware, private access or network operation.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[armFile,ppcFile,out='-']=process.argv.slice(2);if(!armFile||!ppcFile)throw Error('Usage: node check_sniffer_mac_control_3_338.mjs ARM-records PPC-payload [new-project-evidence|-]');
 const r=checkSnifferMacControl(armFile,ppcFile),json=JSON.stringify(r,null,2)+'\n';if(out==='-')process.stdout.write(json);else{
  const dest=path.resolve(out),rel=path.relative(ROOT,dest);if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Beleg muss neu im Projekt liegen');fs.writeFileSync(dest,json,{flag:'wx'});
  process.stdout.write(JSON.stringify({ok:r.ok,counts:r.counts,out:rel,sha256:sha256(Buffer.from(json))})+'\n');
 }
}
