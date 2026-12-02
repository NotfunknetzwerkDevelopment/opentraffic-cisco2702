/* Nur gebundene Originalfragmente in synthetischem RAM. Kein Hardwarezugang.
 * node check_cisco_parameter_path_3_318.mjs ORIGINAL_ARM NEUER_BELEG (oder -)
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {loadOriginalARM} from './arm_records_3_304.mjs';import {A32Memory,A32Subset} from './a32_subset_3_304.mjs';
import {verifyWork317} from './verify_preservation_3_318.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const RANGES={
 install:[0xa570,0xa5c4,'7bdb10333f5d4160e3a9ff82b018ca3065992ca01a9d1d7914e2c253ecbf396d'],
 RF_dispatch:[0x2012c,0x20138,'5ac9f75675f581e281bfabd4d4c11f0c99064ca560b078c5c394a0c411e59e37'],
 callback:[0x59ec,0x5be4,'f0dd47b3a9dadc6383f84c033708d9022f6bc565ad03e2e220b15f36e068179d'],
 selector_consumer:[0xd10023d0,0xd10025ac,'ed60e52b2e639e045450e799f55940a40c38eb2928e7535b96ca9462f807ba7a'],
 matched_or_low:[0xd1002808,0xd1002824,'f743536f3be554388ea2e404f11cd0080d159fb1e22dfb2420a1aab1e2785a0f'],
 store_helper:[0x1f8ac,0x1f8c0,'8cfe295383d37f502dd9abad010555efa74e351f6ce39ccede836fa9c18829fb']
};
export function checkParameters(file) {
 const before=verifyWork317(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const [a,b,h] of Object.values(RANGES))check(sha256(im.read(a,b-a))===h,'Originalbereich');
 const anchors=new Map([[0xa588,0xe5c12066],[0xa5a8,0xe30529ec],[0xa5b0,0xe58320e0],
  [0x2012c,0xe59430e0],[0x20134,0xe12fff33],[0x59f0,0xe1a05000],
  [0x5b14,0xe59540b8],[0x5b44,0x928440c8],[0x5b58,0x1a000014],
  [0x5b94,0xe1a00004],[0x5ba0,0xe12fff33],[0xd1002458,0xe5d30066],[0xd100245c,0xebffffdb],
  [0x1f8b8,0xe5831000]]);
 for(const [a,w] of anchors)check(im.word(a)===w,'Originalanker '+a.toString(16));
 const CTX=0x300a0,SP=0x51000f00,RETURN=0x52000000,B=0x50000000;
 const offset=(mode,rev)=>mode===6?0:mode===0?(rev===0xb3?0x6c:0x90):(rev===0xb3?0x36:0x48);
 function fixture(mode,rev,base=B,table=null,klass=1) {
  const m=new A32Memory();for(const [name,[a,b]] of Object.entries(RANGES))m.map(name,a,b-a,'rx',im.read(a,b-a));
  m.map('synthetic-CTX-and-state',CTX,0x1000,'rw',new Uint8Array(0x1000).fill(0xa5));
  m.map('synthetic-stack',0x51000000,0x1000,'rw',new Uint8Array(0x1000).fill(0x5a));
  const ptr=Buffer.alloc(4),revision=Buffer.alloc(4);ptr.writeUInt32LE(base);revision.writeUInt32LE(rev);
  m.map('synthetic-runtime-base',0xd1031584,4,'r',ptr);m.map('synthetic-revision',0x2f494,4,'r',revision);
  m.write8(0x303d6,mode);m.write16(0x303d4,klass);
  if(table)m.map('synthetic-read-only-table',B,table.length,'r',table);
  const c=new A32Subset(m);c.r[13]=SP;c.r[14]=RETURN;return {m,c};
 }
 function run(c,stop,budget=300){const start=c.steps;while(!stop.includes(c.pc)){if(c.steps-start>=budget)throw Error('Modellbudget bei '+c.pc.toString(16));c.step();}const n=c.steps-start;steps+=n;return n;}
 // Zwei echte Fragmente teilen RAM; der mittlere Callbackkörper wird NICHT übersprungen ausgeführt.
 const install=fixture(3,0xb3);install.c.pc=0xa570;const installBefore=Buffer.from(install.m.readBytes(CTX,0x1000));
 const installSteps=run(install.c,[0xa5c0]);const installExpected=Buffer.from(installBefore);
 for(const [o,v] of [[0xc4,0],[0xc8,0],[0xd0,0],[0xd4,1],[0xd8,0xa48c],[0xe0,0x59ec],[0xf0,0xa490]])installExpected.writeUInt32LE(v,o);
 installExpected[0x303d6-CTX]=0;check(Buffer.from(install.m.readBytes(CTX,0x1000)).equals(installExpected),'Exakte Installationsstores einschließlich Selektorreset');
 install.c.pc=0x2012c;install.c.r[4]=CTX;const dispatchSteps=run(install.c,[0x59ec]);
 check(install.c.r[0]===CTX&&install.c.r[14]===0x20138,'RF-Callbackziel aus vorherigem Originalstore');
 const leaves=[];
 for(const base of [0,B,0xfffffff0])for(const rev of [0xb3,0,0xffffffff])for(const mode of [0,1,3,4,6,255]) {
  const {m,c}=fixture(mode,rev,base);c.pc=0xd10023d0;c.r[0]=mode;const n=run(c,[RETURN]);
  check(c.r[0]===((base+offset(mode,rev))>>>0),'Bankpointer/Modulo32');check(c.r[13]===SP,'Blatt-SP');
  leaves.push({base,revision:rev,selector:mode,result:c.r[0],steps:n,numeric_pointer_only:true});
 }
 const consumers=[];
 function consume(mode,rev,kind,index=0,channel=180) {
  const off=offset(mode,rev),count=rev===0xb3?3:5,table=Buffer.alloc(0x200,0x5a);
  for(let i=0;i<=count;i++){const p=off+i*18;table[p]=2;table[p+1]=1;table[p+2]=0x60+i;}
  if(kind==='match'){table[off+index*18]=channel;table[off+index*18+1]=channel;}
  if(kind==='sentinel-low')table[off+1]=0;
  if(kind==='sentinel-high')table[off]=255;
  const klass=kind==='class-other'?2:1,{m,c}=fixture(mode,rev,B,table,klass),state=Buffer.from(m.readBytes(CTX,0x1000));
  c.pc=0x5b94;c.r[4]=channel;const n=run(c,[0x1f8ac,0x43b4,0xd1001dd0,0x5ba4]);
  const low=rev===0xb3&&channel<=14,sentinel=kind.startsWith('sentinel');
  const wantStop=low?0xd1001dd0:sentinel?(rev===0xb3?0x5ba4:0x43b4):0x1f8ac;
  check(c.pc===wantStop,'Consumer-Haltegrenze');check(Buffer.from(m.readBytes(CTX,0x1000)).equals(state),'State unverändert');
  check(Buffer.from(m.readBytes(B,table.length)).equals(table),'Eigene Tabelle unverändert');
  let selected=null,value=null,target=null,helperSteps=0;
  if(c.pc===0x1f8ac){selected=B+off+(kind==='match'?index:kind==='exhausted'?count:0)*18;value=table[selected-B+2];
   check(c.r[4]===selected&&c.r[0]===0x3be&&c.r[1]===value,'Erster Index und tatsächlich gelesenes Recordbyte');
   helperSteps=run(c,[0x1f8b8],4);target=c.r[3];check(target===0xa0004ef8&&c.r[1]===value,'Nur Helferarithmetik vor ungemapptem MMIO-Store');
  } else if(low)check(c.r[0]===B+0xa2,'B3-Lowpfad ignoriert ausgewählte Bank');
  else if(rev===0xb3)check(c.r[13]===SP,'Tatsächlicher Sentinel-Rücksprung');
  else check(c.r[0]===0x3b8&&c.r[1]===0&&c.r[2]===3,'Unbetretener Diagnosehelfer');
  check(m.misalignedCount===0,'Alignment');
  consumers.push({selector:mode,revision:rev,kind,index:kind==='match'?index:null,channel,synthetic_class:klass,
   bank:B+off,headers_nominally_scanned:kind==='exhausted'?count:null,selected_record:selected,selected_byte:value,
   consumer_stop:wantStop,steps:n,helper_prefix_steps:helperSteps,final_stop:c.pc,numeric_store_target:target,
   following_record_explicitly_mapped:kind==='exhausted',MMIO_store_executed:false,unknown_callee_executed:false});
 }
 for(const rev of [0xb3,0])for(const mode of [0,1,6]) {
  for(const channel of [36,180])for(let i=0;i<(rev===0xb3?3:5);i++)consume(mode,rev,'match',i,channel);
  for(const kind of ['sentinel-low','sentinel-high','exhausted'])consume(mode,rev,kind);
  consume(mode,rev,rev===0xb3?'low':'class-other',0,rev===0xb3?14:180);
 }
 const absent=[];for(const a of [0xd1031584,0x2f494,0x303d6]){let rejected=false;try{im.read(a,1);}catch(e){if(e.message!=='ARM-Sparsemap-Loch')throw e;rejected=true;}check(rejected,'Kein erfundener Datei-Globalwert');absent.push(a);}
 check(sha256(fs.readFileSync(file))===im.source_sha256,'Original erhalten');const after=verifyWork317(ROOT);check(JSON.stringify(before)===JSON.stringify(after),'Erhaltungsstand stabil');
 check(leaves.length===54&&consumers.length===72,'Fester Fallumfang');
 if(assertions!==553||steps!==5963)throw Error('Fester Gesamtumfang 3.318 abweichend');
 const source=['src/analysis/check_cisco_parameter_path_3_318.mjs','src/analysis/verify_preservation_3_318.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return {ok:true,work_milestone:'3.318',created_utc:new Date().toISOString(),hardware_access:false,network_access:false,
  original_ARM_sha256:im.source_sha256,record_summary:im.summary,ranges:RANGES,anchors:[...anchors].map(([address,word])=>({address,word:word.toString(16)})),
  installation_and_RF_dispatch:{install_steps:installSteps,dispatch_steps:dispatchSteps,shared_RAM:true,selector_reset_to_zero:true,callback:0x59ec,body_executed:false},
  leaf_cases:leaves,consumer_cases:consumers,absent_runtime_addresses:absent,assertions,ARM_steps:steps,
  preservation:after,source_sha256:Object.fromEntries(source.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),
  limits:['Statische bedingte Callbackkante; der ganze RF-Pfad und59EC-Helfer sind nicht ausgeführt. Einstieg5B94 ist separater synthetischer Kontext.',
   'Bankpointer, Revision, aktueller Selektor, Klassifizierung und Tabellenbytes sind ausdrücklich synthetisch. Originalfüllung/High-RAM-Bereitschaft/Liveänderungen offen.',
   'Erschöpfung liest ein bewusst zusätzlich gemapptes Folgebyte. Kein Boundsschutz oder Originalfehler daraus abgeleitet.',
   'Helfer1F8AC nur drei Recheninstruktionen; Halt vor Store1F8B8. Keine MMIO-/Registersemantik oder RF-Freigabe.',
   'Keine MHz-/v7-Enum-/Passiv-/DMA-/Empfangs-/Sampletaktbehauptung.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');
 if(out!=='-'&&fs.existsSync(out))throw Error('Vorhandenen Beleg erhalten');const r=checkParameters(file);
 if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,leaf:r.leaf_cases.length,consumer:r.consumer_cases.length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false}));
}
