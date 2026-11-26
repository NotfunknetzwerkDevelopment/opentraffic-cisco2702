import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork312} from './verify_preservation_3_313.mjs';
export function verifyWork313(root) {
 const prior=verifyWork312(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.313.json'));
 const digest='98889a9432b5062b0e8d3aa95c9496768b7dff3eed4e0c7d9a06e861886e8ab7';if(sha256(raw)!==digest)throw Error('Manifest3.313 geändert');
 const commit='9666521832af71fb4f198ceab335f66e6f1f3577',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter3.313Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.313Artefakt geändert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.313Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==14||immutable!==10||historical.length!==4)throw Error('Erhaltungsumfang3.313');
 return {...prior,work_milestone:'3.314',work_3_313:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
