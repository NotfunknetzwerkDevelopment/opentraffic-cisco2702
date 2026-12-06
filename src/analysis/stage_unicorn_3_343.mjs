/* Lokale Vorbereitung des optionalen Testwerkzeugs, ohne Download/Installation.
 * Nur das exakt gepinnte offizielle Windows-Wheel wird gelesen. Vendorbytes
 * bleiben in einem neuen privaten Projektordner; existierende Daten bleiben.
 */
import fs from 'node:fs';
import path from 'node:path';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=fs.realpathSync(path.resolve(import.meta.dirname,'../..'));
const within=(base,p)=>{const r=path.relative(base,p);return r!==''&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const sha=b=>createHash('sha256').update(b).digest('hex');
const options={};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i],v=process.argv[i+1];if(!['--wheel','--out'].includes(k)||!v||options[k])throw Error('--wheel LOKALES_WHEEL --out NEUER_PRIVATER_ORDNER');options[k]=v;}
if(!options['--wheel']||!options['--out'])throw Error('--wheel und --out erforderlich');
const source=fs.realpathSync(options['--wheel']),dest=path.resolve(options['--out']);
const privateRoot=fs.realpathSync(path.join(root,'private'));
if(!within(root,privateRoot)||!within(root,source)||!within(privateRoot,dest)||fs.existsSync(dest))throw Error('Quelle im Projekt und neuer privater Zielordner erforderlich');
let parent=path.dirname(dest);while(!fs.existsSync(parent))parent=path.dirname(parent);
if(!within(root,fs.realpathSync(parent))||!(fs.realpathSync(parent)===privateRoot||within(privateRoot,fs.realpathSync(parent))))throw Error('Zielvorfahr ausserhalb des privaten Projekts');
const raw=fs.readFileSync(source),wheelSHA='c1d53d2416d270cf8a6a6e38c2530ca436494d6c7f4377a03d5eb07b25d8dc27';
if(sha(raw)!==wheelSHA)throw Error('Gepinntes offizielles Unicorn2.1.4 Windows-amd64-Wheel erforderlich');
let eocd=-1;for(let i=raw.length-22;i>=Math.max(0,raw.length-65557);i--)if(raw.readUInt32LE(i)===0x06054b50){eocd=i;break;}
if(eocd<0||raw.readUInt16LE(eocd+4)||raw.readUInt16LE(eocd+6)||eocd+22+raw.readUInt16LE(eocd+20)!==raw.length)throw Error('ZIP footer');
const count=raw.readUInt16LE(eocd+10),start=raw.readUInt32LE(eocd+16),size=raw.readUInt32LE(eocd+12),selected=[];
let at=start;for(let i=0;i<count;i++){
 if(raw.readUInt32LE(at)!==0x02014b50)throw Error('ZIP directory');
 const flags=raw.readUInt16LE(at+8),method=raw.readUInt16LE(at+10),compressed=raw.readUInt32LE(at+20),bytes=raw.readUInt32LE(at+24),n=raw.readUInt16LE(at+28),extra=raw.readUInt16LE(at+30),comment=raw.readUInt16LE(at+32),offset=raw.readUInt32LE(at+42),name=raw.toString('utf8',at+46,at+46+n);
 if(/^unicorn\/include\/unicorn\/[a-z0-9_]+\.h$/.test(name)||name==='unicorn/lib/unicorn.dll'){
  if(flags&1||bytes>10000000||![0,8].includes(method)||raw.readUInt32LE(offset)!==0x04034b50)throw Error('Selected ZIP entry');
  const p=offset+30+raw.readUInt16LE(offset+26)+raw.readUInt16LE(offset+28);if(p+compressed>start)throw Error('ZIP entry boundary');
  const data=method===8?inflateRawSync(raw.subarray(p,p+compressed),{maxOutputLength:10000000}):raw.subarray(p,p+compressed);
  if(data.length!==bytes)throw Error('ZIP size');
  const relative=name==='unicorn/lib/unicorn.dll'?'unicorn.dll':name.slice('unicorn/'.length),target=path.resolve(dest,'core',relative);
  if(!within(path.join(dest,'core'),target)||selected.some(x=>x.target===target))throw Error('ZIP extraction path');
  selected.push({name,target,data});
 }
 at+=46+n+extra+comment;
}
if(at!==start+size||selected.length!==13||!selected.some(x=>x.name==='unicorn/lib/unicorn.dll')||!selected.some(x=>x.name.endsWith('/unicorn.h'))||!selected.some(x=>x.name.endsWith('/arm.h')))throw Error('Incomplete pinned ZIP directory');
const dll=selected.find(x=>x.name==='unicorn/lib/unicorn.dll');
if(dll.data.length!==9598976||sha(dll.data)!=='010d85dce84b8f6ffaec3d5420f1b5f7768f859eb831be574c7da23e656ee8f1')throw Error('DLL pin');
/* Alle Bytes und Namen sind vor der ersten Ausgabe geprueft. */
fs.mkdirSync(dest,{recursive:true});const rows=[];
for(const x of selected){fs.mkdirSync(path.dirname(x.target),{recursive:true});fs.writeFileSync(x.target,x.data,{flag:'wx'});rows.push({path:path.relative(dest,x.target).replaceAll(path.sep,'/'),bytes:x.data.length,sha256:sha(x.data)});}
const report={wheel_sha256:wheelSHA,private_only:true,files:rows};
fs.writeFileSync(path.join(dest,'extraction-manifest.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ok:true,files:rows.length,DLL:rows.find(x=>x.path==='core/unicorn.dll'),download:false,installation:false,native_code_executed:false}));
