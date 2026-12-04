/* Neue Auswahlidentitaet: konkreter MAC-Konstruktorwriter und PHYargumentquelle.
 * Aeussere Pfade statisch, nur der vier Instruktionen lange Indexhelper im
 * eigenen RAM ausgefuehrt. Keine Allokation, MMIO-/Hardwarephase oder Lease.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory,PPC32} from './ppc32_integer_model.mjs';import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),CB=0x01003000;
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
const RANGES={
 context_origin:[0x1e717b4,0x1e717d4,'8e4bd81c3f946de25585065370859a2e27d33cd3dda593c265e6f8a7a4030867'],
 MAC_writer:[0x1e6f6b0,0x1e6f6e4,'b7178447b80eca4eda27f26fefa5340db8a7b968889e556eec1c62b873cfbaad'],
 MAC_call_context:[0x1e6fa58,0x1e6fafc,'5183704e7652bf71f87420013a89442569eed0b5f56a498d657a4a8e12596aa2'],
 constructor_inputs:[0x1e6f580,0x1e6f5d8,'b97e3293f19cc9b4cda21bf3b0f409c94b164ef25bc0b1bab02c6cf83cf90aee'],
 first_port_call:[0x1e6fdc8,0x1e6fde0,'8ca213df6ef10d92f342610358fbb9b00ad9953be4b023682095a4a89579fb92'],
 second_port_call:[0x1e6fe44,0x1e6fe68,'b98d95050890574918b7a7e92e6bc22ffc35639de6d88a287ef36539d5cdbd1c'],
 MAC_getter:[0x1e671a8,0x1e671bc,'2b925e663d8c020ced489582692ab041a777968be87b985cc901e7283e77e90f'],
 MAC_indexed_getter:[0x1e671d0,0x1e671ec,'89a5c4b2e2797b1fd33fb9a6eaf880d118a528c1f4a313e6db6291fb03d99e76'],
 init_registration:[0x620bb4,0x620bc8,'14e08ddf106a2ddd7697ece26fec0f206b286599a390dff1fd515bd58dd2b5c3'],
 PHY_init_adapter:[0x620c90,0x620cc4,'67eea2a33d3555e78424a67b074187577bd7e5fd388e8559b66da15ddaf24b47'],
 PHY_index_helper:[0x5339b8,0x5339c8,'d811453de4664b3e90012c83e754e4e83760ae91679e4676f1fdba2649ae9b40'],
 PHY_field_writer:[0x620130,0x6201d4,'7177d26e97a8e055dcd8241341b5b1186f5a1c9b99c0f42c755bc2a55b789069'],
 PHY_context_source:[0x6226a8,0x6226c4,'6266737aa29aadced165a6bb7412cc8790fcc75819d58a937d1154a7f2a74838'],
 link_PHY_consumer:[0x622758,0x62279c,'72df00170e35797e08984766c644c606ba28705d719db1607bf0b9a49a71cdc4'],
 status_read_adapter:[0x620dbc,0x620e00,'182d12b1a30ebf38bf5bed228300ca5386e95eb11d625f964f867c7a3deca655']
};
const s16=w=>(w<<16)>>16;
export function checkPPCMACPHYIdentity(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,modelSteps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);},word=p=>raw.readUInt32BE(p);
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 const anchors=[
  [0x1e717b4,0x3d20051c],[0x1e717b8,0x3b893990],[0x1e71bf0,0x7f83e378],
  [0x1e6fa70,0x7c791b78],[0x1e6faf8,0x7f23cb78],[0x1e6fe4c,0x7f23cb78],
  [0x1e6f590,0x7c7e1b78],[0x1e6f5a4,0x7c9c2378],[0x1e6f5d4,0x7cdf3378],
  [0x1e6f6b4,0x57891838],[0x1e6f6b8,0x57803032],[0x1e6f6bc,0x2f830000],
  [0x1e6f6c0,0x7c090050],[0x1e6f6c4,0x7f9c0050],[0x1e6f6c8,0x7d3cfa14],
  [0x1e6f6cc,0x5529103a],[0x1e6f6d0,0x7d29f214],[0x1e6f6d4,0x3d290047],
  [0x1e6f6d8,0x3ba952d0],[0x1e6f6dc,0x907d000c],
  [0x1e671a8,0x3d20051c],[0x1e671ac,0x39293990],[0x1e671b0,0x3d290047],[0x1e671b4,0x806952dc],
  [0x1e671d4,0x5463103a],[0x1e671e4,0x806352dc],
  [0x620bb4,0x3c800162],[0x620bbc,0x38843c90],[0x620bc0,0x38600005],
  [0x620c9c,0x7c7d1b78],[0x620ca0,0x54a3063e],[0x620cac,0x7cbc2b78],
  [0x620cb4,0x7f84e378],[0x620cb8,0x5465043e],[0x620cbc,0x7fa3eb78],
  [0x620150,0x7c9c2378],[0x620158,0x7c7e1b78],[0x620180,0x7cbd2b78],
  [0x6201a8,0x7c7f1b79],[0x6201b0,0x93fe0200],[0x6201c8,0xb39f049c],[0x6201cc,0xb3bf049e],
  [0x6226c0,0x83be0200],[0x622758,0xa07d049e],[0x622794,0xa07d049e],
  [0x620dc4,0x38800001],[0x620ddc,0x7c7d1b78],[0x620dec,0x7fa3eb78],[0x620df4,0x38800001],
  [0x5339b8,0x68630001],[0x5339bc,0x7c630034],[0x5339c0,0x5463d97e],[0x5339c4,0x4e800020]
 ];
 for(const[p,w]of anchors)check(word(p)===w,'Originalanker '+p.toString(16));
 const edges=[[0x1e71bf4,0x1e6fa58],[0x1e6fddc,0x1e6f580],[0x1e6fe64,0x1e6f580],[0x1e6f6b0,0x1e9ae70],
  [0x620bc4,0xe4d59c],[0x620cb0,0x5339b8],[0x620cc0,0x620130],
  [0x622798,0x620dbc],[0x620de8,0x61f4f8],[0x620df8,0x61f4f8],[0x622764,0x61f4a0]];
 for(const[p,want]of edges){const w=word(p);check(w>>>26===18&&!(w&2)&&(w&1),'Original-BL '+p.toString(16));let d=w&0x03fffffc;if(d&0x02000000)d-=0x04000000;check(((p+d)>>>0)===want,'BL-Ziel '+p.toString(16));}
 let interveningCalls=0;for(let p=0x1e6fafc;p<0x1e6fddc;p+=4){const w=word(p);if(w>>>26===18&&(w&1))interveningCalls++;}
 check(interveningCalls===0,'Keine fremde BL-Rueckgabe zwischen Contextargument und erstem MACcall');
 const context=(((word(0x1e717b4)&65535)*65536)+s16(word(0x1e717b8)))>>>0;
 const groupCoefficient=((2**(word(0x1e6f6b8)>>>11&31))-(2**(word(0x1e6f6b4)>>>11&31))-1)*(2**(word(0x1e6f6cc)>>>11&31));
 const slotCoefficient=2**(word(0x1e6f6cc)>>>11&31);
 const baseOffset=(((word(0x1e6f6d4)&65535)*65536)+s16(word(0x1e6f6d8))+s16(word(0x1e6f6dc)))>>>0;
 const slot0=(context+baseOffset)>>>0,slot1=(slot0+slotCoefficient)>>>0;
 const getterSlot=(((word(0x1e671a8)&65535)*65536)+s16(word(0x1e671ac))+((word(0x1e671b0)&65535)*65536)+s16(word(0x1e671b4)))>>>0;
 check(context===0x051c3990&&groupCoefficient===0xdc&&slotCoefficient===4&&baseOffset===0x4752dc,'Berechnete Writeridentitaet');
 check(slot0===0x05638c6c&&slot1===0x05638c70&&getterSlot===slot0,'Globalslotwriter passt echtem MAC0getter');
 const registeredVA=(((word(0x620bb4)&65535)*65536)+s16(word(0x620bbc)))>>>0;
 check(registeredVA-CB===0x620c90,'Tatsaechlich registrierter Initialisierungsadapter');
 const helperCases=[];
 for(const index of[0,1,2,0xff,0x100,0x101,0xffffffff]){
  const m=new Memory(),[a,z]=RANGES.PHY_index_helper;m.map('original-four-instruction-indexhelper',(a+CB)>>>0,z-a,'rx',raw.subarray(a,z));
  const c=new PPC32(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  const normalized=index&255;c.r[3]=normalized;c.lr=0x70000000;c.pc=(a+CB)>>>0;c.cr=0x5a5a5a5a;const before=[...c.r];
  while(c.pc!==0x70000000){if(c.steps>=8)throw Error('Indexhelperbudget');c.step();}modelSteps+=c.steps;
  check(c.r[3]===(normalized===1?1:0)&&c.steps===4,'Originaler Indexhelper mit echtem Ruecklauf');
  check(c.r.every((v,i)=>i===3||v===before[i])&&c.cr===0x5a5a5a5a&&m.misalignedCount===0,'Helper veraendert nur Ergebnisregister');
  helperCases.push({input_init_index:index,adapter_index_low8:normalized,actual_helper_result:c.r[3],steps:c.steps,
   resulting_PHY_field_value:c.r[3],physical_PHY_address_verified:false});
 }
 check(sha256(fs.readFileSync(file))===SHA,'Original erhalten');
 const sources=['src/analysis/check_ppc_mac_phy_identity_3_339.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/verify_preservation_3_301.mjs'];
 return{ok:true,work_milestone:'3.339',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),ranges:RANGES,assertions,
  original_helper_model_steps:modelSteps,helper_cases:helperCases,outer_initialization_paths_executed:false,
  call_edges:edges.map(([FILE,target_FILE])=>({FILE,target_FILE,link:true})),
  MAC_global_writer:{FILE:0x1e6f6dc,source_register:3,source_is_constructor_return:true,constructor_call_FILE:0x1e6f6b0,
   constructor_dispatch_FILE:0x1e9ae70,context_origin:context,context_argument_1e6f580_register:3,
   group_argument_register:4,slot_argument_register:6,formula:'context+base_offset+group_coefficient*group+slot_coefficient*slot',
   base_offset:baseOffset,group_coefficient:groupCoefficient,slot_coefficient:slotCoefficient,MAC0_slot:slot0,MAC1_slot:slot1,
   getter_MAC0_slot:getterSlot,indexed_getter_FILE:0x1e671d0,null_constructor_return_also_stored:true,
   only_possible_runtime_writer_proven:false,live_slot_contents_proven:false},
  PHY_argument_source:{registered_adapter_FILE:registeredVA-CB,registry_call_FILE:0x620bc4,registry_numeric_key:5,
   incoming_uninterpreted_index_register:5,index_normalization_bits:8,helper_FILE:0x5339b8,
   rule:'PHY field=1 iff Low8(init_argument_r5)==1, else0',initializer_FILE:0x620130,
   allocated_context_parent_store_FILE:0x6201b0,parent_field_offset:0x200,
   original_index_store_FILE:0x6201c8,original_index_halfword_offset:0x49c,
   PHY_field_store_FILE:0x6201cc,PHY_field_halfword_offset:0x49e,
   later_context_load_FILE:0x6226c0,later_PHY_load_FILE:0x622794,status_reader_FILE:0x620dbc,
   actual_read_adapter_FILE:0x61f4f8,actual_status_register_argument:1,repeated_status_read_calls:[0x620de8,0x620df8],
   init_index_proven_equal_to_MAC_port_slot:false,live_init_argument_or_PHY_field_proven:false},
  link_caller_contains_PHY_write:{call_FILE:0x622764,adapter_FILE:0x61f4a0,PHY_from_context_offset:0x49e,
   PHY_register_argument:0x12,value_argument:0x0400,executed:false,whole_link_caller_read_only:false},
  hardware_access:false,network_access:false,MMIO_access:false,MAC_constructor_or_allocator_executed:false,
  PHY_register_access_executed:false,helper_returns_injected:false,
  limits:['Fester MAC0-Globalslot ist ein Konstruktorergebnis-Slot; sein aktueller Inhalt und spaetere Writer/Lebensdauer bleiben offen.',
   'MAC0/1-Konstruktorportslots, MAC0-MDIO-Controllerwahl und PHYadresse sind verschiedene Identitaeten.',
   'Das eingehende Initialisierungsargument r5 ist bis zur registrierten Callbackgrenze gebunden. Eine Gleichsetzung mit dem FMan-Portslot ist nicht bewiesen.',
   'Nur der vier Instruktionen lange Indexhelper wurde in eigenem RAM ausgefuehrt; keine Allokation oder Initialisiererrueckkehr vorgegeben.',
   'Die spaetere Linkroutine enthaelt schon vor dem Statusreader einen PHYregister-Schreibcall; sie ist kein unveraendert nutzbarer readonly-Bestandshelfer.',
   '337/338-Hardwaregates (SVR/Revision,LivePort/PHY-ID,Clock/Pinmux,MMU/Cache/DMAzustand) bleiben bestehen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');const target=out==='-'?null:path.resolve(out);
 if(target){const rel=path.relative(ROOT,target);if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Beleg nur im Projekt');
  let parent=path.dirname(target);while(!fs.existsSync(parent))parent=path.dirname(parent);const r=path.relative(fs.realpathSync(ROOT),fs.realpathSync(parent));if(r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r))throw Error('Belegvorfahr ausserhalb Projekt');}
 const r=checkPPCMACPHYIdentity(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,assertions:r.assertions,helper_cases:r.helper_cases.length,helper_steps:r.original_helper_model_steps,
  MAC0_slot:r.MAC_global_writer.MAC0_slot.toString(16),MAC1_slot:r.MAC_global_writer.MAC1_slot.toString(16),hardware:false}));
}
