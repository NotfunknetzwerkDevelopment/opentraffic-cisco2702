/* Enger Original-LLC/SNAP-Reader, kein vollstaendiger RX-/GN-/Snifferlauf.
 * r11/Restlaenge/r27 sind eigene Eintrittsvorgaben. Stopp vor8EDE44,
 * damit weder Metadaten30-Store noch Stationsbranch8EDE48 ausgefuehrt.
 */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Memory} from './ppc32_integer_model.mjs';import {PPC32Isel} from './ppc32_isel_3_275.mjs';
import {sha256} from './verify_preservation_3_301.mjs';
const SHA='ad0dd44049b14603bf87b75c1f6467214fbcd064dceb14c94fa4fc2e22fed6db',CB=0x01003000,va=x=>(x+CB)>>>0;
const BODY=0x61000000,M=0x62000000,ENTRY=0x8ee0d4,STOP=0x8ede44;
const RANGES={reader:[ENTRY,0x8ee1d8,'b18f0dab7e93b8f6ad2474b4aa7a8e975ddace7b674da6be4fe162a78d97f2f8'],
 publish:[0x8ede38,STOP,'dced34f7f742d690e00b3c9d278ab135c6352775ab833be401d978c43388af94'],
 opaque_fallback:[0x8ee678,0x8ee690,'633cb35688a2a7b87963d9995210e367d2a7100a156cbde189e6ead6340ea33b']};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Trace extends Memory{
 constructor(){super();this.active=false;this.events=[];}
 event(op,a,n,v){if(this.active)this.events.push({op,a:a>>>0,n,v:v>>>0,FILE:(this.currentPC-CB)>>>0});}
 read8(a){const v=super.read8(a);this.event('r',a,1,v);return v;}read16(a){const v=super.read16(a);this.event('r',a,2,v);return v;}read32(a){const v=super.read32(a);this.event('r',a,4,v);return v;}
 write8(a,v){super.write8(a,v);this.event('w',a,1,v&255);}write16(a,v){super.write16(a,v);this.event('w',a,2,v&65535);}write32(a,v){super.write32(a,v);this.event('w',a,4,v);}
}
export function checkSnifferSnap(file){
 const raw=fs.readFileSync(file);if(raw.length!==44866296||sha256(raw)!==SHA)throw Error('Unbekanntes PPC-Original');
 let assertions=0,steps=0;const check=(v,s)=>{assertions++;if(!v)throw Error(s);};
 for(const[n,[a,z,h]]of Object.entries(RANGES))check(sha256(raw.subarray(a,z))===h,'Originalhash '+n);
 const cases=[];
 function test({oui=0,flags=0x80,alignment=0,kind='SNAP-8947'}={}){
  const name=[kind,oui,flags,alignment].join('/'),m=new Trace();for(const[n,[a,z]]of Object.entries(RANGES))m.map(n,va(a),z-a,'rx',raw.subarray(a,z));
  const b=BODY+alignment,src=Buffer.from([0xaa,0xaa,3,0,0,oui,0x89,0x47]);if(kind==='opaque-LLC')src[0]=0xab;
  m.map('own-exact-eight-byte-body',b,src.length,'r',src);const meta=Buffer.alloc(0x60,0xa5);meta.writeUInt32BE(0xffffffff,16+0x2c);
  m.map('own-metadata-with-guards',M-16,meta.length,'rw',meta);
  const remaining=kind==='short-length'?7:8,c=new PPC32Isel(m);for(let i=0;i<32;i++)c.r[i]=(0xa5000000+i*0x10101)>>>0;
  c.pc=va(ENTRY);c.r[0]=0;c.r[11]=b;c.r[23]=0;c.r[26]=M;c.r[27]=flags;c.r[31]=remaining;
  const visited=[];m.active=true;try{while(c.pc!==va(STOP)){if(c.steps>200)throw Error('Readerbudget '+name);visited.push((c.pc-CB)>>>0);c.step();}}finally{m.active=false;}
  steps+=c.steps;const parsed=kind==='SNAP-8947',want=Buffer.from(meta);want.writeUInt32BE(flags>>>0,16+0x2c);
  check(c.r[28]===(parsed?0x8947:0)&&c.r[30]===(parsed?b+8:b),name+' tatsaechliche Type-/Pointerklassifikation');
  check(same(m.readBytes(M-16,meta.length),want)&&same(m.readBytes(b,src.length),src),name+' ganze Metadaten-/Quellbytes');
  check(equal(m.events.filter(e=>e.op==='w').map(({FILE,a,n,v})=>({FILE,a,n,v})),[{FILE:0x8ede40,a:M+0x2c,n:4,v:flags>>>0}]),name+' genau ein Metadatenstore');
  const reads=m.events.filter(e=>e.op==='r'&&e.a>=b&&e.a<b+src.length),end=Math.max(...reads.map(e=>e.a+e.n-b));
  check(end===(parsed?8:2)&&reads.every(e=>e.a+e.n<=b+src.length),name+' genaue obere Readergrenze ohne GN-Byte');
  check(!visited.some(p=>{const w=raw.readUInt32BE(p);return !!(w&1)&&(w>>>26===18||(w>>>26===19&&(w>>>1&1023)===528));}),name+' kein BL-/BCTRL-Callee betreten, Originalzweige unveraendert');
  check((c.r[27]&0x20000)===(flags&0x20000),name+' kein neues Bit20000h im geprueften8947/opaquen Zweig');
  cases.push({name,kind,OUI_last_byte:oui,input_remaining_length:remaining,input_flag_accumulator:flags,station_pointer:0,
   source_alignment_mod4:b%4,source_bytes_hex:src.toString('hex'),classified_EtherType:c.r[28],network_pointer:c.r[30],
   final_metadata_2C:flags,maximum_source_read_end:end,original_steps:c.steps,misaligned_model_accesses:m.misalignedCount,
   rejection_by_executed_segment:false,complete_GN_or_frame_validation:false,RF_or_MPDU_proven:false});
 }
 for(const oui of[0,0xf8])for(const flags of[0x80,0x10180,0x20080,0x8000])for(const alignment of[0,1])test({oui,flags,alignment});
 for(const kind of['opaque-LLC','short-length'])for(const alignment of[0,1])test({kind,alignment});
 check(cases.length===20,'Fester Fallumfang');check(sha256(fs.readFileSync(file))===SHA,'Original unveraendert');
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),sources=['src/analysis/check_sniffer_snap_3_335.mjs','src/analysis/ppc32_integer_model.mjs','src/analysis/ppc32_isel_3_275.mjs'];
 return{ok:true,work_milestone:'3.335',created_utc:new Date().toISOString(),original_PPC_sha256:SHA,
  source_sha256:Object.fromEntries(sources.map(p=>[p,sha256(fs.readFileSync(path.join(root,p)))])),ranges:RANGES,cases,assertions,original_model_steps:steps,
  hardware_access:false,network_access:false,limits:['Teilstart8EE0D4 hinter fremden Eintrittsbedingungen; r11/Laenge/r27, r0=0 und r23=0 sind eigene Vorgaben. Stopp vor8EDE44: Metadaten30-Store8EDE44 und Stationsbranch8EDE48 bleiben unbetreten; kein dynamischer Nachweis eines Callback-Skipzweigs.',
   'SNAP-OUI000000/0000F8 undEtherType8947 werden mit echten Originalreads klassifiziert. Netzwerkbytes nach dem Achtbyteprefix sind ungemappt und werden nicht gelesen.',
   'Andere LLC oder die getestete Restlaenge7 werden bei acht gemappten Quellbytes opak klassifiziert. LHZ8EE0D4 liegt vor dem Laengenvergleich8EE0E8; Laengen0/1 oder fehlende erste zwei Quellbytes sind nicht getestet, kein allgemeiner Bounds- oder Originalframeabweisungsbeweis.',
   'Ein bereits in r27 vorhandenes Bit20000h bleibt erhalten. Der gepruefte8947-Zweig erzeugt es nicht neu; vorgelagerte Writer/andere Protokollzweige bleiben getrennt.',
   'Keine vollstaendige RX-/Sniffer-/GN-/RawMAC-/FCS-/Lease-/Cache-/DMA-/RF-Pruefung. Ungerade Reads sind lediglich Modellbeobachtungen.']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const[file,out]=process.argv.slice(2);if(process.argv.length!==4||!file||!out)throw Error('ORIGINAL_PPC NEUER_BELEG erforderlich');if(out!=='-'&&fs.existsSync(out))throw Error('Beleg erhalten');
 const r=checkSnifferSnap(file);if(out!=='-')fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:r.ok,cases:r.cases.length,assertions:r.assertions,steps:r.original_model_steps,hardware:false}));
}
