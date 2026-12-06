import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork321} from './verify_preservation_3_322.mjs';
export function verifyWork322(root) {
 const prior=verifyWork321(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.322.json'));
 const digest='17c63f07e7da4778bbf6793ad7749f4a54b601b520cffd3c6d30fb582f159ad8';if(sha256(raw)!==digest)throw Error('Manifest 3.322 geändert');
 const commit='8f00e9abd1c8080bacbe3b39189572e514dfb879',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.322-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.322-Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.322-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==15||immutable!==11||historical.length!==4)throw Error('Erhaltungsumfang 3.322');
 return {...prior,work_milestone:'3.323',work_3_322:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
