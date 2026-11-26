import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork323} from './verify_preservation_3_324.mjs';
export function verifyWork324(root) {
 const prior=verifyWork323(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.324.json'));
 const digest='ff8a6981488a4e99c23a2472a1b79ace8b8eacad0d7c59d5f745c34111212b1b';if(sha256(raw)!==digest)throw Error('Manifest 3.324 geaendert');
 const commit='dfe3fab4925b9d97f2f51f96fca6b6b75d2f34e7',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.324-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.324-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.324-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==11||immutable!==7||historical.length!==4)throw Error('Erhaltungsumfang 3.324');
 return {...prior,work_milestone:'3.325',work_3_324:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
