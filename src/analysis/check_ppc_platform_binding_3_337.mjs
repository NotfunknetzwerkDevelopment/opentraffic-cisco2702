/* Neue statische Cisco-Plattformbindung: Originalkanten und Datenableitungen.
 * Keine CPU-/MMIO-/Hardwareausfuehrung, kein Original-/Microcodeexport.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {sha256} from './verify_preservation_3_301.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const ORIGINAL='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,DB=0x021177a0;
const RANGES={
 resource_getter:[0x1ee034c,0x1ee049c,'7463d878166ca7d005e3519c690806ed9b8234a6cc509385f72e9626de677b38'],
 resource_table:[0x20367d0,0x2036b80,'1cbd9b9869dfaaae882aff83864305816fa4a1a724b1a05602861bd8c616d4b3'],
 fman_config_call:[0x1e70fbc,0x1e710a8,'1b0e74629ec357ae4adfd264dce394f00fbc3d5acf11cf5e88409b8d4fb3e043'],
 fman_constructor:[0x1e5e528,0x1e5e670,'128ff8e533cef06a4b788024644cc4e923e3ea35ee44fd7d4d80ebede1f4ee81'],
 MAC_config_call:[0x1e6f580,0x1e6f6b4,'3c368fcb5c32f6cf10ce7e91c48c812a136b170d2ff09dd3515bc1d56114f6c3'],
 MAC_dispatch:[0x1e9ae70,0x1e9aee4,'e9e5ba7145fbccb4ee9625bf060b400b34cd92f0505f746f0c49b6bc2810aa4d'],
 MAC_constructor:[0x1ed48e4,0x1ed4ca0,'2caa19405bd21a5323ff4e80b590aaf1b1b25f106e23258e3953a143f829aa81'],
 MDIO_accessors:[0x1edd0dc,0x1edd210,'94fa76533a94c170d7c268372eab3bc84a959718505a0cb8da7cb9e53252cf4c'],
 port_id_table:[0x1e71b60,0x1e71bd8,'8564388ff80d8231d44b84590910a06eb18fd0b268a56f5acbab83f04a52450d'],
 port_call_first:[0x1e6fcf8,0x1e6fde0,'f2adf10810af519adc27468165176717516c06eae6b0363addb6fcaf7bc1d9f7'],
 port_call_second:[0x1e6fe44,0x1e6fe68,'b98d95050890574918b7a7e92e6bc22ffc35639de6d88a287ef36539d5cdbd1c'],
 DMA_mode:[0x1e5df08,0x1e5dfd8,'fc01003f4ff235e471632c5108445ce553e4e2094804e7f8b98b7734b46bf902'],
 CCSR_wrapper:[0x1ee0b3c,0x1ee0d20,'8e886d9fb2db5c735641d07d847ad7f4e97a14836848badff875020ccf35b7e1'],
 SVR_getter:[0x1ee07c8,0x1ee0958,'8d9ca7f8b034b4945f295e6c9bb3f69a6b4afd4449132edf4024883df4fc06c0']
};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),signed16=w=>(w<<16)>>16;
export function checkPPCPlatformBinding(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==ORIGINAL)throw Error('Unbekanntes PPC-Original');
 let assertions=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 const word=p=>raw.readUInt32BE(p);
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalbereich '+n);
 const anchors=[
  [0x1ee035c,0x3c800415],[0x1ee0364,0x3884d8f4],[0x1ee0384,0x3884067c],[0x1ee0398,0x3800003b],
  [0x1ee03f4,0x801b112c],[0x1ee0400,0x8169000c],[0x1ee040c,0x7c6b0214],[0x1ee0b68,0x3e00e000],
  [0x1e70fe4,0x388000ee],[0x1e70ff4,0x90610018],[0x1e710a0,0x7fa3eb78],[0x1e5e554,0x837c0004],
  [0x1e6f630,0x579d083c],[0x1e6f680,0x88010012],[0x1e6f690,0x7fbd0214],[0x1e6f69c,0x388000f7],[0x1e6f6a8,0x90610008],
  [0x1e9ae84,0xa003000e],[0x1e9ae88,0x2b80270f],[0x1ed490c,0x837c0000],
  [0x1ed4c30,0x381b1120],[0x1ed4c34,0x937e009c],[0x1ed4c38,0x901e00a0],
  [0x1ed4a70,0x3d2002ee],[0x1ed4a78,0x392900dc],[0x1ed4a80,0x913e0078],
  [0x1ed4a84,0x3d6002ee],[0x1ed4a8c,0x396b012c],[0x1ed4a98,0x917e007c],
  [0x1e5e604,0x3d7b000c],[0x1e5e608,0x38ab2000],[0x1e5e65c,0x90bf0e88],
  [0x1e5dfc0,0x817f0e88],[0x1e5dfd4,0x900b0004],
  [0x1edd0ec,0x812300a0],[0x1edd104,0x90090008],[0x1edd108,0x90c9000c],
  [0x1edd160,0x83e300a0],[0x1edd16c,0x901f0008],[0x1edd170,0x913f0004],
  [0x1edd184,0x801f0014],[0x1edd198,0x813f0010],[0x1edd1a8,0xb13e0000]
 ];
 for(const[p,w]of anchors)check(word(p)===w,'Anker '+p.toString(16));
 function branchTarget(p){const w=word(p);check(w>>>26===18&&!(w&2),'Relativer Originalcall '+p.toString(16));let d=w&0x03fffffc;if(d&0x02000000)d-=0x04000000;return(p+d)>>>0;}
 const edges=[[0x1e717a4,0x1ee0b3c],[0x1e70fe8,0x1ee034c],[0x1e710a4,0x1e5e528],
  [0x1e6f6a4,0x1ee034c],[0x1e6f6b0,0x1e9ae70],[0x1e9ae90,0x1ed48e4],
  [0x1e71bf4,0x1e6fa58],[0x1e6fddc,0x1e6f580],[0x1e6fe64,0x1e6f580]];
 for(const[p,target]of edges)check(branchTarget(p)===target&&(word(p)&1)===1,'BL-Ziel '+p.toString(16));
 const tableVA=(((word(0x1ee035c)&65535)*65536)+signed16(word(0x1ee0364))+signed16(word(0x1ee0384)))>>>0;
 check(tableVA===0x0414df70&&tableVA-DB===RANGES.resource_table[0],'Tatsaechliche LIS/ADDI-Tabellenadresse');
 const count=word(0x1ee0398)&65535,rows=[];
 for(let i=0;i<count;i++){const p=tableVA-DB+16*i;rows.push({index:i,FILE:p,type:word(p),instance:word(p+4),selector:word(p+8),offset:word(p+12)});}
 function find(type,instance,selector){const a=rows.filter(r=>r.type===type&&r.instance===instance&&r.selector===selector);check(a.length===1,'Eindeutige Resource '+[type,instance,selector]);return a[0];}
 const fman=find(0xee,0,0),macs=[find(0xf7,0,0),find(0xf7,1,0)];
 check(fman.offset===0x100000&&equal(macs.map(r=>r.offset),[0x1e0000,0x1e2000]),'Konkrete FMan-/MAC-Offsets');
 const ccsr=((word(0x1ee0b68)&65535)*65536)>>>0;
 check(ccsr===0xe0000000,'Originaler CCSR-Resourceoperand');
 // Nur beschraenkte konstante ADDI/STB-Datenableitung, keine PPC-Emulation.
 const values=new Map(),portBytes=new Array(12).fill(null),constantStores=[];
 for(let p=0x1e71b80;p<0x1e71bd8;p+=4){const w=word(p),op=w>>>26,d=w>>>21&31,a=w>>>16&31,imm=signed16(w);
  if(op===14&&a===0)values.set(d,imm>>>0);
  else if(op===38&&a===1&&imm>=8&&imm<20){check(values.has(d),'Definierter Porttabellenoperand');portBytes[imm-8]=values.get(d)&255;constantStores.push({FILE:p,stack_offset:imm,value:values.get(d)&255});}
 }
 check(equal(portBytes,[1,2,8,9,4,5,11,10,16,16,8,8]),'Urspruengliche Port-ID-Bytefolge');
 const portSelections=portBytes.slice(0,2).map(id=>{const group=id>>>3,slot=((id&7)-1)&255,instance=2*group+slot;check(instance<macs.length,'F7-Auswahl passt fester Tabelle');return{port_id:id,group,slot,resource_instance:instance,
  conditional_MAC_base:(ccsr+macs[instance].offset)>>>0,conditional_MDIO_base:(ccsr+macs[instance].offset+0x1120)>>>0,PHY_address_inferred:false};});
 function codePointer(hi,lo){return (((word(hi)&65535)*65536)+signed16(word(lo)))>>>0;}
 const mdioWrite=codePointer(0x1ed4a70,0x1ed4a78)-CB,mdioRead=codePointer(0x1ed4a84,0x1ed4a8c)-CB;
 check(mdioWrite===0x1edd0dc&&mdioRead===0x1edd12c,'Installierte MDIO-Codepointer');
 const DMAoffset=((word(0x1e5e604)&65535)*65536+signed16(word(0x1e5e608)))>>>0;
 check(DMAoffset===0xc2000,'DMA-Objektpointer aus FMan-Basis');
 const tracked=['src/analysis/check_ppc_platform_binding_3_337.mjs','src/analysis/verify_preservation_3_301.mjs'];
 const source_sha256=Object.fromEntries(tracked.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))]));
 check(sha256(fs.readFileSync(file))===ORIGINAL,'Original erhalten');
 return{ok:true,work_milestone:'3.337',created_utc:new Date().toISOString(),original_PPC_sha256:ORIGINAL,
  source_sha256,ranges:RANGES,assertions,static_only:true,original_instructions_executed:false,
  call_edges:edges.map(([FILE,target_FILE])=>({FILE,target_FILE,link:true})),resource_table:{VA:tableVA,FILE:tableVA-DB,entry_bytes:16,entry_count:count,selected_rows:[fman,...macs]},
  conditional_CCSR_base:ccsr,conditional_FMan_base:(ccsr+fman.offset)>>>0,
  base_contract:'CCSR0 stammt aus dem zuvor gebundenen Original-Resourcewrapper. Zahlen sind statische Pfadoperanden, keine gemessenen Liveadressen.',
  port_ID_bytes:portBytes,port_ID_stores:constantStores,port_selections:portSelections,
  MAC_object_fields:{base_offset:0x9c,MDIO_base_offset:0xa0,MDIO_delta:0x1120,MDIO_write_slot:0x78,MDIO_read_slot:0x7c,MDIO_write_FILE:mdioWrite,MDIO_read_FILE:mdioRead},
  MAC_constructor_choice:{parameter_halfword_offset:0x0e,less_or_equal_decimal:9999,chosen_FILE:0x1ed48e4,other_branch_FILE:0x1edc7f0,
   caller_parameter_word:0x000503e8,selected_halfword:1000,interpreted_as_PHY_address:false},
  MDIO_read_contract:{address_expression:'(r4 << 8) | r5',address_register_offset:8,command_offset:4,command_start_value:1,
   busy_status_offset:0x14,busy_mask:1,data_offset:0x10,output_halfword_pointer_register:6,
   controller_register_stores_present:true,PHY_data_write_proven:false,read_only_MMIO_helper:false,PHY_address_fixed_by_accessor:false},
  DMA_profile:{object_pointer_offset:0xe88,relative_to_FMan:DMAoffset,mode_register_offset:4,mode_store_FILE:0x1e5dfd4,
   configuration_offsets_read:[0x14,0x18,0x1c,0x20,0x21,0x34,0x38,0x3c,0x40,0x44,0x48],
   MMU_attributes_or_cache_coherence_proven:false,live_mode_value_proven:false,Independent_Mode_selected_in_original_proven:false},
  remaining_native_values:['Tatsaechlicher SVR/Revision und Objekt+20-Bypasszustand','Aktiver MAC-/MDIO-Port und externe PHYadresse/PHY-ID',
   'Clock/Pinmux/SerDes und Linkzustand','DMA-Moduswert, CPU-Adressabbildung sowie Cache-/Snoopattribute fuer neue eigene Speicherbereiche'],
  later_readonly_verification:['Nur nach ausdruecklicher Hardwarefreigabe: vorhandene IOS-Diagnosewerte zu SVR, aktiver MAC-/MDIO-Instanz, PHYadresse und PHY-ID sichern.',
   'SVR-Originalleseadresse unter bestaetigtem CCSRvertrag: E00E00A4. Nicht den alternativen softwarefesten P1023-1.0-Zweig als Messwert ausgeben.',
   'Aktuelle MAC-Objektfelder+9C/+A0 und FMan-Objektfeld+E88 in bereits gueltigem IOS-Kontext nur lesen; keine Initialisierer/Getter mit unbekannten Nebenwirkungen aufrufen.',
   'DMMR und zugehoerige CPU-MMU-/Cacheattribute nur getrennt bestaetigen. MDIO1EDD12C schreibt Controllerregister und ist dafuer keine schreibfreie Abfrage.'],
  hardware_access:false,MMIO_access:false,network_access:false,raw_original_exported:false,microcode_exported:false,
  limits:['Statische Originalkanten, kein durchgehender CPU-/Runtime-/Live-DMA-Beweis.',
   'F7-Instanz0/1 und Bytecodes1/2 sind MAC-Portslots, keine PHY-Busadressen.',
   'Die generischen PHY-Initialisierer bleiben getrennt; vorhandene Funktionsnamen/Strings beweisen keine Cisco-PHYbestueckung.',
   'Registeradress- und Callbackbindung berechtigen zu keiner nativen Initialisierung ohne geklaerte Boot-/Clock-/DMA-/PHYvoraussetzungen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
 const target=out==='-'?null:path.resolve(out);
 if(target){const rel=path.relative(ROOT,target);if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||fs.existsSync(target))throw Error('Neuer Beleg nur im Projekt');
  let parent=path.dirname(target);while(!fs.existsSync(parent))parent=path.dirname(parent);const physical=path.relative(fs.realpathSync(ROOT),fs.realpathSync(parent));if(physical==='..'||physical.startsWith('..'+path.sep)||path.isAbsolute(physical))throw Error('Belegvorfahr ausserhalb Projekt');}
 const r=checkPPCPlatformBinding(file);if(target)fs.writeFileSync(target,JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:r.ok,static_assertions:r.assertions,original_call_edges:r.call_edges.length,FMan_base:r.conditional_FMan_base.toString(16),ports:r.port_selections,hardware:false}));
}
