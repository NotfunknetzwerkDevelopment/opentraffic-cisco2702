import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';
import {verifyWork311} from './verify_preservation_3_312.mjs';
export function verifyWork312(root) {
 const prior=verifyWork311(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.312.json'));
 const digest='847e344d5ddd48b17379b7b56421439905c0a164015038b4b08440fdcb240678';
 if(sha256(raw)!==digest)throw Error('Manifest 3.312 geändert');
 const commit='13a7c6a3f229a4a48a32e5aa4678e9321fcc9513',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.312-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)) {
   if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.312-Artefakt geändert: '+row.path);
   immutable++;
  } else {
   const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.312-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});
  }
 }
 if(seen.size!==18||immutable!==14||historical.length!==4)throw Error('3.312-Erhaltungsumfang abweichend');
 return {...prior,work_milestone:'3.313',work_3_312:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,
  prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
