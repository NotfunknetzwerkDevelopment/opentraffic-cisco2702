import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork322} from './verify_preservation_3_323.mjs';
export function verifyWork323(root) {
 const prior=verifyWork322(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.323.json'));
 const digest='44fa00b875aee38c75bae2c6d957edd705bc07e66c33c3aeed237a79390c52a2';if(sha256(raw)!==digest)throw Error('Manifest 3.323 geaendert');
 const commit='50d66e8a8302094abf394230428531919f5165c7',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.323-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.323-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.323-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==13||immutable!==9||historical.length!==4)throw Error('Erhaltungsumfang 3.323');
 return {...prior,work_milestone:'3.324',work_3_323:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
