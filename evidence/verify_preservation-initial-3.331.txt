import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork329} from './verify_preservation_3_330.mjs';
export function verifyWork330(root) {
 const prior=verifyWork329(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.330.json'));
 const digest='74374896618712e9d8ea4ee91e05b6b88c06c5eb398139cf4001c8927b9232c3';if(sha256(raw)!==digest)throw Error('Manifest 3.330 geaendert');
 const commit='d8a4030d4f8e91627317addba34c89f6481f4725',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.330-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.330-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.330-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==18||immutable!==14||historical.length!==4)throw Error('Erhaltungsumfang 3.330');
 return {...prior,work_milestone:'3.331',work_3_330:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
