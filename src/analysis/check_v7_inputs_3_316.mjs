/* Zwei reproduzierbare lokale Hashabweisungen; keine externen Dateien ändern. */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{auditV7}from'./audit_v7_rf_3_316.mjs';import{sha256}from'./verify_preservation_3_301.mjs';
const [source,destination]=process.argv.slice(2),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
if(process.argv.length!==4||!source||!destination)throw Error('EXTRAKT_ROOT NEUER_REPO_ORDNER erforderlich');
const out=path.resolve(destination),rel=path.relative(root,out),parent=path.dirname(out);
if(!rel||rel.startsWith('..')||path.isAbsolute(rel)||fs.existsSync(out))throw Error('Neuer Ausgabeordner im Repository erforderlich');
const actual=path.relative(fs.realpathSync(root),fs.realpathSync(parent));if(actual==='..'||actual.startsWith('..'+path.sep)||path.isAbsolute(actual))throw Error('Elternpfad außerhalb Repository');
fs.mkdirSync(out);const bad=path.join(out,'bad.zip'),dir=path.join(out,'bad-inventory');
fs.writeFileSync(bad,Buffer.alloc(1056305),{flag:'wx'});fs.mkdirSync(dir);fs.writeFileSync(path.join(dir,'source-inventory.json'),'{}\n',{flag:'wx'});
const rows=[];
for(const [input,expected]of [[source,'Unbekanntes Quellarchiv'],[dir,'Unbekanntes Quelleninventar']]){
 let observed;try{auditV7(input,bad);}catch(e){observed=e.message;}if(observed!==expected)throw Error('Unerwartete Hashabweisung');rows.push({expected_error:expected,observed_error:observed});
}
const report={ok:true,work_milestone:'3.316',checks:2,rejections:rows,external_files_modified:false,hardware_access:false,
 invalid_inputs:[{type:'ZIP',bytes:1056305,fill_byte:0,sha256:sha256(fs.readFileSync(bad))},{type:'inventory',bytes:3,content_utf8:'{}\n'}],
 source_sha256:Object.fromEntries(['audit_v7_rf_3_316.mjs','check_v7_inputs_3_316.mjs'].map(p=>['src/analysis/'+p,sha256(fs.readFileSync(path.join(root,'src/analysis',p)))]))};
fs.writeFileSync(path.join(out,'input-rejections.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ok:true,input_hash_rejections:2}));
