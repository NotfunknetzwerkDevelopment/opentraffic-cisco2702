import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork316} from './verify_preservation_3_317.mjs';
export function verifyWork317(root) {
 const prior=verifyWork316(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.317.json'));
 const digest='42474dceccff28b29b099c4926ffee132237d306dd4de5cca6a31127e18ad1ab';if(sha256(raw)!==digest)throw Error('Manifest 3.317 geändert');
 const commit='8935e75b7bde7adf0bb1590603041822fa14695c',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.317-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.317-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.317-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==19||immutable!==15||historical.length!==4)throw Error('Erhaltungsumfang 3.317');
 return {...prior,work_milestone:'3.318',work_3_317:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
