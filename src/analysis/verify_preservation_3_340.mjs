import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork336} from './verify_preservation_3_337.mjs';
export function verifyWork337(root){
 const prior=verifyWork336(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.337.json'));
 const digest='d4e6cb7092279ad8bcbbc7208ccd8afe8b04fb4b392a4d3d329c5755d371ed94';
 if(sha256(raw)!==digest)throw Error('Manifest3.337 geaendert');
 const commit='a4eb2f493ba9127b7c9f08d49cc2f4aaeb8b7765',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.337-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.337-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.337-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==31||immutable!==27||historical.length!==4)throw Error('Erhaltungsumfang3.337');
 return {...prior,work_milestone:'3.340',work_3_337:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
