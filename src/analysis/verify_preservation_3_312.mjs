import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork310} from './verify_preservation_3_311.mjs';
export function verifyWork311(root) {
 const prior=verifyWork310(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.311.json'));
 const digest='a12182bd65b9f09e03d20f4187abc5013f8eb072b7ac6b816056c37e74418f57';
 if(sha256(raw)!==digest)throw Error('Manifest 3.311 geändert');
 const commit='b4b6fd965877b2432c4075c0e5365ab06e0cd3ea',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.311-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.311-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.311-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==16||immutable!==12||historical.length!==4)throw Error('3.311-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.312',work_3_311:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
