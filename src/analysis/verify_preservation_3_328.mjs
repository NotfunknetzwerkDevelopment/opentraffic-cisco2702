import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork326} from './verify_preservation_3_327.mjs';
export function verifyWork327(root) {
 const prior=verifyWork326(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.327.json'));
 const digest='673570a3f4ef820fc0c0fb8fbfffc6a3239cba7b5b3262fc303e5cb172333d2d';if(sha256(raw)!==digest)throw Error('Manifest 3.327 geaendert');
 const commit='f20301602ae41ccd787a1a77c4d7d72d5686f3bd',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 const seen=new Set(),historical=[];let immutable=0;
 for(const row of JSON.parse(raw).files) {
  if(seen.has(row.path))throw Error('Doppelter 3.327-Pfad');seen.add(row.path);const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.327-Artefakt geaendert: '+row.path);immutable++;}
  else {const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische 3.327-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==22||immutable!==18||historical.length!==4)throw Error('Erhaltungsumfang 3.327');
 return {...prior,work_milestone:'3.328',work_3_327:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
