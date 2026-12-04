/* Originale begrenzte PPC-Pfade nur in explizitem synthetischem RAM.
 * Keine erfundenen Helferrückläufe, MMIO-Stores, echte Freigabe oder Lease.
 * node check_ppc_release_body_3_306.mjs ORIGINAL_PPC NEUER_BELEG (oder -)
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';
import {PPC32ScalarMSR} from './ppc32_scalar_msr_3_303.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork305} from './verify_preservation_3_306.mjs';
const [input,output]=process.argv.slice(2);
if(process.argv.length!==4||!input||!output)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');
if(output!=='-'&&fs.existsSync(output))throw Error('Vorhandenen Beleg erhalten');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),preservation=verifyWork305(root);
const bytes=fs.readFileSync(input),originalSHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db';
if(sha256(bytes)!==originalSHA)throw Error('Unbekanntes PPC-Original');
const CB=0x01003000,DB=0x021177a0,va=p=>(p+CB)>>>0;
const ranges={
 entry:[0x301fd8,0x302070,'5930977385404c51be80becf843701c0758887d1b8a7f03e64071dd20e28caed'],
 ref_branch:[0x302d44,0x302da8,'7e910864026cdbf5c464609f860efe22ab4154b3b0e2e4d953134bbdd10ed1ca'],
 epilogue:[0x302e1c,0x302e7c,'9b96efb39dbe2ab73a71fa29f56ed1256b2ba25132320a780595418752c02b17'],
 stack_reader:[0x408b70,0x408b80,'d9f6b9fb1f54394fa95e8157019d2d7405312da7def11c7833d8211fcc37c85e'],
 level_enter:[0x53bce0,0x53bd70,'844d121989648b5b09a143690aa9b51022f6143a43483d04ac493adeee1e882a'],
 level_restore:[0x53bc34,0x53bcd4,'36be9e8b36819ef115f3fd49e1bf5fdef1019f52327840deb9b637a67b840fc1'],
 global_reader:[0x39724c,0x397258,'e93bb9f79f341db5ed5d5d346c78c21d73414aa8c24f4a407d010e4ff6aa7d7e'],
 standard_callback:[0x1ae238,0x1ae23c,'f332ea5b5437103cbb6f1508679da89eec9288ad775c96c439a17fccabe3de8e'],
 retain_leaf:[0x2fd268,0x2fd278,'8240110bebfa0e021f5245bfaf5d242d242dc7d84b1da2e59dded026cd59730d']
};
let assertions=0,totalSteps=0;const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
for(const [name,[a,b,h]]of Object.entries(ranges))if(h)check(sha256(bytes.subarray(a,b))===h,'Bereich '+name);
const anchors=new Map([
 [0x302030,0x48106b41],[0x302048,0x80183da4],[0x302050,0x4e800421],[0x30205c,0x48239c85],
 [0x302060,0xa8db001c],[0x302068,0x2f860001],[0x30206c,0x40be0cd8],[0x302d44,0x409d0064],
 [0x302d4c,0x48094501],[0x302d80,0xa13b001c],[0x302d88,0x3929ffff],[0x302d90,0xb13b001c],
 [0x302da0,0x4e800421],[0x302e20,0x48238e15],[0x53bd30,0x91690080],
 [0x53bc78,0x90090080],[0x53bcb4,0x90090080]
]);
for(const[p,w]of anchors)check(bytes.readUInt32BE(p)===w,'Originalanker '+p.toString(16));
const CALLBACK=0x04733da4,REQUESTED=0x04bdfda4,CURRENT=0x04bdff54,FLAG=0x04c168dc,TABLE=0x04060470;
const DEBUG=[0x0563e368,0x0563e254,0x0563a35c];
const originalInitials=[CALLBACK,REQUESTED,CURRENT,FLAG,...DEBUG].map(VA=>{
 const FILE=VA-DB,present=FILE>=0&&FILE+4<=bytes.length;
 return {VA,FILE,file_bytes_present:present,value:present?bytes.readUInt32BE(FILE):null,live_value_measured:false};
});
check(originalInitials[0].value===va(0x1ae238)&&originalInitials[1].value===6,'Dateianfangsvorgaben');
const P=0x60000000,POOL=0x61000000,STACK=0x62000000,SP=STACK+0x3f00,RET=0x70000000,FOREIGN=0x70001000,HOOK=0x70002000;
const MMIOStops=[va(0x53bd30),va(0x53bc78),va(0x53bcb4)];
function fixture(o={}) {
 const m=new Memory();
 for(const[name,[a,b]]of Object.entries(ranges))m.map(name,va(a),b-a,'rx',bytes.subarray(a,b));
 m.map('synthetic-stack',STACK,0x4000,'rw');m.map('synthetic-packet',P,0x500,'rw');m.map('synthetic-pool',POOL,0x200,'rw');
 const values=new Map([[CALLBACK,o.callback??va(0x1ae238)],[REQUESTED,o.requested??6],[CURRENT,o.current??6],[FLAG,o.flag??0]]);
 DEBUG.forEach((a,i)=>values.set(a,o.debug?.[i]??0));
 for(const value of [o.current??6,o.requested??6])values.set((TABLE+((value<<2)>>>0))>>>0,o.table??3);
 for(const [a,v]of values){m.map('synthetic-global-'+a.toString(16),a,4,'rw');m.write32(a,v);}
 m.write16(P+0x1c,o.reference??2);m.write32(P+0x20,0x65001000);m.write32(P+0x24,0x65001080);
 m.write32(P+0xb0,POOL);m.write32(P+0x394,o.hook??0);
 const c=new PPC32ScalarMSR(m,o.msr??0x02009200);c.r[1]=SP;c.r[3]=o.nullPacket?0:P;c.lr=RET;
 for(let i=14;i<32;i++)c.r[i]=(0xa5000000+i*0x10001)>>>0;
 const packetBefore=Buffer.from(m.readBytes(P,0x500)),stores=[];
 for(const name of ['write8','write16','write32']){const old=m[name].bind(m);m[name]=(a,v)=>{
  stores.push({address:a>>>0,width:Number(name.slice(5))/8,value:v>>>0,PC:c.pc,scalar_MSR:c.scalarMSR});return old(a,v);};}
 return {m,c,stores,packetBefore};
}
function run(c,start,stops,budget=200){c.pc=start;const before=c.steps;
 while(!stops.includes(c.pc)) {if(c.steps-before>=budget)throw Error('Modellbudget');c.step();}
 const n=c.steps-before;totalSteps+=n;return n;
}
function release(o) {
 const f=fixture(o),{m,c}=f,initialMSR=c.scalarMSR,kept=Array.from(c.r.slice(14));
 const n=run(c,va(0x301fd8),[RET,0,FOREIGN,HOOK,va(0x302070),va(0x302da8),va(0x2fe908),...MMIOStops]);
 const signed=(o.reference<<16)>>16,lower=((o.current??6)|0)<((o.requested??6)|0);
 let expectedStop,decrement=false;
 if(o.nullPacket)expectedStop=RET;
 else if(o.callback!==undefined&&o.callback!==va(0x1ae238))expectedStop=o.callback;
 else if(lower)expectedStop=va(0x53bd30);
 else if(signed===1)expectedStop=va(0x302070);
 else if(signed<1)expectedStop=va(0x302da8);
 else if(o.debug?.some(Boolean))expectedStop=va(0x2fe908);
 else {decrement=true;expectedStop=o.hook?o.hook:(o.flag&&o.table<=3?va(0x53bcb4):va(0x53bc78));}
 const expectedPacket=Buffer.from(f.packetBefore);if(decrement)expectedPacket.writeUInt16BE((o.reference-1)&65535,0x1c);
 check(c.pc===expectedStop,'Releasegrenze '+JSON.stringify(o));
 check(Buffer.from(m.readBytes(P,0x500)).equals(expectedPacket),'Nur erwartete Referenzänderung');
 check(m.read32(P+0x20)===0x65001000&&m.read32(P+0x24)===0x65001080&&m.read32(P+0xb0)===POOL,'Zeiger bis Halt');
 check(f.stores.every(s=>s.address>=STACK&&s.address+s.width<=STACK+0x4000||s.address===P+0x1c&&s.width===2),'Nur Stack/Referenzstores');
 check(m.read32(CURRENT)===(o.current??6)&&m.read32(REQUESTED)===(o.requested??6),'Keine Niveauglobalmutation vor MMIO');
 check(c.scalarMSR===((lower||decrement&&!o.hook)?initialMSR&~0x8000:initialMSR)>>>0,'Skalarer MSR bis Halt');
 check(m.misalignedCount===0,'Null ungerade Zugriffe');
 if(!o.nullPacket&&o.callback===undefined)check(m.read32(SP-96+8)===RET-4,'Stackhelfer tatsächlich ausgeführt');
 if(MMIOStops.includes(c.pc)) {
  const operand=c.pc===va(0x53bd30)?c.r[11]:c.r[0],expected=o.flag?Math.max(o.table,4):o.table;
  check(operand===expected,'Numerischer Storeoperand, keine Registersemantik');
 }
 if(o.hook&&decrement)check(c.r[3]===P,'Hookargument nach Dekrement');
 if(o.nullPacket)check(c.r[1]===SP&&kept.every((v,i)=>c.r[14+i]===v),'Nullpfad vollständiger ABI-Rücklauf');
 return {...o,reference_signed:signed,reference_after:m.read16(P+0x1c),decrement_executed:decrement,
  stop_VA:c.pc,stop_FILE:c.pc>=CB&&c.pc<0x10000000?c.pc-CB:null,steps:n,scalar_MSR:c.scalarMSR,
  reference_store_observation:f.stores.find(s=>s.address===P+0x1c&&s.width===2)??null,
  returned_to_caller:c.pc===RET,MMIO_store_executed:false,unknown_callee_executed:false};
}
const releaseCases=[];
for(const reference of [0,1,2,3,0x7fff,0x8000,0xffff])for(const current of [5,6,7])
 for(const msr of [0x02001200,0x02009200])for(const flag of [0,1])for(const table of [0,3,4,9])
 releaseCases.push(release({reference,current,requested:6,msr,flag,table}));
const boundaryCases=[];
for(const callback of [0,FOREIGN])boundaryCases.push(release({reference:2,callback,current:6,table:3}));
for(const debug of [[1,0,0],[0,1,0],[0,0,1],[1,1,1]])boundaryCases.push(release({reference:2,debug,current:6,table:3}));
boundaryCases.push(release({reference:2,hook:HOOK,current:6,table:3}));
for(const msr of [0x02001200,0x02009200])boundaryCases.push(release({reference:2,nullPacket:true,current:6,table:3,msr}));
const signedPairs=[[0,0],[0,1],[1,0],[0x80000000,0],[0,0x80000000],[0xffffffff,0],[0,0xffffffff],
 [0x7fffffff,0x80000000],[0x80000000,0x7fffffff]];
const levelCases=[];
for(const [current,requested]of signedPairs)for(const flag of [0,1])for(const table of [0,3,4,0xffffffff]) {
 const f=fixture({current,requested,flag,table}),{m,c}=f,initial=c.scalarMSR;c.r[3]=requested;
 const fast=(current|0)>=(requested|0),n=run(c,va(0x53bce0),[RET,va(0x53bd30)]);
 check(c.pc===(fast?RET:va(0x53bd30)),'Vorzeichenbehafteter Niveauvergleich');
 check(c.scalarMSR===(fast?initial:(initial&~0x8000)>>>0),'Skalarer Niveau-MSR');
 check(fast?c.r[3]===current:c.r[11]===(flag?Math.max(table,4):table),'Alter Wert oder MMIO-Operand');
 check(m.read32(CURRENT)===current&&f.stores.length===0,'Kein Niveau-/MMIO-Store');
 levelCases.push({current,requested,flag,table,fast_return:fast,stop:c.pc,steps:n});
}
const retainCases=[];
for(const reference of [0,1,2,0x7fff,0x8000,0xffff]) {
 const f=fixture({reference}),{m,c}=f;c.r[3]=P;const n=run(c,va(0x2fd268),[RET]);
 check(m.read16(P+0x1c)===((reference+1)&65535),'Isoliertes Referenzblatt modulo 16 Bit');
 const expected=Buffer.from(f.packetBefore);expected.writeUInt16BE((reference+1)&65535,0x1c);
 check(Buffer.from(m.readBytes(P,0x500)).equals(expected),'Retainblatt ändert nur Referenz');
 check(n===4&&c.r[1]===SP&&m.misalignedCount===0,'Blattgrenze');
 retainCases.push({reference,after:m.read16(P+0x1c),steps:n,isolated_leaf_only:true,atomic_acquisition_proven:false});
}
if(sha256(fs.readFileSync(input))!==originalSHA)throw Error('Original geändert');
const after=verifyWork305(root);if(JSON.stringify(after)!==JSON.stringify(preservation))throw Error('Basis geändert');
const storeObservations=[...releaseCases,...boundaryCases].map(c=>c.reference_store_observation).filter(Boolean);
const scalarEESet=storeObservations.filter(s=>s.scalar_MSR&0x8000).length;
check(storeObservations.length===97&&scalarEESet===49&&storeObservations.every(s=>s.PC===va(0x302d90)),
 'MSR am tatsächlichen Referenzstore getrennt von späterem Halt');
if(releaseCases.length!==336||boundaryCases.length!==9||levelCases.length!==72||retainCases.length!==6||
 assertions!==3301||totalSteps!==22929||[...releaseCases,...boundaryCases].filter(c=>c.decrement_executed).length!==97)
 throw Error('Fest gebundener Prüfumfang 3.306 abweichend');
const sources=['src/analysis/check_ppc_release_body_3_306.mjs','src/analysis/verify_preservation_3_306.mjs',
 'src/analysis/ppc32_scalar_msr_3_303.mjs','src/analysis/ppc32_isel_3_275.mjs','src/analysis/ppc32_integer_model.mjs'];
const report={ok:true,work_milestone:'3.306',created_utc:new Date().toISOString(),hardware_access:false,
 original_PPC_sha256:originalSHA,code_bias:CB,data_bias:DB,
 ranges:Object.fromEntries(Object.entries(ranges).map(([name,[a,b]])=>[name,{FILE_begin:a,FILE_end_exclusive:b,sha256:sha256(bytes.subarray(a,b))}])),
 anchors:[...anchors].map(([FILE,word])=>({FILE,word:word.toString(16).padStart(8,'0')})),original_data_initials:originalInitials,
 release_cases:releaseCases,boundary_cases:boundaryCases,level_cases:levelCases,isolated_retain_cases:retainCases,
 assertions,original_instruction_steps:totalSteps,actual_decrement_model_cases:[...releaseCases,...boundaryCases].filter(c=>c.decrement_executed).length,
 reference_store_MSR_observations:{stores:storeObservations.length,scalar_mask_8000_set:scalarEESet,
  scalar_mask_8000_clear:storeObservations.length-scalarEESet,hardware_IRQ_observation:false},
 connected_execution_until_stop:true,unknown_callee_return_assumed:false,MMIO_stores_executed:false,
 actual_memory_free_executed:false,hardware_PPC_execution:false,IRQ_cache_DMA_semantics:false,
 source_lifetime_or_exclusive_lease_proven:false,PPC_reference_acquisition_atomic_proven:false,
 original_bytes_exported:false,preservation:after,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),
 limits:['Alle Paket-, Pool-, Callback-, Debug-, Tabellen- und Niveauwerte sind ausdrücklich synthetisch; Dateianfangswerte sind keine Livewerte.',
  'Nur der Standard-BLR-Callback wird ausgeführt; abweichende Ziele stoppen vor ihrer ersten Instruktion.',
  'Nichtnullpfade enden vor unbekannten Calls, Diagnoseabschnitten oder MMIO-Stores. Kein vollständiger Freigaberücklauf.',
  'SYNC/ISYNC sind nur sequentielle Modellbeobachtungen und MSR nur skalar. Keine reale Sperrwirkung oder DMA-Sichtbarkeit.',
  'Das isolierte Referenzblatt ist kein sicherer Retain-Erwerb; 16-Bit-Umlauf wird getrennt vom gültigen positiven Bereich gezeigt.']};
if(output!=='-')fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,release_cases:releaseCases.length,boundary_cases:boundaryCases.length,level_cases:levelCases.length,
 retain_cases:retainCases.length,assertions,steps:totalSteps,decrement_cases:report.actual_decrement_model_cases,hardware:false}));
