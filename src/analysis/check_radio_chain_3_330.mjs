/* Originaler RAMpfad bis Diagnose-/Loggerentry, keine erfundenen Rueckgaben. */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{A32Memory}from'./a32_subset_3_304.mjs';import{RadioValidatorCPU}from'./radio_validator_cpu_3_330.mjs';
import{loadOriginalARM}from'./arm_records_3_304.mjs';import{sha256}from'./verify_preservation_3_301.mjs';import{verifyWork329}from'./verify_preservation_3_330.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const ENTRY=0xd308dbfc,ASSERT=0xd3001b14,LOGGER=0xd30821c8,G=0xd35a2568,H=0xd35a29c0,T=0x61002000,STACK=0x62000000,SP=STACK+0x180,RET=0x66000000;
const RANGES={chain:[ENTRY,0xd308df1c,'2ddc5827840ad16503abdc9d5136e5e6ecfd509a1ba95bb76c1de59a3942f393'],
 divide:[0x26fd4,0x270ec,'66803077f355077e8d81849da283edbc7c71a7b76458836ab5b8bfbd760097a2'],
 labels:[0xd102d3b8,0xd102d5d0,null],rate_builder:[0xd302842c,0xd302844c,'405463a3744bd2e577b9b2dd32686da7d00d6c2f00561f1c1e09fcbe3d948405'],
 gain_builder:[0xd3028684,0xd3028694,'8007cc6667126b20d4cb23a8804d0787a2663db7aa5bf3e5731f44de6f583a5b']};
class Trace extends A32Memory{
 constructor(){super();this.events=[];this.record=false;}
 event(op,a,n,v){if(this.record)this.events.push({op,a,n,v:v>>>0,pc:this.currentPC});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}
 read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}
 read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}
 write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}
 write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
const u32=n=>Number(BigInt.asUintN(32,BigInt(n))),s16=n=>Number(BigInt.asIntN(16,BigInt(n))),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function checkRadioChain(file){
 const before=verifyWork329(ROOT),im=loadOriginalARM(file);let assertions=0,steps=0;
 const check=(v,m)=>{assertions++;if(!v)throw Error(m);};
 for(const[name,[a,b,digest]]of Object.entries(RANGES))if(digest)check(sha256(im.read(a,b-a))===digest,'Originalhash '+name);
 const labelMap={0x24:0xd102d3c8,0x25:0xd102d42c,0x2b:0xd102d454,0x30:0xd102d488,0x35:0xd102d4b8,0x37:0xd102d51c,0x39:0xd102d540,0x3b:0xd102d5b0};
 const anchors=[[0xd308dc5c,0xe0632002],[0xd308dd4c,0x8a000008],[0xd308de98,0xe1d626f0],[0xd308de9c,0xe1d636f2],[0xd308ded8,0xe5862000],[0xd308dedc,0xe5836000],[0xd308df18,0xe12fff3c],
  [0xd3028438,0xe3a03d05],[0xd302843c,0xe1c430bc],[0xd3028440,0xe3a03001],[0xd3028444,0xe5c4300e],[0xd3028448,0xe5c4300f],[0xd3028684,0xe3a03000],[0xd3028688,0xe1c436b0],[0xd302868c,0xe3a02b0a],[0xd3028690,0xe1c426b2]];
 for(const[a,w]of anchors)check(im.word(a)===w,'Originalanker');
 const labelBytes=im.read(0xd102d3b8,0x218);for(const [line,address]of Object.entries(labelMap))check(labelBytes.indexOf(0,address-0xd102d3b8)>address-0xd102d3b8,'Originaldiagnosetext '+line);
 const defaults={L:4890000,TL:4900000,TR:5900000,R:5910000,S:320,E:1,F:1,step:1000,err:0,min:0,max:10240};
 function bytes(o={}){const p={...defaults,...o},b=Buffer.alloc(0x78,0xa5);for(const[k,at]of[['L',0x10],['TL',0x18],['TR',0x1c],['R',0x14],['step',0x20],['err',0x24]])b.writeUInt32LE(p[k],at);
  b.writeUInt16LE(p.S,0xc);b[0xe]=p.E;b[0xf]=p.F;b.writeUInt16LE(p.min&65535,0x60);b.writeUInt16LE(p.max&65535,0x62);return{p,b};}
 function fixture(g={}){const m=new Trace();for(const[name,[a,b]]of Object.entries(RANGES))if(name==='chain'||name==='divide')m.map(name,a,b-a,'rx',im.read(a,b-a));
  const gb=Buffer.alloc(0x38,0x69);gb.writeUInt32LE(g.a??0xa5a5a5a5,0x18);gb.writeUInt32LE(g.b??0x5a5a5a5a,0x1c);gb.writeUInt32LE(g.flag??0,0x20);gb.writeUInt32LE(g.q??0x12345678,0x24);
  m.map('own-G-with-guards',G-16,gb.length,'rw',gb);const hb=Buffer.alloc(36,0x47);hb.writeUInt32LE(0x71000040,16);m.map('own-head-with-guards',H-16,hb.length,'rw',hb);
  m.map('own-stack-with-guards',STACK,0x300,'rw',Buffer.alloc(0x300,0x6d));return m;}
 function addT(m,address,b){const all=Buffer.alloc(b.length+32,0x93);all.set(b,16);m.map('own-T-'+address.toString(16),address-16,all.length,'rw',all);}
 // Unabhaengige Rechen-/Storeoracle. Nur Eingabebytes, keine CPUregister.
 function oracle(p,gb,head,address){const want=Buffer.from(gb),stores=[],calls=[];let line=null,halves=0;
  let a=gb.readUInt32LE(0x18),b=gb.readUInt32LE(0x1c);const flag=gb.readUInt32LE(0x20);
  const store=(at,v)=>{want.writeUInt32LE(v,at-(G-16));stores.push({a:at,n:4,v});};
  const call=(entry,n,d,lr)=>calls.push({entry,n,d,lr});
  if(!(p.L<=p.TL&&p.TL<=p.TR&&p.TR<=p.R))line=0x24;
  else if(p.R-p.L>0x555554)line=0x25;
  else if(!flag){a=4*p.F;b=p.S*p.E;store(G+8,a);store(G+12,b);
   if(!a||!b)line=0x2b;
   else{while(a%2===0&&b%2===0){a/=2;b/=2;halves++;}if(halves){store(G+8,a);store(G+12,b);}
    if(b>=161*a)line=0x30;
    else{call(0x26fd4,0x7fffffff,a,0xd308dd90);store(G+20,Number(0x7fffffffn/BigInt(a)));call(0x26fd4,0x7fffffff,b,0xd308dda0);store(G+16,Number(0x7fffffffn/BigInt(b)));}}}
  else if(u32(BigInt(p.S)*BigInt(p.E)*BigInt(a))!==u32(BigInt(b)*4n*BigInt(p.F)))line=0x35;
  if(!line){if(p.err>=p.step)line=0x37;else{for(const[n,lr]of[[p.TL,0xd308de50],[p.TR,0xd308de6c]]){call(0x270c8,n,p.step,lr);call(0x26fd4,n,p.step,0x270d8);if(BigInt(n)%BigInt(p.step)>BigInt(p.err)){line=0x39;break;}}}}
  if(!line&&s16(p.min)>=s16(p.max))line=0x3b;
  if(!line){stores.push({a:address,n:4,v:head},{a:H,n:4,v:address});}
  return{gb:want,stores,calls,line,halves,a,b};
 }
 const results=[];
 function execute(m,address,p,name,syntheticCorrupt=false){const initialT=Buffer.from(m.readBytes(address-16,0x98)),initialG=Buffer.from(m.readBytes(G-16,0x38)),initialHead=Buffer.from(m.readBytes(H-16,36)),stack=Buffer.from(m.readBytes(STACK,0x300));
  const oldHead=initialHead.readUInt32LE(16),expected=oracle(p,initialG,oldHead,address),c=new RadioValidatorCPU(m);for(let i=0;i<15;i++)c.r[i]=(0x81000000+i*0x10203)>>>0;c.pc=ENTRY;c.r[0]=address;c.r[13]=SP;c.r[14]=RET;
  const saved=Array.from(c.r),calls=[];m.events=[];m.record=true;let minSP=SP;
  while(c.pc!==ASSERT&&c.pc!==LOGGER){if(c.steps>=4000)throw Error('Originalbudget '+name);
   if(c.pc===0x26fd4||c.pc===0x270c8)calls.push({entry:c.pc,n:c.r[0],d:c.r[1],lr:c.r[14]});c.step();minSP=Math.min(minSP,c.r[13]);}
  m.record=false;steps+=c.steps;const writes=m.events.filter(e=>e.op==='w'),nonStack=writes.filter(e=>e.a<STACK||e.a>=STACK+0x300).map(({a,n,v})=>({a,n,v}));
  check(eq(nonStack,expected.stores),name+' genaue externe Storefolge einschliesslich frueher G-Wirkungen');
  check(eq(calls,expected.calls),name+' echte Divisionsaufrufe mit Operanden und Ruecksprungadressen');
  check(Buffer.from(m.readBytes(G-16,0x38)).equals(expected.gb),name+' ganze Gbytes und Guards');
  const wantT=Buffer.from(initialT),wantH=Buffer.from(initialHead);if(!expected.line){wantT.writeUInt32LE(oldHead,16);wantH.writeUInt32LE(address,16);}
  check(Buffer.from(m.readBytes(address-16,0x98)).equals(wantT)&&Buffer.from(m.readBytes(H-16,36)).equals(wantH),name+' T/Head und Nachbarn');
  const wantS=Buffer.from(stack);[4,5,6,7,8,10,14].forEach((r,i)=>wantS.writeUInt32LE(saved[r],SP-28-STACK+4*i));
  const wrappers=calls.filter(x=>x.entry===0x270c8);if(wrappers.length){const last=wrappers.at(-1);[last.n,last.d,last.lr].forEach((v,i)=>wantS.writeUInt32LE(v,SP-60-STACK+4*i));}
  if(!expected.line)[p.TL,p.TR,p.R].forEach((v,i)=>wantS.writeUInt32LE(v,SP-48-STACK+4*i));
  check(Buffer.from(m.readBytes(STACK,0x300)).equals(wantS)&&c.r[13]===SP-48,name+' ganzer Stack, aktiver Frame und Loggerargumente');
  check(minSP===(wrappers.length?SP-60:SP-48),name+' tiefster SP');
  check(writes.every(e=>e.n===4),name+' ausschliesslich gebundene 32Bit-Stores');
  if(expected.line)check(c.pc===ASSERT&&c.r[0]===0xd102d3b8&&c.r[1]===expected.line&&c.r[2]===0&&c.r[3]===labelMap[expected.line]&&!c.trace.some(x=>x.PC===ASSERT||x.PC===LOGGER),name+' echte Diagnosekante vor Eintritt');
  else check(c.pc===LOGGER&&c.r[0]===0xd3096708&&c.r[1]===0&&c.r[2]===0xd1024e7c&&c.r[3]===p.L&&c.r[14]===0xd308df1c,name+' echte Loggerargumente nach Publikation, Callee unbetreten');
  check(m.misalignedCount===0,name+' Alignment');
  const row={name,input:p,synthetic_corrupt_G:syntheticCorrupt,initial_G_words:[8,12,16,20].map(o=>initialG.readUInt32LE(16+o)),final_G_words:[8,12,16,20].map(o=>expected.gb.readUInt32LE(16+o)),common_binary_factors_removed:expected.halves,steps:c.steps,stop:c.pc,diagnostic_line:expected.line,minimum_SP:minSP,external_stores:nonStack,real_helper_calls:calls,published:!expected.line,initial_head:oldHead,node:address};results.push(row);return row;
 }
 function single(name,o={},g={},corrupt=false){const{p,b}=bytes(o),m=fixture(g);addT(m,T,b);return execute(m,T,p,name,corrupt);}
 for(const [S,E,F]of[[320,1,1],[640,1,1],[641,1,1],[643,1,1],[644,1,1],[645,1,1],[6,1,3],[10,2,3],[120,2,5],[0,1,1],[320,0,1],[320,1,0],[65535,255,255]])single('fresh-rate-'+[S,E,F].join('-'),{S,E,F});
 for(const[min,max]of[[-32768,32767],[32767,-32768],[-1,0],[0,0],[32767,32767],[-32768,-32768],[-1,-2]])single('signed-gain-'+min+'-'+max,{min,max});
 for(const[step,err,TL,TR]of[[0,0,4900000,5900000],[1000,1000,4900000,5900000],[3,0,4900000,5900000],[1000,0,4900000,5900001],[1000,999,4900001,5900001],[1,0,4900000,5900000]])single('step-'+[step,err,TL,TR].join('-'),{step,err,TL,TR});
 for(const[L,TL,TR,R]of[[2,1,3,4],[0,2,1,4],[0,1,3,2],[0,0,0x555555,0x555555],[0,0,0x555554,0x555554],[0x80000000,0x80000000,0x80000000,0x80000000]])single('bounds-'+[L,TL,TR,R].join('-'),{L,TL,TR,R,step:1});
 for(const[a,b]of[[1,80],[1,79],[0,0],[0x80000001,80]])single('cached-'+a+'-'+b,{}, {a,b,flag:1},a===0||a>0x7fffffff);
 single('cached-zero-rate',{S:0,E:0,F:0},{a:0,b:0,flag:1},true);
 // Getrennte lebende T-Objekte, keine Hostmutation von G/Head zwischen Starts.
 for(const mismatch of[false,true]){const m=fixture(),one=bytes(),two=bytes({S:mismatch?641:640,F:2}),three=bytes({S:320});addT(m,T,one.b);addT(m,T+0x100,two.b);addT(m,T+0x200,three.b);
  const a=execute(m,T,one.p,'handoff-fresh-'+mismatch),b=execute(m,T+0x100,two.p,'handoff-cached-'+mismatch),c=execute(m,T+0x200,three.p,'handoff-third-'+mismatch);
  check(a.published&&b.published===!mismatch&&c.published,'Zusammenhaengender G-/Head-Handoff');check(b.initial_head===T&&c.initial_head===(mismatch?T:T+0x100),'Kopf aus vorherigem realen Store erhalten');
  check(Buffer.from(m.readBytes(T,4)).readUInt32LE()===0x71000040,'Altes T1-Linkwort bis Schluss erhalten');}
 const after=verifyWork329(ROOT);check(eq(before,after),'Alte Artefakte stabil');check(sha256(fs.readFileSync(file))===im.source_sha256,'Original unveraendert');
 const sources=['src/analysis/check_radio_chain_3_330.mjs','src/analysis/radio_validator_cpu_3_330.mjs','src/analysis/verify_preservation_3_330.mjs','src/analysis/a32_divide_ops_3_326.mjs','src/analysis/a32_apply_ops_3_321.mjs','src/analysis/a32_rsb_3_305.mjs','src/analysis/a32_subset_3_304.mjs','src/analysis/arm_records_3_304.mjs'];
 return{ok:true,work_milestone:'3.330',created_utc:new Date().toISOString(),original_ARM_sha256:im.source_sha256,source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(ROOT,p)))])),ranges:Object.fromEntries(Object.entries(RANGES).map(([name,[a,b]])=>[name,{start:a,end_exclusive:b,sha256:sha256(im.read(a,b-a))}])),anchors:anchors.map(([address,word])=>({address,word})),cases:results,assertions,ARM_steps:steps,preservation:after,hardware_access:false,network_access:false,unknown_callees_executed:false,complete_function_return:false,RF_reception_proven:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_ARM NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 try{const r=checkRadioChain(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,cases:r.cases.length,assertions:r.assertions,ARM_steps:r.ARM_steps,hardware:false}));}
 catch(e){if(out!=='-')fs.writeFileSync(out,JSON.stringify({ok:false,error:e.message,stack:e.stack,source_sha256:sha256(fs.readFileSync(fileURLToPath(import.meta.url)))},null,2)+'\n',{flag:'wx'});throw e;}
}
