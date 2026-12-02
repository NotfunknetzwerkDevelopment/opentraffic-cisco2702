/* Originaler IOS->dTSEC-MDIO-Praefix in eigenem RAM, Stopp VOR Controlstore.
 * Keine PHY-/MDIO-Hardware, kein Registerread, keine eingesetzte Rueckgabe.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory,PPC32} from './ppc32_integer_model.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),CB=0x01003000;
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',va=p=>(p+CB)>>>0;
const ENTRY=0x61f4f8,STOP=0x1edd16c,MAC=0x60000000,STACK=0x62000000,SP=STACK+0xf00,OUT=0x63000000;
const MDIO=0xe01e1120,RET=0x70000000;
const RANGES={
 IOS_write_adapter:[0x61f4a0,0x61f4f8,'492a8e13bfde47658df4a93cf7cb33af73042f08dba6f6ae10f69b640dd12723'],
 IOS_read_adapter:[0x61f4f8,0x61f550,'5a5e059321e2f0abc0df0accf6721aa38804dd580ca4750d54a69b7c38294a7f'],
 MAC0_getter:[0x1e671a8,0x1e671bc,'2b925e663d8c020ced489582692ab041a777968be87b985cc901e7283e77e90f'],
 read_slot_wrapper:[0x1e9a204,0x1e9a268,'0308be0e22bb7e1a2333140b85efb7c57c32dd1f46594818ae17f86fb39ef8f2'],
 write_slot_wrapper:[0x1e9a268,0x1e9a2cc,'440f53ebf37480d346cf53f8c647377ffe1567bbc3fd69101446cde3d740f426'],
 MDIO_read_prefix:[0x1edd12c,0x1edd16c,'e7aeac4140b541e3f82d85ea45fdf5c421b0b7c26c8b777ce5282aa9f68fb015'],
 PHY_ID_conditional:[0x622618,0x622668,'a9f9974f5d48281e4207d9441a84acb013aff83124733ece3f098ead7511ba08']
};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 read32(a){const v=super.read32(a);if(this.active)this.events.push({op:'r',address:a>>>0,width:4,value:v,FILE:(this.currentPC-CB)>>>0});return v;}
 write32(a,v){super.write32(a,v);if(this.active)this.events.push({op:'w',address:a>>>0,width:4,value:v>>>0,FILE:(this.currentPC-CB)>>>0});}
}
export function checkPPCMDIOAdapter(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},word=p=>raw.readUInt32BE(p),s16=w=>(w<<16)>>16;
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 const anchors=[[0x61f514,0x38600000],[0x61f524,0x5784063e],[0x61f528,0x57a5063e],[0x61f52c,0x7f66db78],
  [0x1e671a8,0x3d20051c],[0x1e671ac,0x39293990],[0x1e671b0,0x3d290047],[0x1e671b4,0x806952dc],
  [0x1e9a210,0x8003007c],[0x1e9a250,0x7c0903a6],[0x1e9a254,0x4e800421],
  [0x1e9a274,0x80030078],[0x1e9a2b8,0x4e800421],[0x1edd160,0x83e300a0],
  [STOP,0x901f0008],[0x62262c,0x38800003],[0x622648,0x2f800dd1]];
 for(const[p,w]of anchors)check(word(p)===w,'Originalanker '+p.toString(16));
 const global=(((word(0x1e671a8)&65535)*65536)+s16(word(0x1e671ac))+((word(0x1e671b0)&65535)*65536)+s16(word(0x1e671b4)))>>>0;
 check(global===0x05638c6c,'Fester MAC0-Globalslot aus vier Originaloperanden');
 const cases=[];
 for(const phy of[0,1,0x100,0x101,0xffffffff])for(const register of[2,3,0x102,0x103]){
  const m=new Trace();for(const n of['IOS_read_adapter','MAC0_getter','read_slot_wrapper','MDIO_read_prefix']){const[a,z]=RANGES[n];m.map(n,va(a),z-a,'rx',raw.subarray(a,z));}
  const globalBytes=Buffer.alloc(4);globalBytes.writeUInt32BE(MAC);m.map('own-MAC0-global-slot',global,4,'r',globalBytes);
  const object=Buffer.alloc(0x120,0xa5);object.writeUInt32BE(va(0x1edd12c),0x7c);object.writeUInt32BE(MDIO,0xa0);
  m.map('own-readonly-MAC-object',MAC,object.length,'r',object);
  const stack=Buffer.alloc(0x1000,0x6d),out=Buffer.alloc(18,0x7a);m.map('own-stack-and-guards',STACK,stack.length,'rw',stack);m.map('own-unwritten-PHY-result',OUT-8,out.length,'rw',out);
  const c=new PPC32(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.r[1]=SP;c.r[3]=phy;c.r[4]=register;c.r[5]=OUT;c.pc=va(ENTRY);c.lr=RET;c.cr=0x5a5a5a5a;
  const visited=[];m.active=true;
  try{while(c.pc!==va(STOP)){if(c.steps>150)throw Error('Originalbudget');visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}
  steps+=c.steps;
  check(equal([c.r[29],c.r[28],c.r[30]],[phy&255,register&255,OUT]),'Maskierte PHY-/Registerargumente und eigener Outpointer');
  check(c.r[0]===(((phy&255)<<8)|(register&255))&&c.r[31]===MDIO,'Tatsaechlicher erster MDIO-Adressstoreoperand');
  check(c.r[1]===SP-80&&c.lr===va(0x1e9a258),'Drei echte aktive Frames und BCTRL-LR');
  check([0x1e671a8,0x1e671b8,0x1e9a204,0x1e9a254,0x1edd12c].every(p=>visited.includes(p)),'Getterrueckkehr und echte Callbackkanten besucht');
  check(!visited.includes(STOP)&&!visited.includes(0x1edd170)&&!visited.includes(0x1edd198),'Erster Controllerstore/Commandstore/Datenread unbetreten');
  check(same(m.readBytes(global,4),globalBytes)&&same(m.readBytes(MAC,object.length),object)&&same(m.readBytes(OUT-8,out.length),out),'Globale/P-/Outspannen unveraendert');
  const writes=m.events.filter(e=>e.op==='w');
  check(writes.every(e=>e.address>=STACK&&e.address+e.width<=STACK+stack.length),'Ausschliesslich eigene Stackstores');
  check(equal(m.events.filter(e=>e.op==='r'&&e.address===global).map(e=>e.FILE),[0x1e671b4]),'Genau ein echter MAC0-Globalslotread');
  check(equal(m.events.filter(e=>e.op==='r'&&e.address>=MAC&&e.address<MAC+object.length).map(e=>[e.FILE,e.address-MAC]),[[0x1e9a210,0x7c],[0x1edd160,0xa0]]),'Genau Callback-/MDIObasisreads');
  check(m.misalignedCount===0,'Keine ungeraden Metadaten-/Stackzugriffe');
  cases.push({input_PHY_argument:phy,input_register_argument:register,adapter_PHY_low8:phy&255,adapter_register_low8:register&255,
   actual_MAC_global_slot:global,actual_MAC_object:MAC,declared_MDIO_base:MDIO,first_controller_store_operand:c.r[0],
   first_controller_store_address:(c.r[31]+8)>>>0,stop_FILE:STOP,first_controller_store_executed:false,
   active_stack_bytes:80,steps:c.steps,stack_store_count:writes.length,
   static_native_PHY_address_proven:false,physical_PHY_address_bits_proven:false});
 }
 const sources=['src/analysis/check_ppc_mdio_adapter_3_338.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
 check(sha256(fs.readFileSync(file))===SHA,'Original erhalten');
 return{ok:true,work_milestone:'3.338',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),ranges:RANGES,anchors:anchors.map(([FILE,word])=>({FILE,word})),
  assertions,original_model_steps:steps,cases,MAC0_global_slot:global,
  direct_and_virtual_edges:[{caller:0x61f520,callee:0x1e671a8,mode:'actual BL/return'},
   {caller:0x61f530,callee:0x1e9a204,mode:'actual BL'},{caller:0x1e9a254,callee:0x1edd12c,mode:'actual BCTRL from own field MAC+7C'}],
  write_adapter_static:{entry:0x61f4a0,wrapper:0x1e9a268,slot_offset:0x78,executed:false},
  PHY_ID_branch_static:{read_register:3,call_FILE:0x622638,compare_FILE:0x622648,compared_halfword:0x0dd1,
   vendor_or_PHY_model_inferred:false,PHY_ID_measured:false,executed:false},
  injected_helper_returns:false,MMIO_mapped:false,MMIO_operations_executed:0,hardware_access:false,network_access:false,
  limits:['MAC0-Slot und virtuelle Readkante sind original gebunden; Slotinhalt, MACobjekt, MDIObasis und PHYargumente bleiben eigene RAM-Vorgaben.',
   'Die beiden IOS-Adapter nutzen den festen MAC0-Getter. Daraus folgt keine PHYadresse0; die PHYadresse ist ein getrenntes Argument.',
   'Low8-Maskierung ist beobachtete Softwarearithmetik, keine Zusage zulaessiger physischer PHYadressbits.',
   'Stopp vor erstem MDIO-Controlstore1EDD16C. Keine Command-/Busy-/PHY-Datenphase, kein Aufruf des spaeteren Wartehelpers, kein Messwert.',
   'Hardware-Gates aus337 bleiben offen: realeSVR/Revision, aktivePort-/PHYwerte,Clock/Pinmux,MMU-/Cache-/DMAattribute.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');const target=out==='-'?null:path.resolve(out);
 if(target){const rel=path.relative(ROOT,target);if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Beleg nur im Projekt');}
 const r=checkPPCMDIOAdapter(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,steps:r.original_model_steps,MDIO_store_executed:false,hardware:false}));
}
