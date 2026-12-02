import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
import {sha256} from './verify_preservation_3_301.mjs';import {verifyWork331} from './verify_preservation_3_332.mjs';
export function verifyWork332(root){
 const prior=verifyWork331(root),raw=fs.readFileSync(path.join(root,'evidence/observation-manifest-3.332.json'));
 const digest='03d5181cc231f779e0603b90169ae96944438ce1b4b8d9a4c7ba19e3ce349145';
 if(sha256(raw)!==digest)throw Error('Manifest3.332 geaendert');
 const commit='73e9d270cb6052f7851b466cdd9882e22e569b8e',mutable=new Set(['AGENTS.md','README.md','docs/STATUS.md','docs/PROGRESS.md']);
 let immutable=0;const seen=new Set(),historical=[];
 for(const row of JSON.parse(raw).files){
  if(seen.has(row.path))throw Error('Doppelter3.332-Pfad');seen.add(row.path);
  const current=fs.readFileSync(path.join(root,row.path));
  if(!mutable.has(row.path)){if(current.length!==row.bytes||sha256(current)!==row.sha256)throw Error('3.332-Artefakt geaendert: '+row.path);immutable++;}
  else{const r=spawnSync('git',['show',commit+':'+row.path],{cwd:root,windowsHide:true,maxBuffer:1024*1024});
   if(r.error||r.status!==0||r.stdout.length!==row.bytes||sha256(r.stdout)!==row.sha256)throw Error('Historische3.332-Bytes fehlen');
   historical.push({path:row.path,git_commit:commit,historical_sha256:row.sha256,current_sha256:sha256(current),current_matches_historical:sha256(current)===row.sha256});}
 }
 if(seen.size!==10||immutable!==6||historical.length!==4)throw Error('Erhaltungsumfang3.332');
 return {...prior,work_milestone:'3.333',work_3_332:{manifest_sha256:digest,current_immutable_files_rehashed:immutable,prior_document_versions_rehashed:historical,historical_commit:commit,mismatches:0}};
}
