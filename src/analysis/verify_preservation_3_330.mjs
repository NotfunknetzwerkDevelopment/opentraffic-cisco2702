import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork328} from './verify_preservation_3_329.mjs';
export function verifyWork329(root) {
 const prior=verifyWork328(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.329.json'));
 const digest='80577505721d43befc199f269f0001496a8231b7d0e721faffb7c9561f4e0a05';if(sha256(raw)!==digest)throw Error('Manifest 3.329 geaendert');
 const commit='58fe2c3b11c66eecc61302dc30777c2930baaa45',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.329-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.329-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.329-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==20||immutable!==16||historical.length!==4)throw Error('Erhaltungsumfang 3.329');
 return {...prior,work_milestone:'3.330',work_3_329:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
