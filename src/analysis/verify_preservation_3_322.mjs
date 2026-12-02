import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork320} from './verify_preservation_3_321.mjs';
export function verifyWork321(root) {
 const prior=verifyWork320(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.321.json'));
 const digest='e10edaa325af711b0614b9c0562a0cc3a7b0d63d1f8043f9cb3d7e5861c85794';if(sha256(raw)!==digest)throw Error('Manifest 3.321 geändert');
 const commit='0d26ffb402c27be165b4ced77cc929b0fae7627c',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.321-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.321-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.321-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==12||immutable!==8||historical.length!==4)throw Error('Erhaltungsumfang 3.321');
 return {...prior,work_milestone:'3.322',work_3_321:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
