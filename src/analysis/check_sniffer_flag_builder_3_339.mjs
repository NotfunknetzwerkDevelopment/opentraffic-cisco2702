/* Echte PPC-Flagbuilder-Verzweigung im eigenen RAM, keine Calleeersatzwerte,
 * keine Hardware oder aus Modusnamen abgeleitete RF-/TX-Semantik. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const CB=0x01003000,DS=0x60000000,OUT=0x61000000,GLOBAL=0x056401f4;
const RANGES={main:[0x89da44,0x89da9c,'740495de88bcc8c341420145212f74ef189c793c6b99d4a39b323965a4395f73'],
 conditional_global:[0x89dd74,0x89dd88,'d6f15482911d5cc350f3d28ed84bd7945f8cab1479447d1a4adb93e5cefa79e0']};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:this.currentPC-CB});}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferFlagBuilder(ppcFile){
 const raw=fs.readFileSync(ppcFile);let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 check(raw.length===44866296&&sha256(raw)===SHA,'PPC-Gesamtquelle');for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalbereich '+n);
 const anchors=[[0x89da60,0x71600200],[0x89da70,0x60000004],[0x89da7c,0x60000100],[0x89da94,0x60000010],
  [0x89dd78,0x800901f4],[0x89dd80,0x41befce8],[0x89dd84,0x4bfffcdc],[0x89dd28,0x2f970000]];
 for(const[p,w]of anchors)check(raw.readUInt32BE(p)===w,'Originalanker '+p.toString(16));
 const rows=[];
 for(const status of[0,0x100,0x200,0x300,0x1000,0x1100,0x1200,0x1300,0xffff])for(const configurationWord of[0,0x80])for(const conditionalGlobal of[0,1])for(const callerBit of[0,1])for(const initialFlags of[0,0x80,0xffffffff]){
  const m=new Trace(),state=Buffer.alloc(6,0x7a),config=Buffer.alloc(12,0x93),global=Buffer.alloc(12,0x5a),output=Buffer.alloc(12,0xa5);
  state.writeUInt16BE(status,2);config.writeUInt32BE(configurationWord,4);global.writeUInt32BE(conditionalGlobal,4);output.writeUInt32BE(initialFlags>>>0,4);
  for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,CB+a,z-a,'rx',raw.subarray(a,z));
  m.map('own-current-state-with-guards',DS+0xa9d56,6,'r',state);m.map('own-configuration-with-guards',DS+0xaa968,12,'r',config);
  m.map('own-global-with-guards',GLOBAL-4,12,'r',global);m.map('own-output-with-guards',OUT-4,12,'rw',output);
  const c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.pc=CB+0x89da44;c.r[23]=callerBit;c.r[28]=OUT;c.r[29]=DS+0xb0000;c.r[1]=0x62000100;c.lr=0x70000000;c.cr=0xa5a5a5a5;c.xer=0x80000000;
  const visited=[];m.active=true;try{while(![CB+0x89da9c,CB+0x89dd28].includes(c.pc)){if(c.steps>=30)throw Error('Flagbuilderbudget');visited.push(c.pc-CB);c.step();}}finally{m.active=false;steps+=c.steps;}
  const globalRead=!configurationWord&&(status&0x1100)===0x100;
  const active=!!configurationWord||!!(status&0x200)||(globalRead&&!conditionalGlobal);
  const produced=(initialFlags|(active?4|(callerBit?0x100:0)|(status&0x200?0x10:0):0))>>>0,want=Buffer.from(output);want.writeUInt32BE(produced,4);
  check(c.pc===CB+(active?0x89da9c:0x89dd28),'genaue Guard-/Status-/Globalroute');
  check(same(m.readBytes(OUT-4,12),want)&&same(m.readBytes(DS+0xa9d56,6),state)&&same(m.readBytes(DS+0xaa968,12),config)&&same(m.readBytes(GLOBAL-4,12),global),'ganze Ausgabe/Quellen/Guards');
  const writes=[];let v=initialFlags>>>0;if(active){v=(v|4)>>>0;writes.push({op:'w',a:OUT,n:4,v,FILE:0x89da74});if(callerBit){v=(v|0x100)>>>0;writes.push({op:'w',a:OUT,n:4,v,FILE:0x89da80});}if(status&0x200){v=(v|0x10)>>>0;writes.push({op:'w',a:OUT,n:4,v,FILE:0x89da98});}}
  check(eq(m.events.filter(e=>e.op==='w'),writes),'exakte geordnete OR-/Flagstores');
  check(m.events.some(e=>e.op==='r'&&e.a===GLOBAL)===globalRead,'Global nur im originalbedingten Nebenpfad gelesen');
  check(c.r[23]===callerBit&&c.r[28]===OUT&&c.r[29]===DS+0xb0000&&c.r[1]===0x62000100&&c.lr===0x70000000&&c.xer===0x80000000,'Eingabepointer/SP/LR/XER erhalten');
  check(!c.services.size&&visited.length===c.steps&&visited.every(p=>p>=0x89da44&&p<0x89da9c||p>=0x89dd74&&p<0x89dd88),'nur originale gemappte Schritte, keine Ersatzcallee');
  check(!(status&0x200)||active&&(produced&0x14)===0x14,'Snifferstatus0200 setzt beide Guard-/Selektorbits0014');
  check(((produced&initialFlags)>>>0)===(initialFlags>>>0),'vorhandene Flagbits niemals geloescht');
  check(!m.events.some(e=>e.a>=0x80000000)&&!m.events.some(e=>e.op==='w'&&e.a!==OUT),'nur eigener Flagpuffer geschrieben, keine Peripherie');
  rows.push({current_status:status,configuration_AA96C:configurationWord,synthetic_global_056401F4:conditionalGlobal,caller_bit:callerBit,initial_flags:initialFlags>>>0,
   conditional_global_read:globalRead,OR_path_executed:active,produced_flags:produced,stop_FILE:c.pc-CB,steps:c.steps});
 }
 const sourceFiles=['src/analysis/check_sniffer_flag_builder_3_339.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/verify_preservation_3_301.mjs'];
 return{ok:true,work_milestone:'3.339',component:'original conditional PPC flag0004/0010 producer',created_utc:new Date().toISOString(),original_PPC_SHA256:SHA,
  ranges:RANGES,anchors,source_sha256:Object.fromEntries(sourceFiles.map(f=>[f,sha256(fs.readFileSync(path.join(ROOT,f)))])),counts:{cases:rows.length,assertions,original_steps:steps},cases:rows,
  limits:['Entry89DA44 lies after unexecuted selector/channel/helper logic. Current status, configuration, global and callerbit are own RAM inputs; no live configuration is claimed.',
   'Every original instruction until89DA9C or89DD28 executes continuously, including the conditional global branch. Neither stop instruction executes.',
   'For every tested status with0200 set, the actual producer sets0014. For non-Sniffer statuses, other guards may also set0004; no equivalence between flag0004 and Sniffer is claimed.',
   'No bridge, registry callback, complete builder return, driver dispatch, PPC-to-ARM transport or IO is executed. The separate338 ARM selector consumes flag0004/0010.',
   'Numeric flags and MAC operands do not establish TX/ACK/CTS/Beacon/Probe suppression, RX, 5900MHz, 10MHz or a physical clock. No hardware/private access/network/push.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out='-']=process.argv.slice(2);if(!file)throw Error('Usage: node check_sniffer_flag_builder_3_339.mjs PPC-payload [new-project-evidence|-]');
 const r=checkSnifferFlagBuilder(file),json=JSON.stringify(r,null,2)+'\n';if(out==='-')process.stdout.write(json);else{const dest=path.resolve(out),rel=path.relative(ROOT,dest);
  if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Beleg muss neu im Projekt liegen');fs.writeFileSync(dest,json,{flag:'wx'});process.stdout.write(JSON.stringify({ok:true,counts:r.counts,out:rel,sha256:sha256(Buffer.from(json))})+'\n');}
}
