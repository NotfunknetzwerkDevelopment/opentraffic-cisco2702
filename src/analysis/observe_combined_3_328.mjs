/* Ein echter gemeinsamer C-Einstieg, zweimal nacheinander im selben Modell-RAM.
 * Beobachtet Suitegrenzen, ABI und Stack; keine Engineaenderung oder Hardware.
 */
import{PPC32}from'./ppc32_integer_model.mjs';import{ownModelMemory,invokeOwn}from'./offline_ppc_calls_3_308.mjs';
export const SUITES=[['nf_rx_snapshot_selftest',14132],['nf_rx_layout_selftest',2085],['nf_its_g5_selftest',1019],['nf_gn_shb_selftest',2247],['nf_snapshot_shb_selftest',447],['nf_its_pdu_header_selftest',1215]];
const STACK=0x44000000,SP=STACK+0xff00,STACKEND=STACK+0x10000,RESULT=0x45000000,COUNT=RESULT+0x20,TABLE=RESULT+0x40,RET=0x0a0025b4,BUDGET=30000000;
export function observeCombined(elf) {
 let assertions=0;const check=(v,m)=>{assertions++;if(!v)throw Error('Gesamttestbeobachtung: '+m);};
 const entry=elf.symbols.get('nf_all_offline_selftest'),query=elf.symbols.get('nf_all_offline_results'),entries=new Map(SUITES.map(([name],i)=>[elf.symbols.get(name),i]));
 check(!!entry&&!!query&&entries.size===6&&!entries.has(undefined),'Alle neuen Funktionssymbole');
 for(let i=0;i<elf.sections.length;i++){const a=elf.sections[i],end=BigInt(a.base)+BigInt(a.size);check(end<=0x100000000n&&!(a.base<STACKEND&&end>BigInt(STACK))&&!(a.base<RESULT+0x200&&end>BigInt(RESULT)),'ELF/Stack/Result disjunkt');
  for(let j=0;j<i;j++){const b=elf.sections[j];check(a.base+a.size<=b.base||b.base+b.size<=a.base,'ALLOC-Abschnitte disjunkt');}}
 const m=ownModelMemory(elf);m.map('combined-result-with-guards',RESULT,0x200,'rw',Buffer.alloc(0x200,0xa5));
 m.writeBytes(STACK,Buffer.alloc(64,0x5b));m.writeBytes(STACKEND-128,Buffer.alloc(128,0x7c));
 for(const s of elf.sections.filter(s=>s.type===8))check(m.readBytes(s.base,s.size).every(v=>v===0),'NOBITS einmal anfangs null');
 const kept=[2,...Array.from({length:19},(_,i)=>i+13)],passes=[];
 for(let pass=1;pass<=2;pass++) {
  const beforeOutput=Buffer.from(m.readBytes(RESULT,0x200)),c=new PPC32(m);kept.forEach(r=>c.r[r]=(0xa5000000+r*0x10001)>>>0);const saved=kept.map(r=>c.r[r]);
  c.r[1]=SP;c.r[3]=COUNT;c.pc=entry;c.lr=RET;c.cr=0x5a5a5a5a;let minimumSP=SP,active=null;const observed=[];
  while(c.pc!==RET) {
   if(c.steps>=BUDGET)throw Error('Gesamttest-Modellbudget');
   if(active&&c.pc===active.return_pc){const count=m.read32(active.counter_pointer);check(c.r[1]===active.SP&&kept.every((r,i)=>c.r[r]===active.kept[i])&&(c.cr&0x00fff000)===active.CR,'Interner Suitecall stellt ABI tatsaechlich wieder her');
    check((c.r[3]>>>0)===0&&count===SUITES[active.index][1],'Interne Suite '+SUITES[active.index][0]+' Status='+c.r[3]+' CHECKs='+count);
    observed.push({index:active.index,name:SUITES[active.index][0],entry:active.entry,return_pc:active.return_pc,entry_SP:active.SP,counter_pointer:active.counter_pointer,checks:count,return_status:c.r[3]>>>0,steps:c.steps-active.start_step,ABI_restored:true});active=null;}
   if(entries.has(c.pc)){check(!active,'Keine ueberlappenden Selbsttesteinstiege');const index=entries.get(c.pc);check(index===observed.length,'Tatsaechliche Suite-Reihenfolge');m.locate(c.r[3],4,'w');
    active={index,entry:c.pc,return_pc:c.lr,SP:c.r[1],counter_pointer:c.r[3],kept:kept.map(r=>c.r[r]),CR:c.cr&0x00fff000,start_step:c.steps};}
   try{c.step();}catch(e){throw Error(e.message+' '+JSON.stringify(c.trace()));}
   minimumSP=Math.min(minimumSP,c.r[1]);if(c.r[1]<STACK+64||c.r[1]>SP)throw Error('SP ausserhalb eigener Stackgrenzen');
  }
  check(!active&&observed.length===6&&c.r[3]===0,'Ein Gesamteinstieg mit sechs abgeschlossenen echten Calls');
  check(c.r[1]===SP&&kept.every((r,i)=>c.r[r]===saved[i])&&(c.cr&0x00fff000)===(0x5a5a5a5a&0x00fff000),'Gesamteinstieg-ABI');
  const total=m.read32(COUNT);check(total===21145,'Gesamtsumme bestehender CHECKs');const want=Buffer.from(beforeOutput);want.writeUInt32BE(total,COUNT-RESULT);
  check(Buffer.from(m.readBytes(RESULT,0x200)).equals(want),'Gesamttest schreibt nur vier externe Zaehlerbytes');
  const queried=invokeOwn(m,query,[TABLE]),table=Array.from({length:24},(_,i)=>m.read32(TABLE+4*i)),expected=SUITES.flatMap(([,n])=>[n,n,0,4]);
  check(queried.result===0&&JSON.stringify(table)===JSON.stringify(expected),'Echte C-Teilergebnisaufzeichnung');expected.forEach((v,i)=>want.writeUInt32BE(v,TABLE-RESULT+4*i));
  check(Buffer.from(m.readBytes(RESULT,0x200)).equals(want),'Ergebnisquery exakt96Byte und Guards');
  check(m.readBytes(STACK,64).every(v=>v===0x5b)&&m.readBytes(STACKEND-128,128).every(v=>v===0x7c),'Unterer und oberer Stackguard');check(m.misalignedCount===0,'Keine ungeraden Modellzugriffe');
  passes.push({pass,checks:total,result:c.r[3],steps:c.steps,minimum_SP:minimumSP,maximum_stack_use:SP-minimumSP,SP_bounds_observed_steps:c.steps,observed_suite_calls:observed,outer_ABI_restored:true,per_suite_ABI_restored:true,misaligned_accesses:m.misalignedCount,query_steps:queried.steps,query_words:table});
 }
 check(passes[0].checks===passes[1].checks&&passes[0].steps===passes[1].steps&&passes[0].maximum_stack_use===passes[1].maximum_stack_use,'Wiederverwendung ohne BSS-Reset numerisch gleich');
 return{passes,assertions,model_step_limit_per_pass:BUDGET,one_memory_instance:true,BSS_reset_between_passes:false,own_stack_bytes:0x10000,stack_start:STACK,initial_SP:SP,result_base:RESULT,per_suite_ABI_observed:true,
  allocation_sections:elf.sections.map(s=>({base:s.base,bytes:s.size,type:s.type,flags:s.flags})),hardware_access:false};
}
