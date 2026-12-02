import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork327} from './verify_preservation_3_328.mjs';
export function verifyWork328(root) {
 const prior=verifyWork327(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.328.json'));
 const digest='466622632b2523c62d0b0311b58a67b67b7872a30164e1a7ed84d47bb1fd5d03';if(sha256(raw)!==digest)throw Error('Manifest 3.328 geaendert');
 const commit='45d5e93499cf4cb1124b910ca1a1341b5c186e09',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.328-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.328-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.328-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==15||immutable!==11||historical.length!==4)throw Error('Erhaltungsumfang 3.328');
 return {...prior,work_milestone:'3.329',work_3_328:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
