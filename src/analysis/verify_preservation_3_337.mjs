import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork333} from './verify_preservation_3_336.mjs';
export function verifyWork336(root){
 const prior=verifyWork333(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.336.json'));
 const digest='a5ace8ef188a802e55ae7f659e60af46d1b59384acbc3fb5b8bf73d8bc46180c';
 if(sha256(raw)!==digest)throw Error('Manifest3.336 geaendert');
 const commit='f349870cd712eaeb35d23ff3e5f0895ec962f54e',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.336-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.336-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.336-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==96||immutable!==92||historical.length!==4)throw Error('Erhaltungsumfang3.336');
 return {...prior,work_milestone:'3.337',work_3_336:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
