import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork307} from './verify_preservation_3_308.mjs';
export function verifyWork308(root) {
 const prior=verifyWork307(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.308.json'));
 const digest='c9c8a7b72097d75e7d6baccbd08bc32c0681cf82fbffa448cb7c4103435c490c';
 if(sha256(raw)!==digest)throw Error('Manifest 3.308 geändert');
 const commit='c8dd6bb41496475ab53d1d9e62080c5fb90a230b';
 const mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.308-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.308-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.308-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==16||immutable!==12||historical.length!==4)throw Error('3.308-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.309',work_3_308:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
