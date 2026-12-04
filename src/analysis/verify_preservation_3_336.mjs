import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork332} from './verify_preservation_3_333.mjs';
export function verifyWork333(root){
 const prior=verifyWork332(root),raw=fs.readFileSync(path.join(root,'evidence/offline-manifest-3.333.json'));
 const digest='0f421ac8f7d9c44d41053f4c6928f21bbf07ec365a533e75f1375244c5f9a6d7';
 if(sha256(raw)!==digest)throw Error('Manifest3.333 geaendert');
 const commit='4ef3a7a649cfee6ad61b8d4b76bcdeec41fa1dc6',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.333-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.333-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.333-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==68||immutable!==64||historical.length!==4)throw Error('Erhaltungsumfang3.333');
 return {...prior,work_milestone:'3.336',work_3_333:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
