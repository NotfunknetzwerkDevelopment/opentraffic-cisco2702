import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork318} from './verify_preservation_3_319.mjs';
export function verifyWork319(root) {
 const prior=verifyWork318(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.319.json'));
 const digest='bb08ec1263bbf8f47b98d6708c4eb2840f3ea33f1a25ab6ff36aa2202d58dd82';if(sha256(raw)!==digest)throw Error('Manifest 3.319 geändert');
 const commit='0dd78be57d3783d7cfd53b17e64ace60b47ba7d2',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.319-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.319-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.319-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==11||immutable!==7||historical.length!==4)throw Error('Erhaltungsumfang 3.319');
 return {...prior,work_milestone:'3.320',work_3_319:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
