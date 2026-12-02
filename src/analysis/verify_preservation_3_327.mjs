import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork325} from './verify_preservation_3_326.mjs';
export function verifyWork326(root) {
 const prior=verifyWork325(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.326.json'));
 const digest='4598f196596f8fa710b380e66fb0401f4208b91e51e1e624d467e4e25cceb73e';if(sha256(raw)!==digest)throw Error('Manifest 3.326 geaendert');
 const commit='83636e37f91a39841b323db3687f8ad03c19d08b',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.326-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.326-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.326-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==20||immutable!==16||historical.length!==4)throw Error('Erhaltungsumfang 3.326');
 return {...prior,work_milestone:'3.327',work_3_326:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
